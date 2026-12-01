/**
 * AUTH-6 and acceptance criterion 6: changing any of the server's pins makes every approval `needs-recheck` until a
 * person approves again, and a validation under the old pins supports nothing. The pins change the way they would
 * in a deployment: the same stored state, served by another build (here, one whose profile differs, with its own
 * gate preparation and lock, so it starts and verifies).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error: a plain ES module shared with the scripts
import { bundle, compilerVersions, loadGenerator } from "../scripts/bundle.mjs";
import { approvePackaged, standing, World, type Person, type Tenant } from "./world";

let w: World;
let t: Tenant;
let projectId: string;
let owner: Person;
let first: Awaited<ReturnType<typeof approvePackaged>>;
let otherFile: string;
let originalFile: string;

beforeAll(async () => {
  w = await World.create();
  originalFile = w.file;
  t = await w.tenant("pins");
  projectId = await t.project("pins");
  owner = await t.person("owner");
  for (const role of ["viewer", "author", "approver"]) await t.grant(projectId, owner, role);
  first = await approvePackaged(w, t, projectId, owner, "hotel-results", 1, "0.9.1");
  expect(first.approval.status).toBe(200);
  // Another build: a changed profile, and the gate preparation and lock built for it.
  const alt = join(w.dir, "alt");
  mkdirSync(alt, { recursive: true });
  const profile = { ...structuredClone(profileDoc as Record<string, unknown>), catalogDescription: "A changed profile, so a changed pin." };
  const { generate } = await loadGenerator();
  const { artifact, lock } = await generate(compilerVersions(), profile);
  writeFileSync(join(alt, "astryx.profile.json"), JSON.stringify(profile));
  writeFileSync(join(alt, "prepared-gates.json"), JSON.stringify(artifact));
  writeFileSync(join(alt, "prepared-gates.lock.json"), JSON.stringify(lock));
  otherFile = (await bundle("src/index.ts", join(alt, "authority.mjs"), { replace: { "astryx.profile.json": join(alt, "astryx.profile.json"), "prepared-gates.json": join(alt, "prepared-gates.json"), "prepared-gates.lock.json": join(alt, "prepared-gates.lock.json") } })).outfile;
  expect(readFileSync(otherFile, "utf8")).toContain("A changed profile, so a changed pin.");
});
afterAll(() => w.dispose({ remove: true }));

const restart = (file: string) => w.restart(file);

describe("AUTH-6: an approval stands only under the pins it was made with", () => {
  it("under another build's pins, the approval needs a person again, and the old validation supports nothing", async () => {
    await restart(otherFile);
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(st.protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
    const old = await w.call(owner, "POST", t.path(projectId, "definitions/hotel-results/1/approvals"), { definitionSha256: first.sha, protocolVersion: "0.9.1", validationId: first.validation.json.result.validationId, expectedGeneration: st.generation });
    expect(old.json.refusal).toEqual({ code: "stale-validation" });
    // A person validates and approves again under these pins.
    const again = await approvePackaged(w, t, projectId, owner, "hotel-results", 1, "0.9.1");
    expect(again.validation.json.result.pins.profileSha256).not.toBe(first.validation.json.result.pins.profileSha256);
    expect(again.validation.json.result.pins.toolchainSha256).not.toBe(first.validation.json.result.pins.toolchainSha256);
    expect(again.approval.json.result.changed).toBe(true);
    expect((await standing(w, t, projectId, owner, "hotel-results", 1)).protocols["0.9.1"]!.state).toBe("approved");
  });

  it("back under the original pins, the approval made under them stands again; the other one does not count", async () => {
    await restart(originalFile);
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(st.protocols["0.9.1"]).toMatchObject({ state: "approved", approvalId: first.approval.json.result.approvalId });
  });
});
