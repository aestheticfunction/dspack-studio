/**
 * The duplicated routing, exhaustively. `route` is this review's own reading of where a follow-up goes, written from
 * workspace.tsx (which model), state.tsx `runBuild` (which home, and which provider goes with it) and the agent
 * (apps/agent/src/project.ts `runProject`, `runInlineGenerate`; `adapterFor`), and NOT from disclosure.ts. It is compared
 * with the candidate's `followUpTo`/`followSends` for every combination. Run from apps/composer with vitest.
 */
import { expect, it } from "vitest";
import { composerCopy, followSends, followUpModel, followUpTo, ollamaSaved } from "../disclosure";
import { providerCopy } from "./build-view";

type Stored = { ollama: string | null; openai: string | null }; // the remembered base URL, or none
const OWN = ["hosted-ai", "scripted", "ollama:a", "ollama:b", "openai:a", "openai:b", "anthropic:c"];
const local = (r: string) => r.startsWith("ollama:") || r.startsWith("openai:");

/** Where the request is answered. */
function route(own: string, offered: string[], chosen: string, folder: boolean, stored: Stored): string {
  const ref = offered.includes(own) ? own : chosen;                                  // workspace.tsx
  const provider = local(chosen)                                                      // state.tsx, providerConfig
    ? { kind: chosen.split(":")[0] as "ollama" | "openai", model: chosen.split(":")[1]!, url: stored[chosen.split(":")[0] as "ollama" | "openai"] }
    : null;
  if (ref === "hosted-ai") return "hosted";                                           // state.tsx, runStream
  if (!folder && !local(ref)) return "nothing"; // a replay, or hosted-build.ts refuses any other ref before a request
  if (provider) return `${provider.kind} ${provider.model} at ${provider.url ? "settings" : "agent-default"}`; // providers.ts
  if (ref === "scripted") return "nothing";
  if (ref.startsWith("ollama:")) return `ollama ${ref.slice(7)} at agent-default`;
  if (ref.startsWith("openai:")) return "no model";                                   // 400, or adapterFor throws
  return "agent-env:" + ref;
}
/** What the words claim. */
function claim(own: string, offered: string[], chosen: string, folder: boolean, stored: Stored): string {
  const to = followUpTo(followUpModel(own, offered, chosen), chosen, folder);
  if (!to) return "nothing";
  const said = followSends(to, true, (r) => composerCopy(r, ollamaSaved({ ollama: stored.ollama === null ? null : { baseUrl: stored.ollama } }), providerCopy(r)));
  if (said.includes("nothing is sent to a model")) return "no model";
  if (said.includes("provider’s servers")) return "hosted";
  const model = /use (\S+?)\. To draft/.exec(said)?.[1];
  if (said.includes("agent’s own address")) return `ollama ${model} at agent-default`;
  if (said.includes("the address in Settings")) return `${said.includes("The key you enter") ? "openai" : "ollama"} ${model} at settings`;
  return "agent-env:" + to.ref;
}

it("every combination: the words against the route", () => {
  const wrong: Record<string, number> = {};
  const examples: Record<string, string> = {};
  let n = 0;
  for (const own of OWN) for (const chosen of OWN) for (const gone of [false, true]) for (const folder of [false, true])
    for (const stored of [{ ollama: "u", openai: "u" }, { ollama: null, openai: "u" }, { ollama: "", openai: "u" }]) {
      if (gone && own === chosen) continue; // the chosen model is always offered (state.tsx, selectableModels)
      const offered = gone ? [chosen] : [own, chosen];
      n++;
      const [is, says] = [route(own, offered, chosen, folder, stored), claim(own, offered, chosen, folder, stored)];
      if (is === says) continue;
      const kind = `${says.replace(/ (a|b) /, " <m> ")}  BUT  ${is.replace(/ (a|b) /, " <m> ")}`;
      wrong[kind] = (wrong[kind] ?? 0) + 1;
      examples[kind] ??= JSON.stringify({ own, chosen, gone, folder, ollamaSetUpInSettings: !!stored.ollama });
    }
  console.log(`${n} combinations compared; disagreements by kind:`);
  for (const [k, c] of Object.entries(wrong)) console.log(`  ${c} x  says: ${k}\n      e.g. ${examples[k]}`);
  expect(n).toBeGreaterThan(300);
});
