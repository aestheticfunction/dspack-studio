/**
 * Build-time reference-project assets for the hosted composer (honest-magic
 * posture: the hosted app ships real, pre-emitted reference projects; live
 * re-emission needs the local agent).
 *
 * Runtime twin: apps/agent/src/project.ts emit(). This script is the
 * build-time equivalent, written with the same published dspack-emit APIs,
 * run over EVERY packaged reference project (shadcn/ui v3 and Astryx) so the
 * hosted composer can start from either governed design system through the one
 * goal-first pipeline. Output: app/demo/generated/emit.<id>.json per project
 * (gitignored, regenerated per build — the contracts/out pattern).
 */
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadProfile, transform, emitSurface, EmitSurfaceError } from "@aestheticfunction/dspack-emit";

/**
 * The surface to gate against one catalog version: the messages where they are in that version, none (no instance
 * gate) where they are not; every catalog version is still gated. The rule of composer-core's protocol.ts (this
 * build script runs before composer-core is built, so it states the rule rather than importing it).
 */
// The shared definition's envelope lines (packages/a2ui-versions ENVELOPE_LINE; app/p2b-isolation.test.ts keeps the
// two equal): "v0.9" and "v0.9.1" are both the 0.9.1 line.
const MESSAGE_PROTOCOL = { "v0.9": "0.9.1", "v0.9.1": "0.9.1", "1.0": "1.0" };
function instancesFor(version, messages) {
  if (messages.length === 0) return { messages: [] };
  const lines = [...new Set(messages.map((m) => MESSAGE_PROTOCOL[m?.version]))];
  const declared = [...new Set(messages.map((m) => m?.version))];
  const own = lines.length === 1 ? lines[0] : undefined;
  if (!own) throw new Error(`messages declare no single known A2UI protocol version: ${JSON.stringify(declared)}`);
  return own === version ? { messages } : undefined;
}

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "app", "demo", "generated");
const read = (p) => JSON.parse(readFileSync(p, "utf8"));

// Every packaged reference project, keyed by the id the composer loads it by.
// The shadcn/ui v3 catalog is the default first experience; Astryx proves the
// same pipeline is design-system agnostic (no Astryx-specific code path).
const PROJECTS = [
  { id: "shadcn", dir: "shadcn-v3-project" },
  { id: "astryx", dir: "astryx-project" },
];

/** Emit one reference project exactly as apps/agent's emit() would. */
function bakeProject(projectDir) {
  const manifest = read(join(projectDir, "project.json"));
  const contract = read(join(projectDir, manifest.contractPath));
  const profile = loadProfile(read(join(projectDir, manifest.profilePath)));

  const surfaces = [];
  for (const example of contract.examples ?? []) {
    if (example.surface) surfaces.push({ name: example.id ?? "example", surface: example.surface });
  }
  const surfacesDir = join(projectDir, "surfaces");
  if (existsSync(surfacesDir)) {
    for (const file of readdirSync(surfacesDir).filter((f) => f.endsWith(".dsurface.json")).sort()) {
      surfaces.push({ name: file.replace(/\.dsurface\.json$/, ""), surface: read(join(surfacesDir, file)) });
    }
  }

  const emitted = [];
  const allMessages = [];
  for (const { name, surface } of surfaces) {
    try {
      const r = emitSurface(surface, contract, { profile });
      emitted.push({ name, messages: r.messages, warnings: r.warnings });
      allMessages.push(...r.messages);
    } catch (e) {
      if (e instanceof EmitSurfaceError) {
        emitted.push({ name, warnings: [], error: e.message });
        continue;
      }
      throw e;
    }
  }

  const findings = [];
  const runs = ["0.9.1", "1.0"].map((version) => {
    const out = transform(contract, version, instancesFor(version, allMessages), profile);
    for (const gate of out.validation.gates) {
      if (!gate.pass) findings.push({ gate: "A1", code: gate.name, severity: "error", target: `a2ui@${version}`, message: gate.name });
    }
    return { version, out };
  });
  const primary = runs[0].out;
  for (const c of primary.mapping.coverage) {
    if (c.disposition === "unclassified") {
      findings.push({ gate: "coverage", code: "unclassified", severity: "error", target: c.id, message: "component is neither mapped, adapted, omitted, nor a declared casualty" });
    }
  }
  for (const f of primary.mapping.fidelity) {
    if (f.class === "lossy" || f.class === "cannot-represent") {
      findings.push({ gate: "fidelity", code: f.class, severity: "warn", target: f.source, message: f.note });
    }
  }
  for (const { name, warnings, error } of emitted) {
    if (error) findings.push({ gate: "A3", code: "emit-surface", severity: "error", target: name, message: error });
    for (const w of warnings ?? []) findings.push({ gate: "A3", code: w.code, severity: "info", target: name, message: w.message });
  }

  // The same surfaces emitted as A2UI 1.0, with the 1.0 catalog (P2b). Written to its own file, which only the
  // experimental workspace imports: no default build reads it.
  const v1_0 = [];
  for (const { name, surface } of surfaces) {
    try {
      const r = emitSurface(surface, contract, { profile, a2uiVersion: "1.0" });
      v1_0.push({ name, messages: r.messages, warnings: r.warnings });
    } catch (e) {
      if (e instanceof EmitSurfaceError) {
        v1_0.push({ name, warnings: [], error: e.message });
        continue;
      }
      throw e;
    }
  }

  return {
    ok: runs.every((r) => r.out.validation.pass),
    catalog: primary.catalog,
    report: primary.report.json,
    surfaces: emitted,
    findings,
    v1_0: { catalog: runs[1].out.catalog, surfaces: v1_0 },
  };
}

