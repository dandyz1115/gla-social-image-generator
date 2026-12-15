// From a browser on the locally served homepage, import this file and call
// renderArtwork(language, size). Save the returned canvas as lossless WebP.
import { regions } from "../../attendee-distribution/regions.js";
export async function renderArtwork(language, size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const blue = "#004ea2";
  function asset(src) {
    const image = new Image();
    image.src = new URL(src, new URL("attendee-distribution/", document.baseURI)).href;
    return image;
  }

  const logo = asset("../business-pdfs/previews/shenzhen-logo.svg");
  const code = asset("register-" + language + ".png");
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

  function draw(english) {
    const scale = canvas.width / 1080;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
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


  await Promise.all([logo.decode(), code.decode(), document.fonts.load("700 24px Harmony"), document.fonts.load("400 24px Harmony")]);
  draw(language === "en");
  // The transparent middle stores complete region captions in both alignments.
  for (const [i, region] of regions.entries()) {
    const name = region[language === "en" ? 1 : 0];
    const baseline = 330 + 40 * i;
    text(name, 10, baseline, 19, "left", 400, "#243c58");
    text(name, 390, baseline, 19, "right", 400, "#243c58");
  }
  return canvas;
}
