/** S1c independent review probes (untracked): small remaining checks. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ES module
import { ROOT, RUNTIME } from "../scripts/bundle.mjs";
import { bootstrapToolchain } from "../src/toolchain";
import { AUD, ISSUER, boundsOf, hex, token } from "../test/harness";
import { agent, audience, credential, publisherProject } from "../test/s1c";
import { World } from "../test/world";

describe("remaining checks", () => {
  it("an inactive project or tenant stops routing its credentials; the runtime settings hashed are the proposed configuration's", async () => {
    const w = await World.create();
    try {
      const { t, p, owner } = await publisherProject(w, "inact");
      const c = await credential(w, t, p, owner, await audience(w, t, p, owner, "partners"));
      const db = await w.a.d1();
      expect((await agent(w, c.text)).status).toBe(200);
      await db.prepare(`UPDATE projects SET status = 'deleting' WHERE project_id = ?1`).bind(p).run();
      const projectOff = (await agent(w, c.text)).status;
      await db.prepare(`UPDATE projects SET status = 'active' WHERE project_id = ?1`).bind(p).run();
      await db.prepare(`UPDATE tenants SET status = 'disabled' WHERE tenant_id = ?1`).bind(t.tenantId).run();
      const tenantOff = (await agent(w, c.text)).status;
      await db.prepare(`UPDATE tenants SET status = 'active' WHERE tenant_id = ?1`).bind(t.tenantId).run();
      expect([projectOff, tenantOff, (await agent(w, c.text)).status]).toEqual([401, 401, 200]);
      const wrangler = JSON.parse(readFileSync(join(ROOT, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, ""));
      expect([wrangler.compatibility_date, wrangler.compatibility_flags ?? []]).toEqual([RUNTIME.compatibilityDate, RUNTIME.compatibilityFlags]);
      expect(Object.keys(wrangler).sort()).toEqual(["compatibility_date", "d1_databases", "durable_objects", "limits", "main", "migrations", "name", "observability", "preview_urls", "vars", "workers_dev"]);
    } finally {
      await w.dispose({ remove: true });
    }
  }, 60_000);

  it("recorded: a first sign-in is bound by a build the active epoch does not name", async () => {
    const env = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
    const w = await World.create({ env, toolchain: false });
    try {
      const db = await w.a.d1();
      await bootstrapToolchain(db, "e".repeat(64), boundsOf(env)); // the active epoch names some other build
      const t = await w.tenant("bind"); // the documented bootstrap: an invited tenant admin, by a directory statement
      const invited = (await db.prepare(`SELECT status FROM people WHERE person_id = ?1`).bind(t.admin.personId).first<{ status: string }>())!.status;
      const who = await w.call(t.admin, "GET", "/admin/v1/whoami");
      const after = (await db.prepare(`SELECT status FROM people WHERE person_id = ?1`).bind(t.admin.personId).first<{ status: string }>())!.status;
      const invite = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: `x.${hex(8)}@example.test` });
      console.info("first sign-in under a non-active build:", { invited, whoami: who.status, after, inviteByThatBuild: invite.status });
      expect([invited, who.status, invite.status]).toEqual(["invited", 200, 503]);
      void token;
    } finally {
      await w.dispose({ remove: true });
    }
  }, 60_000);
});
