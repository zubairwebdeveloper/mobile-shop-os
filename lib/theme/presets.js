// Shop ka brand color: sirf ye fixed presets (arbitrary CSS kabhi nahi, taake injection/contrast ka masla na ho).
// Har preset mein light/dark primary + readable foreground (white on light >= 4.5:1).
export const THEMES = {
  blue: { label: "Blue", swatch: "#2563eb" },
  emerald: { label: "Emerald", swatch: "#047857", light: ["#047857", "#ffffff"], dark: ["#34d399", "#052e22"] },
  violet: { label: "Violet", swatch: "#6d28d9", light: ["#6d28d9", "#ffffff"], dark: ["#a78bfa", "#1e1043"] },
  rose: { label: "Rose", swatch: "#be123c", light: ["#be123c", "#ffffff"], dark: ["#fb7185", "#4c0519"] },
  orange: { label: "Orange", swatch: "#c2410c", light: ["#c2410c", "#ffffff"], dark: ["#fb923c", "#431407"] },
  slate: { label: "Slate", swatch: "#334155", light: ["#334155", "#ffffff"], dark: ["#94a3b8", "#0f172a"] },
};
export const THEME_IDS = Object.keys(THEMES);
export const normalizeTheme = (id) => (THEME_IDS.includes(id) ? id : "blue");

// <style> ka text (preset hex hi, user input nahi). blue = default, kuch override nahi.
export function themeCss(id) {
  const t = THEMES[normalizeTheme(id)];
  if (!t.light) return "";
  const v = ([c, f]) => `--primary:${c};--primary-foreground:${f};--ring:${c};`;
  return `:root{${v(t.light)}}.dark{${v(t.dark)}}`;
}
