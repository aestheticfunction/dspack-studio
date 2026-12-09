"use client";

/**
 * V5 (docs/repositioning/d1-publication/v5/V5.0.md, section 11, criterion 6): Export catalog is Design system's, not
 * Build's. The same export Preview made (app/catalog-export.ts), with the beta's per-surface action manifest when it can
 * be built (docs/blocks/HOST-ACTIONS.md), as Preview's experimental branch did; otherwise the plain export, which binds
 * nothing. Experimental only: Design system's toolbar (place-bar.tsx) holds it, and a default build keeps Preview's.
 */
import { catalogBundle, downloadCatalog } from "../../app/catalog-export";
import { useComposer } from "../../app/state";

export function ExportCatalog() {
  const { contract, emit, manifest, activeProject, blockProvenanceFor } = useComposer();
  const ready = !!emit?.catalog;
  const exportNow = () => {
    if (!emit) return;
    const name = manifest?.name ?? "a2ui";
    const bundle = catalogBundle(emit, new Date().toISOString());
    const provenance = activeProject ? blockProvenanceFor(activeProject.id) : {};
    const examples = (contract?.examples as Array<{ id?: unknown; surface?: unknown }> | undefined) ?? [];
    void import("../blocks-runtime")
      .then((runtime) => runtime.withActionManifest(bundle, { surfaces: emit.surfaces ?? [], examples, provenance }))
      .then(
        (withManifest) => downloadCatalog(withManifest, name),
        () => downloadCatalog(bundle, name),
      );
  };
  return (
    <button
      type="button"
      className="pl__export"
      aria-disabled={!ready || undefined}
      onClick={() => ready && exportNow()}
      title="Download the design system's A2UI catalog and the project's screens as A2UI messages, as JSON"
      data-testid="export-catalog"
    >
      Export catalog
    </button>
  );
}
