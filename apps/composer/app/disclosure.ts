/**
 * H3: what the redesigned Composer says about what is saved, what is sent, and to whom
 * (docs/repositioning/d1-publication/functional/DISCLOSURES.md). One place, so that Build and Settings cannot drift
 * apart. The start page's one sentence stands where it is shown (projects-home.tsx). Experimental builds only: every
 * caller reads these behind the literal flag, so a default build has none of them.
 *
 * One artifact serves the public site and the pilot. Every sentence here is true on both, or its caller shows it only
 * where it is: `pilotKeeps` only where `/api/models` speaks for the caller, which only the pilot's Worker does.
 *
 * What a sentence says is held to the code that does it:
 * - sent with a draft: the system prompt and every example of the same purpose with its request, which includes the
 *   screens kept in the project (dspack-gen `compileContext`; `contractForModel`); and for a change, the screen and the
 *   request that made it (`refinementConversation`). e2e/composer-a7-hosted.spec.ts reads it from what is posted.
 * - kept by the pilot: no text (worker/pilot/worker.mjs, ledger.mjs); under a code, each session's times, its calls and
 *   their costs, and how many requests it made and how many were refused (ledger.mjs: `sessions`, `calls`, `counts`).
 */
import { isLocalRef, modelOf } from "./providers";

/** What goes with a request to draft, wherever the model is. */
const WITH_IT = "your design system’s rules and components, and example screens for the same purpose, including ones you have kept, with their requests";

export const hostedSends = (model: string): string =>
  `${model} drafts on its provider’s servers. It is sent your request, ${WITH_IT}. When you change a screen, it is also sent that screen and the request that made it. The checks run in this browser.`;
/** Where the endpoint names no model, none is named: the pilot's may be any of several. */
export const HOSTED_UNNAMED = "The hosted model";
export const HOSTED_NOT_HERE = "Not available here, so nothing is sent to it.";

/** `folder`: a project opened from a folder through the local agent, which is not kept in the browser. */
export const pilotKeeps = (folder: boolean): string =>
  `This pilot’s servers don’t keep what you write or what comes back. What you keep is saved in ${folder ? "your project’s folder, on this computer" : "your project, in this browser"}. Under a code, the pilot keeps your session’s times, request and refusal counts, and costs. Cloudflare keeps the time, model, size and cost of each call to the model, and your email address and sign-ins. We ask the provider not to keep your text, but we can’t check that.`;

/** A local or own provider. "To draft": an outline made with one is worked out in the browser, and sends nothing. */
export const localSends = (where: string): string =>
  `To draft, your request goes through the local agent to ${where}, with ${WITH_IT}. When you change a screen, that screen and the request that made it go too.`;
/** About where the model runs, not the address: a program on this computer may pass the request on. */
export const LOCAL_STAYS = "If the model there runs on this computer, what you send stays on it.";
export const OPENAI_KEY = "The key you enter is passed to the agent and not saved in this browser.";
export const LOCAL_LEAD = "Use a model you run yourself, or your own provider, through the local agent on this computer.";
export const LOCAL_SAVED = "The address and the model you choose are saved in this browser. A key you type is held in this page’s memory, passed to the agent and not saved.";
export const KEY_PLACEHOLDER = "sk-… (not saved in this browser)";

export const PAGE_VISITS = "Cloudflare measures visits to this site.";

/* The two pages for a repository opened through the local agent, where hosted AI and other addresses can be used too. */
export const CONNECT_LEAD = "The local agent runs on your machine and bridges Composer to your real files: your edits are written to them. Drafting with a model sends it your request and your design system.";
export const REPOSITORY_STEPS_HERE = "These steps run on your machine.";

/*
 * A draft's "Try again" and "Change it" do not simply use the model chosen now. Where they go is decided twice:
 * workspace.tsx uses the draft's own model while it is offered, else the one chosen (`followUpModel`); then, for a model
 * reached through the local agent, the provider of the model chosen now goes with the request and the agent takes it
 * first (state.tsx `runBuild`; apps/agent/src/project.ts). e2e/composer-a7-hosted.spec.ts holds this to what is posted.
 */
export const followUpModel = (own: string, offered: readonly string[], chosen: string): string => (offered.includes(own) ? own : chosen);

/** `model`: said in that model's own words. `agent-ollama`: no settings go with it. `nowhere`: no model is reached. */
export type FollowUpTo = { to: "model" | "agent-ollama" | "nowhere"; ref: string };

/** `uses`: what `followUpModel` gave. `folder`: a project on the local agent. Null: nothing is sent (a replay). */
export function followUpTo(uses: string, chosen: string, folder: boolean): FollowUpTo | null {
  if (uses === "hosted-ai") return { to: "model", ref: uses };
  if (!folder && !isLocalRef(uses)) return null;
  if (isLocalRef(chosen)) return { to: "model", ref: chosen };
  if (uses === "scripted") return null;
  if (uses.startsWith("ollama:")) return { to: "agent-ollama", ref: uses };
  if (uses.startsWith("openai:")) return { to: "nowhere", ref: uses };
  return { to: "model", ref: uses };
}

export const AGENT_OLLAMA = "Ollama at the agent’s own address, which may not be the one in Settings";

/**
 * Whether an Ollama address is saved, which is when one goes with a request (state.tsx `providerConfig`: none, or a blank
 * one, sends none, and the agent uses its own). The field in Settings shows a default when nothing is saved.
 */
export const ollamaSaved = (configured: { ollama: { baseUrl: string } | null }): boolean => !!configured.ollama?.baseUrl;
export const ollamaSends = (saved: boolean): string => `${localSends(saved ? "the address in Settings" : AGENT_OLLAMA)} ${LOCAL_STAYS}`;
/** A model's words where it is known whether an Ollama address is saved; `own` is what `providerCopy` says of it. */
export const composerCopy = (ref: string, saved: boolean, own: string): string => (saved && ref.startsWith("ollama:") ? ollamaSends(true) : own);
/** Settings' paragraph, above both providers' fields. */
export const localSettings = (saved: boolean): string =>
  saved
    ? `${localSends("the address set below")} ${LOCAL_STAYS}`
    : `${localSends("the address saved for its provider")} No Ollama address is saved, so an Ollama model is reached at the agent’s own address, which may not be the one shown below. ${LOCAL_STAYS}`;

/** `change`: "Change it" is offered too. `wordsFor`: a model's own words, as Build reads them (`providerCopy`). */
export function followSends({ to, ref }: FollowUpTo, change: boolean, wordsFor: (ref: string) => string): string {
  const controls = change ? "Try again and Change it" : "Try again";
  const named = `${controls} ${change ? "use" : "uses"} ${modelOf(ref)}`;
  if (to === "nowhere") return `${named}, which is not the model chosen now, so nothing is sent to a model.`;
  if (to === "agent-ollama") return `${named}. ${ollamaSends(false)}`;
  return isLocalRef(ref) ? `${named}. ${wordsFor(ref)}` : `${controls}: ${wordsFor(ref)}`;
}
