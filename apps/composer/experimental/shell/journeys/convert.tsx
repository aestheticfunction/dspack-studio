"use client";

/**
 * A3: making a composition from a kept screen (docs/repositioning/d1-publication/v5/CONVERSION.md, section 6;
 * functional/A3.md). Opened from the screen Inspector's Reuse section, the one place that offers it.
 *
 * The dialog shows, before anything is made: what carries over, what is drawn but not sent, what is left to author,
 * what is drawn as a wireframe, and what stands between the draft and approval; or why the screen is not converted and
 * what to do instead. Reading it changes nothing: the plan is a read, and Cancel or Escape leaves the project exactly as
 * it was. "Make the draft" stores the draft and the record of where it came from together, or neither.
 *
 * The composition runtime is loaded when the dialog opens (workspace/convert-run.ts), so Build does not carry it.
 */
import { useEffect, useRef, useState } from "react";
import { Modal } from "../shell-ui";
import type { WorkspaceContext } from "../../workspace/context";
import type { ConversionSession } from "../../workspace/convert-run";
import type { Screen } from "./screens";

export interface ConversionDialogProps {
  screen: Screen;
  context: WorkspaceContext;
  /** What the project accepted in Build: its block provenance and its examples. */
  accepted: { provenance: Record<string, unknown>; examples: ReadonlyArray<{ id?: unknown; name?: unknown; surface?: unknown }> };
  onClose: () => void;
  /** Open a composition's version in Compositions; `made` when it was made just now. */
  onOpenComposition: (id: string, version: number, made?: true) => void;
  /** Start a composition from the screen's block, in Compositions. */
  onUseBlock: () => void;
  /** Show the screen itself. */
  onOpenScreen: () => void;
}

type Read = { state: "reading" } | { state: "failed" } | { state: "ready"; session: ConversionSession };

