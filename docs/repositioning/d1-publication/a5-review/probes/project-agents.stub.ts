/**
 * A5 INDEPENDENT REVIEW (reviewer's failing-first stub; not part of the candidate). Placed over
 * apps/composer/experimental/workspace/project-agents.ts, with discovery.ts taken from main (caae8de), to reproduce the
 * failing-first unit run of project-agents.test.ts. Its imports were the candidate module's own import lines, kept so
 * the test file compiles; every constant is empty and every function throws "A5 stub". Both files were restored with
 * `git checkout` afterwards (results/runs/failing-first-unit-reproduced.txt).
 */
type Json = Record<string, any>;
export const SIMULATION_BANNER = "";
export const YOU_CHOOSE = "";
export const NO_MODEL = "";
export const CONSEQUENTIAL = "";
export const NO_TASK = "";
export const NOTHING_SENT = "";
export const SENDS_NOTHING = "";
export const MADE_FROM_NOTE = "";
export type ReasonPlace = "checks" | "design" | "examples";
export interface ReasonPath { place: ReasonPlace | null; words: string | null }
export interface AgentFacing { [k: string]: any }
export interface RefusalInput { [k: string]: any }
const stub = (): never => { throw new Error("A5 stub"); };
export function words(_n: string): string { return stub(); }
export function reasonPath(_r: any, _s: any): ReasonPath { return stub(); }
export function purposeBeyond(_t: string, _p: any): string | null { return stub(); }
export function cardPath(_r: any, _s: any): any { return stub(); }
export function describedInWords(_d: any): AgentFacing { return stub(); }
export const guardWords = (_g: any): string => stub();
export function examplesOffered(_c: any): Json[] { return stub(); }
export function fillIssues(_c: any, _d: any): string[] { return stub(); }
export function refusalSaid(_c: any, _i: any, _r: any, _l: any): any { return stub(); }
export function wouldSend(_c: any, _e: any, _p: any): any { return stub(); }
export function madeFromWords(_s: string, _d: string): string { return stub(); }
