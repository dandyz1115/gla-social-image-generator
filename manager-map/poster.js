import { loadImage } from "../poster-assets.js";
import { records } from "./records.js";
import { render } from "./render.js";

const panel = document.getElementById("manager-template");
const form = document.getElementById("manager-settings");
const download = document.getElementById("manager-download");
const status = panel.querySelector('[role="status"]');
const canvas = document.getElementById("manager-poster");
const ctx = canvas.getContext("2d");
const entries = records.map(record => ({ ...record }));
const assetFiles = { logo: "../assets/gla-blue.svg", world: "./world.webp" };
for (const { photo } of records) assetFiles[photo] = "./" + photo + ".webp";
let assets;
const pending = new Map();

function paint() {
  if (assets) render(ctx, entries, assets);
}
function updateDownload() {
  download.disabled = !assets || pending.size > 0;
}
export async function prepare(signal) {
  if (!assets) {
    const images = await Promise.all(Object.entries(assetFiles).map(async ([key, file]) =>
      [key, await loadImage(new URL(file, import.meta.url), signal)]));
    signal.throwIfAborted();
    assets = Object.fromEntries(images);
  }
  paint();
  updateDownload();
}

async function replaceAvatar(entry, file, message) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  pending.set(entry, url);
  updateDownload();
  message.textContent = "正在读取头像…";
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (pending.get(entry) !== url) return;
    entry.avatar = image;
    message.textContent = "";
    paint();
  } catch {
    if (pending.get(entry) === url) message.textContent = "无法读取这张图片，请重新选择。";
  } finally {
    URL.revokeObjectURL(url);
    if (pending.get(entry) === url) pending.delete(entry);
    updateDownload();
  }
}

function addLabel(container, title, input) {
  const label = document.createElement("label");
  label.append(title, input);
  container.append(label);
  return label;
}
const summaries = [];
function refreshSummary(index) {
  const { region, name } = entries[index];
  summaries[index].textContent = [region, name].filter(Boolean).join(" · ") || "区域联系人";
}
function buildEditor() {
  entries.forEach((entry, index) => {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summaries.push(summary);
    refreshSummary(index);
    const fields = document.createElement("div");
    fields.className = "manager-fields";
    for (const [key, title] of Object.entries({ region:"区域（中英）", name:"姓名", email:"业务邮箱", phone:"WhatsApp", countries:"国家及地区（中英）" })) {
      const input = document.createElement(key === "countries" ? "textarea" : "input");
      input.defaultValue = entry[key];
      input.value = entry[key];
      const label = addLabel(fields, title, input);
      if (key === "countries") {
        input.rows = 6;
        label.className = "country-field";
      }
      input.addEventListener("input", () => {
        entry[key] = input.value;
        refreshSummary(index);
        paint();
      });
    }
    const file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*";
    const label = addLabel(fields, "替换头像", file);
    const message = document.createElement("span");
    message.setAttribute("role", "status");
    label.append(message);
    file.addEventListener("change", () => replaceAvatar(entry, file.files[0], message));
    details.append(summary, fields);
    document.getElementById("manager-fields").append(details);
  });
}
const editor = document.getElementById("manager-editor");
function openEditor() {
  if (editor.open && !summaries.length) buildEditor();
}
editor.addEventListener("toggle", openEditor);
openEditor();
form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("reset", () => {
  pending.clear();
  entries.forEach((entry,i) => {
    Object.assign(entry, records[i], { avatar:null });
    refreshSummary(i);
  });
  form.querySelectorAll('[role="status"]').forEach(el => { el.textContent = ""; });
  updateDownload();
  paint();
});

download.addEventListener("click", () => {
  canvas.toBlob(blob => {
    if (!blob) {
      status.textContent = "导出失败，请重新下载。";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "GLA区域客户经理地图-2048x1152.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, "image/png");
});
