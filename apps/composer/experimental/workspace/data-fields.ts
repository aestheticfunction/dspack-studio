/**
 * A4: the designer's words for data fields. Not implemented yet: this file only names what the acceptance tests
 * (data-fields.test.ts) use, so that they are written, and fail, first.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";

const todo = (): never => {
  throw new Error("A4: not implemented");
};

export const fieldNameFrom = (_label: string): string => todo();
export const kindLabel = (_spec: unknown): string => todo();
export const usesInWords = (_c: CompositionDefinition, _name: string): string[] => todo();
export const removalRefusal = (_c: CompositionDefinition, _name: string): string | null => todo();
