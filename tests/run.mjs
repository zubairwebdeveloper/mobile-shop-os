// `node tests/run.mjs` (ya `npm test`): unit + integration tests chalata hai. Glob ki zaroorat nahi (Node 20 par bhi chalta hai).
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const files = ["unit", "integration"].flatMap((d) =>
  readdirSync(path.join(root, d)).filter((f) => f.endsWith(".test.mjs")).map((f) => path.join(root, d, f)),
);
const res = spawnSync(process.execPath, ["--import", path.join(root, "register.mjs"), "--test", ...files], { stdio: "inherit" });
process.exit(res.status ?? 1);
