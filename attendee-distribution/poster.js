"use strict";

const regions = [
  ["中东", "Middle East", 185, "#004ea2"],
  ["东亚", "East Asia", 157, "#195fb0"],
  ["东南亚", "Southeast Asia", 155, "#2a70c0"],
  ["南亚", "South Asia", 144, "#3c80cd"],
  ["欧洲", "Europe", 128, "#5192dc"],
  ["非洲", "Africa", 61, "#6aa5e9"],
  ["北美", "North America", 43, "#81b4ef"],
  ["美洲", "Americas", 23, "#9bc5f4"],
  ["大洋洲", "Oceania", 16, "#b1d1f7"],
  ["中亚", "Central Asia", 2, "#c4def9"],
];

const get = id => document.getElementById("attendee-" + id);
const canvas = get("poster");
const ctx = canvas.getContext("2d");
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

function asset(src) {
  const image = new Image();
  image.src = new URL(src, import.meta.url).href;
  return image;
}

const logo = asset("../business-pdfs/previews/shenzhen-logo.svg");
const codes = { zh: asset("register-zh.png"), en: asset("register-en.png") };
let ready = false;

function text(value, x, y, size, align = "left", weight = 700, color = blue) {
  ctx.font = weight + " " + size + "px Harmony, sans-serif";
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
    text(item.name, end + side * 7, item.labelY + 22, 19, align, 400, "#243c58");
  }
}

function drawConferenceHeader(english) {
  ctx.textAlign = "left";
  const lines = english ? ["THE 16TH GLA GLOBAL", "LOGISTICS CONFERENCE"] : ["第十六届 GLA 全球物流企业大会"];
  const fontSize = english ? 29 : 27;
  ctx.font = "700 " + fontSize + "px Harmony, sans-serif";
  const widths = lines.map(value => ctx.measureText(value).width);
  const nameWidth = Math.ceil(Math.max(...widths));
  const height = english ? 90 : 58;
  const scale = .84;
  // Align the visible numeral glyphs, independently of the font's line box.
  ctx.font = "700 100px Harmony, sans-serif";
  const sample = ctx.measureText("16");
  const digitSize = (english ? height : 55) * 100 / (sample.actualBoundingBoxAscent + sample.actualBoundingBoxDescent);
  ctx.font = "700 " + digitSize + "px Harmony, sans-serif";
  const digits = ctx.measureText("16");
  const baseline = (height + digits.actualBoundingBoxAscent - digits.actualBoundingBoxDescent) / 2;
  const suffixX = Math.ceil(digits.actualBoundingBoxRight) + 3;
  const dividerX = suffixX + (english ? 38 : 34);
  const nameX = dividerX + (english ? 14 : 9);
  ctx.save();
  ctx.translate(1020 - (nameX + nameWidth) * scale, 98 - height * scale / 2);
  ctx.scale(scale, scale);
  text("16", 0, baseline, digitSize);
  ctx.font = "700 28px Harmony, sans-serif";
  text("th", suffixX, baseline - digits.actualBoundingBoxAscent + ctx.measureText("th").actualBoundingBoxAscent, 28);
  line([[dividerX, 0], [dividerX, height]], blue, 2);
  lines.forEach((value, i) => {
    ctx.font = "700 " + fontSize + "px Harmony, sans-serif";
    text(value, nameX, i * 30 + ctx.measureText(value).actualBoundingBoxAscent, fontSize);
  });
  ctx.fillStyle = blue;
  ctx.fillRect(nameX, height - 26, nameWidth, 26);
  if (english) {
    text("6–9 MAY 2027     SHENZHEN · CHINA", nameX + nameWidth / 2, height - 6, 18, "center", 700, "white");
  } else {
    const dateLine = "2027年5月6–9日   中国 · 深圳";
    ctx.font = "700 18px Harmony, sans-serif";
    const glyphs = Array.from(dateLine);
    const widths = glyphs.map(char => ctx.measureText(char).width);
    const inset = 10;
    const spacing = (nameWidth - 2 * inset - widths.reduce((a, b) => a + b, 0)) / (glyphs.length - 1);
    let x = nameX + inset;
    glyphs.forEach((char, i) => {
      text(char, x, height - 6, 18, "left", 700, "white");
      x += widths[i] + spacing;
    });
  }
  ctx.restore();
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
  ctx.drawImage(logo, 58, 56, 330, 330 * 43.84 / 173.28);
  drawConferenceHeader(english);
  ctx.save();
  ctx.translate(0, -22);
  const title = english ? "PARTICIPANTS BY REGIONS" : "参会者分布";
  text(title, 540, 246, 48, "center");
  const halfWidth = ctx.measureText(title).width / 2;
  for (const side of [-1, 1]) {
    line([[540 + side * (halfWidth + 20), 230], [540 + side * (halfWidth + 100), 230]], blue, 3);
  }

  const items = [];
  let angle = -15 * Math.PI / 180;
  values.forEach((value, i) => {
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
    items.push({ x: 540 + 226 * Math.cos(middle), y: 582 + 226 * Math.sin(middle),
      side: Math.cos(middle) < 0 ? -1 : 1, name: fields[i].name.textContent, percent: fields[i].share.textContent });
    angle -= sweep;
  });
  labels(items, -1);
  labels(items, 1);
  ctx.restore();

  ctx.save();
  ctx.translate(0, -Math.round(18 * scale) / scale);
  drawConferenceMetrics(english);
  const venue = english ? "Hall 2, Shenzhen Convention and Exhibition Center" : "深圳会展中心（福田）2号馆";
  const address = english ? "Fuhua Third Road, Futian District, Shenzhen, China" : "中国深圳市福田区福华三路";
  text(venue, 58, 1026, 20);
  const addressBaseline = 1051;
  text(address, 58, addressBaseline, 18, "left", 400);
  drawRegistration(english, addressBaseline + ctx.measureText(address).actualBoundingBoxDescent);
  ctx.restore();
}

