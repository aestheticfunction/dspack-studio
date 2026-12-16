/**
 * A6.2-D5: the saver over four stored records.
 * FAILING-FIRST STUB: the signature is final; the body is not written yet.
 */
import type { ReadResult } from "../workspace/storage";
import type { CompositionsSection, PackagedReferences, ReferenceId, Refusal } from "./contract";
import type { History } from "./history";

export type SavedKind = "versions" | "drafts" | "promotions" | "conversions";
export type FourKindReader = (kind: SavedKind) => ReadResult<unknown>;
export type UnreadableStatus = "malformed" | "incompatible" | "unavailable";

export type SaveStop =
  | { code: "content-unreadable"; record: "versions" | "drafts"; status: UnreadableStatus }
  | { code: "promotions-unreadable"; status: UnreadableStatus }
  | { code: "conflicting-definitions"; composition: string; version: number }
  | { code: "version-rules"; composition: string; rule: "more-than-one-draft" | "draft-not-highest" }
  | { code: "content-unrepresentable"; composition: string; version: number }
  | { code: "promotion-unrepresentable"; composition: string }
  | { code: "self-check"; refused: Refusal[] };
export type SaveQualification = { code: "conversions-not-included"; status: UnreadableStatus } | { code: "history-incomplete" };
export type SaveNote =
  | { code: "identical-duplicate"; record: "versions" | "drafts"; composition: string; version: number }
  | { code: "leftover-draft-copy"; composition: string; version: number }
  | { code: "provenance-without-composition"; record: "promotions" | "conversions"; composition: string };
export interface SaveCounts {
  compositions: number;
  versions: number;
  finalized: number;
  drafts: number;
  promoted: number;
  converted: number;
}
export type SaveResult =
  | { ok: true; section: CompositionsSection; qualifications: SaveQualification[]; notes: SaveNote[]; counts: SaveCounts }
  | { ok: false; stops: SaveStop[] };

export interface SaveInput {
  reference: ReferenceId;
  baseSha256: string;
  history: History;
  read: FourKindReader;
  packaged: PackagedReferences;
  vocabulary: Record<string, unknown>;
}

export async function buildCompositionsSection(_input: SaveInput): Promise<SaveResult> {
  throw new Error("A6.2 failing-first stub: not implemented");
}
