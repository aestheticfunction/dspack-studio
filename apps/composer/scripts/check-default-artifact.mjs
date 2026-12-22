/**
 * The deploy artifact never carries interface-block code (docs/BLOCKS.md).
 *
 * Runs after `pnpm --filter composer build` on both deploy paths (the
 * build:deploy:composer script, which Workers Builds and the deploy workflow
 * run). It scans every file under apps/composer/out for the sidecar envelope
 * key and every draft block id read from the sidecars themselves, so a new
 * block is covered the moment it is drafted. The composer smoke suite runs
 * the same scan over the served chunks.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const composer = fileURLToPath(new URL("..", import.meta.url));
const out = join(composer, "out");
const sidecars = join(composer, "experimental", "blocks");

// The sidecar envelope key, a template directive, the beta switch's reasons
// (packages/composer-core/src/blocks/beta.ts), and step 4's Blocks catalog and
// Preview provenance line with the runtime call behind them.
const markers = new Set([
  "blocksSidecar",
  "disable-actions-until-complete",
  "reference-not-in-beta",
  "beta-switch-",
  "blocks-catalog",
  "preview-provenance",
  "preview-host-owned",
  "provenanceVerdicts",
  // Step 5: the beta receipt, the diagnostics export and the operation header.
  "build-beta-receipt",
  "diagnostics-export",
  "composer-beta-diagnostics",
  "x-composer-operation",
  // M1: the experimental workspace (the composition runtime, its storage namespace and the Library).
  "composer.experimental.workspace.",
  "compositionsSidecar",
  "composition-library",
  "NEXT_PUBLIC_COMPOSER_TOOLCHAIN",
  // D1.1b: the local-only connected client (check-experimental-deploy.mjs, RUNNER_MARKERS). Only out-local carries it.
  "/runner/v1/",
  "X-Composer-Runner",
  "X-Runner-Instance",
  "Local test authority (synthetic)",
  // D0.1: the hub's pointer to the Library.
  "projects-library-entry",
  // M1 authoring (A1 to A4): the draft's authoring bar and its Create draft action.
  "authoring-bar",
  "create-draft",
  // T4: the shared theme compiler and the workspace appearance are experimental only.
  "theme-direction-compiler@",
  "workspace-appearance@",
  "composer-workspace-appearance",
  // Advanced authoring: Structure, canvas selection and the element inspector are experimental only.
  "structure-panel",
  "element-inspector",
  "select-layer",
  // Approval withdrawal (decision 34) is experimental only.
  "withdraw-confirm",
  "approval-withdrawn",
  // Visual template editing is experimental only.
  "template-tools",
  "content-editor",
  "identity-editor",
  // The authoring review's corrections: edit results and scoped undo are experimental only.
  "edit-announce",
  "tt-status",
  "the elements changed another way since",
  // The authoring refinement: Structure rows, picker, version menu and paired panels are experimental only.
  "cl-picker",
  "structure-keys",
  "version-menu",
  "panels-both",
  "draft-run-checks",
  // Block promotion (slice D) is experimental only.
  "promotion-details",
  "promote-confirm",
  "block-list",
  // Transition intent is experimental only.
  "action-flow-intent-note",
  // The authorization safeguards are experimental only.
  "agent-eligibility",
  "restored-elsewhere",
  "pending-commitments",
  // Local agent-facing discovery is experimental only.
  "composer.local-discovery/",
  "discovery-resolution",
  // The Interactive Playground is experimental only.
  "composer.playground-trace/",
  "pg-agent-says",
  "projects-playground-entry",
  // State, transition and dialog authoring are experimental only.
  "states-editor",
  "action-flow",
  "edit-states",
  // P2b (independent review N8): the A2UI version selector, the 1.0 authoring path and its protocol approvals, the
  // Corpus and its probes, the action-message diagnostics, and the native Spinner and Skeleton (B1) are
  // experimental only. A default build renders A2UI 0.9.1 alone, and draws those two through wireframe. Each of
  // these is present in the experimental artifact (a marker that minification would remove proves nothing).
  "a2ui-version-select",
  "version-switch-notice",
  "Reference corpus at A2UI",
  "corpus-reference",
  "probe.spinner",
  "probe.skeleton",
  "__a2uiActionMessages",
  "approve-protocol",
  "approves each A2UI version separately",
  "ended when it was withdrawn",
  "does not approve it",
  "person-here",
  "Now showing A2UI",
  '"data-slot":"spinner"',
  '"data-slot":"skeleton"',
  // Not "motion-reduce:animate-none": the shadcn/ui contract's own guidance names that class in prose, so the
  // default artifact carries it as text. The native renders' own class lists are the markers instead.
  "size-4 animate-spin motion-reduce:animate-none",
  "bg-accent animate-pulse motion-reduce:animate-none",
  // S1a: the authority's shared rules (@dspack-studio/composer-core/authority) are imported by the experimental
  // workspace only. Their safety issue codes are string values, which minification keeps, and each is present in
  // the experimental artifact.
  "private-unmasked",
  "password-not-private",
  "password-undeclared",
  // D1.1a (AC35): the truthful workspace's own strings, each present in the experimental artifact: the scope label,
  // the Publish panel, the version bar, the sample world's collision notice, and the approval wording.
  "This device only",
  "Publishing needs a connected authority",
  "publication-note",
  "publish-this-version",
  "version-bar",
  "sample-skipped",
  "draft-below",
  "agent-eligibility-private",
  "Approved in the sample",
  // C5a and C5b (docs/repositioning/d1-publication/c5/C5-RECORD.md): shadcn/ui's form controls drawn natively, the
  // shown mode, the note that says why a shown control does not change, and their stylesheet are experimental only.
  // A default build draws those names through wireframe, and its Select as before. Each marker is present in the
  // experimental artifact: the event's name, two of the renders' slots and one class list, the guard's attributes,
  // the note's words and test ids, and a rule only the form controls' (prefixed) stylesheet compiles.
  "dspack:shown-press",
  '"data-slot":"radio-group"',
  '"data-slot":"switch-thumb"',
  "sf:aspect-square sf:h-4 sf:w-4 sf:shrink-0 sf:cursor-default sf:rounded-full",
  "data-shown-component",
  "Presented(Select)",
  "Shown as designed",
  "corpus-shown",
  ".sf\\:translate-x-4{",
  // A3 (docs/repositioning/d1-publication/functional/A3.md): the screen-to-composition conversion is experimental
  // only. Each marker is present in the experimental artifact: the Reuse entry and its words, the report dialog, the
  // composition Inspector's provenance line, the conversion's example title and the record's digest form.
  "bw-make-composition",
  "Make a composition from this screen",
  "bw-convert",
  "conversion-made-from",
  "As kept from Build",
  "sha256:loader-json/1",
  // A4 (docs/repositioning/d1-publication/functional/A4.md): data-field authoring is experimental only. Each marker is
  // present in the experimental artifact: the data-fields panel and its form, the removal refusal's words, the repeat
  // control, the edit guard's words, and the remaining-authoring list's coverage note.
  "add-data-field",
  "Add a data field",
  "data-fields-said",
  "is still used, so it was not removed",
  "repeat-control",
  "Repeat for each item",
  "is not a data field of this composition",
  "conversion-coverage",
  // A5 (docs/repositioning/d1-publication/functional/A5.md): an own project's Agents and its agent simulation are
  // experimental only. Each marker is present in the experimental artifact: the project's way into Agents, the
  // simulation's head and banner, its surface, the approval section's eligibility distinctions and a step's words.
  "project-agents-open",
  "Try it as an agent would",
  // ASCII only: the bundler writes "·" as \xb7, so a marker with it would never match.
  "Agent simulation",
  "simulation-banner",
  "sim-surface",
  "agent-distinctions",
  "An agent would choose from these descriptions",
  // A5 corrections (A5.md section 13): the simulation's failure, set-aside and description-gap states.
  "sim-unreadable",
  "sim-set-aside",
  "sim-form-knows-more",
  "Consequential: an agent cannot commit this from a composition alone.",
  // A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md): Save a copy, Restore a copy, What arrived and the
  // restore's recovery are experimental only. Each marker is present in the experimental artifact: the dialogs' test
  // ids and headings, the fallback's file name, the restore lock's name, the recovery rows and the Compositions line.
  "save-copy-dialog",
  "save-blocked-alert",
  "This project cannot be saved yet",
  "-screens-and-journeys",
  "what-arrived",
  "Before an agent can use them",
  "Kept, but this build cannot open it",
  "composer.experimental.restore.",
  "restore-rows",
  "restore-line",
  "Restored copy",
  // A6.3b correction F-3 (A6.3b.md section 22): what an unexpected restore failure says (its ASCII part).
  "The restore stopped because of a problem Composer didn",
  // The recovery UX correction R-1 (RECOVERY-UX.md RU-RD-6): what an unexpected failure of Finish restoring or Remove
  // what was copied says (their ASCII parts).
  "use Finish restoring again",
  "use Remove what was copied again",
  // The interaction-readiness increment (INTERACTION-READINESS.md RL1-D7): what a check for unfinished restores that
  // stopped says (its ASCII part).
  "check for unfinished restores",
]);
for (const file of readdirSync(sidecars).filter((f) => f.endsWith(".blocks.json"))) {
  const doc = JSON.parse(readFileSync(join(sidecars, file), "utf8"));
  for (const block of doc.blocks ?? []) markers.add(block.id);
}

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
};
try {
  walk(out);
} catch {
  console.error(`check-default-artifact: ${out} is missing; run pnpm --filter composer build first`);
  process.exit(1);
}
if (!files.some((f) => f.endsWith("index.html"))) {
  console.error("check-default-artifact: out/index.html is missing");
  process.exit(1);
}
const offenders = [];
for (const file of files) {
  if (!/\.(js|html|json|txt|css)$/.test(file)) continue;
  const body = readFileSync(file, "utf8");
  for (const marker of markers) if (body.includes(marker)) offenders.push(`${file.slice(composer.length)} contains ${marker}`);
}
if (offenders.length > 0) {
  console.error(`check-default-artifact: the default build carries interface-block code:\n  ${offenders.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-default-artifact: ${files.length} files clean of ${markers.size} markers`);
