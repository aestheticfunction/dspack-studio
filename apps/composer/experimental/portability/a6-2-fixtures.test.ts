/**
 * A6.2 F2, F30 (fixture level): the saver regenerates every committed fixture byte for byte, and the committed
 * fixtures are the architecture checkpoint's. Written to fail first.
 *
 * The committed sections (fixtures/*.compositions-section.json) are byte-identical copies of the architecture's
 * (a6-2-architecture-evidence/fixtures), whose hashes the owner requires reproduced (A6.2-D2). They are not taken on
 * trust from the research prototype: this implementation's saver must write each of them again from stored records,
 * the hashes are reproduced by two implementations (a6-2-hash.test.ts) and by the architecture's independent Python
 * verifier (a6-2-evidence).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import type { PackagedReferences, ReferenceId } from "./contract";
import { packagedReferences } from "./env";
import { buildCompositionsSection } from "./save";
import { ARCHITECTURE_EVIDENCE, binding, fileWith, memory, PROJECT_ID, preF2, readJson, readText, reader, scoped, textOf, writeAstryx, writePreF2, writeShadcn, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const here = (): PackagedReferences => packagedReferences();
const NONE = { previousBases: [] as string[], incomplete: false };
const pretty = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

async function sectionFor(name: "astryx" | "shadcn" | "empty-bound" | "shadcn-pre-f2") {
  const reference: ReferenceId = name === "astryx" || name === "empty-bound" ? "astryx" : "shadcn";
  const id = name === "empty-bound" ? "proj-empty" : name === "shadcn-pre-f2" ? "proj-old" : PROJECT_ID[reference];
  const store = scoped(memory(), id, reference);
  if (name === "astryx") await writeAstryx(store);
  if (name === "shadcn") await writeShadcn(store);
  if (name === "shadcn-pre-f2") writePreF2(store);
  const old = name === "shadcn-pre-f2" ? await preF2() : null;
  const packaged = here();
  const r = await buildCompositionsSection({
    reference,
    baseSha256: old?.baseSha256 ?? binding(reference).baseSha256,
    history: NONE,
    read: reader(store),
    packaged: old ? { ...packaged, shadcn: { ...packaged.shadcn, baseSha256: old.baseSha256 } } : packaged,
    vocabulary: (old?.contract ?? binding(reference).contract) as Json,
  });
  if (!r.ok) throw new Error(JSON.stringify(r.stops));
  return r.section;
}

describe("A6.2: the committed fixtures", () => {
  for (const name of ["astryx", "shadcn", "empty-bound", "shadcn-pre-f2"] as const) {
    it(`fixtures/${name}.compositions-section.json is the saver's output, byte for byte, and the architecture's`, async () => {
      const committed = readText(`./fixtures/${name}.compositions-section.json`);
      expect(committed).toBe(readText(`${ARCHITECTURE_EVIDENCE}fixtures/${name}.compositions-section.json`));
      expect(pretty(await sectionFor(name))).toBe(committed);
    });
  }

  for (const reference of ["astryx", "shadcn"] as const) {
    it(`the complete ${reference} file, assembled as the architecture's was, is its committed complete fixture byte for byte`, async () => {
      const file = fileWith(reference, readJson(`./fixtures/${reference}.compositions-section.json`));
      expect(textOf(file)).toBe(readText(`${ARCHITECTURE_EVIDENCE}fixtures/${reference}.composerproject.json`));
    });
  }

  it("the pre-F2 vocabulary is the real one: F2 reversed reproduces both pre-F2 digests", async () => {
    const old = await preF2();
    expect(old.baseSha256).toBe("992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63");
    expect(old.baseSha256).not.toBe(binding("shadcn").baseSha256);
    expect([old.contract.name, old.contract.version, old.contract.dspack]).toEqual([(binding("shadcn").contract as Json).name, "3.2.0", "0.4"]);
  });

  it("this build's packaged references are the ones the fixtures were saved with", () => {
    expect(here()).toEqual({
      astryx: { name: "Astryx", label: "Astryx", version: "0.1.4", dspack: "0.4", baseSha256: "4c6ce46dcdb23854a191a4f783166ee6c188a402b74f4ecbf9755d29c09c1889" },
      shadcn: { name: "shadcn/ui", label: "shadcn/ui", version: "3.2.0", dspack: "0.4", baseSha256: "17f6d6d6d74255afab1943a43c93601d2656bcd65688ccaf4d3a1a3c96ff96e7" },
    });
  });
});
