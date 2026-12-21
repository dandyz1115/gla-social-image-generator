const panel = document.querySelector("#card-template");
const form = panel.querySelector("form");
const canvas = panel.querySelector("canvas");
canvas.width = 2048;
const faceHeight = 1138;
canvas.height = faceHeight;
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const download = panel.querySelector(".primary");
const downloadPdf = panel.querySelector("#card-print-pdf");
const printStatus = panel.querySelector("#card-print-status");
const language = panel.querySelector("#card-lang");
const side = panel.querySelector("#card-side");
const assets = new Map();
const uploads = {};
const pending = new Map();
let faces;
let exportingPdf = false;
const photoEnabled = { zh: false, en: false };

function syncDownloadButtons() {
  download.disabled = !faces || pending.size > 0;
  downloadPdf.disabled = download.disabled || exportingPdf;
}

const fields = [
  ["name", "姓名", 64], ["title", "职位", 100], ["region", "地区 / 办公室", 80],
  ["phone", "手机", 50], ["office", "办公室电话", 50], ["email", "邮箱", 120],
  ["address", "英文地址", 180],
];
const englishOnly = new Set(["region", "office", "address"]);
const qrFields = [["whatsapp", "WhatsApp"], ["wechat", "WeChat"]];
// Master PDF path bounds in the 620-unit front-face coordinate system.
const qrInk = 620 / 9;
const qrMargin = 6.72;
const qrOuter = qrInk + 2 * qrMargin;
panel.style.setProperty("--qr-inset", (100 * qrMargin / qrOuter) + "%");
const standardQr = { whatsapp: [424.67, 149.68], wechat: [512.65, 149.42] };
const photoZhQr = { whatsapp: [428.21, 158.96], wechat: [512.63, 158.45] };
const qrAdjustments = [["Scale", "码区缩放", 70, 100, 100], ["X", "水平位置", -100, 100, 0], ["Y", "垂直位置", -100, 100, 0]];

function guideFrames() {
  return '<span class="qr-frame"><span></span></span>';
}
const sheet = document.createElement("div");
sheet.className = "card-sheet";
canvas.replaceWith(sheet);
sheet.append(canvas);
const guides = new Map(qrFields.map(([key]) => {
  sheet.insertAdjacentHTML("beforeend", guideFrames());
  const guide = sheet.lastElementChild;
  guide.hidden = true;
  guide.setAttribute("aria-hidden", "true");
  return [key, guide];
}));
form.innerHTML = `<div class="manager-fields">
  ${fields.map(([id, label, limit]) => `<label class="title-field" ${englishOnly.has(id) ? "data-en" : ""}>${label}<input name="${id}" maxlength="${limit}"></label>`).join("")}
  <label class="card-photo-toggle"><input type="checkbox" name="showPhoto">显示头像</label>
  <label class="title-field" data-photo>头像<input type="file" name="portrait" accept="image/png,image/jpeg,image/webp"></label>
  ${[["zoom","头像缩放",100,300,100],["x","水平裁切",0,100,50],["y","垂直裁切",0,100,50]].map(([id,label,min,max,value]) => `<label class="title-field" data-photo>${label}<input name="${id}" type="range" min="${min}" max="${max}" value="${value}"></label>`).join("")}
  ${qrFields.map(([id, label]) => `<fieldset class="card-qr-field"><legend>${label}</legend>
    <label class="card-photo-toggle"><input type="checkbox" name="${id}Visible" checked>显示 ${label} 码</label>
    <label>二维码图片<input type="file" name="${id}" accept="image/png,image/jpeg,image/webp"></label>
    <details class="qr-adjust" data-key="${id}"><summary>调整 ${label} 码区</summary>
      <div class="qr-inspect" aria-hidden="true"><canvas width="300" height="300"></canvas>${guideFrames()}</div>
      <p>蓝色实线为 10 × 10 mm 码区，橙色虚线为静区。调整缩放后可平移。</p>
      ${qrAdjustments.map(([suffix, title, min, max, initial]) => `<label>${title}<input type="range" name="${id}${suffix}" min="${min}" max="${max}" value="${initial}"></label>`).join("")}
      <button type="button" class="quiet" data-fit="${id}">重新自动对齐</button>
      <p role="status" data-alignment></p>
    </details>
    <label>码下文字<input name="${id}Label" maxlength="64" value="${label}"></label>
  </fieldset>`).join("")}
</div><p>请上传仅含单个二维码的方形图片，并保留完整白边。</p><p role="status" class="upload-status"></p>`;
const standardAddress = ["1819, 18th Floor, Hongchang Plaza,", "Shennan Dong Road No. 2001, Shenzhen, China"];
form.elements.address.defaultValue = standardAddress.join(" ");
form.elements.office.defaultValue = "+86-755-2512 7661";
form.onsubmit = event => event.preventDefault();
const value = key => form.elements[key].value.trim();

