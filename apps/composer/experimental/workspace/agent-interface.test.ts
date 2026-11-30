/**
 * The local read-only agent interface (agent-interface.ts), exercised by an "independent agent": code that knows only
 * JSON-RPC text and the tool names it discovers, and imports nothing of Composer's. It obtains the eligible catalog,
 * exact references, declared capabilities, task contracts and completeness, and is refused wherever the existing
 * rules refuse. The exchange is written as a transcript (P0_WRITE=1) that the P0 harness validates against the MCP
 * schema, so transport shape is evidenced separately from these behavioural assertions.
 */
import type { Host } from "@dspack-studio/composer-core/compositions";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createAgentInterface } from "./agent-interface";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { PlaygroundSession, type PlaygroundContext } from "./session";
import { ESTIMATE_TASK, TASKS } from "./simulator";
import { withdrawApproval } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });
const OUT = new URL("../../../../docs/repositioning/protocol-check/p0/agent-interface/transcript.json", import.meta.url);

function memory(): ListableStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), get length() { return data.size; }, key: (i) => [...data.keys()][i] ?? null };
}

/**
 * The device's authority, one per store, as a browser has one per origin: every approval a person records (through
 * approveVersion, as the Library does) and every context made from that store read the same record (P2b review:
 * a person's approval is protocol-specific and lives in the authority, never in a check).
 */
const devices = new WeakMap<object, ReturnType<typeof sharedMemory>>();
const deviceOf = (store: object) => {
  let d = devices.get(store);
  if (!d) devices.set(store, (d = sharedMemory()));
  return d;
};
async function contextFor(loaded: LoadedLibrary, store: ListableStore, shared = deviceOf(store)): Promise<PlaygroundContext> {
  const governor = await governorFor();
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), store };
}
async function approve(loaded: LoadedLibrary, id: string, store: ListableStore) {
  const governor = await governorFor();
  const r = await approveVersion(loaded, governor, id, 1, await checkVersion(governor, loaded.library.get(id, 1)!, store), store, memoryAuthority(deviceOf(store)));
  if (!r.ok) throw new Error(r.reason);
  return r.loaded;
}

/** The independent agent: JSON text in and out, a transcript of everything exchanged, nothing of Composer's. */
function agent(handle: (text: string) => Promise<string | null>, transcript: unknown[]) {
  let id = 0;
  // Stateless MCP 2026-07-28: the protocol version and client capabilities travel in each request's _meta.
  const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {}, "io.modelcontextprotocol/clientInfo": { name: "independent-test-agent", version: "0.0.1" } };
  const rpc = async (method: string, params: Record<string, unknown> = {}, version = true) => {
    const request = { jsonrpc: "2.0", id: ++id, method, params: version ? { ...params, _meta: meta } : params };
    const text = await handle(JSON.stringify(request));
    const response = JSON.parse(text!);
    // A request sent deliberately without its protocol version is marked, so the transport check expects it invalid.
    transcript.push({ request, response, ...(version ? {} : { negative: "request deliberately sent without its protocol version" }) });
    return response;
  };
  const tool = async (name: string, args: unknown = {}) => {
    const r = await rpc("tools/call", { name, arguments: args });
    return r.result ? { error: !!r.result.isError, value: r.result.structuredContent } : { rpcError: r.error };
  };
  return { rpc, tool };
}

