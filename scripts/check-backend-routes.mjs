// Read-only comparison for the attribute routes used by SketchTale controllers.
// Checks verbs and path shapes only. No requests, role checks or DTO validation.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.argv.slice(2).find(arg => arg !== "--inventory") || fileURLToPath(new URL("../../SEP490Backend/sketch-tale-backend", import.meta.url));
const dir = join(root, "sketch_tale.API", "Controllers");
const normalize = route => route.toLowerCase().replace(/\{[^}]+\}|:[^/]+/g, "*").replace(/\/$/, "");
const server = new Set();
for (const file of readdirSync(dir, { recursive: true }).filter(name => name.endsWith("Controller.cs"))) {
  const code = readFileSync(join(dir, file), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const base = (code.match(/\[Route\("([^"]+)/)?.[1] || "")
    .replace(/^api/i, "").replace("[controller]", file.replace("Controller.cs", ""));
  for (const [, method, path = ""] of code.matchAll(/\[Http(Get|Put|Post|Delete|Patch)(?:\("([^"]*)"\))?\]/g)) {
    const route = path.startsWith("/") ? path.replace(/^\/api/, "") : base + "/" + path;
    server.add(normalize(method + " " + route));
  }
}
const source = readFileSync(new URL("../src/lib/api/backendRoutes.js", import.meta.url), "utf8");
const client = Array.from(source.matchAll(/^\s*"((?:GET|PUT|POST|DELETE|PATCH) [^"]+)"/gm), match => match[1]);
if (!client.length || !server.size) throw new Error("Không đọc được danh sách route.");
const missing = client.filter(route => !server.has(normalize(route)));
console.log("FE", client.length, "BE", server.size, "Unmatched", missing.length);
if (missing.length) {
  console.error(missing.join("\n"));
  process.exitCode = 1;
}

if (process.argv.includes("--inventory")) {
  const allowed = new Set(client.map(normalize));
  console.log("BE ngoài allowlist FE (mẫu chuẩn hóa)");
  console.log([...server].filter(route => !allowed.has(route)).sort().join("\n"));
}
