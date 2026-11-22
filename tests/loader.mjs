import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const STUB = (f) => pathToFileURL(path.join(ROOT, "tests", "stubs", f)).href;

// Server-only / framework modules ko test stubs se badalta hai (Next runtime ke bagair tests chalane ke liye).
const MAP = {
  "server-only": STUB("empty.js"),
  react: STUB("react.js"),
  "next/headers": STUB("headers.js"),
  "next/navigation": STUB("nav.js"),
  "next/server": STUB("server.js"),
  "firebase-admin/app": STUB("firebase-admin-app.js"),
  "firebase-admin/auth": STUB("firebase-admin-app.js"),
  "firebase-admin/firestore": STUB("firebase-admin-firestore.js"),
  "firebase-admin/storage": STUB("firebase-admin-storage.js"),
};

const isFile = (p) => existsSync(p) && statSync(p).isFile();
function resolveAlias(rel) {
  const base = path.join(SRC, rel);
  for (const c of [base, `${base}.js`, `${base}.jsx`, path.join(base, "index.js")]) if (isFile(c)) return c;
  return null;
}

export async function resolve(specifier, context, next) {
  if (MAP[specifier]) return { url: MAP[specifier], shortCircuit: true };
  if (specifier.startsWith("@/")) {
    const file = resolveAlias(specifier.slice(2));
    if (!file) throw new Error(`Test loader: cannot resolve ${specifier}`);
    return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  // Relative imports bina extension (Next style) bhi chalte hain.
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const abs = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    for (const c of [abs, `${abs}.js`, `${abs}.jsx`, path.join(abs, "index.js")]) {
      if (isFile(c)) return { url: pathToFileURL(c).href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}

// package.json mein "type": "module" na ho tab bhi src/*.js aur tests/*.js ko ESM maana jaye.
export async function load(url, context, next) {
  if (url.startsWith("file:") && (url.includes("/src/") || url.includes("/tests/")) && url.endsWith(".js")) {
    return { format: "module", source: readFileSync(fileURLToPath(url), "utf8"), shortCircuit: true };
  }
  return next(url, context);
}
