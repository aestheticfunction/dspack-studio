// Static server for a build copy kept in the scratchpad (same behaviour as e2e/serve-composer.mjs, root from ROOT).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const root = process.env.ROOT; const port = Number(process.env.PORT);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2" };
createServer(async (req, res) => {
  try {
    let path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0])).replace(/^([/\\])+/, "");
    if (path === "" || path.endsWith("/")) path += "index.html";
    let file;
    try { file = await readFile(join(root, path)); } catch { file = await readFile(join(root, `${path}.html`)).catch(() => readFile(join(root, "index.html"))); }
    res.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" }); res.end(file);
  } catch { res.writeHead(404).end("not found"); }
}).listen(port, "127.0.0.1", () => console.log("serving", root, port));