describe("local read-only agent interface", () => {
  it("an independent agent obtains exact versions, capabilities, task contracts and completeness; refusals hold; nothing private or authoritative leaks", async () => {
    const transcript: unknown[] = [];
    const store = memory();
    const shared = deviceOf(store);
    let ctx = await contextFor(await loadLibrary(store), store, shared);
    const runs = new Map<string, PlaygroundSession>();
    const iface = createAgentInterface({ discovery: () => ctx, tasks: TASKS, runs });
    const { rpc, tool } = agent((t) => iface.handle(t), transcript);

    // Discovery of the server and its tools: all read-only, closed-world, never cached.
    const server = await rpc("server/discover");
    expect(server.result).toMatchObject({ resultType: "complete", supportedVersions: ["2026-07-28"], capabilities: { tools: {} }, ttlMs: 0, cacheScope: "private" });
    // A request without its protocol version, or with another, is refused with the supported versions.
    expect((await rpc("tools/list", {}, false)).error).toMatchObject({ code: -32022, data: { supported: ["2026-07-28"] } });
    const listed = await rpc("tools/list");
    expect(listed.result).toMatchObject({ ttlMs: 0, cacheScope: "private" });
    const names = listed.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(["list_compositions", "get_composition", "list_tasks", "check_task", "get_task_completeness"]);
    expect(listed.result.tools.every((t: { annotations: { readOnlyHint: boolean; destructiveHint: boolean } }) => t.annotations.readOnlyHint && !t.annotations.destructiveHint)).toBe(true);

    // A fresh device: only the packaged approved, eligible version; drafts and the unsafe version are not offered.
    let catalog = (await tool("list_compositions")).value;
    expect(catalog.authority).toContain("never server authorization");
    expect(catalog.compositions.map((c: { reference: { composition: string; version: number } }) => `${c.reference.composition}@${c.reference.version}`)).toEqual(["hotel-results@1"]);

    // A person approves the enterprise compositions in the Library; the agent's next request sees them.
    let loaded = ctx.loaded;
    for (const id of ["estimate-review", "project-setup", "conversion-review"]) loaded = await approve(loaded, id, store);
    ctx = await contextFor(loaded, store, shared);
    catalog = (await tool("list_compositions")).value;
    const refs = catalog.compositions.map((c: { reference: { composition: string } }) => c.reference.composition);
    expect(refs).toEqual(expect.arrayContaining(["estimate-review", "project-setup", "conversion-review", "hotel-results"]));
    // Capabilities are declarations: names, kinds and privacy, never values or examples.
    const setup = catalog.compositions.find((c: { reference: { composition: string } }) => c.reference.composition === "project-setup");
    expect(setup.inputs.map((i: { name: string }) => i.name)).toEqual(["projectName", "owner", "startDate"]);
    expect(setup).not.toHaveProperty("examples");
    expect(setup.actions.find((a: { name: string }) => a.name === "review").carriesInputs).toEqual(["projectName", "owner", "startDate"]);
    const review = catalog.compositions.find((c: { reference: { composition: string } }) => c.reference.composition === "conversion-review");
    expect(review.actions.find((a: { name: string }) => a.name === "convert").consequential).toBe(true);

    // Exact references: the agent's own copy is accepted; an altered hash or an unknown version is refused, with no
    // other version offered in its place.
    const exact = setup.reference;
    expect((await tool("get_composition", { reference: exact })).value.composition.reference).toEqual(exact);
    const altered = await tool("get_composition", { reference: { ...exact, definitionSha256: "0".repeat(64) } });
    expect(altered).toMatchObject({ error: true, value: { refused: { code: "altered" } } });
    const unknown = await tool("get_composition", { reference: { ...exact, version: 9 } });
    expect(unknown).toMatchObject({ error: true, value: { refused: { code: "unknown" } } });
    expect(JSON.stringify(unknown.value)).not.toContain('"version":1');

    // Task contracts, and the agent's own capability match agreeing with the declared selection.
    const tasks = (await tool("list_tasks")).value.tasks;
    const contract = tasks.find((t: { id: string }) => t.id === "convert-estimate");
    expect(contract).toMatchObject({ schema: "composer.task-contract/1", consequential: { action: "convert" } });
    const need = contract.steps.configure;
    const mine = catalog.compositions.filter((c: { data: Array<{ name: string }>; inputs: Array<{ name: string }>; actions: Array<{ name: string; carriesInputs: string[] }> }) =>
      need.data.every((n: string) => c.data.some((x) => x.name === n)) &&
      (need.inputs ?? []).every((i: { name: string }) => c.inputs.some((x) => x.name === i.name)) &&
      need.actions.every((a: { name: string; carries?: string[] }) => c.actions.some((x) => x.name === a.name && (a.carries ?? []).every((k) => x.carriesInputs.includes(k)))),
    );
    const checked = (await tool("check_task", { task: "convert-estimate" })).value;
    const configure = checked.steps.find((s: { step: string }) => s.step === "configure");
    expect(configure).toMatchObject({ mode: "capability", ok: true, chosen: exact });
    expect(mine.map((c: { reference: unknown }) => c.reference)).toEqual([exact]);
    expect(configure.why).toContain("matched by its declared data, inputs and actions, not by meaning");

    // Completeness: only for a run this process holds, from its own governed trace.
    const run = await PlaygroundSession.create(() => ctx, { conditions: () => ({ lookup: "normal", outcome: "normal" }), today: () => new Date("2026-11-29T12:00:00Z") });
    await run.start(ESTIMATE_TASK, "Convert an estimate to a project");
    const press = async (name: string, k = 0, typed: Record<string, string> = {}) => {
      const inst = run.snapshot().display!.instance;
      const a = inst.actions.filter((x) => x.name === name)[k]!;
      await run.act({ name, surfaceId: inst.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, typed[c] ?? ""])) } }, name);
    };
    await press("choose");
    await press("continue");
    await press("review", 0, { projectName: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: "2027-02-01" });
    await press("convert");
    runs.set(run.host.session, run);
    const done = (await tool("get_task_completeness", { run: run.host.session })).value.completeness;
    expect(done).toMatchObject({ schema: "composer.task-completeness/1", status: "completed", entity: { value: "E-1042" } });
    // A submitted trace or claim is not accepted: the interface refuses the argument outright.
    const claimed = await tool("get_task_completeness", { run: "anything", trace: { records: [], status: "completed" } });
    expect(claimed).toMatchObject({ rpcError: { code: -32602 } });
    expect((await tool("get_task_completeness", { run: "p0unknownrun000000" }))).toMatchObject({ error: true, value: { refused: { code: "unknown-run" } } });

    // Withdrawal on this device applies to the agent's next request.
    await withdrawApproval({ definition: ctx.loaded.library.get("project-setup", 1)!, host: ctx.hosts.get("project-setup@1")!, authority: ctx.authority, origin: "device" });
    expect((await tool("list_compositions")).value.compositions.map((c: { reference: { composition: string } }) => c.reference.composition)).not.toContain("project-setup");
    expect(await tool("get_composition", { reference: exact })).toMatchObject({ error: true, value: { refused: { code: "ineligible" } } });
    expect((await tool("check_task", { task: "convert-estimate" })).value.steps.find((s: { step: string }) => s.step === "configure")).toMatchObject({ ok: false });

    // Protocol errors: unknown method and unknown tool.
    expect((await rpc("resources/list")).error.code).toBe(-32601);
    expect((await rpc("tools/call", { name: "convert_estimate", arguments: {} })).error.code).toBe(-32602);

    // The transcript is deterministic apart from run ids and hashes it names; it holds no typed value.
    const text = JSON.stringify(transcript, null, 1).replaceAll(run.host.session, "<run>") + "\n";
    expect(text).not.toContain("Harbor Clinic fit-out 2027");
    if (process.env.P0_WRITE) writeFileSync(OUT, text);
    expect(existsSync(OUT), "run with P0_WRITE=1 to write the transcript").toBe(true);
    expect(readFileSync(OUT, "utf8")).toBe(text);
  });
});
