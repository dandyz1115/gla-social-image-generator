import {
  Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from "./vendor/three.module.min.js";

const stage = document.querySelector("#globe-stage");
const canvas = document.querySelector("#lead-globe");
const markerLayer = document.querySelector("#globe-markers");
const globeControls = document.querySelector(".globe-controls");
const spinButton = document.querySelector("#globe-spin");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const regionSelect = document.querySelector("#market-region");
const markets = document.querySelector("#markets");
const stackedLayout = window.matchMedia("(max-width: 960px)");
const viewLatitude = 23;
const globeView = { latitude: viewLatitude, longitude: 0 };
const dayMs = 86_400_000;
const viewRecenterMs = 1_800_000;
const cameraDistance = 4.7;
const globeRadius = 1.18;

function globePosition(latitude, longitude, radius = 1) {
  const radians = Math.PI / 180;
  const lat = latitude * radians;
  const lon = longitude * radians;
  return new Vector3(
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    -radius * Math.cos(lat) * Math.sin(lon),
  );
}

// NOAA Global Monitoring Laboratory, General Solar Position Calculations.
function sunDirection(now) {
  const year = now.getUTCFullYear();
  const yearStart = Date.UTC(year, 0, 1);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / dayMs;
  const angle = 2 * Math.PI * ((now.getTime() - yearStart) / dayMs - 0.5) / daysInYear;
  const timeCorrection = 229.18 * (0.000075 + 0.001868 * Math.cos(angle) - 0.032077 * Math.sin(angle)
    - 0.014615 * Math.cos(2 * angle) - 0.040849 * Math.sin(2 * angle));
  const declination = 0.006918 - 0.399912 * Math.cos(angle) + 0.070257 * Math.sin(angle)
    - 0.006758 * Math.cos(2 * angle) + 0.000907 * Math.sin(2 * angle)
    - 0.002697 * Math.cos(3 * angle) + 0.00148 * Math.sin(3 * angle);
  const utcMinutes = (now.getTime() % dayMs) / 60_000;
  return globePosition(declination * 180 / Math.PI, (720 - utcMinutes - timeCorrection) / 4);
}

function earthMaterial(dayMap, nightMap) {
  return new ShaderMaterial({
    uniforms: {
      dayMap: { value: dayMap },
      nightMap: { value: nightMap },
      sun: { value: sunDirection(new Date()) },
    },
    vertexShader: `
      varying vec2 mapUV;
      varying vec3 surfaceNormal;
      varying vec3 surfacePosition;
      void main() {
        mapUV = uv;
        surfaceNormal = mat3(modelMatrix) * normal;
        surfacePosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform vec3 sun;
      varying vec2 mapUV;
      varying vec3 surfaceNormal;
      varying vec3 surfacePosition;
      void main() {
        vec3 n = normalize(surfaceNormal);
        float incidence = dot(n, sun);
        float daylight = smoothstep(-0.12, 0.14, incidence);
        vec3 surface = texture2D(dayMap, mapUV).rgb;
        vec3 daylightColor = surface * (0.72 + 0.28 * max(incidence, 0.0));
        vec3 nightColor = surface * vec3(0.028, 0.041, 0.075) + texture2D(nightMap, mapUV).rgb;
        float rim = pow(1.0 - max(dot(n, normalize(cameraPosition - surfacePosition)), 0.0), 4.5);
        vec3 atmosphere = rim * vec3(0.045, 0.20, 0.42) * (0.28 + 0.72 * daylight);
        gl_FragColor = vec4(mix(nightColor, daylightColor, daylight) + atmosphere, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

async function initializeGlobe() {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const loader = new TextureLoader();
  const [dayMap, nightMap] = await Promise.all([
    loader.loadAsync(new URL("./assets/earth-day.webp", import.meta.url).href),
    loader.loadAsync(new URL("./assets/earth-night.webp", import.meta.url).href),
  ]);
  dayMap.colorSpace = SRGBColorSpace;
  nightMap.colorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 30);
  const material = earthMaterial(dayMap, nightMap);
  scene.add(new Mesh(new SphereGeometry(globeRadius, 72, 48), material));

  const pins = [...document.querySelectorAll("[data-market]")].map(card => {
    const key = card.dataset.market;
    const latitude = Number(card.dataset.lat);
    const longitude = Number(card.dataset.lon);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "globe-pin";
    button.dataset.region = key;
    button.setAttribute("aria-controls", card.id);
    button.textContent = card.dataset.label;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", event => {
      setSpinning(false);
      regionSelect.value = key;
      regionSelect.dispatchEvent(new Event("change"));
      if (stackedLayout.matches) {
        if (!event.detail) markets.focus({ preventScroll: true });
        markets.scrollIntoView({ block: "start" });
      }
    });
    markerLayer.append(button);
    return { key, latitude, longitude, button, normal: globePosition(latitude, longitude) };
  });

  let width = 0;
  let height = 0;
  let renderQueued = false;
  let inView = false;
  let spinning;
  let viewAnchor;
  let litMinute;
  const viewDirection = new Vector3();
  const projected = new Vector3();

  function syncGlobe(now = new Date()) {
    const minute = Math.floor(now.getTime() / 60_000);
    if (litMinute !== minute) {
      material.uniforms.sun.value.copy(sunDirection(now));
      litMinute = minute;
      requestRender();
    }
    if (!spinning) return;

    const offset = now.getTimezoneOffset();
    const timestamp = now.getTime();
    // Recenter periodically so the default viewpoint stays in the device's time zone.
    if (!viewAnchor || viewAnchor.offset !== offset ||
        timestamp < viewAnchor.timestamp || timestamp - viewAnchor.timestamp >= viewRecenterMs) {
      viewAnchor = { offset, timestamp };
    }
    const rotation = 360 * (timestamp - viewAnchor.timestamp) / dayMs;
    globeView.latitude = viewLatitude;
    globeView.longitude = -offset / 4 - rotation;
    requestRender();
  }

  function render() {
    renderQueued = false;
    if (!width || !height) return;

    viewDirection.copy(globePosition(globeView.latitude, globeView.longitude));
    camera.position.copy(viewDirection).multiplyScalar(cameraDistance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    for (const pin of pins) {
      pin.button.hidden = pin.normal.dot(viewDirection) < globeRadius / cameraDistance + 0.045;
      if (pin.button.hidden) continue;
      projected.copy(pin.normal).multiplyScalar(globeRadius * 1.01).project(camera);
      pin.button.style.left = `${50 * (projected.x + 1)}%`;
      pin.button.style.top = `${50 * (1 - projected.y)}%`;
    }
  }

  function requestRender() {
    if (!renderQueued) {
      renderQueued = true;
      requestAnimationFrame(render);
    }
  }

  function setSpinning(enabled) {
    spinning = enabled;
    viewAnchor = undefined;
    spinButton.textContent = enabled ? "暂停自转" : "继续自转";
    if (enabled) syncGlobe();
  }

  function resize() {
    const size = stage.getBoundingClientRect();
    width = size.width;
    height = size.height;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 2 * Math.atan(Math.tan(Math.PI / 10) / camera.aspect) * 180 / Math.PI : 36;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function rotate(deltaX, deltaY) {
    globeView.longitude = (globeView.longitude + deltaX) % 360;
    globeView.latitude = Math.max(-72, Math.min(72, globeView.latitude + deltaY));
    requestRender();
  }

  let drag;
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    setSpinning(false);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    rotate((drag.x - event.clientX) * 0.48, (event.clientY - drag.y) * 0.46);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = undefined; });
  canvas.addEventListener("keydown", event => {
    const movements = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 9], ArrowDown: [0, -9] };
    if (!movements[event.key]) return;
    event.preventDefault();
    setSpinning(false);
    rotate(...movements[event.key]);
  });

  function selectPin(region) {
    for (const pin of pins) pin.button.setAttribute("aria-pressed", String(pin.key === region));
    const selected = pins.find(pin => pin.key === region);
    if (selected) {
      setSpinning(false);
      globeView.latitude = selected.latitude;
      globeView.longitude = selected.longitude;
      requestRender();
    }
  }

  document.addEventListener("lead-market-change", event => selectPin(event.detail.region));
  spinButton.addEventListener("click", () => setSpinning(!spinning));
  markerLayer.addEventListener("focusin", () => setSpinning(false));
  reducedMotion.addEventListener("change", event => setSpinning(!event.matches));
  globeView.longitude = -new Date().getTimezoneOffset() / 4;
  setSpinning(!reducedMotion.matches);
  selectPin(regionSelect.value);
  canvas.hidden = false;
  canvas.tabIndex = 0;
  globeControls.hidden = false;
  stage.classList.add("is-interactive");
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) syncGlobe();
  }).observe(stage);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncGlobe();
  });
  window.setInterval(() => {
    if (inView && !document.hidden) syncGlobe();
  }, 1_000);
  resize();
}

initializeGlobe().catch(() => {
  // The regional selector and channel results remain usable without WebGL.
});
