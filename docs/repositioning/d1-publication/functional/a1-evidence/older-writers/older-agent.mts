// A1: what the PRE-A1 agent (a checkout of e3160cf) does with a source record. Scratch exercise, not a test.
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const agentDir = process.argv[2]!;
const { handleProjectRoute } = await import(join(agentDir, "src/project.ts"));
const root = mkdtempSync(join(tmpdir(), "a1-older-"));
cpSync(join(agentDir, "../composer/demo-project"), root, { recursive: true });
const contractFile = join(root, "acme-ui.dspack.json");
const read = () => JSON.parse(readFileSync(contractFile, "utf8"));
async function call(route: string, body: Record<string, unknown>) {
  let reply: { status: number; payload: any } | undefined;
  await handleProjectRoute(`/project/${route}`, body, {} as never, {}, undefined, ((_r: unknown, status: number, payload: unknown) => (reply = { status, payload: payload as any })) as never);
  return reply!;
}
const record = { kind: "example-replay", example: { id: "ex.status-report-basic", name: "Basic deployment status" }, system: { name: "Acme UI", version: "0.1.0" } };
const basic = read().examples.find((e: any) => e.id === "ex.status-report-basic");
const out: Record<string, unknown> = { agent: agentDir };

// 1. Connected Keep: /project/save-example with a record.
const example = { id: "ex.a1-older-1", intent: "status-report", name: "Basic deployment status (demo replay)", prompt: "a status screen", surface: basic.surface, "x-source": record };
const kept = await call("save-example", { path: root, example, opId: "a1-older-op-1" });
out.saveExample = { status: kept.status, answerHasRecord: "x-source" in (kept.payload.example ?? {}), diskHasRecord: "x-source" in read().examples.find((e: any) => e.id === "ex.a1-older-1") };

// 2. The same acceptance again (a retry): answered as already made?
const again = await call("save-example", { path: root, example, opId: "a1-older-op-2" });
out.retry = { status: again.status, replayed: again.payload.replayed ?? false };

// 3. A malformed record: refused?
const bad = await call("save-example", { path: root, example: { ...example, id: "ex.a1-older-bad", "x-source": { kind: "anything", note: 1 } }, opId: "a1-older-op-3" });
out.malformed = { status: bad.status, diskHasEntry: !!read().examples.find((e: any) => e.id === "ex.a1-older-bad"), diskHasRecord: "x-source" in (read().examples.find((e: any) => e.id === "ex.a1-older-bad") ?? {}) };

// 4. A whole-document save carrying a record on another entry.
const doc = read();
doc.examples.push({ id: "ex.a1-older-copy", intent: "status-report", name: "Basic deployment status 2", prompt: basic.prompt ?? "a status screen", surface: basic.surface, "x-source": { ...record, kind: "example-copy" } });
const saved = await call("save", { path: root, kind: "contract", document: doc, opId: "a1-older-op-4" });
out.wholeSave = { status: saved.status, ok: saved.payload.ok, diskHasRecord: "x-source" in (read().examples.find((e: any) => e.id === "ex.a1-older-copy") ?? {}) };
console.log(JSON.stringify(out, null, 2));
