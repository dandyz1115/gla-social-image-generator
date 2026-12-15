import { groupMetric } from "./metric-format.js";
import { loadFont, loadImage } from "./poster-assets.js";

const regions = [
  ["Africa", 7.09, "#03295f"],
  ["Europe", 18.03, "#073678"],
  ["South America", 5.52, "#004ea2"],
  ["Middle East", 22.61, "#1b60ac"],
  ["North America", 4.73, "#2e72bd"],
  ["South Asia", 16.94, "#4887cd"],
  ["Southeast Asia", 11.41, "#6ca3e1"],
  ["Central Asia", 0.44, "#89b7ed"],
  ["East Asia", 11.78, "#aecff6"],
  ["Oceania", 1.45, "#c5e0fb"],
];
const metrics = [
  ["Countries", "170+", 172],
  ["Global Members", "7,500+", 226],
  ["International Ports", "706+", 247],
  ["Successful Conferences", "15", 334],
];

const editions = {
  en: {
    title: "GLA MEMBERS DISTRIBUTION",
    regionNames: regions.map(([name]) => name),
    metricNames: metrics.map(([name]) => name),
    metricWidths: metrics.map(([, , width]) => width),
    filePrefix: "GLA-Members-Distribution-",
  },
  zh: {
    title: "GLA会员分布",
    regionNames: ["非洲", "欧洲", "南美", "中东", "北美", "南亚", "东南亚", "中亚", "东亚", "大洋洲"],
    metricNames: ["覆盖国家数量", "全球会员数量", "国际港口覆盖", "成功举办大会"],
    metricWidths: [245, 245, 245, 244],
    filePrefix: "GLA-会员分布-",
  },
};

const byId = (id) => document.getElementById(id);
const form = byId("settings");
const preview = byId("poster");
const download = byId("download");
const exportStatus = byId("export-status");
const headline = byId("headline");
const language = byId("language");
let edition = language.value;
const titles = Object.fromEntries(Object.entries(editions).map(([key, item]) => [key, item.title]));
const placeholder = byId("member-placeholder");
let artwork;
const blue = "#004ea2";
const paper = "#ebf5ff";
const fontFamily = "MemberPoster, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";
let ready = false;
let exporting = false;
let frame;

const labelDrafts = {};
function labelInput(name, description) {
  const input = document.createElement("input");
  Object.assign(input, { type: "text", required: true, maxLength: 40, defaultValue: name });
  input.setAttribute("aria-label", description);
  return input;
}

const regionFields = regions.map(([, value, color], index) => {
  const name = editions[edition].regionNames[index];
  const label = document.createElement("div");
  label.className = "region";
  const swatch = document.createElement("span");
  swatch.className = "swatch";
  swatch.style.backgroundColor = color;
  swatch.setAttribute("aria-hidden", "true");
  const percent = document.createElement("span");
  percent.className = "percent";
  const input = document.createElement("input");
  Object.assign(input, { type: "number", min: "0", max: "100", step: ".01", required: true, defaultValue: value.toFixed(2) });
  input.setAttribute("aria-label", name + " 占比（%）");
  percent.append(input, "%");
  const caption = labelInput(name, "地区名称 " + (index + 1));
  caption.style.cssText = "flex:1;width:0;min-height:30px";
  label.append(swatch, caption, percent);
  byId("regions").append(label);
  return { input, caption };
});

const metricFields = metrics.map(([, value], index) => {
  const name = editions[edition].metricNames[index];
  const label = document.createElement("div");
  label.className = "metric";
  const input = document.createElement("input");
  Object.assign(input, { type: "text", maxLength: 14, defaultValue: value });
  input.addEventListener("blur", () => { input.value = groupMetric(input.value); });
  const caption = labelInput(name, "指标名称 " + (index + 1));
  input.setAttribute("aria-label", "指标值 " + (index + 1));
  label.append(caption, input);
  byId("metrics").append(label);
  return { input, caption };
});

function readSettings() {
  const regionInputs = regionFields.map(({ input }) => input);
  const metricInputs = metricFields.map(({ input }) => input);
  const values = regionInputs.map((input) => input.validity.valid ? input.valueAsNumber : 0);
  const sum = values.reduce((total, value) => total + Math.round(value * 100), 0);
  const title = headline.value.trim();
  const figures = metricInputs.map((input) => input.value.trim());
  let error = "";
  if (regionInputs.some((input) => !input.validity.valid)) {
    error = "每个地区请输入 0–100 之间的数值，最多两位小数。";
  } else if (sum !== 10000) {
    error = "请将地区占比合计调整为 100.00% 后下载。";
  } else if ([...regionFields, ...metricFields].some(field => !field.caption.value.trim())) {
    error = "请填写全部地区名称和指标名称。";
  } else if (!title || figures.some((value) => !value)) {
    error = "请填写海报标题和全部底部指标。";
  }
  return { edition, values, sum, title, figures, error };
}

