// Review's own static server: node serve.mjs <root> <port>. Serves a built artifact as files; anything under /api/ is 404.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const [root, port] = process.argv.slice(2);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2", ".png": "image/png" };
createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (p.includes("..")) { res.writeHead(400).end(); return; }
  if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join(root, p)); res.writeHead(200, { "content-type": MIME[extname(p)] ?? "application/octet-stream", "cache-control": "no-store" }).end(b); }
  catch { res.writeHead(404).end("not found"); }
}).listen(Number(port), "127.0.0.1", () => console.log(`serving ${root} on ${port}`));