/**
 * Accessibility probes (P2b, experimental only): synthetic one-component surfaces, emitted by the same dspack-emit
 * from the real shadcn/ui v3 contract in both A2UI versions, so the browser suite can check what the Spinner and
 * Skeleton mapping gives assistive technology. The reference corpus draws no Skeleton natively (its Skeletons sit
 * in table cells) and only one labelled Spinner. Labelled "probe"; no default build reads this file.
 */
const PROBES = [
  { name: "probe.spinner-default", root: { component: "spinner", props: { className: "size-4" } } },
  { name: "probe.spinner-labelled", root: { component: "spinner", props: { className: "size-4", "aria-label": "Loading results" } } },
  { name: "probe.spinner-hidden", root: { component: "spinner", props: { className: "size-4", "aria-hidden": true } } },
  { name: "probe.skeleton-plain", root: { component: "skeleton", props: { className: "h-4 w-40" } } },
  { name: "probe.skeleton-hidden", root: { component: "skeleton", props: { className: "h-4 w-40", "aria-hidden": true } } },
];
function bakeProbes(projectDir) {
  const manifest = read(join(projectDir, "project.json"));
  const contract = read(join(projectDir, manifest.contractPath));
  const profile = loadProfile(read(join(projectDir, manifest.profilePath)));
  const out = { "0.9.1": [], "1.0": [] };
  for (const { name, root } of PROBES) {
    const surface = { dspackSurface: "0.1", system: contract.name, intent: "loading-placeholder", root };
    for (const a2uiVersion of ["0.9.1", "1.0"]) {
      const r = emitSurface(surface, contract, { profile, surfaceId: name.replace(/[^a-z0-9]/g, "_"), a2uiVersion });
      out[a2uiVersion].push({ name, messages: r.messages, warnings: r.warnings });
    }
  }
  return out;
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "emit.shadcn.probes.json"), JSON.stringify(bakeProbes(join(here, "..", "shadcn-v3-project")), null, 2));
for (const { id, dir } of PROJECTS) {
  const { v1_0, ...emit } = bakeProject(join(here, "..", dir));
  writeFileSync(join(outDir, `emit.${id}.json`), JSON.stringify(emit, null, 2));
  writeFileSync(join(outDir, `emit.${id}.v1_0.json`), JSON.stringify(v1_0, null, 2));
  const nComp = Object.keys(emit.catalog.components).length;
  console.log(`[composer reference:${id}] emit.${id}.json: ${nComp} components, ${emit.surfaces.length} surfaces, ${emit.findings.length} findings`);
}
