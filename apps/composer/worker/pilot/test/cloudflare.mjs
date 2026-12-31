/**
 * A stand-in for the part of Cloudflare's API that a deployment of the pilot uses, on this machine. It holds one Worker
 * as the pilot has been since 31 December 2026: a hostname connected by hand, last saved in the dashboard, the ledger's
 * migration applied. Its token is the pilot's own: it may change this Worker and read Workers, and has no right to
 * hostnames, unless a test gives it one. The answers have the shapes the real API gave to GET that day, and
 * the refusal is the one run 52855770672 met. `log` keeps every request.
 */
import { createServer } from "node:http";

export const PILOT = "dspack-studio-composer-pilot";
export const HOSTNAME = "pilot.aesthetic-function.com";
const [OLD, NEW] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];

export const connected = (over = {}) => ({ id: "d1", zone_id: "z1", zone_name: "aesthetic-function.com", hostname: HOSTNAME, service: PILOT, environment: "production", cert_id: "c1", previews_enabled: false, enabled: true, ...over });

/**
 * `domains`: every hostname of the account. `routes`, `subdomain`: the Worker's own. `hostnames`: whether the token may
 * change hostnames. `answers`: [part of a path, status, body] to give instead, for what cannot be read.
 */
export function cloudflare({ domains = [connected()], routes = [], subdomain = { enabled: false, previews_enabled: false }, hostnames = false, answers = [] } = {}) {
  const log = [];
  const script = { id: PILOT, tag: "t", tags: [], last_deployed_from: "dash", migration_tag: "v1", compatibility_date: "2026-08-08", compatibility_flags: ["nodejs_compat"], observability: null, handlers: ["fetch"] };
  let live = OLD;
  const ok = (result, more = {}) => [200, { success: true, errors: [], messages: [], result, ...more }];
  const page = (list) => ok(list, { errors: null, messages: null, result_info: { page: 1, per_page: list.length, count: list.length, total_count: list.length } });

  const answer = (method, url, body) => {
    const path = url.pathname.replace(/^.*?\/accounts\/[^/]+/, "");
    const given = answers.find(([part]) => path.includes(part));
    if (given) return given.slice(1);
    const own = `/workers/scripts/${PILOT}`;
    const service = `/workers/services/${PILOT}`;
    if (method !== "GET") {
      if (path.includes("/domains")) {
        if (!hostnames) return [403, { success: false, errors: [{ code: 10000, message: "No access to the specified resource" }], messages: [], result: null }];
        return path.endsWith("/changeset") ? ok({ added: [], removed: [], updated: domains.map((d) => ({ ...d, modified: false })), conflicting: [] }) : ok(domains);
      }
      if (path === `${own}/assets-upload-session`) return ok({ jwt: "eyJhbGciOiJub25lIn0.e30.x", buckets: [] });
      if (path === `${own}/versions`) return ok({ id: NEW, startup_time_ms: 1, metadata: {}, resources: { script: { etag: "e", handlers: ["fetch"] }, script_runtime: {}, bindings: [] } });
      if (path === `${own}/deployments`) {
        live = JSON.parse(body).versions[0].version_id;
        return ok({ id: "deployment" });
      }
      if (path === `${own}/script-settings`) return ok({ tags: [], observability: null });
      if (path === `${own}/subdomain`) return ok(JSON.parse(body));
      return [404, { success: false, errors: [{ code: 7003, message: `no such place: ${method} ${path}` }], messages: [], result: null }];
    }
    if (path === "/workers/domains/records") {
      const asked = [...url.searchParams].filter(([key]) => ["service", "hostname", "environment"].includes(key));
      return page(domains.filter((d) => asked.every(([key, value]) => d[key] === value)));
    }
    if (path === service) return ok({ id: PILOT, default_environment: { environment: "production", script } });
    if (path === `${service}/environments/production`) return ok({ environment: "production", script });
    if (path === `${service}/environments/production/routes`) return ok(routes);
    if (path === `${service}/environments/production/subdomain`) return ok(subdomain);
    if (path === `/workers/workers/${PILOT}`) return ok({ id: "w", name: PILOT, subdomain, references: { domains } });
    if (path === `${own}/deployments`) return ok({ deployments: [{ id: "deployment", source: "dash", created_on: "2026-12-31T14:56:41Z", versions: [{ version_id: live, percentage: 100 }] }] });
    if (path === `${own}/settings`) return ok({ bindings: [], tags: [], observability: null });
    if (path === `${own}/schedules`) return ok({ schedules: [] });
    return ok([]);
  };

  const handle = (method, address, body = "") => {
    const url = new URL(address, "https://api.cloudflare.com");
    const [status, json] = answer(method, url, body);
    log.push({ method, path: url.pathname.replace(/^.*?\/accounts\/[^/]+/, ""), status, body });
    return [status, typeof json === "string" ? json : JSON.stringify(json)];
  };
  return {
    log,
    get deployed() {
      return live === NEW;
    },
    /** For the check, in this process. */
    fetchImpl: async (address, init = {}) => {
      const [status, text] = handle(init.method ?? "GET", address, init.body);
      return new Response(text, { status, headers: { "content-type": "application/json" } });
    },
    /** For the deploy tool, over a socket on the loopback address. */
    listen: () =>
      new Promise((resolve) => {
        const server = createServer((req, res) => {
          const chunks = [];
          req.on("data", (chunk) => chunks.push(chunk));
          req.on("end", () => {
            const [status, text] = handle(req.method, req.url, Buffer.concat(chunks).toString("latin1"));
            res.writeHead(status, { "content-type": "application/json" });
            res.end(text);
          });
        });
        server.listen(0, "127.0.0.1", () => resolve({ port: server.address().port, stop: () => new Promise((done) => server.close(done)) }));
      }),
  };
}

/** What an upload said it is: its bindings, what it keeps of the version before, and its migrations. */
export const uploaded = ({ log }) => {
  const upload = log.find((r) => r.method === "POST" && r.path.endsWith("/versions"));
  return upload && JSON.parse(/name="metadata"[^]*?\r\n\r\n([^]*?)\r\n--/.exec(upload.body)[1]);
};
