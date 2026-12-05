"use client";

/**
 * D1.3a: a project's Compositions destination (docs/repositioning/d1-publication/d13a/DESIGN.md, sections 3 and 6).
 * The shell reaches it through a dynamic import behind the literal experimental flag, so a default build has none of
 * it. A project on a packaged design system opens the workspace in that project's own context; any other project
 * says why it has no compositions, and stores nothing.
 */
import { ProtocolWorkspace } from "./library";
import { projectContext } from "./context";

type ProjectLike = { id: string; name: string; source: { kind: string; referenceId?: string; [field: string]: unknown } };

const REASON: Record<"example" | "source" | "id", string> = {
  example: "An Example is not kept, so it has no compositions: anything made here would be lost when it closes. Duplicate it into your projects to keep a copy and compose with it.",
  source:
    "Compositions need a packaged design system, shadcn/ui or Astryx: its contract checks a composition and its renderers draw it. This project’s vocabulary is imported or comes from a repository, so Composer has neither here.",
  id: "This project’s identifier cannot hold compositions on this device.",
};

export function ProjectCompositions({ project, example, onDuplicate }: { project: ProjectLike; example: boolean; onDuplicate: () => void }) {
  const resolved = projectContext(project, { example });
  if (resolved.ok) return <ProtocolWorkspace context={resolved.context} />;
  return (
    <div className="af-page" style={{ paddingTop: "clamp(20px,3vw,32px)" }}>
      <h1 style={{ fontSize: 22, margin: "0 0 12px" }}>Compositions</h1>
      <p data-testid="compositions-unavailable" data-reason={resolved.reason} style={{ maxWidth: "65ch", color: "var(--fg-body)", margin: "0 0 12px" }}>
        {REASON[resolved.reason]}
      </p>
      {resolved.reason === "example" && (
        <button className="st-btn" onClick={onDuplicate} data-testid="compositions-duplicate">
          Duplicate into your projects
        </button>
      )}
    </div>
  );
}
