/**
 * The representative authority startup (S1a's startup gate, B1): what a server authority built on this engine does
 * before it serves anything. At module scope, inside the Worker's startup phase:
 *   - the gate preparation built with the authority (generated/prepared-gates.json), verified against its trusted
 *     lock (prepared-gates.lock.json) and loaded, never replaced by compiling at runtime if it does not verify;
 *   - both governors (A2UI 0.9.1 and 1.0) from the server-bundled contract and profile, sharing it, under the
 *     server's toolchain, which names the artifact;
 *   - the packaged compositions loaded against that contract;
 *   - the shared authority rules (composer-core/authority) imported and ready.
 * A request then runs every packaged check, and evaluates agent eligibility for each approved packaged version as
 * a server would: with no packaged approval counted and an empty record. Nothing is stored; there is no binding.
 */
import { countCodeGeneration, startupCounter } from "./codegen-counter";
import { EMPTY_AUTHORITY, evaluateEligibility } from "@dspack-studio/composer-core/authority";
import { recheck } from "@dspack-studio/composer-core/compositions";
import { builtGovernors, packaged, runChecks, VERSIONS } from "./engine";
import artifact from "../generated/prepared-gates.json";
import lock from "../prepared-gates.lock.json";

// No fallback: if the artifact does not verify, startup fails here.
const govs = await builtGovernors(artifact, lock);
const library = await packaged();
const startupCodeGeneration = startupCounter ? startupCounter.count : null;
const generated = startupCounter ?? countCodeGeneration();
const atStartup = generated.count;

export default {
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === "/ready") return new Response("ready");
    const results = await runChecks(govs, library);
    const eligibility: Record<string, unknown> = {};
    for (const v of VERSIONS) {
      for (const c of library.filter((d) => d.status === "approved")) {
        const check = { definition: c, approval: (await recheck(govs[v], c)).approval ?? null };
        const e = await evaluateEligibility({ definition: c, host: undefined, check, governor: govs[v], authority: { available: true }, record: EMPTY_AUTHORITY, approvalGeneration: 0, promotionBlockers: [], packagedApproval: null });
        eligibility[`${c.id}@${c.version}/${v}`] = { eligible: e.eligible, findings: e.findings };
      }
    }
    return Response.json({ results, eligibility, startupCodeGeneration, codeGenerationDuringRequest: generated.count - atStartup });
  },
};
