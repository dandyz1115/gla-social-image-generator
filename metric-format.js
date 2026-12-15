// Group the numeric portion only, retaining decimals, qualifiers and units.
export function groupMetric(value) {
  const match = /^([+-]?)(\d{1,3}(?:[,，]\d{3})+|\d+)(\.\d+)?(\s*[+＋]?\s*(?:[\p{L}%％²³㎡][\p{L}\d%％²³㎡ /·-]*)?)$/u.exec(value.trim());
  if (!match) return value;
  const digits = match[2].replace(/[,，]/g, "");
  return match[1] + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (match[3] || "") + match[4];
}
