/** Which variant confirmation definitions does governance (upload, validate, approve, publish) accept? */
import { afterAll, beforeAll, describe, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { execWorld, pilot, type Pilot } from "../test/s2b";
import type { World } from "../test/world";
import { ESTIMATE_VARIANTS, HOTEL_VARIANTS } from "./variants";

type Json = Record<string, any>;
describe("Q2a", () => {
  let w: World, pl: Pilot;
  beforeAll(async () => { w = await execWorld(); pl = await pilot(w, [], ["0.9.1"]); }, 120_000);
  afterAll(async () => { await w.dispose(); });
  it("upload and validate each variant", async () => {
    let v = 10;
    for (const [family, set] of [["hotel-results", HOTEL_VARIANTS], ["conversion-review", ESTIMATE_VARIANTS]] as const) {
      for (const [name, make] of Object.entries(set)) {
        v++;
        const up = await w.call(pl.owner, "POST", pl.t.path(pl.p, "candidates"), { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: make(v) });
        if (up.status !== 200) { console.info(`GOV ${family}/${name}: upload refused`, up.text.slice(0, 600)); continue; }
        const sha = up.json.result.definitionSha256;
        for (const protocol of ["0.9.1", "1.0"]) {
          const val = await w.call(pl.owner, "POST", pl.t.path(pl.p, `definitions/${family}/${v}/validations`), { definitionSha256: sha, protocolVersion: protocol });
          console.info(`GOV ${family}/${name} v${v} ${protocol}: validate status=${val.status} ok=${val.json?.result?.ok}`, val.json?.result?.ok ? "" : JSON.stringify(val.json).slice(0, 700));
        }
      }
    }
  }, 120_000);
});
