// Shop ka brand color: sirf ye fixed presets (arbitrary CSS kabhi nahi, taake injection/contrast ka masla na ho).
// Har preset mein light/dark primary + readable foreground (white on light >= 4.5:1).
// "noir" poora dark premium palette hai (black + gold): surfaces bhi badalti hain, isliye `surface` hai.
export const THEMES = {
  noir: {
    label: "Noir & Gold",
    swatch: "#d4af37",
    surface: {
      background: "#09090b", foreground: "#f8fafc", card: "#111216", "card-foreground": "#f8fafc",
      popover: "#111216", "popover-foreground": "#f8fafc", primary: "#d4af37", "primary-foreground": "#09090b",
      secondary: "#19191d", "secondary-foreground": "#f8fafc", muted: "#19191d", "muted-foreground": "#a1a1aa",
      accent: "#f5d76e", "accent-foreground": "#09090b", destructive: "#f87171", border: "#26262b", input: "#2f2f35",
      ring: "#d4af37", "brand-dark": "#050506",
    },
  },
  blue: { label: "Blue", swatch: "#2563eb", light: ["#2563eb", "#ffffff"], dark: ["#3b82f6", "#ffffff"] },
  emerald: { label: "Emerald", swatch: "#047857", light: ["#047857", "#ffffff"], dark: ["#34d399", "#052e22"] },
  violet: { label: "Violet", swatch: "#6d28d9", light: ["#6d28d9", "#ffffff"], dark: ["#a78bfa", "#1e1043"] },
  rose: { label: "Rose", swatch: "#be123c", light: ["#be123c", "#ffffff"], dark: ["#fb7185", "#4c0519"] },
  orange: { label: "Orange", swatch: "#c2410c", light: ["#c2410c", "#ffffff"], dark: ["#fb923c", "#431407"] },
  slate: { label: "Slate", swatch: "#334155", light: ["#334155", "#ffffff"], dark: ["#94a3b8", "#0f172a"] },
};
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = "noir";
export const normalizeTheme = (id) => (THEME_IDS.includes(id) ? id : DEFAULT_THEME);

// <style> ka text (preset hex hi, user input nahi).
export function themeCss(id) {
  const t = THEMES[normalizeTheme(id)];
  if (t.surface) {
    const vars = Object.entries(t.surface).map(([k, v]) => `--${k}:${v};`).join("");
    return `html:root,html.dark{${vars}color-scheme:dark;}`;
  }
  const v = ([c, f]) => `--primary:${c};--primary-foreground:${f};--ring:${c};`;
  return `:root{${v(t.light)}}.dark{${v(t.dark)}}`;
}
