import {
  AmbientLight, DirectionalLight, Mesh, MeshPhongMaterial, PerspectiveCamera, Scene,
  SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from "./vendor/three.module.min.js";

const stage = document.querySelector("#globe-stage");
const canvas = document.querySelector("#lead-globe");
const markerLayer = document.querySelector("#globe-markers");
const instructions = document.querySelector("#globe-instructions");
const regionSelect = document.querySelector("#market-region");
const globeView = { latitude: 23, longitude: 52 };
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

async function initializeGlobe() {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const map = await new TextureLoader().loadAsync(new URL("./assets/earth-land.webp", import.meta.url).href);
  map.colorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 30);
  const sphere = new Mesh(
    new SphereGeometry(globeRadius, 72, 48),
    new MeshPhongMaterial({ map, shininess: 11, specular: "#233d58" }),
  );
  const sunlight = new DirectionalLight("#b4e3ff", 2.3);
  scene.add(sphere, new AmbientLight("#709fc8", 1.65), sunlight);

  const pins = [...document.querySelectorAll("[data-market]")].map(card => {
    const key = card.dataset.market;
    const latitude = Number(card.dataset.lat);
    const longitude = Number(card.dataset.lon);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "globe-pin";
    button.dataset.region = key;
    button.textContent = card.dataset.label;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      regionSelect.value = key;
      regionSelect.dispatchEvent(new Event("change"));
    });
    markerLayer.append(button);
    return { key, latitude, longitude, button, normal: globePosition(latitude, longitude) };
  });

  let width = 0;
  let height = 0;
  let renderQueued = false;
  const right = new Vector3();
  const viewDirection = new Vector3();
  const projected = new Vector3();

  function render() {
    renderQueued = false;
    if (!width || !height) return;

    viewDirection.copy(globePosition(globeView.latitude, globeView.longitude));
    camera.position.copy(viewDirection).multiplyScalar(cameraDistance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    sunlight.position.copy(camera.position).addScaledVector(right, -2).add(new Vector3(0, 2.5, 0));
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
    rotate(...movements[event.key]);
  });

  function selectPin(region) {
    for (const pin of pins) pin.button.setAttribute("aria-pressed", String(pin.key === region));
    const selected = pins.find(pin => pin.key === region);
    if (selected) {
      globeView.latitude = selected.latitude;
      globeView.longitude = selected.longitude;
      requestRender();
    }
  }

  document.addEventListener("lead-market-change", event => selectPin(event.detail.region));
  selectPin(regionSelect.value);
  canvas.hidden = false;
  canvas.tabIndex = 0;
  instructions.hidden = false;
  stage.classList.add("is-interactive");
  new ResizeObserver(resize).observe(stage);
  resize();
}

initializeGlobe().catch(() => {
  // The regional selector and channel results remain usable without WebGL.
});