export function ConversionDialog({ screen, context, accepted, onClose, onOpenComposition, onUseBlock, onOpenScreen }: ConversionDialogProps) {
  const [read, setRead] = useState<Read>({ state: "reading" });
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let live = true;
    import("../../workspace/convert-run")
      .then((m) => m.openConversion({ context, screen, accepted }))
      .then(
        (session) => live && setRead({ state: "ready", session }),
        () => live && setRead({ state: "failed" }),
      );
    return () => {
      live = false;
    };
    // The dialog is opened for one screen and reads once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const session = read.state === "ready" ? read.session : null;
  const plan = session?.plan ?? null;
  const already = session?.already ?? [];
  const make = async () => {
    if (!session || making) return;
    setMaking(true);
    setFailed(null);
    const made = await session.make().catch(() => ({ ok: false as const, reason: "it could not be written" }));
    if (made.ok) {
      onOpenComposition(made.id, made.version, true);
      return;
    }
    setMaking(false);
    setFailed(made.reason.replace(/^the draft was not made: /, ""));
  };

  const refusals = session?.refusals ?? [];
  const words = session?.words ?? null;
  const said =
    read.state === "reading"
      ? "Reading this screen…"
      : read.state === "failed"
        ? "This screen could not be read."
        : plan!.outcome === "made"
          ? `A draft can be made. ${words!.authoring.length} ${words!.authoring.length === 1 ? "thing is" : "things are"} left for you to author.`
          : "A composition can’t be made from this screen as it is.";

  return (
    <Modal
      title="Make a composition from this screen"
      description={
        <>
          A composition is a screen an agent fills with data, approved before agents use it. Making one from “{screen.name}” gives a new draft; the screen stays as it is.
        </>
      }
      onClose={onClose}
      testId="bw-convert"
      wide
      initial={cancel}
    >
      <p className="bw-convert__said" role="status" data-testid="bw-convert-status">
        {said}
      </p>
      <div className="bw-convert__body" data-testid="bw-convert-report" data-outcome={plan?.outcome ?? read.state}>
        {already.length > 0 && (
          <div className="bw-convert__already" data-testid="bw-convert-already">
            {already.length === 1 ? (
              <p>
                A composition was already made from this screen: “{already[0]!.name}”, on {already[0]!.day}.{plan?.outcome === "made" ? " Making another gives a separate draft with its own name." : ""}
              </p>
            ) : (
              <>
                <p>
                  {already.length} compositions were already made from this screen.{plan?.outcome === "made" ? " Making another gives a separate draft with its own name." : ""}
                </p>
                <ul className="bw-convert__list">
                  {already.map((c) => (
                    <li key={c.id}>
                      <button type="button" className="bw-link" onClick={() => onOpenComposition(c.id, c.version)}>
                        Open “{c.name}”
                      </button>{" "}
                      · {c.day}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {read.state === "failed" && <p className="bw-warn">Close this and try again. Nothing was changed.</p>}

        {plan?.outcome === "refused" && (
          <section aria-labelledby="bw-convert-h-refused" data-testid="bw-convert-refused">
            <h3 className="bw-convert__h" id="bw-convert-h-refused">
              Why it can’t be made
            </h3>
            <ul className="bw-convert__list">
              {refusals.map((r, i) => (
                <li key={i}>
                  {r.reason} <span className="bw-convert__offer">{r.offer}</span>
                </li>
              ))}
            </ul>
            <p className="bw-dim">No draft was made, and the screen and its journeys are as they were.</p>
          </section>
        )}

        {plan?.outcome === "unloadable" && (
          <section aria-labelledby="bw-convert-h-refused" data-testid="bw-convert-refused">
            <h3 className="bw-convert__h" id="bw-convert-h-refused">
              Why it can’t be made
            </h3>
            <p>A composition could not be read back from this screen as it stands, so no draft is made.</p>
            <details className="bw-technical">
              <summary>Technical details</summary>
              <p className="bw-dim" data-testid="bw-convert-unloadable">
                {plan.reason}
              </p>
            </details>
          </section>
        )}

        {plan?.outcome === "made" && words && (
          <>
            <Part id="carried" title="What carries over" items={words.carried} />
            <Part id="not-sent" title="Drawn, but not sent" items={words.notSent} />
            <Part id="authoring" title="Left for you to author" items={words.authoring} />
            <Part id="wireframe" title="Drawn as a wireframe" items={words.wireframe} />
            <section aria-labelledby="bw-convert-h-approval" data-testid="bw-convert-approval">
              <h3 className="bw-convert__h" id="bw-convert-h-approval">
                Before it can be approved
              </h3>
              <ul className="bw-convert__list">
                {words.approval.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                <li data-testid="bw-convert-checks" data-checks={plan.checks.ok ? "pass" : "fail"}>
                  {plan.checks.ok
                    ? `Its checks pass as it stands, for A2UI ${plan.messageVersion}. Approving it is still a step you take in Compositions.`
                    : plan.report.checksCanPass
                      ? `Its checks do not pass yet, for A2UI ${plan.messageVersion}. Its Checks tab in Compositions says why.`
                      : `Checked as it stands, for A2UI ${plan.messageVersion}: its checks do not pass yet.`}
                  {!plan.checks.ok && (
                    <details className="bw-technical">
                      <summary>Technical details</summary>
                      <p className="bw-dim" data-testid="bw-convert-check-reason">
                        {plan.checks.reason}
                      </p>
                    </details>
                  )}
                </li>
              </ul>
            </section>
            <p className="bw-dim" data-testid="bw-convert-separate">
              The screen and the draft are separate from then on. Changing one never changes the other, and the screen stays in its journeys as it is.
            </p>
          </>
        )}
      </div>

      {failed && (
        <p className="bw-error" role="alert" data-testid="bw-convert-failed">
          The draft was not made: {failed}. Nothing was changed.
        </p>
      )}

      <div className="sh-dialog__actions bw-convert__actions">
        <button ref={cancel} type="button" className="sh-btn" onClick={onClose} data-testid="bw-convert-cancel">
          {plan && plan.outcome !== "made" ? "Close" : "Cancel"}
        </button>
        {refusals.some((r) => r.way === "screen") && (
          <button type="button" className="sh-btn" onClick={onOpenScreen} data-testid="bw-convert-open-screen">
            Open this screen
          </button>
        )}
        {refusals.some((r) => r.way === "block") && (
          <button type="button" className="sh-btn sh-btn--primary" onClick={onUseBlock} data-testid="bw-convert-block">
            From a block…
          </button>
        )}
        {already.length === 1 && (
          <button type="button" className={`sh-btn${plan?.outcome === "made" ? "" : " sh-btn--primary"}`} onClick={() => onOpenComposition(already[0]!.id, already[0]!.version)} data-testid="bw-convert-open-existing">
            Open “{already[0]!.name}”
          </button>
        )}
        {plan?.outcome === "made" && (
          <button type="button" className="sh-btn sh-btn--primary" aria-disabled={making || undefined} onClick={() => void make()} data-testid="bw-convert-make">
            {making ? "Making the draft…" : already.length > 0 ? "Make another draft" : "Make the draft"}
          </button>
        )}
      </div>
    </Modal>
  );
}

function Part({ id, title, items }: { id: string; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={`bw-convert-h-${id}`} data-testid={`bw-convert-${id}`}>
      <h3 className="bw-convert__h" id={`bw-convert-h-${id}`}>
        {title}
      </h3>
      <ul className="bw-convert__list">
        {items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
