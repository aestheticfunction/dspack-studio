// Serve one built artifact directory on loopback: node rv-serve.mjs <directory> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
const root = resolve(process.argv[2]);
const port = Number(process.argv[3]);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2", ".png": "image/png" };
createServer(async (req, res) => {
  let rel = normalize(decodeURIComponent((req.url ?? "/").split("?")[0])).replace(/^([/\\])+/, "");
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  let file = join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (!(await stat(file).then((s) => s.isFile(), () => false))) file = (await stat(file + ".html").then((s) => s.isFile(), () => false)) ? file + ".html" : join(root, "index.html");
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  res.end(await readFile(file));
}).listen(port, "127.0.0.1", () => console.log(`${root} at http://127.0.0.1:${port}`));
