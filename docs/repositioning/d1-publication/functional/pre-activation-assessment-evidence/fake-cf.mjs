// A stand-in for Cloudflare's API on 127.0.0.1, for wrangler's real code. It holds one Worker as the pilot is today: a custom domain connected by hand, last saved in the dashboard, migration v1.
// The token is the pilot's: it may edit this Worker and read Workers, and has no right to hostnames. Every request is written to $LOG.
import { createServer } from "node:http"; import { appendFileSync } from "node:fs";
const { LOG, NAME, HOST, HOSTNAMES = "refused", FROM = "dash", MIGRATION = "v1" } = process.env;
const ok = (result) => [200, { success: true, errors: [], messages: [], result }];
const domain = { id: "d1", zone_id: "z", zone_name: "aesthetic-function.com", hostname: HOST, service: NAME, environment: "production", previews_enabled: false, enabled: true };
const script = { id: NAME, tag: "t", tags: [], last_deployed_from: FROM, migration_tag: MIGRATION || undefined, compatibility_date: "2026-08-08", compatibility_flags: ["nodejs_compat"], observability: null, handlers: ["fetch"] };
const old = "11111111-1111-4111-8111-111111111111", neu = "22222222-2222-4222-8222-222222222222"; let live = old, connected = HOST ? [domain] : [];
createServer((req, res) => {
  const chunks = []; req.on("data", (c) => chunks.push(c)); req.on("end", () => {
    const body = Buffer.concat(chunks).toString("latin1"); const u = new URL(req.url, "http://x"); const p = u.pathname.replace(/^.*?\/accounts\/acct/, "");
    let [status, answer] = (() => {
      if (p.includes("/domains/") && req.method !== "GET") {
        if (HOSTNAMES === "refused") return [403, { success: false, errors: [{ code: 10000, message: "No access to the specified resource" }], messages: [], result: null }];
        if (p.endsWith("/changeset")) return ok({ added: [], removed: [], updated: connected.map((d) => ({ ...d, modified: false })), conflicting: [] });
        connected = JSON.parse(body).origins.map((o) => ({ ...domain, ...o })); return ok(connected);
      }
      if (p === `/workers/services/${NAME}`) return ok({ id: NAME, default_environment: { environment: "production", script } });
      if (p.startsWith(`/workers/services/${NAME}/environments/production`)) { const t = p.split("/production")[1]; return ok(t === "" ? { environment: "production", script } : t === "/subdomain" ? { enabled: false, previews_enabled: false } : []); }
      if (p.startsWith("/workers/domains/records")) return ok(connected);
      if (p === "/workers/workers/" + NAME) return ok({ id: "w", name: NAME, subdomain: { enabled: false, previews_enabled: false }, references: { domains: connected } });
      if (p.endsWith("/schedules")) return ok({ schedules: [] });
      if (p.endsWith("/secrets")) return ok([{ name: "PILOT_OPERATOR", type: "secret_text" }]);
      if (p.endsWith("/subdomain")) return ok({ enabled: false, previews_enabled: false, subdomain: "x" });
      if (p.endsWith("/assets-upload-session")) return ok({ jwt: "eyJhbGciOiJub25lIn0.e30.x", buckets: [] });
      if (p.endsWith("/deployments")) { if (req.method === "POST") { live = JSON.parse(body).versions[0].version_id; return ok({ id: "dep" }); } return ok({ deployments: [{ id: "dep", source: "dash", created_on: "2026-12-31T00:00:00Z", versions: [{ version_id: live, percentage: 100 }] }] }); }
      if (p.endsWith("/versions") && req.method === "POST") return ok({ id: neu, startup_time_ms: 1, metadata: {}, resources: { script: { etag: "e", handlers: ["fetch"] }, script_runtime: {}, bindings: [] } });
      if (/\/versions\/[^/]+$/.test(p)) return ok({ id: live, metadata: {}, annotations: {}, resources: { script: {}, script_runtime: {}, bindings: [] } });
      if (p.endsWith("/settings") || p.endsWith("/script-settings")) return ok({ bindings: [], tags: [], observability: null });
      if (p === `/workers/scripts/${NAME}` && req.method === "PUT") { live = neu; return ok({ id: NAME, deployment_id: neu, startup_time_ms: 1, tag: "t" }); }
      return ok([]);
    })();
    let note; const meta = /name="metadata"[^]*?\r\n\r\n([^]*?)\r\n--/.exec(body)?.[1]; if (meta) { const m = JSON.parse(meta); note = { keep_bindings: m.keep_bindings, bindings: m.bindings?.map((b) => [b.name, b.type, b.text]), migrations: m.migrations }; }
    appendFileSync(LOG, `${JSON.stringify({ method: req.method, path: p + u.search, status, ...(note ? { note } : p.includes("/domains/") || p.endsWith("/subdomain") ? { sent: body.slice(0, 300) } : {}) })}\n`);
    res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(answer));
  });
}).listen(0, "127.0.0.1", function () { console.log(this.address().port); });
