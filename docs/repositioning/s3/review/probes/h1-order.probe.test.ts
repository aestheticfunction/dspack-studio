/** Independent S3 review (untracked): what a well-formed credential that does not authenticate is told on the HTTP discovery routes. */
import { afterAll, beforeAll, describe, it } from "vitest";
import { execWorld, pilot, HOTEL_REFS, type Pilot } from "../test/s2b";
import { raw } from "../test/s3";
import type { World } from "../test/world";
describe("H1", () => {
  let w: World, pl: Pilot;
  beforeAll(async () => { w = await execWorld(); pl = await pilot(w, HOTEL_REFS, ["0.9.1"]); }, 300_000);
  afterAll(async () => { await w.dispose(); });
  it("order", async () => {
    const unknown = `afc_${"0".repeat(32)}.${"A".repeat(43)}`;
    const h = { Authorization: `Bearer ${unknown}`, "content-type": "application/json" };
    const post = (path: string, body: unknown) => raw(w, "POST", path, { headers: h, body: JSON.stringify(body) });
    const rows: Record<string, any> = {
      "GET compositions": await raw(w, "GET", "/agent/v1/compositions", { headers: h }),
      "POST references/check, valid body": await post("/agent/v1/references/check", { schema: "composer.authority/1", protocolVersion: "0.9.1", reference: { composition: "hotel-results", version: 3, definitionSha256: "0".repeat(64) } }),
      "POST references/check, invalid body": await post("/agent/v1/references/check", { schema: "composer.authority/1", protocolVersion: "9.9" }),
      "POST tasks/unknown-task/check": await post("/agent/v1/tasks/launch-rocket/check", { schema: "composer.authority/1", protocolVersion: "0.9.1", version: 1 }),
      "POST tasks/reserve-hotel/check, invalid body": await post("/agent/v1/tasks/reserve-hotel/check", { schema: "composer.authority/1" }),
      "POST sessions/x/tools/unknown (S2b)": await post(`/agent/v1/sessions/${"a".repeat(32)}/tools/launch_rocket`, { schema: "composer.authority/1" }),
    };
    for (const [k, r] of Object.entries(rows)) console.info(`H1 ${k}: ${r.status} ${r.text.slice(0, 160)}`);
  });
});
