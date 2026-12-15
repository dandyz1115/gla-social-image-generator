// Cache decoded resources only after a successful load. Aborted or failed
// requests can be retried without evicting assets used by the other template.
const images = new Map();
const fonts = new Map();

async function response(url, signal) {
  const result = await fetch(url, { signal });
  if (!result.ok) throw new Error("HTTP " + result.status);
  return result;
}

export async function loadImage(url, signal) {
  const key = url.href;
  if (!images.has(key)) {
    const blob = await (await response(url, signal)).blob();
    const objectURL = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = objectURL;
      await image.decode();
      signal.throwIfAborted();
      images.set(key, image);
    } finally {
      URL.revokeObjectURL(objectURL);
    }
  }
  return images.get(key);
}

export async function loadFont(file, family, weight, signal) {
  if (fonts.has(file)) return;
  const bytes = await (await response(new URL("./assets/" + file, import.meta.url), signal)).arrayBuffer();
  const face = await new FontFace(family, bytes, { weight: String(weight) }).load();
  signal.throwIfAborted();
  document.fonts.add(face);
  fonts.set(file, face);
}
