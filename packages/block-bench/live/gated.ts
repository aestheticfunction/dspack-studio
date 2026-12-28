/**
 * What each gated attempt of a build failed on, and what the next attempt was told, read from the pipeline's own audit
 * report. LIVE-PILOT-REPORT.md (section 8) makes recording it a condition of any further paid evaluation.
 *
 * It is kept beside a cell's record and never in it: the Phase 1B log keeps no repair text (dry-run.test.ts). Only a
 * run whose requests are synthetic writes it down.
 */
import type { AuditReportV1 } from "@aestheticfunction/dspack-gen";

export interface GateFailure {
  /** The surface gate that refused the attempt; `emitter` when the gates passed and A2UI could not carry the surface; `adapter` when there was no surface. */
  gate: "S1" | "S2" | "S3" | "emitter" | "adapter";
  /** The governance rule's id (S3). S1 and S2 have no codes: their message says what was wrong. */
  rule?: string;
  path?: string;
  component?: string;
  message: string;
}

export interface GatedAttempt {
  /** From 1. */
  attempt: number;
  passed: boolean;
  failures: GateFailure[];
  /** The exact message the next attempt was given; absent when there was no next attempt. */
  repair?: string;
}

export interface VersionResult {
  version: string;
  passed: boolean;
  /** Whether the emitted messages were checked as instances of this version's catalog, or its catalog alone was. */
  instancesGated: boolean;
  failures: Array<{ gate: string; errors: string[] }>;
}

export interface GatedEvidence {
  attempts: GatedAttempt[];
  /** Absent when no attempt passed the gates. */
  emission?: { refusal?: string; warnings: string[]; versions: VersionResult[] };
}

/** Where an S1 or S2 error says it is: `$.root.children[0]: …`, `(root) …` or `/root/children/0 …`. */
const where = (error: string): string | undefined => /^(\$[^\s:]*(?=:)|\(root\)|\/\S*)/.exec(error)?.[0];

export function versionResults(report: Pick<AuditReportV1, "emitted">): VersionResult[] {
  return (report.emitted?.validations ?? []).map((v) => ({
    version: v.a2uiVersion ?? "",
    passed: v.gates.every((g) => g.pass),
    instancesGated: v.instancesGated === true,
    failures: v.gates.filter((g) => !g.pass).map((g) => ({ gate: g.gate, errors: [...(g.errors ?? [])] })),
  }));
}

export function gatedEvidence(report: AuditReportV1): GatedEvidence {
  const attempts = report.attempts.map((a): GatedAttempt => {
    const failures: GateFailure[] = [];
    if (a.adapterError !== undefined) failures.push({ gate: "adapter", message: a.adapterError });
    for (const gate of a.gates ?? []) {
      if (gate.status !== "FAIL" || gate.gate === "S3") continue;
      for (const message of gate.errors ?? []) {
        const path = where(message);
        failures.push({ gate: gate.gate, ...(path ? { path } : {}), message });
      }
    }
    for (const f of a.findings ?? []) {
      if (f.level === "error") failures.push({ gate: "S3", rule: f.ruleId, path: f.location.path, component: f.location.component, message: f.message });
    }
    if (a.representability) failures.push({ gate: "emitter", message: a.representability.refusal });
    // One message for each failed attempt that had another after it, in order (runPipeline).
    const repair = report.repairMessages[a.index];
    return { attempt: a.index + 1, passed: failures.length === 0, failures, ...(repair !== undefined ? { repair } : {}) };
  });
  const emitted = report.emitted;
  return {
    attempts,
    ...(emitted ? { emission: { ...(emitted.refusal !== undefined ? { refusal: emitted.refusal } : {}), warnings: emitted.warnings.map((w) => w.code), versions: versionResults(report) } } : {}),
  };
}
