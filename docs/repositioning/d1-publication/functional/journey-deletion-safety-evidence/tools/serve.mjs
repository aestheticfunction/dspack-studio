// Serve a built artifact on loopback, as e2e/serve-composer.mjs does, from any directory: node serve.mjs <dir> <port>
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const [root, port] = [process.argv[2], Number(process.argv[3])];
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2" };
createServer(async (req, res) => {
  let path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0])).replace(/^([/\\])+/, "");
  if (path === "" || path.endsWith("/")) path += "index.html";
  const file = await readFile(join(root, path)).catch(() => readFile(join(root, "index.html")));
  res.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
  res.end(file);
}).listen(port, "127.0.0.1", () => console.log(`${root} on http://127.0.0.1:${port}`));
