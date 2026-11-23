// Product card ke liye chhoti spec line ("8 GB RAM / 256 GB"): specs object mein RAM aur storage dhoondta hai.
// Specs ki keys shop-owner likhta hai, isliye naam par regex se match karte hain; na milay to khali string.
export function specLine(product) {
  const specs = product?.specs;
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) return "";
  const find = (re) => {
    const key = Object.keys(specs).find((k) => re.test(k));
    const v = key ? String(specs[key] ?? "").trim() : "";
    return v && v.length <= 24 ? v : "";
  };
  const ram = find(/^(ram|memory)\b/i);
  const rom = find(/^(storage|rom|internal)/i);
  return [ram && (/ram|gb/i.test(ram) ? ram : `${ram} RAM`), rom].filter(Boolean).join(" / ");
}
