/** Independent review probe (untracked). Node core. A proven no-effect failure permits a fresh confirmed attempt: new key, same operation. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "../test/core";
import { project, submit, toConfirmation } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

describe("L: attempts of one operation", () => {
  it("failed with the fence's proof -> the old confirmation stays refused; a fresh one is attempt 2 with a new key and the same operation; unknown never permits one", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const j = await toConfirmation(s, c1.principal);
    const first = ((await submit(s, c1.principal, j.session, j.reserve)).result as Json).commitment;
    // Unknown first: the adapter is unavailable for this key.
    const hotelName = [...s.adapters.instances.keys()].find((k) => k.endsWith(":hotel")) ?? `${s.tenantId}:${s.projectId}:hotel`;
    const ctl = (control: Json) => (s.adapters as any).get({ name: hotelName }).fetch("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name: hotelName, op: "control", control }) });
    await ctl({ op: "fault", key: first.key, mode: "unavailable", delayMs: 0 });
    await s.core.alarm();
    const c2 = await s.credential();
    const other = await toConfirmation(s, c2.principal);
    const whileUnknown = await submit(s, c2.principal, other.session, other.reserve);
    const settled = await s.call(s.owner, "commitment-settle", { status: "failed", expectedStatus: "unknown" }, { params: { key: first.key } });
    const replayOld = await submit(s, c1.principal, j.session, j.reserve);
    const fresh = await toConfirmation(s, c1.principal, { session: j.session });
    const second = await submit(s, c1.principal, fresh.session, fresh.reserve);
    const rows = s.commitments();
    console.info("L1 status after the first attempt:", rows[0].status, "| another session while unknown:", JSON.stringify(whileUnknown.refusal), "| settlement:", JSON.stringify(settled.result ?? settled.refusal), "| the old confirmation replayed:", JSON.stringify(replayOld.refusal), "| fresh confirmation:", JSON.stringify((second.result as Json)?.commitment ?? second.refusal), "| rows:", JSON.stringify(rows.map((r) => `${r.status}/attempt ${r.attempt}/op ${String(r.operation_id).slice(0, 8)}/${r.key === first.key ? "first key" : "new key"}`)));
    expect(whileUnknown.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ attempt: 2, operation_id: rows[0].operation_id });
    expect(rows[1].key).not.toBe(rows[0].key);
  });
});
