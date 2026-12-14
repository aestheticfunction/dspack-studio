/**
 * A5 corrections (B1, B2, S1, S2, O1; A5.md section 13): the simulation's asynchronous lifecycle, outside React.
 *
 * STUB, committed with the failing-first tests (simulation-lifecycle.test.ts): the interface the tests are written
 * against. Every method throws; the implementation follows in its own commit.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { authorizeReference, discover, resolve, type CompositionReference, type DiscoveryContext, type DiscoveryResult, type ReferenceAuthorization, type Resolution } from "./discovery";
import type { RefusalInput } from "./project-agents";

type Json = Record<string, any>;

/** The three operations an agent's request makes on this device, called as they are. */
export interface SimulationOps {
  discover: (ctx: DiscoveryContext) => Promise<DiscoveryResult>;
  authorizeReference: (ctx: DiscoveryContext, ref: CompositionReference) => Promise<ReferenceAuthorization>;
  resolve: (ctx: DiscoveryContext, ref: CompositionReference, input: { data: Json; state?: string }) => Promise<Resolution>;
}
export const REAL_OPS: SimulationOps = { discover: (ctx) => discover(ctx), authorizeReference, resolve };

export type Standing = { kind: "asking" } | { kind: "ok" } | { kind: "refused"; refusal: RefusalInput } | { kind: "unreadable"; during: "checking" | "showing" };

export interface Shown {
  reference: CompositionReference;
  definition: CompositionDefinition;
  input: { data: Json; state?: string };
  key: string;
  resolution: Resolution;
  selection: number;
}

export type Note =
  | { kind: "action"; words: string; consequential: boolean; context: Json; earlier: boolean }
  | { kind: "none"; label: string | null; earlier: boolean }
  | { kind: "shown"; press: ShownPress; earlier: boolean };

export interface SimulationState {
  chosen: CompositionReference;
  selection: number;
  epoch: number;
  found: DiscoveryResult | null;
  standing: Standing;
  example: string | null;
  data: Json;
  state: string | undefined;
  shown: Shown | null;
  showing: boolean;
  setAside: boolean;
  note: Note | null;
  said: string;
}

const stub = (what: string): never => {
  throw new Error(`A5 corrections stub: ${what}`);
};

export const sameRef = (a: CompositionReference, b: CompositionReference) => a.composition === b.composition && a.version === b.version && a.definitionSha256 === b.definitionSha256;
export const keyFor = (_ref: CompositionReference, _data: Json, _state: string | undefined): string => stub("keyFor");
export const visibleShown = (_s: SimulationState): Shown | null => stub("visibleShown");
export const showsEarlierData = (_s: SimulationState): boolean => stub("showsEarlierData");

export class SimulationLifecycle {
  constructor(_context: () => DiscoveryContext | null, _start: CompositionReference, _ops: SimulationOps = REAL_OPS) {}
  get state(): SimulationState {
    return stub("state");
  }
  subscribe = (_listener: () => void): (() => void) => stub("subscribe");
  attach(): void {
    stub("attach");
  }
  detach(): void {
    stub("detach");
  }
  select(_ref: CompositionReference): void {
    stub("select");
  }
  revised(): void {
    stub("revised");
  }
  evaluate(): Promise<void> {
    return stub("evaluate");
  }
  loadExample(_id: string | null): void {
    stub("loadExample");
  }
  setData(_data: Json): void {
    stub("setData");
  }
  show(): Promise<void> {
    return stub("show");
  }
  explain(_event: { name: string; surfaceId: string; sourceComponentId: string; context?: Json }, _pressed: string | null): void {
    stub("explain");
  }
  noteNone(_label: string | null): void {
    stub("noteNone");
  }
  noteShown(_press: ShownPress): void {
    stub("noteShown");
  }
}