function formatMetric(value, conferenceInChinese) {
  const grouped = groupMetric(value);
  return conferenceInChinese && /^[\d,]+[+＋]?$/.test(grouped) ? grouped + "届" : grouped;
}

function drawPoster(canvas, data) {
  const ctx = canvas.getContext("2d");
  const scale = canvas.width / 1080;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1080);

  function text(value, x, y, size, color, { weight = 400, align = "left", width = 1000 } = {}) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    const font = (pixels) => weight + " " + pixels + "px " + fontFamily;
    ctx.font = font(size);
    const measured = ctx.measureText(value).width;
    if (measured > width) ctx.font = font(size * width / measured);
    ctx.fillText(value, x, y);
    return ctx.measureText(value).width;
  }

  function line(points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const localized = editions[data.edition];
  const chinese = data.edition === "zh";
  // Keep unchanged sections pixel-identical to the approved native-size artwork.
  function original(left, top, right, bottom) {
    const [x, y, r, b] = [left, top, right, bottom].map(value => Math.round(value * scale));
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(artwork, x, y, r - x, b - y, x, y, r - x, b - y);
    ctx.restore();
  }
  original(0, 0, 1080, 173);

  const titleWidth = text(data.title, 540, 261, 50, blue, { weight: 700, align: "center", width: 744 });
  const titleEdge = titleWidth / 2 + 22;
  const ruleLength = Math.min(88, 468 - titleEdge);
  line([[540 - titleEdge - ruleLength, 244], [540 - titleEdge, 244]], blue, 2.5);
  line([[540 + titleEdge, 244], [540 + titleEdge + ruleLength, 244]], blue, 2.5);

  if (data.title === localized.title) original(0, 173, 1080, 295);

  const cx = 540;
  const cy = 599;
  const outer = 231;
  const inner = 134;
  const point = (angle, radius) => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  const labels = [];
  let start = -Math.PI / 2;

  data.values.forEach((value, index) => {
    if (value === 0) return;
    const name = regionFields[index].caption.value.trim();
    const color = regions[index][2];
    const span = value / (data.sum / 100) * 2 * Math.PI;
    const end = start + span;
    const mid = (start + end) / 2;
    const corner = Math.min(7, span * inner * .17);
    const gap = Math.min(1.5, span * inner * .08);
    const outerPad = (corner + gap) / (outer - corner);
    const innerPad = (corner + gap) / (inner + corner);
    ctx.beginPath();
    ctx.arc(cx, cy, outer - corner, start + outerPad, end - outerPad);
    ctx.arc(cx, cy, inner + corner, end - innerPad, start + innerPad, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineJoin = "round";
    ctx.lineWidth = corner * 2;
    ctx.fill();
    ctx.stroke();
    labels.push({
      name, value, side: Math.cos(mid) >= 0 ? 1 : -1,
      anchor: point(mid, outer + 3),
      elbow: point(mid, outer + 32),
    });
    start = end;
  });

  for (const side of [-1, 1]) {
    const column = labels.filter((label) => label.side === side).sort((a, b) => a.elbow[1] - b.elbow[1]);
    let y = 327;
    for (const label of column) {
      label.y = Math.max(y, label.elbow[1]);
      y = label.y + 54;
    }
    y = 858;
    for (const label of [...column].reverse()) {
      label.y = Math.min(y, label.y);
      y = label.y - 54;
    }
    for (const { name, value, anchor, elbow, y: labelY } of column) {
      const align = side < 0 ? "right" : "left";
      ctx.font = "700 20px " + fontFamily;
      const labelWidth = Math.min(193, Math.max(ctx.measureText(name).width, 90));
      const edge = side < 0 ? 39 + labelWidth : 1041 - labelWidth;
      const textX = side < 0 ? Math.max(edge, elbow[0] - 94) : Math.min(edge, elbow[0] + 94);
      const endX = textX - side * 6;
      const bendX = side < 0 ? Math.max(endX, elbow[0]) : Math.min(endX, elbow[0]);
      line([anchor, [bendX, labelY], [endX, labelY]], "#498cda", 1.8);
      text(value.toFixed(2) + "%", textX, labelY - 3, 27, blue, { weight: 700, align });
      text(name, textX, labelY + 24, 20, "#28364a", { weight: 700, align, width: 193 });
    }
  }

  if (regions.every(([, value], i) => data.values[i] === value &&
      regionFields[i].caption.value.trim() === localized.regionNames[i])) {
    original(0, 295, 1080, 925);
  }

  ctx.strokeStyle = blue;
  ctx.lineWidth = 1;
  ctx.strokeRect(50.5, 944.5, 979, 85);
  let left = 50;
  localized.metricWidths.forEach((width, index) => {
    const label = metricFields[index].caption.value.trim();
    const figure = formatMetric(data.figures[index], chinese && index === 3 && label === localized.metricNames[index]);
    if (index > 0) line([[left, 954], [left, 1020]], blue, 1);
    const center = left + width / 2;
    text(figure, center, 980, 28, blue, { weight: 700, align: "center", width: width - 24 });
    text(label, center, 1013, 25, blue, { align: "center", width: width - 24 });
    if (label === localized.metricNames[index] && data.figures[index] === metrics[index][1]) {
      original(left, 944, left + width, 1030);
    }
    left += width;
  });
}

function refresh() {
  const data = readSettings();
  byId("total").value = (data.sum / 100).toFixed(2) + "%";
  byId("validation").textContent = data.error;
  download.disabled = !ready || exporting || Boolean(data.error);
  if (!ready) return;
  const isDefault = data.title === editions[edition].title &&
    [...regionFields, ...metricFields].every(({ caption, input }) =>
      caption.value === caption.defaultValue && input.value === input.defaultValue);
  if (isDefault) {
    const ctx = preview.getContext("2d");
    ctx.resetTransform();
    ctx.drawImage(artwork, 0, 0);
  } else {
    drawPoster(preview, data);
  }
  placeholder.hidden = true;
}

function queueRefresh() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(refresh);
}

