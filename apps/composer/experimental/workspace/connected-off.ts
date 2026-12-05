/**
 * What every build except the local-only artifact gets in place of ./connected (next.config.mjs replaces the import):
 * no client, no connection, no request. The workspace stays in device-only mode ("This device only"), as D1.1a built
 * it. Type imports below are erased at build time; nothing of ./connected reaches the bundle through them.
 */
import type { ReactNode } from "react";
import type { LoadedLibrary } from "./runtime";
import type { Connection, ConnectionState, DialogSpec, View, ViewInput } from "./connected/index";

export const LOCAL_RUNNER = false;
export const SCOPE_LABEL = "";
export const CONNECTED_CSS = "";
export const AGENTS_CSS = "";
export type { Connection, ConnectionState, DialogSpec, KeyKind, Outcome, Place, Protocol, PublicationRecord, Reference, Status, Target } from "./connected/index";

export function createConnection(): Connection | null {
  return null;
}
export function useConnectionState(_c: Connection | null): ConnectionState | null {
  return null;
}
export async function adoptStored(loaded: LoadedLibrary, _stored: unknown): Promise<{ loaded: LoadedLibrary; added: string[] }> {
  return { loaded, added: [] };
}
export function viewOf(_i: ViewInput): View | null {
  return null;
}
export function shortOf(..._a: unknown[]): string {
  return "";
}
export function approvedThere(..._a: unknown[]): boolean {
  return false;
}
export function approvalRequest(): string {
  return "";
}
export async function copyText(): Promise<boolean> {
  return false;
}
export function ConnectedPanel(_p: Record<string, unknown>): ReactNode {
  return null;
}
export function ConnectedDialog(_p: Record<string, unknown>): ReactNode {
  return null;
}
export function PersonLabel(_p: Record<string, unknown>): ReactNode {
  return null;
}
export function ConnectedAgents(_p: Record<string, unknown>): ReactNode {
  return null;
}
export function chooseAgents(..._a: unknown[]): void {}
