import { PDFDocument, PrintScaling } from "./vendor/pdf-lib/pdf-lib-1.17.1.esm.min.js";

// The original front and back PDFs both have a 90 × 50 mm trim size.
const pointsPerMillimeter = 72 / 25.4;
const width = 90 * pointsPerMillimeter;
const height = 50 * pointsPerMillimeter;

export async function createPrintPdf(frontPng, backPng) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("GLA Business Card");
  pdf.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);

  for (const png of [frontPng, backPng]) {
    const image = await pdf.embedPng(png);
    const page = pdf.addPage([width, height]);
    page.setTrimBox(0, 0, width, height);
    page.drawImage(image, { x: 0, y: 0, width, height });
  }

  return new Blob([await pdf.save()], { type: "application/pdf" });
}
