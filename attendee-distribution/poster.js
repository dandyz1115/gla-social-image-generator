import { groupMetric } from "../metric-format.js";
import { metrics } from "./metrics.js";
import { loadImage, loadFont } from "../poster-assets.js";
import { regions } from "./regions.js?v=north-america";

const get = id => document.getElementById("attendee-" + id);
const canvas = get("poster");
const ctx = canvas.getContext("2d");
const chartOffsetY = -32;
const blue = "#004ea2";
// Largest remainders keep the published two-decimal shares at exactly 100%.
const countTotal = regions.reduce((sum, region) => sum + region[2], 0);
const units = regions.map(region => Math.floor(region[2] * 10000 / countTotal));
const remainderOrder = regions.map((region, i) => ({ i, remainder: region[2] * 10000 % countTotal }))
  .sort((a, b) => b.remainder - a.remainder);
for (const { i } of remainderOrder.slice(0, 10000 - units.reduce((a, b) => a + b, 0))) units[i]++;

let language = get("language").value;
const names = { zh: regions.map(r => r[0]), en: regions.map(r => r[1]) };
const fields = regions.map((region, i) => {
  const row = document.createElement("div");
  row.className = "region";
  const dot = document.createElement("span");
  dot.className = "swatch";
  dot.style.backgroundColor = region[3];
  const name = document.createElement("input");
  Object.assign(name, { type: "text", required: true, maxLength: 40, value: names[language][i] });
  name.style.cssText = "flex:1;width:0;min-height:30px";
  name.setAttribute("aria-label", "地区名称 " + (i + 1));
  const controls = document.createElement("span");
  controls.className = "percent";
  const input = document.createElement("input");
  Object.assign(input, { type: "number", min: "0", max: "100", step: "0.01", required: true, defaultValue: (units[i] / 100).toFixed(2) });
  controls.append(input, "%");
  row.append(dot, name, controls);
  get("regions").append(row);
  return { name, input };
});

const metricNames = { zh: metrics.map(m => m[1]), en: metrics.map(m => m[2]) };
const metricFields = metrics.map(([value], i) => {
  const row = document.createElement("div");
  row.className = "metric";
  const name = document.createElement("input");
  Object.assign(name, { type: "text", required: true, maxLength: 40, value: metricNames[language][i] });
  name.setAttribute("aria-label", "指标名称 " + (i + 1));
  const figure = document.createElement("input");
  Object.assign(figure, { type: "text", required: true, maxLength: 24, defaultValue: value });
  figure.addEventListener("blur", () => { figure.value = groupMetric(figure.value); });
  figure.setAttribute("aria-label", "指标值 " + (i + 1));
  row.append(name, figure);
  get("metrics").append(row);
  return { name, figure };
});

// Preserve the approved lettering until a field changes. Repaint only that
// field's portion of the original cell, retaining its lines and padding.
function drawMetricEdits(background, scale) {
  let left = 58;
  const offset = -Math.round(18 * scale) / scale;
  metricFields.forEach(({ name, figure }, i) => {
    const [value, zh, en, width] = metrics[i];
    function update(value, original, top, height, baseline, fontSize) {
      if (value === original) return;
      ctx.fillStyle = background;
      ctx.fillRect(left + 2, top + offset, width - 4, height);
      ctx.textAlign = "center";
      ctx.fillStyle = blue;
      ctx.font = '700 ' + fontSize + 'px PosterNumbers, "HarmonyOS Sans SC", system-ui, sans-serif';
      ctx.fillText(value, left + width / 2, baseline + offset, width - 12);
    }
    update(groupMetric(figure.value.trim()), value, 918, 40, 952, 31);
    update(name.value.trim(), language === "en" ? en : zh, 958, 36, 979, 19);
    left += width;
  });
}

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
    if (art && item.name === regions[item.index][language === "en" ? 1 : 0]) {
      const x = side > 0 ? 0 : 220;
      const baseline = 330 + item.index * 40;
      paintArtwork(x, baseline - 25, 180, 35,
        end + side * 7 - (side > 0 ? 10 : 170), item.labelY + 22 - 25);
    } else {
      ctx.font = '400 19px "HarmonyOS Sans SC", system-ui, sans-serif';
      ctx.fillStyle = "#243c58";
      ctx.textAlign = align;
      ctx.fillText(item.name, end + side * 7, item.labelY + 22, 197);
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
    drawMetricEdits(bg, scale);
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
      side: Math.cos(middle) < 0 ? -1 : 1, name: fields[i].name.value.trim(), percent: (value / 100).toFixed(2) + "%" });
    angle -= sweep;
  });
  labels(items, -1);
  labels(items, 1);
  ctx.restore();

}

function refresh() {
  const english = get("language").value === "en";
  const numeric = fields.every(field => field.input.validity.valid);
  const values = fields.map(field => Math.round(field.input.valueAsNumber * 100));
  const total = values.reduce((sum, value) => sum + value, 0);
  const named = fields.every(field => field.name.value.trim());
  fields.forEach((field, i) => {
    names[language][i] = field.name.value;
    field.input.setAttribute("aria-label", (field.name.value || "地区 " + (i + 1)) + "占比");
  });
  metricFields.forEach((field, i) => { metricNames[language][i] = field.name.value; });
  const metricsValid = metricFields.every(field => field.name.value.trim() && field.figure.value.trim());
  get("total").value = numeric ? (total / 100).toFixed(2) + "%" : "—";
  get("validation").textContent = !numeric ? "占比须为 0–100，最多两位小数。" :
    total !== 10000 ? "请将占比合计调整至 100.00% 后下载。" : !named ? "请填写全部地区名称。" :
    !metricsValid ? "请填写全部底部指标名称和数值。" : "";
  get("download").disabled = !ready || !numeric || total !== 10000 || !named || !metricsValid;
  draw(numeric && total > 0 ? values : [], total, english);
}

get("settings").addEventListener("input", refresh);
get("settings").addEventListener("reset", () => {
  names.zh = regions.map(r => r[0]);
  names.en = regions.map(r => r[1]);
  metricNames.zh = metrics.map(m => m[1]);
  metricNames.en = metrics.map(m => m[2]);
  requestAnimationFrame(() => {
    fields.forEach((field, i) => { field.name.value = names[language][i]; });
    metricFields.forEach((field, i) => { field.name.value = metricNames[language][i]; });
    refresh();
  });
});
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
  language = get("language").value;
  fields.forEach((field, i) => { field.name.value = names[language][i]; });
  metricFields.forEach((field, i) => { field.name.value = metricNames[language][i]; });
  ready = false;
  art = null;
  const size = Number(get("size").value);
  if (canvas.width !== size) canvas.width = canvas.height = size;
  refresh();
  const lang = get("language").value;
  const [image] = await Promise.all([
    loadImage(new URL(`artwork/${lang}-${size}.webp?v=north-america`, import.meta.url), signal),
    loadFont("harmony-latin-bold.ttf", "PosterNumbers", 700, signal),
  ]);
  signal.throwIfAborted();
  art = image;
  ready = true;
  refresh();
}
