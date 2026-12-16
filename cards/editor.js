const panel = document.querySelector("#card-template");
const form = panel.querySelector("form");
const canvas = panel.querySelector("canvas");
canvas.width = 2048;
const faceHeight = 1138;
canvas.height = faceHeight;
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const download = panel.querySelector(".primary");
const language = panel.querySelector("#card-lang");
const side = panel.querySelector("#card-side");
const assets = new Map();
const uploads = {};
const pending = new Map();
let faces;
const photoEnabled = { zh: false, en: false };

const fields = [
  ["name", "姓名", 64], ["title", "职位", 100], ["region", "地区 / 办公室", 80],
  ["phone", "手机", 50], ["office", "办公室电话", 50], ["email", "邮箱", 120],
  ["address", "英文地址", 180],
];
const englishOnly = new Set(["region", "office", "address"]);
const qrFields = [["whatsapp", "WhatsApp", 425], ["wechat", "WeChat", 513]];
form.innerHTML = `<div class="manager-fields">
  ${fields.map(([id, label, limit]) => `<label class="title-field" ${englishOnly.has(id) ? "data-en" : ""}>${label}<input name="${id}" maxlength="${limit}"></label>`).join("")}
  <label class="card-photo-toggle"><input type="checkbox" name="showPhoto">显示头像</label>
  <label class="title-field" data-photo>头像<input type="file" name="portrait" accept="image/png,image/jpeg,image/webp"></label>
  ${[["zoom","头像缩放",100,300,100],["x","水平裁切",0,100,50],["y","垂直裁切",0,100,50]].map(([id,label,min,max,value]) => `<label class="title-field" data-photo>${label}<input name="${id}" type="range" min="${min}" max="${max}" value="${value}"></label>`).join("")}
  ${qrFields.map(([id, label]) => `<fieldset class="card-qr-field"><legend>${label}</legend>
    <label class="card-photo-toggle"><input type="checkbox" name="${id}Visible" checked>显示 ${label} 码</label>
    <label>二维码图片<input type="file" name="${id}" accept="image/png,image/jpeg,image/webp"></label>
    <label>码下文字<input name="${id}Label" maxlength="64" value="${label}"></label>
  </fieldset>`).join("")}
</div><p>请上传仅含单个二维码的方形图片，并保留完整白边。</p><p role="status"></p>`;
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

function line(text, x, y, width, size, bold = false, align = "left", color = "#353338") {
  ctx.font = `${bold ? 700 : 400} ${size}px ${cardFont}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) ctx.font = `${bold ? 700 : 400} ${size * width / measured}px ${cardFont}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

function portrait(centerX, centerY) {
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

// Locate the code's ink so source padding does not change its printed size.
function qrBounds(image) {
  const sample = document.createElement("canvas");
  const scale = Math.min(1, 640 / Math.max(image.width, image.height));
  sample.width = Math.max(1, Math.round(image.width * scale));
  sample.height = Math.max(1, Math.round(image.height * scale));
  const probe = sample.getContext("2d");
  probe.fillStyle = "white";
  probe.fillRect(0, 0, sample.width, sample.height);
  probe.drawImage(image, 0, 0, sample.width, sample.height);
  const { data } = probe.getImageData(0, 0, sample.width, sample.height);
  let left = sample.width, right = -1, top = sample.height, bottom = -1;
  for (let y = 0; y < sample.height; y++) {
    for (let x = 0; x < sample.width; x++) {
      const i = (y * sample.width + x) * 4;
      if (Math.min(data[i], data[i + 1], data[i + 2]) > 200) continue;
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
    }
  }
  if (right < left) throw new Error("Empty QR image");
  const sx = image.width / sample.width, sy = image.height / sample.height;
  return [left * sx, top * sy, (right - left + 1) * sx, (bottom - top + 1) * sy];
}

function render() {
  if (!faces) return;
  const height = faceHeight * faces.length;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(1,0,0,1,0,0);
  faces.forEach((image, index) => {
    ctx.drawImage(image, 0, index * faceHeight, canvas.width, faceHeight);
  });
  if (side.value === "back") return;
  ctx.scale(canvas.width/620, canvas.width/620);
  const en = language.value === "en";
  const photo = photoEnabled[language.value];
  const limit = photo ? 281 : 372;
  const name = value("name") || (en ? "Your Name" : "姓名");
  const title = value("title") || (en ? "Job Title" : "职位");
  const w = line(name, 582, en ? 84 : 103, limit, 29, true, "right", "#2156ab");
  const titleWidth = line(title, 582, en ? 114 : 130, limit, en ? 15 : 17, en, "right");
  const regionWidth = en ? line(value("region"), 582, 130, limit, 13, false, "right") : 0;
  if (photo) portrait(582 - Math.max(w,titleWidth,regionWidth) - 55, en ? 85 : 106);
  line(formatMobile(form.elements.phone.value), 78, 182, 330, 17);
  if (en) line(value("office"), 78, 208, 330, 17);
  line(value("email"), 78, 235, 330, 17);
  if (en) {
    const address = value("address");
    ctx.font = `400 17px ${cardFont}`;
    let split = address === form.elements.address.defaultValue ? standardAddress[0].length : address.length;
    while (split > 1 && ctx.measureText(address.slice(0,split)).width > 504) split--;
    if (split < address.length && address.lastIndexOf(" ",split) > 0) split = address.lastIndexOf(" ",split);
    line(address.slice(0,split), 78, 288, 504, 17);
    line(address.slice(split).trim(), 78, 307, 504, 17);
  }
  const top = !en && photo ? 158 : 149;
  for (const [key, , x] of qrFields) {
    if (!form.elements[key + "Visible"].checked) continue;
    const img = uploads[key];
    if (img) {
      const [, , width, height] = img.bounds;
      const scale = Math.min(69 / width, 69 / height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, ...img.bounds, x + 34.5 - width * scale / 2,
        top + 34.5 - height * scale / 2, width * scale, height * scale);
      ctx.imageSmoothingEnabled = true;
    }
    line(value(key + "Label"), x + 34.5, top + 84, 79, 9, false, "center");
  }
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
  download.disabled = true;
  const status = form.querySelector('[role="status"]');
  status.textContent = "";
  delete uploads[key];
  const url = file && URL.createObjectURL(file);
  try {
    if (file) {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (key !== "portrait") img.bounds = qrBounds(img);
      if (pending.get(key) === ticket) uploads[key] = img;
    }
  } catch {
    if (pending.get(key) === ticket) status.textContent = "图片读取失败，请重新选择 PNG、JPEG 或 WebP。";
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (pending.get(key) === ticket) pending.delete(key);
    download.disabled = !faces || pending.size > 0;
    render();
  }
});

download.onclick = () => {
  const link = document.createElement("a");
  link.download = `GLA-${language.value}-${side.value}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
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
  for (const element of form.querySelectorAll("[data-en]")) element.hidden = language.value !== "en";
  syncPhotoControls();
  const sides = side.value === "stacked" ? ["front", "back"] : [side.value];
  const images = await Promise.all(sides.map(face => loadFace(language.value + "-" + face)));
  signal.throwIfAborted();
  faces = images;
  render();
  download.disabled = pending.size > 0;
}
