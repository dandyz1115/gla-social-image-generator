// zxing-wasm 3.1.9 reader. All code, WASM and image processing stay on this origin.
import { prepareZXingModule, purgeZXingModule, readBarcodes } from "./vendor/zxing-wasm/reader/index.js";
const decoderOptions = { overrides: { locateFile: name => new URL("./vendor/zxing-wasm/reader/" + name, import.meta.url).href } };

export async function locateQr(image) {
  const sample = document.createElement("canvas");
  const ratio = Math.min(1, 1600 / Math.max(image.width, image.height));
  sample.width = Math.max(1, Math.round(image.width * ratio));
  sample.height = Math.max(1, Math.round(image.height * ratio));
  const ctx = sample.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, sample.width, sample.height);
  ctx.drawImage(image, 0, 0, sample.width, sample.height);
  prepareZXingModule(decoderOptions);
  const results = await readBarcodes(ctx.getImageData(0, 0, sample.width, sample.height),
    { formats: ["QRCode"], maxNumberOfSymbols: 2, tryHarder: true }).catch(error => {
    purgeZXingModule();
    throw error;
  });
  if (results.length > 1) return { message: "检测到多个二维码。已保留整图，可手动调整或上传单码图片。" };
  if (!results.length) return {};
  const { topLeft, topRight, bottomRight, bottomLeft } = results[0].position;
  const points = [topLeft, topRight, bottomRight, bottomLeft];
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const width = right - left, height = bottom - top;
  // Keep angled or distorted photos intact instead of cutting across corner modules.
  if (Math.min(width, height) < 21 || Math.abs(width - height) > 0.04 * Math.max(width, height) ||
      points.some(p => Math.min(p.x-left, right-p.x) > width*.025 || Math.min(p.y-top,bottom-p.y) > height*.025)) return {};
  const sx = image.width / sample.width, sy = image.height / sample.height;
  return { bounds: [left*sx, top*sy, width*sx, height*sy], message: "已识别单个二维码，并对齐标准码区。" };
}
