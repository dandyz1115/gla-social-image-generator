import { loadImage, loadFont } from "../poster-assets.js";
import { regions } from "./regions.js?v=south-america";

const get = id => document.getElementById("attendee-" + id);
const canvas = get("poster");
const ctx = canvas.getContext("2d");
const chartOffsetY = -32;
const blue = "#004ea2";
const fields = regions.map(region => {
  const label = document.createElement("label");
  label.className = "region";
  const dot = document.createElement("span");
  dot.className = "swatch";
  dot.style.background = region[3];
  const name = document.createElement("span");
  const controls = document.createElement("span");
  controls.className = "percent";
  const input = document.createElement("input");
  Object.assign(input, { type: "number", min: "0", step: "1", required: true, defaultValue: String(region[2]) });
  const share = document.createElement("span");
  share.style.cssText = "width:64px;text-align:right;font-variant-numeric:tabular-nums";
  controls.append(input, share);
  label.append(dot, name, controls);
  get("regions").append(label);
  return { name, input, share };
});

// Approved counterclockwise order, starting with the Middle East at the top.
const chartOrder = [0, 4, 2, 6, 7, 3, 5, 8, 9, 1];

let art;
let ready = false;

function text(value, x, y, size, align = "left", weight = 700, color = blue) {
  ctx.font = weight + " " + size + "px PosterNumbers, sans-serif";
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function line(points, color = blue, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function labels(items, side) {
  const ordered = items.filter(item => item.side === side).sort((a, b) => a.y - b.y);
  // Reserve a two-line slot per region, including tightly clustered small slices.
  const gap = 54;
  const slots = ordered.map(item => 582 + (item.y - 582) * 1.2);
  // Centre each crowded group on its natural anchors before enforcing bounds.
  const groups = [];
  slots.forEach((y, i) => {
    let group = { start: i, weight: 1, mean: y - i * gap };
    while (groups.length && groups.at(-1).mean > group.mean) {
      const prev = groups.pop();
      const weight = prev.weight + group.weight;
      group = { start: prev.start, weight, mean: (prev.mean * prev.weight + group.mean * group.weight) / weight };
    }
    groups.push(group);
  });
  for (const group of groups) {
    const base = Math.max(308, Math.min(838 - (ordered.length - 1) * gap, group.mean));
    for (let i = group.start; i < group.start + group.weight; i++) {
      ordered[i].labelY = base + i * gap;
    }
  }
  const align = side > 0 ? "left" : "right";
  const end = 540 + side * 312;
  const routes = ordered.map(item => {
    const rise = item.labelY - item.y;
    const run = Math.min(Math.abs(end - item.x) - 30, Math.abs(rise));
    return { item, rise, run, elbow: item.x + side * run };
  });
  function leaderY(route, x) {
    if (!route.run) return route.item.labelY;
    const fraction = Math.min(1, side * (x - route.item.x) / route.run);
    return route.item.y + fraction * route.rise;
  }
  // Edited distributions can cluster anywhere. If a diagonal enters the ring
  // or passes another leader, fan the ordered lines out beyond the outer edge.
  const needsFan = routes.some((route, i) => {
    const { item, rise, run } = route;
    if (Math.abs(item.x - 540) * run + (item.y - 582) * rise < 0) return true;
    return routes.slice(i + 1).some(lower => {
      const start = side > 0 ? Math.max(item.x, lower.item.x) : Math.min(item.x, lower.item.x);
      return [start, route.elbow, lower.elbow].some(x =>
        side * (x - start) >= 0 && leaderY(route, x) >= leaderY(lower, x));
    });
  });
  for (const { item, elbow } of routes) {
    const points = needsFan
      ? [[item.x, item.y], [540 + side * 232, item.y], [540 + side * 282, item.labelY]]
      : [[item.x, item.y], [elbow, item.labelY]];
    points.push([end, item.labelY]);
    line(points, "#4983c7", 1.5);
    text(item.percent, end + side * 7, item.labelY - 1, 25, align);
    if (art) {
      const x = side > 0 ? 0 : 220;
      const baseline = 330 + item.index * 40;
      paintArtwork(x, baseline - 25, 180, 35,
        end + side * 7 - (side > 0 ? 10 : 170), item.labelY + 22 - 25);
    } else {
      text(item.name, end + side * 7, item.labelY + 22, 19, align, 400, "#243c58");
    }
  }
}

// The approved artwork has native 1080 and 2048 versions. Its transparent
// middle holds complete region captions; the chart and percentages stay live.
function paintArtwork(x, y, w, h, dx = x, dy = y) {
  const scale = canvas.width / 1080;
  const sx = Math.round(x * scale), sy = Math.round(y * scale);
  const width = Math.round((x + w) * scale) - sx;
  const height = Math.round((y + h) * scale) - sy;
  const px = Math.round(dx * scale) / scale, py = Math.round(dy * scale) / scale;
  ctx.drawImage(art, sx, sy, width, height, px, py, width / scale, height / scale);
}

function draw(values, total, english) {
  const scale = canvas.width / 1080;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, "#d6ebfe");
  bg.addColorStop(.42, "#f3f9ff");
  bg.addColorStop(1, "#b9defe");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);
  if (art) {
    paintArtwork(0, 0, 1080, 265);
    paintArtwork(0, 850, 1080, 230);
  } else {
    text(english ? "PARTICIPANTS BY REGIONS" : "参会者分布", 540, 224, 48, "center");
  }
  ctx.save();
  ctx.translate(0, chartOffsetY);
  const items = [];
  let angle = -35 * Math.PI / 180;
  chartOrder.forEach(i => {
    const value = values[i];
    if (!value) return;
    const sweep = value / total * 2 * Math.PI;
    const middle = angle - sweep / 2;
    ctx.beginPath();
    ctx.arc(540, 582, 226, angle, angle - sweep, true);
    ctx.arc(540, 582, 128, angle - sweep, angle);
    ctx.closePath();
    ctx.fillStyle = regions[i][3];
    ctx.fill();
    // A proportional divider keeps even the smallest slice visible.
    if (sweep < 2 * Math.PI) {
      ctx.lineWidth = Math.min(3, sweep * 38);
      ctx.strokeStyle = "#edf6ff";
      ctx.stroke();
    }
    items.push({ index: i, x: 540 + 226 * Math.cos(middle), y: 582 + 226 * Math.sin(middle),
      side: Math.cos(middle) < 0 ? -1 : 1, name: fields[i].name.textContent, percent: fields[i].share.textContent });
    angle -= sweep;
  });
  labels(items, -1);
  labels(items, 1);
  ctx.restore();

}