function formatMobile(input) {
  const compact = input.replace(/[\s()（）-]/g, "");
  const match = /^(?:\+86|0086)?(1[3-9]\d)(\d{4})(\d{4})$/.exec(compact);
  return match ? `+86 ${match[1]} ${match[2]} ${match[3]}` : input;
}

form.elements.phone.addEventListener("blur", event => {
  event.target.value = formatMobile(event.target.value);
});

// Use installed fonts for editable text. Static master artwork retains its original lettering.
const cardFont = '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';

function line(ctx, text, x, y, width, size, bold = false, align = "left", color = "#353338") {
  ctx.font = `${bold ? 700 : 400} ${size}px ${cardFont}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) ctx.font = `${bold ? 700 : 400} ${size * width / measured}px ${cardFont}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

function portrait(ctx, centerX, centerY) {
  const img = uploads.portrait;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#edf0f3";
  ctx.fillRect(centerX-34, centerY-34, 68, 68);
  if (img) {
    const crop = Math.min(img.width, img.height) * 100 / Number(value("zoom"));
    const left = (img.width - crop) * Number(value("x")) / 100;
    const top = (img.height - crop) * Number(value("y")) / 100;
    ctx.drawImage(img, left, top, crop, crop, centerX-34, centerY-34, 68, 68);
  }
  ctx.strokeStyle = "#d6d6d6";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

async function fitUploadedQr(image) {
  let timer;
  let result = {};
  try {
    result = await Promise.race([
      import("./qr-locate.js?v=retry").then(module => module.locateQr(image)),
      new Promise(resolve => { timer = setTimeout(() => resolve({}), 8000); }),
    ]);
  } catch {
    // A local decoder load failure still leaves the original available.
  } finally {
    clearTimeout(timer);
  }
  image.bounds = result.bounds || [0, 0, image.width, image.height];
  image.detected = Boolean(result.bounds);
  image.fitMessage = result.message || "未能可靠定位单个正方形二维码。已保留整图，可手动调整或更换图片。";
}

const qrPositions = new Map();
function positionKey(key) {
  return [key, language.value, photoEnabled[language.value]].join("/");
}

function drawQr(target, key, left, top) {
  const image = uploads[key];
  if (!image) return;
  const [sx, sy, width, height] = image.bounds;
  const scale = qrInk / Math.max(width, height) * Number(value(key + "Scale")) / 100;
  const dx = (qrInk - width * scale) / 2 * (1 + Number(value(key + "X")) / 100);
  const dy = (qrInk - height * scale) / 2 * (1 + Number(value(key + "Y")) / 100);
  target.save();
  target.beginPath();
  target.rect(left, top, qrInk, qrInk);
  target.clip();
  target.imageSmoothingEnabled = false;
  target.drawImage(image, sx, sy, width, height, left + dx, top + dy, width * scale, height * scale);
  target.restore();
}

function syncQrEditor(key, x, y, visible) {
  const details = form.querySelector(`.qr-adjust[data-key="${key}"]`);
  details.hidden = !visible;
  const guide = guides.get(key);
  guide.hidden = !visible || !details.open || side.value === "back" || !faces;
  const factor = canvas.width / 620;
  guide.style.left = (x - qrMargin) / 620 * 100 + "%";
  guide.style.top = (y - qrMargin) * factor / canvas.height * 100 + "%";
  guide.style.width = qrOuter / 620 * 100 + "%";
  form.elements[key + "Scale"].max = uploads[key] && !uploads[key].detected ? 400 : 100;
  for (const [suffix, , , , initial] of qrAdjustments) {
    form.elements[key + suffix].value = qrPositions.get(positionKey(key))?.[suffix] ?? initial;
  }
  details.querySelector("[data-alignment]").textContent = uploads[key]?.fitMessage || "";
  if (!details.open || !visible) return;
  const mini = details.querySelector("canvas");
  const target = mini.getContext("2d");
  target.setTransform(mini.width / qrOuter, 0, 0, mini.height / qrOuter, 0, 0);
  target.fillStyle = "white";
  target.fillRect(0, 0, qrOuter, qrOuter);
  drawQr(target, key, qrMargin, qrMargin);
  for (const suffix of ["X", "Y"]) {
    form.elements[key + suffix].disabled = !uploads[key] || Number(value(key + "Scale")) === 100;
  }
}

for (const [key] of qrFields) {
  for (const [suffix] of qrAdjustments) {
    form.elements[key + suffix].oninput = event => {
      const id = positionKey(key);
      const settings = qrPositions.get(id) || {};
      settings[suffix] = event.target.value;
      qrPositions.set(id, settings);
    };
  }
}
for (const details of form.querySelectorAll(".qr-adjust")) details.addEventListener("toggle", render);
for (const button of form.querySelectorAll("[data-fit]")) button.onclick = async () => {
  const key = button.dataset.fit;
  const id = positionKey(key);
  const image = uploads[key];
  if (image && !image.detected) await fitUploadedQr(image);
  if (image === uploads[key]) qrPositions.delete(id);
  render();
};

function render() {
  if (!faces) return;
  const height = faceHeight * faces.length;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(1,0,0,1,0,0);
  faces.forEach((image, index) => {
    ctx.drawImage(image, 0, index * faceHeight, canvas.width, faceHeight);
  });
  const qrLayout = language.value === "zh" && photoEnabled.zh ? photoZhQr : standardQr;
  for (const [key] of qrFields) {
    syncQrEditor(key, ...qrLayout[key], form.elements[key + "Visible"].checked);
  }
  if (side.value !== "back") drawFront(ctx, qrLayout);
}

function drawFront(ctx, qrLayout) {
  ctx.save();
  ctx.scale(ctx.canvas.width / 620, ctx.canvas.width / 620);
  const en = language.value === "en";
  const photo = photoEnabled[language.value];
  const limit = photo ? 281 : 372;
  const name = value("name") || (en ? "Your Name" : "姓名");
  const title = value("title") || (en ? "Job Title" : "职位");
  const w = line(ctx, name, 582, en ? 84 : 103, limit, 29, true, "right", "#2156ab");
  const titleWidth = line(ctx, title, 582, en ? 114 : 130, limit, en ? 15 : 17, en, "right");
  const regionWidth = en ? line(ctx, value("region"), 582, 130, limit, 13, false, "right") : 0;
  if (photo) portrait(ctx, 582 - Math.max(w,titleWidth,regionWidth) - 55, en ? 85 : 106);
  line(ctx, formatMobile(form.elements.phone.value), 78, 182, 330, 17);
  if (en) line(ctx, value("office"), 78, 208, 330, 17);
  line(ctx, value("email"), 78, 235, 330, 17);
  if (en) {
    const address = value("address");
    ctx.font = `400 17px ${cardFont}`;
    let split = address === form.elements.address.defaultValue ? standardAddress[0].length : address.length;
    while (split > 1 && ctx.measureText(address.slice(0,split)).width > 504) split--;
    if (split < address.length && address.lastIndexOf(" ",split) > 0) split = address.lastIndexOf(" ",split);
    line(ctx, address.slice(0,split), 78, 288, 504, 17);
    line(ctx, address.slice(split).trim(), 78, 307, 504, 17);
  }
  for (const [key] of qrFields) {
    if (!form.elements[key + "Visible"].checked) continue;
    const [x, y] = qrLayout[key];
    drawQr(ctx, key, x, y);
    line(ctx, value(key + "Label"), x + qrInk / 2, y + 84, 79, 9, false, "center");
  }
  ctx.restore();
}

function syncPhotoControls() {
  const enabled = photoEnabled[language.value];
  form.elements.showPhoto.checked = enabled;
  for (const control of form.querySelectorAll("[data-photo]")) control.hidden = !enabled;
}

form.addEventListener("input", event => {
  if (event.target === form.elements.showPhoto) {
    photoEnabled[language.value] = event.target.checked;
    syncPhotoControls();
  }
  render();
});
form.addEventListener("change", async event => {
  const input = event.target;
  if (input.type !== "file") return;
  const key = input.name;
  const file = input.files[0];
  const ticket = Symbol();
  pending.set(key,ticket);
  syncDownloadButtons();
  const status = form.querySelector(".upload-status");
  status.textContent = "";
  delete uploads[key];
  const url = file && URL.createObjectURL(file);
  try {
    if (file) {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (key !== "portrait") await fitUploadedQr(img);
      if (pending.get(key) === ticket) {
        uploads[key] = img;
        if (key !== "portrait") {
          for (const id of qrPositions.keys()) {
            if (id.startsWith(key + "/")) qrPositions.delete(id);
          }
          form.querySelector(`.qr-adjust[data-key="${key}"]`).open = true;
        }
      }
    }
  } catch {
    if (pending.get(key) === ticket) status.textContent = "图片读取失败，请重新选择 PNG、JPEG 或 WebP。";
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (pending.get(key) === ticket) pending.delete(key);
    syncDownloadButtons();
    render();
  }
});

download.onclick = () => {
  const link = document.createElement("a");
  link.download = `GLA-${language.value}-${side.value}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
};

downloadPdf.onclick = async () => {
  const selectedLanguage = language.value;
  exportingPdf = true;
  syncDownloadButtons();
  printStatus.textContent = "正在生成打印 PDF…";
  try {
    const [{ createPrintPdf }, front, back] = await Promise.all([
      import("./print-pdf.js"),
      loadFace(selectedLanguage + "-front"),
      loadFace(selectedLanguage + "-back"),
    ]);
    if (language.value !== selectedLanguage || pending.size > 0) {
      printStatus.textContent = "名片资料正在更新，请重新下载。";
      return;
    }
    const qrLayout = selectedLanguage === "zh" && photoEnabled.zh ? photoZhQr : standardQr;
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = canvas.width;
    faceCanvas.height = faceHeight;
    const faceContext = faceCanvas.getContext("2d", { willReadFrequently: true });
    faceContext.drawImage(front, 0, 0, faceCanvas.width, faceHeight);
    drawFront(faceContext, qrLayout);
    const frontPng = faceCanvas.toDataURL("image/png");
    faceContext.drawImage(back, 0, 0, faceCanvas.width, faceHeight);
    const pdf = await createPrintPdf(frontPng, faceCanvas.toDataURL("image/png"));
    const url = URL.createObjectURL(pdf);
    const link = document.createElement("a");
    link.download = `GLA-${selectedLanguage}-print.pdf`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    printStatus.textContent = "";
  } catch {
    printStatus.textContent = "打印 PDF 生成失败，请重新下载。";
  } finally {
    exportingPdf = false;
    syncDownloadButtons();
  }
};

async function loadFace(key) {
  if (!assets.has(key)) {
    const image = new Image();
    image.src = new URL(key + ".png", import.meta.url);
    const loading = image.decode().then(() => image).catch(error => {
      assets.delete(key);
      throw error;
    });
    assets.set(key, loading);
  }
  return assets.get(key);
}

export async function prepare(signal) {
  faces = null;
  syncDownloadButtons();
  for (const guide of guides.values()) guide.hidden = true;
  for (const element of form.querySelectorAll("[data-en]")) element.hidden = language.value !== "en";
  syncPhotoControls();
  const sides = side.value === "stacked" ? ["front", "back"] : [side.value];
  const images = await Promise.all(sides.map(face => loadFace(language.value + "-" + face)));
  signal.throwIfAborted();
  faces = images;
  render();
  syncDownloadButtons();
}
