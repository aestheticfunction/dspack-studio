/**
 * Compositions: the data fields a designer declares on a draft (A4). Not implemented yet: this file only names the
 * operations, so that their acceptance tests (data-fields.test.ts) are written, and fail, first.
 */
import type { PropSpec, ValueSpec } from "../blocks/schema";
import type { CompositionDefinition } from "./schema";

export type DataFieldKind = "text" | "number" | "boolean" | "list";
export interface ItemFieldDeclaration {
  name: string;
  kind: "text" | "number";
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}
export interface DataFieldDeclaration {
  name: string;
  kind: DataFieldKind;
  required?: boolean;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  maxItems?: number;
  items?: ItemFieldDeclaration[];
}
export type ReferencePlace =
  | { kind: "content"; state: string; key: string; component: string; id?: string; slot: string }
  | { kind: "repeat"; state: string; key: string }
  | { kind: "condition"; state: string; key: string }
  | { kind: "guard"; state: string }
  | { kind: "payload"; action: string; node: string; entry: string }
  | { kind: "action-repeat"; action: string; node: string }
  | { kind: "constraint"; index: number };
export interface DataReference {
  path: string;
  field: string | null;
  item?: string;
  resolved: boolean;
  place: ReferencePlace;
}
export type DataFieldResult = { ok: true } | { ok: false; reason: string };
export type RemoveDataFieldResult = { ok: true } | { ok: false; reason: string; uses: DataReference[] };
export type RepeatResult = { ok: true; key: string; as: string } | { ok: false; reason: string };

const todo = (): never => {
  throw new Error("A4: not implemented");
};

export const dataFieldSpec = (_d: DataFieldDeclaration): PropSpec => todo();
export const dataFieldKind = (_spec: ValueSpec): DataFieldKind | null => todo();
export const dataFieldNameProblem = (_c: CompositionDefinition, _name: string): string | null => todo();
export const dataFieldProblem = (_c: CompositionDefinition, _d: DataFieldDeclaration): string | null => todo();
export const dataValueIssues = (_c: CompositionDefinition, _spec: PropSpec, _value: unknown): string[] => todo();
export const declareDataField = (_draft: CompositionDefinition, _d: DataFieldDeclaration, _example?: unknown): DataFieldResult => todo();
export const dataReferences = (_c: CompositionDefinition): DataReference[] => todo();
export const dataFieldUses = (_c: CompositionDefinition, _name: string): DataReference[] => todo();
export const unresolvedReferences = (_c: CompositionDefinition): DataReference[] => todo();
export const introducedUnresolved = (_before: CompositionDefinition, _after: CompositionDefinition): DataReference[] => todo();
export const removeDataField = (_draft: CompositionDefinition, _name: string): RemoveDataFieldResult => todo();
export const repeatableLists = (_c: CompositionDefinition): PropSpec[] => todo();
export const itemNameFor = (_c: CompositionDefinition, _list: string): string => todo();
export const repeatElement = (_draft: CompositionDefinition, _stateId: string, _key: string, _list: string): RepeatResult => todo();
export const listStanding = (_c: CompositionDefinition, _name: string): { repeated: boolean; unread: string[] } => todo();
