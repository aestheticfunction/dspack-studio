import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** A stand-in for the local-only artifact: a page, a script, and a file beside (not inside) the served directory. */
export function fixtureProduct(): { dir: string; outside: string } {
  const root = mkdtempSync(join(tmpdir(), "composer-runner-test-"));
  const dir = join(root, "out-local");
  mkdirSync(join(dir, "_next"), { recursive: true });
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>fixture product</title><p>FIXTURE-PAGE</p>");
  writeFileSync(join(dir, "_next", "app.js"), "console.log('fixture');");
  writeFileSync(join(root, "outside.txt"), "OUTSIDE-THE-ARTIFACT");
  return { dir, outside: join(root, "outside.txt") };
}

export function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const s = createServer();
    s.once("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => done(port));
    });
  });
}

export interface Raw {
  status: number | null;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  json: any;
  /** The connection closed without an answer. */
  lost: boolean;
}

/** A request exactly as written: any Host, any path (no normalization), any headers. */
export function raw(port: number, o: { method?: string; path: string; headers?: Record<string, string>; body?: string; host?: string }): Promise<Raw> {
  return new Promise((done) => {
    const headers: Record<string, string> = { host: o.host ?? `127.0.0.1:${port}`, ...(o.headers ?? {}) };
    if (o.body !== undefined) headers["content-length"] = String(Buffer.byteLength(o.body));
    const req = request({ host: "127.0.0.1", port, method: o.method ?? "GET", path: o.path, headers, setHost: false }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let json: any = null;
        try {
          json = JSON.parse(text);
        } catch {
          /* not JSON */
        }
        done({ status: res.statusCode ?? null, headers: res.headers, text, json, lost: false });
      });
      // An answer cut off before it is complete is no answer.
      res.on("close", () => {
        if (!res.complete) done({ status: null, headers: {}, text: "", json: null, lost: true });
      });
      res.on("error", () => done({ status: null, headers: {}, text: "", json: null, lost: true }));
    });
    req.on("error", () => done({ status: null, headers: {}, text: "", json: null, lost: true }));
    if (o.body !== undefined) req.write(o.body);
    req.end();
  });
}