language.addEventListener("change", () => {
  labelDrafts[edition] = [...regionFields, ...metricFields].map(field => field.caption.value);
  titles[edition] = headline.value;
  edition = language.value;
  const localized = editions[edition];
  headline.defaultValue = localized.title;
  headline.value = titles[edition];
  regionFields.forEach(({ caption, input }, index) => {
    const name = localized.regionNames[index];
    caption.defaultValue = name;
    caption.value = labelDrafts[edition]?.[index] ?? name;
    input.setAttribute("aria-label", name + " 占比（%）");
  });
  metricFields.forEach(({ caption }, index) => {
    caption.defaultValue = localized.metricNames[index];
    caption.value = labelDrafts[edition]?.[regionFields.length + index] ?? caption.defaultValue;
  });
  if (ready && !exporting) exportStatus.textContent = "";
  queueRefresh();
});

form.addEventListener("input", () => {
  if (ready && !exporting) exportStatus.textContent = "";
  queueRefresh();
});
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("reset", () => {
  for (const [key, item] of Object.entries(editions)) {
    titles[key] = item.title;
    delete labelDrafts[key];
  }
  if (ready && !exporting) exportStatus.textContent = "";
  queueRefresh();
});

download.addEventListener("click", async () => {
  const data = readSettings();
  if (!ready || exporting || data.error) return;
  exporting = true;
  download.disabled = true;
  exportStatus.textContent = "正在生成 PNG…";

  try {
    const size = Number(byId("size").value);
    refresh();
    const canvas = preview;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = editions[data.edition].filePrefix + size + "px.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    exportStatus.textContent = "已生成 " + size + " × " + size + " px PNG。";
  } catch {
    exportStatus.textContent = "导出失败，请重试。";
  } finally {
    exporting = false;
    refresh();
  }
});

export async function prepare(signal) {
  ready = false;
  refresh();
  const size = Number(byId("size").value);
  const url = new URL(`./assets/member/${edition}-${size}.webp`, import.meta.url);
  const [image] = await Promise.all([
    loadImage(url, signal),
    loadFont("member/edit-regular.woff", "MemberPoster", 400, signal),
    loadFont("member/edit-bold.woff", "MemberPoster", 700, signal),
  ]);
  signal.throwIfAborted();
  artwork = image;
  if (preview.width !== size) preview.width = preview.height = size;
  ready = true;
  refresh();
}
