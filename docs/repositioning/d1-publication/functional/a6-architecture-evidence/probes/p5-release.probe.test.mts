/**
 * Probe 5 (A6 architecture, research only). The real F2 shadcn/ui release difference:
 * base digests before and after commit 92eac91, and one definition under each contract.
 */
import { test, vi, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
const ROOT = process.env.REPO ?? "/home/user/dspack-studio";
const WS = `${ROOT}/apps/composer/experimental/workspace`;
const OLD = process.env.F2OLD!; // the three shadcn/ui files as they were before 92eac91 (README.md)
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
beforeAll(async () => {
  const { installedToolchain } = await import(`${ROOT}/apps/composer/lib/toolchain.mjs`);
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
test("probe 5: the F2 shadcn/ui release difference", async () => {
  const rt = await import(`${WS}/runtime.ts`);
  const blocks = await import(`${ROOT}/packages/composer-core/src/blocks/index.ts`);
  const cc = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);
  const now = rt.bindingFor({ kind: "project", id: "x", name: "x", referenceId: "shadcn" });
  const oldContract = JSON.parse(readFileSync(`${OLD}/shadcn-ui.dspack.json`, "utf8"));
  const oldProfile = JSON.parse(readFileSync(`${OLD}/shadcn-v3.profile.json`, "utf8"));
  const oldBlocks = JSON.parse(readFileSync(`${OLD}/shadcn-v3.blocks.json`, "utf8"));
  const digest = blocks.contractDigest ?? (await import(`${ROOT}/packages/composer-core/src/blocks/digest.ts`)).contractDigest;
  console.log("A. Base digests (sha256 of JSON.stringify of the parsed contract)");
  show("this build: sidecar baseSha256", now.baseSha256);
  show("this build: recomputed from the packaged contract", await digest(now.contract));
  show("before 92eac91: sidecar baseSha256", oldBlocks.baseSha256);
  show("before 92eac91: recomputed from that contract", await digest(oldContract));
  show("reference object, now", now.reference);
  show("reference object, before", oldBlocks.reference);
  show("contract version field, before / now", [oldContract.version ?? oldContract.dspack, now.contract.version ?? now.contract.dspack]);
  const old = { ...now, contract: oldContract, profile: oldProfile, reference: oldBlocks.reference, baseSha256: oldBlocks.baseSha256, blocks: oldBlocks };

  const dialog = (props?: Record<string, unknown>) => ({ component: "alert-dialog", id: "confirm-delete", ...(props ? { props } : {}), children: [
    { component: "alert-dialog-trigger", children: [{ component: "button", props: { variant: "destructive" }, text: "Delete account" }] },
    { component: "alert-dialog-content", children: [{ component: "alert-dialog-title", text: "Delete your account?" }, { component: "alert-dialog-description", text: "This cannot be undone." }, { component: "alert-dialog-footer", children: [{ component: "alert-dialog-cancel", text: "Cancel" }, { component: "alert-dialog-action", text: "Delete account" }] }] }] });
  const make = (id: string, props?: Record<string, unknown>) => ({ id, version: 1, status: "approved", name: "Delete account", summary: "Confirm deleting the account.", parameters: [], data: [], inputs: [], actions: [{ name: "confirm_delete", node: "confirm-delete", states: ["start"], consequential: true }],
    states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Danger zone" }] }, { component: "card-content", children: [dialog(props)] }] } }],
    scenarios: [{ id: "example", data: {}, expect: "ok" }] });
  const before = make("delete-account");               // made before F2: no actionVariant
  const after = make("delete-account", { actionVariant: "destructive" }); // made after F2: states it

  console.log("B. One finalized definition under each release (definitionIssues = the loader's own validation)");
  for (const [label, d] of [["made before F2 (no actionVariant)", before], ["made after F2 (actionVariant: destructive)", after]] as const) {
    show(`${label} · under the pre-F2 contract`, (await rt.definitionIssues(d as never, old)).slice(0, 1));
    show(`${label} · under this build's contract`, (await rt.definitionIssues(d as never, now)).slice(0, 1));
    show(`${label} · compositionSha256 (independent of the contract)`, (await cc.compositionPins((await rt.validated(d as never, now) as any).definition ?? d)).compositionSha256);
  }
  console.log("C. Checks under each release (the governor is the receiving build's)");
  for (const [label, b] of [["pre-F2 rules", old], ["this build's rules", now]] as const) {
    for (const [dl, d] of [["before-F2 definition", before], ["after-F2 definition", after]] as const) {
      const v = await rt.validated(d as never, b);
      if (!v.ok) { show(`${dl} · ${label}`, `not loadable: ${v.issues[0]}`); continue; }
      try {
        const governor = await rt.governorFor("none", undefined, undefined, b);
        const check = await rt.checkVersion(governor, v.definition, null);
        show(`${dl} · ${label}`, { passes: check.approval !== null, contractSha256: check.approval?.pins.contractSha256?.slice(0, 12), profileSha256: check.approval?.pins.profileSha256?.slice(0, 12), outcomes: check.scenarios.map((s: any) => [s.outcome, s.stage ?? "", (s.reason ?? "").slice(0, 220)]) });
      } catch (e) { show(`${dl} · ${label}`, `governor could not be built: ${(e as Error).message.slice(0, 160)}`); }
    }
  }
  console.log("D. A sidecar bound to the other release's digest, through the loader");
  const mismatched = await cc.loadCompositions({ compositionsSidecar: cc.requiredSidecarVersion(before as never), status: "approved", reference: now.reference, baseSha256: oldBlocks.baseSha256, compositions: [before] } as never, { baseContract: now.contract });
  show("binding / usable / issues", { binding: (mismatched as any).binding, usable: mismatched.usable.length, issues: mismatched.issues.slice(0, 2) });
});
