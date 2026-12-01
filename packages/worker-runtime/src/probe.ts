/**
 * The S0 runtime probe, made permanent (docs/repositioning/s0/runtime-probe). One bundle per mode, chosen at build
 * time (`__MODE__`):
 *   request            governors built inside the request                    (negative control: refused)
 *   startup            built at module scope, validators compiled lazily     (negative control: refused at gates)
 *   startup-par        the same, both governors before the first await       (negative control: refused at gates)
 *   startup-eager      built at module scope with compile: "eager"           (must equal Node)
 *   startup-par-eager  the same, both governors before the first await       (must equal Node)
 * The original probe set a global flag in a patched copy of composer-core; here the option is composer-core's own.
 */
import { countCodeGeneration } from "./codegen-counter";
import { governors, governorsTogether, packaged, runChecks, whatIfContract, type Governors } from "./engine";

declare const __MODE__: "request" | "startup" | "startup-par" | "startup-eager" | "startup-par-eager";
/** The comparison's control: the same Worker built from the workspace's What-if contract instead. */
declare const __WHAT_IF__: boolean;
const contract = __WHAT_IF__ ? whatIfContract() : undefined;

let started: Governors | null = null;
let startupError: string | null = null;
if (__MODE__ !== "request") {
  const compile = __MODE__.endsWith("eager") ? "eager" : "lazy";
  try {
    started = __MODE__.includes("par") ? await governorsTogether(compile) : await governors(compile, contract);
  } catch (error) {
    startupError = String((error as Error)?.message ?? error).slice(0, 300);
  }
}
// From here on, every attempt to generate code is counted: none may happen while a request is served.
const generated = countCodeGeneration();

export default {
  async fetch(): Promise<Response> {
    let fatal: string | null = null;
    let results: unknown = null;
    try {
      const govs = __MODE__ === "request" ? await governors("lazy") : started;
      if (!govs) throw new Error("no governors: startup failed");
      // The compositions are always the packaged ones, bound to the packaged contract; a What-if changes the rules only.
      results = await runChecks(govs, await packaged());
    } catch (error) {
      fatal = String((error as Error)?.message ?? error).slice(0, 300);
    }
    return Response.json({ mode: __MODE__, startupError, fatal, results, codeGenerationDuringRequest: generated.count });
  },
};