function drawConferenceMetrics(english) {
  const metrics = [
    ["150,000+", "一对一洽谈", "1-on-1 Meetings", 180],
    ["15,000+ m²", "场地规模", "Event Space", 190],
    ["3,000+", "企业家代表", "Participants", 150],
    ["350+", "专业国际展台", "Booths", 142],
    ["130+", "国家", "Countries", 112],
  ];
  let left = 58;
  ctx.strokeStyle = "#649ace";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(left, 916, 774, 80);
  metrics.forEach(([value, zh, en, width], i) => {
    if (i) line([[left, 926], [left, 986]], "#649ace", 1.5);
    const center = left + width / 2;
    text(value, center, 952, 31, "center");
    text(english ? en : zh, center, 979, 19, "center");
    left += width;
  });
}

function drawRegistration(english, bottom) {
  const code = codes[english ? "en" : "zh"];
  const scale = canvas.width / 1080;
  // The source includes the four-module quiet zone. Snap every module to
  // whole output pixels so the code stays crisp at both export resolutions.
  const modules = code.naturalWidth / 4;
  const size = modules * Math.round(3 * scale) / scale;
  const left = Math.round((952 - size / 2) * scale) / scale;
  const top = Math.round((bottom - size - 16) * scale) / scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, top, size, size + 16, 7);
  ctx.clip();
  ctx.fillStyle = "white";
  ctx.fillRect(left, top, size, size + 16);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(code, left, top, size, size);
  const caption = english ? "REGISTER" : "立即报名";
  ctx.font = "700 16px Harmony, sans-serif";
  const ink = ctx.measureText(caption);
  const lastModuleEdge = top + size - 4 * size / modules;
  const cardBottom = top + size + 16;
  const baseline = (lastModuleEdge + cardBottom + ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2;
  text(caption, left + size / 2, baseline, 16, "center", 700, "#172638");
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
  if (ready) draw(valid ? values : [], total, english);
}

get("settings").addEventListener("input", refresh);
get("settings").addEventListener("reset", () => requestAnimationFrame(refresh));
get("settings").addEventListener("submit", event => event.preventDefault());
get("language").addEventListener("change", refresh);
get("size").addEventListener("change", () => {
  canvas.width = canvas.height = Number(get("size").value);
  if (ready) get("export-status").textContent = "";
  refresh();
});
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

refresh();
Promise.all([logo.decode(), codes.zh.decode(), codes.en.decode(), document.fonts.load("700 24px Harmony"), document.fonts.load("400 24px Harmony")])
  .then(() => { ready = true; get("export-status").textContent = ""; refresh(); })
  .catch(() => { get("export-status").textContent = "海报素材加载失败，请刷新重试。"; });