function refresh() {
  const english = get("language").value === "en";
  const values = fields.map(field => field.input.valueAsNumber);
  const total = values.reduce((sum, value) => sum + value, 0);
  const valid = values.every(value => Number.isSafeInteger(value) && value >= 0) && Number.isSafeInteger(total) && total > 0;
  fields.forEach((field, i) => {
    field.name.textContent = regions[i][english ? 1 : 0];
    field.input.setAttribute("aria-label", field.name.textContent + " 人数");
    field.share.textContent = valid ? (values[i] / total * 100).toFixed(2) + "%" : "—";
  });
  get("validation").textContent = valid ? "" : "请输入有效的非负整数，至少一个地区的人数须大于零。";
  get("download").disabled = !ready || !valid;
  draw(valid ? values : [], total, english);
}

get("settings").addEventListener("input", refresh);
get("settings").addEventListener("reset", () => requestAnimationFrame(refresh));
get("settings").addEventListener("submit", event => event.preventDefault());
get("download").addEventListener("click", () => {
  const size = canvas.width;
  const name = "GLA-16-Attendee-Distribution-" + get("language").value + "-" + size + ".png";
  canvas.toBlob(blob => {
    if (!blob) {
      get("export-status").textContent = "导出失败，请重试。";
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    get("export-status").textContent = `已生成 ${size} × ${size} px PNG。`;
  }, "image/png");
});

export async function prepare(signal) {
  ready = false;
  art = null;
  const size = Number(get("size").value);
  if (canvas.width !== size) canvas.width = canvas.height = size;
  refresh();
  const lang = get("language").value;
  const [image] = await Promise.all([
    loadImage(new URL(`artwork/${lang}-${size}.webp?v=south-america`, import.meta.url), signal),
    loadFont("harmony-latin-bold.ttf", "PosterNumbers", 700, signal),
  ]);
  signal.throwIfAborted();
  art = image;
  ready = true;
  refresh();
}
