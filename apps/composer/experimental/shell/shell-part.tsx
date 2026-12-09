"use client";

/**
 * V4: the shell's experimental parts, behind one dynamic import (composer.tsx). Projects (the front door), a place's
 * page (its toolbar above Build's or Design system's views) and Build's workspace (V5) are drawn from here.
 *
 * The default build folds the import away, so none of this reaches it, and its application chunks stay byte for byte
 * as they were. Its webpack runtime keeps the same content under a new file name: the name hashes the chunk graph,
 * which the flag-gated import still touches (the V1 and V3 records note the same, docs/repositioning/d1-publication).
 * One import for every part keeps that to one change, not one per part.
 */
import type { ReactNode } from "react";
import { BuildWorkspace } from "./journeys/workspace";
import { PlacePage } from "./place-bar";
import { ProjectsHome } from "./projects-home";

export type ShellPartProps =
  | { part: "projects"; onOpen: () => void; onConnect: () => void; onSample: () => void; onPlayground: () => void }
  | { part: "place"; view: string; agent: boolean; onNavigate: (view: string) => void; children: ReactNode }
  | { part: "build"; onNavigate: (view: string) => void };

export function ShellPart(props: ShellPartProps) {
  if (props.part === "projects") return <ProjectsHome onOpen={props.onOpen} onConnect={props.onConnect} onSample={props.onSample} onPlayground={props.onPlayground} />;
  // V5: Build is a workspace of journeys and screens around V4.1's studio (journeys/workspace.tsx).
  if (props.part === "build") return <BuildWorkspace onNavigate={props.onNavigate} />;
  return (
    <PlacePage view={props.view} agent={props.agent} onNavigate={props.onNavigate}>
      {props.children}
    </PlacePage>
  );
}
