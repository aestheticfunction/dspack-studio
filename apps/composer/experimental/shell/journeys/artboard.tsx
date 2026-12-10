"use client";

/**
 * The artboard: one screen at its real size, capped by the stage, scrolling inside its board when it is taller or wider
 * (V5.0 section 7: no artboard makes the page scroll sideways). In Edit it is readable and not operable (section 2); in
 * Walk through it is operable. A screen the design system refuses now is not drawn: the reason is, in plain words.
 */
import type { ReactNode } from "react";
import { ScreenCanvas, drawnAs, refusalWords, wireframeWords, type Drawn } from "./canvas";
import type { Screen } from "./screens";

export function Artboard({
  drawn,
  registryId,
  name,
  operable = false,
  onAction,
  system = "the design system",
  width,
  testId,
  children,
}: {
  drawn: Drawn | null;
  registryId: string | undefined;
  name: string;
  operable?: boolean;
  onAction?: (action: unknown) => void;
  system?: string;
  /** The board's largest width: 560 on the Storyboard, 760 on Screen. */
  width?: number;
  /** V6b: the canvas's test id (a draft's is `build-canvas-<n>`, as Build's results have always been). */
  testId?: string;
  children?: ReactNode;
}) {
  // The V5 review, condition V3: a screen drawn partly or wholly as a wireframe says so above its artboard.
  const wire = drawnAs(drawn, registryId);
  return (
    <div className="bw-artboard" data-testid="bw-artboard" data-drawn={wire ? (wire === "Drawn as a wireframe" ? "wireframe" : "partly-wireframe") : drawn?.ok ? "native" : undefined} style={width ? { ["--bw-board" as string]: `${width}px` } : undefined}>
      {wire && (
        <p className="bw-artboard__wire" data-testid="bw-artboard-wire">
          {wireframeWords(wire, system)}
        </p>
      )}
      {drawn?.ok ? (
        <ScreenCanvas emitted={drawn.emitted} registryId={registryId} operable={operable} onAction={onAction} label={operable ? name : undefined} name={name} testId={testId} />
      ) : (
        <div className="bw-artboard__refused" data-testid="bw-artboard-refused">
          <p className="bw-artboard__lead">Doesn’t pass the design system’s rules now</p>
          {drawn && <p>{refusalWords(drawn, system)}</p>}
          {children}
        </div>
      )}
    </div>
  );
}

/** The line above a screen's artboard: what it is, in the list's words. */
export function ScreenLine({ screen }: { screen: Screen }) {
  return (
    <p className="bw-line" data-testid="bw-screen-line">
      <span className="bw-line__what">{screen.reference ? "Example" : "Screen"}</span>
      <span className="bw-line__name">{screen.name}</span>
      {screen.purpose && <span className="bw-line__sentence">{screen.purpose}</span>}
    </p>
  );
}
