import { PDFDocument, PrintScaling } from "./vendor/pdf-lib/pdf-lib-1.17.1.esm.min.js";

// The original front and back PDFs both have a 90 × 50 mm trim size.
const pointsPerMillimeter = 72 / 25.4;
const width = 90 * pointsPerMillimeter;
const height = 50 * pointsPerMillimeter;
const bleed = 2 * pointsPerMillimeter;
const pageWidth = width + 2 * bleed;
const pageHeight = height + 2 * bleed;

function extendEdges(face) {
  const padX = Math.ceil(face.width * bleed / width);
  const padY = Math.ceil(face.height * bleed / height);
  const canvas = document.createElement("canvas");
  canvas.width = face.width + 2 * padX;
  canvas.height = face.height + 2 * padY;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;

  // Repeat the edge pixels into the bleed while keeping the card pixels intact.
  const cols = [[0, 1, 0, padX], [0, face.width, padX, face.width], [face.width - 1, 1, padX + face.width, padX]];
  const rows = [[0, 1, 0, padY], [0, face.height, padY, face.height], [face.height - 1, 1, padY + face.height, padY]];
  for (const [sy, sh, dy, dh] of rows) {
    for (const [sx, sw, dx, dw] of cols) {
      context.drawImage(face, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }
  return canvas;
}

export async function createPrintPdf(front, back) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("GLA Business Card");
  pdf.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);

  for (const face of [front, back]) {
    const canvas = extendEdges(face);
    const image = await pdf.embedPng(canvas.toDataURL("image/png"));
    const page = pdf.addPage([pageWidth, pageHeight]);
    page.setTrimBox(bleed, bleed, width, height);
    page.setBleedBox(0, 0, pageWidth, pageHeight);

    // Center the padded image at the original scale. The page clips rounding beyond the bleed.
    const imageWidth = width * canvas.width / face.width;
    const imageHeight = height * canvas.height / face.height;
    page.drawImage(image, {
      x: (pageWidth - imageWidth) / 2,
      y: (pageHeight - imageHeight) / 2,
      width: imageWidth,
      height: imageHeight,
    });
  }

  return new Blob([await pdf.save()], { type: "application/pdf" });
}
