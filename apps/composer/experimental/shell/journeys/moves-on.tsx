"use client";

/** V5-3 (V5.0 section 3): what moves a step on. Drawn in the step's Inspector. */
import type { Flow, FlowStep } from "@dspack-studio/composer-core";
import type { Screen } from "./screens";

export function MovesOnField(_: { journey: Flow; step: FlowStep; number: number; screen: Screen | null; onSave: (patch: Partial<FlowStep>) => Promise<void> }) {
  return null;
}
