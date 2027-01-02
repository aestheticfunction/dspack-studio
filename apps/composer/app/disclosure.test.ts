/**
 * H3: what the redesigned Composer says about what is saved, sent and measured (disclosure.ts, and `providerCopy`, which
 * Build reads). The words are held to facts here; where they appear on the page is e2e/composer-a7-hosted.spec.ts.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (experimental: string) => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_EXPERIMENTAL", experimental);
  const access = await import("./hosted-access");
  const { providerCopy } = await import("./views/build-view");
  const { composerCopy } = await import("./disclosure");
  return { access, composerCopy, providerCopy };
};
const words = () => import("./disclosure");
afterEach(() => void vi.unstubAllEnvs());

/** What a model is sent to draft: the request, the system's rules and components, and its examples with kept screens. */
const SENT = ["your request", "your design system’s rules and components", "example screens for the same purpose", "including ones you have kept", "with their requests", "the request that made it"];
/** Words that promise more than is known. */
const NOT_WRITTEN = /\b(private|privacy|secure|securely|never|anonymous|anonymously|deleted?)\b/i;

describe("H3: the words Build reads, in the redesigned interface", () => {
  it("hosted AI: says what is sent, that it goes to the provider's servers, and names the model the endpoint names", async () => {
    const { access, providerCopy } = await load("1");
    access.noteHostedAccess({ available: true, label: "Claude Sonnet 5.6" });
    const said = providerCopy("hosted-ai");
    expect(said).toMatch(/^Claude Sonnet 5\.6 drafts on its provider’s servers\./);
    for (const part of SENT) expect(said).toContain(part);
    expect(said).toContain("The checks run in this browser.");
    expect(said).not.toContain("Claude Haiku");
  });

  it.each(["ollama:qwen3:30b", "openai:local-model"])("%s: says what is sent, and that it goes through the agent to the address in Settings", async (ref) => {
    const { composerCopy, providerCopy } = await load("1");
    const said = composerCopy(ref, true, providerCopy(ref));
    expect(said).toContain("through the local agent to the address in Settings");
    for (const part of SENT) expect(said).toContain(part);
    expect(said).not.toMatch(/nothing leaves|on your machine|never in the browser/);
  });

  it("Ollama: what stays on this computer depends on where the model runs, not on the address alone", async () => {
    const { providerCopy } = await load("1");
    expect(providerCopy("ollama:gpt-oss:120b-cloud")).toContain("If the model there runs on this computer, what you send stays on it.");
  });

  it("Ollama with no address saved: the agent's own address is named, not the one in Settings", async () => {
    const { composerCopy, providerCopy } = await load("1");
    // `providerCopy` alone does not know of a saved address, so it claims none.
    for (const said of [composerCopy("ollama:found-model", false, providerCopy("ollama:found-model")), providerCopy("ollama:found-model")]) {
      expect(said).toContain("through the local agent to Ollama at the agent’s own address, which may not be the one in Settings");
      expect(said).not.toContain("to the address in Settings");
      for (const part of SENT) expect(said).toContain(part);
    }
  });

  it("an Ollama address is saved only when one would go with a request: none, or a blank one, sends none", async () => {
    const { ollamaSaved, localSettings, AGENT_OLLAMA } = await words();
    expect(ollamaSaved({ ollama: null })).toBe(false);
    expect(ollamaSaved({ ollama: { baseUrl: "" } })).toBe(false);
    expect(ollamaSaved({ ollama: { baseUrl: "http://localhost:11434" } })).toBe(true);
    expect(localSettings(true)).toContain("through the local agent to the address set below");
    expect(localSettings(false)).toContain("No Ollama address is saved, so an Ollama model is reached at the agent’s own address, which may not be the one shown below.");
    expect(localSettings(false)).not.toContain("to the address set below");
    expect(AGENT_OLLAMA).toContain("which may not be the one in Settings");
    // A saved address changes an Ollama model's words alone.
    const { composerCopy } = await words();
    for (const ref of ["openai:x", "hosted-ai", "scripted"]) expect(composerCopy(ref, true, "its own words")).toBe("its own words");
  });

  it("OpenAI-compatible: the key is passed to the agent and not saved in this browser", async () => {
    const { providerCopy } = await load("1");
    expect(providerCopy("openai:x")).toContain("The key you enter is passed to the agent and not saved in this browser.");
  });

  it("control: scripted mode's words are as before, in both builds", async () => {
    for (const flag of ["1", ""]) {
      const { providerCopy } = await load(flag);
      expect(providerCopy("scripted")).toBe("deterministic, zero model calls — nothing leaves this machine.");
    }
  });

  it("control: a default build keeps its own words", async () => {
    const { providerCopy } = await load("");
    expect(providerCopy("hosted-ai")).toBe("managed Claude Haiku via the governed AI Gateway (no API key in your browser); every proposal is validated here before you see it.");
    expect(providerCopy("ollama:x")).toBe("your local Ollama model — nothing leaves your machine.");
    expect(providerCopy("openai:x")).toBe("your OpenAI-compatible endpoint through the agent — any key stays on your machine, never in the browser.");
  });
});

describe("H3: the other words", () => {
  it("the pilot: no text kept by its servers, what is kept and by whom, and the provider's part left unclaimed", async () => {
    const { pilotKeeps } = await words();
    const said = pilotKeeps(false);
    expect(said).toContain("This pilot’s servers don’t keep what you write or what comes back.");
    expect(said).toContain("What you keep is saved in your project, in this browser.");
    expect(said).toContain("Under a code, the pilot keeps your session’s times, request and refusal counts, and costs.");
    expect(said).toContain("Cloudflare keeps the time, model, size and cost of each call to the model, and your email address and sign-ins.");
    expect(said).toContain("We ask the provider not to keep your text, but we can’t check that.");
    // A project opened from a folder is not kept in the browser.
    expect(pilotKeeps(true)).toContain("What you keep is saved in your project’s folder, on this computer.");
    expect(pilotKeeps(true)).not.toContain("in this browser");
  });

  it("page visits: one sentence, claiming only that they are measured", async () => {
    expect((await words()).PAGE_VISITS).toBe("Cloudflare measures visits to this site.");
  });

  it("a connected repository: drafting is said to send, and nothing claims that nothing leaves", async () => {
    const { CONNECT_LEAD, REPOSITORY_STEPS_HERE } = await words();
    expect(CONNECT_LEAD).toContain("Drafting with a model sends it your request and your design system.");
    for (const said of [CONNECT_LEAD, REPOSITORY_STEPS_HERE]) expect(said).not.toMatch(/nothing is uploaded|nothing leaves|stay on your machine/);
  });

  it("no new sentence promises privacy, security or deletion", async () => {
    const w = await words();
    const all = [w.hostedSends("M"), w.HOSTED_NOT_HERE, w.pilotKeeps(false), w.pilotKeeps(true), w.localSends("the address in Settings"), w.ollamaSends(false), w.localSettings(false), w.LOCAL_STAYS, w.OPENAI_KEY, w.LOCAL_LEAD, w.LOCAL_SAVED, w.KEY_PLACEHOLDER, w.PAGE_VISITS, w.CONNECT_LEAD, w.REPOSITORY_STEPS_HERE];
    for (const said of all) expect(said).not.toMatch(NOT_WRITTEN);
  });
});

describe("H3: where a draft's Try again and Change it go", () => {
  const words_ = (ref: string) => `<${ref}>`;
  it("uses the draft's own model while it is offered, else the one chosen now", async () => {
    const { followUpModel } = await words();
    expect(followUpModel("hosted-ai", ["scripted", "hosted-ai"], "scripted")).toBe("hosted-ai");
    expect(followUpModel("openai:a", ["hosted-ai", "openai:b"], "hosted-ai")).toBe("hosted-ai");
  });
  it.each([
    // uses, chosen, folder, where
    ["hosted-ai", "scripted", false, { to: "model", ref: "hosted-ai" }],
    ["hosted-ai", "ollama:q", false, { to: "model", ref: "hosted-ai" }],
    ["hosted-ai", "openai:b", true, { to: "model", ref: "hosted-ai" }],
    ["ollama:q", "ollama:q", false, { to: "model", ref: "ollama:q" }],
    // The agent takes the provider of the model chosen now before the draft's own.
    ["ollama:q", "openai:b", false, { to: "model", ref: "openai:b" }],
    ["openai:a", "ollama:q", true, { to: "model", ref: "ollama:q" }],
    ["ollama:q", "hosted-ai", false, { to: "agent-ollama", ref: "ollama:q" }],
    ["ollama:q", "scripted", true, { to: "agent-ollama", ref: "ollama:q" }],
    ["openai:a", "hosted-ai", false, { to: "nowhere", ref: "openai:a" }],
    // An example replay: in the browser it sends nothing; on a folder project the chosen local model is sent it.
    ["scripted", "ollama:q", false, null],
    ["scripted", "ollama:q", true, { to: "model", ref: "ollama:q" }],
    ["scripted", "scripted", true, null],
    ["anthropic:c", "hosted-ai", true, { to: "model", ref: "anthropic:c" }],
    ["anthropic:c", "hosted-ai", false, null],
  ] as const)("uses %s with %s chosen (folder: %s)", async (uses, chosen, folder, where) => {
    const { followUpTo } = await words();
    expect(followUpTo(uses, chosen, folder)).toEqual(where);
  });
  it("names both controls, or only Try again, and the model where its words do not", async () => {
    const { followSends, AGENT_OLLAMA, LOCAL_STAYS } = await words();
    expect(followSends({ to: "model", ref: "hosted-ai" }, true, words_)).toBe("Try again and Change it: <hosted-ai>");
    expect(followSends({ to: "model", ref: "hosted-ai" }, false, words_)).toBe("Try again: <hosted-ai>");
    expect(followSends({ to: "model", ref: "openai:b" }, true, words_)).toBe("Try again and Change it use b. <openai:b>");
    expect(followSends({ to: "model", ref: "ollama:q:7b" }, false, words_)).toBe("Try again uses q:7b. <ollama:q:7b>");
    const agent = followSends({ to: "agent-ollama", ref: "ollama:q" }, true, words_);
    expect(agent).toContain(AGENT_OLLAMA);
    expect(agent).toContain(LOCAL_STAYS);
    for (const part of SENT) expect(agent).toContain(part);
    expect(followSends({ to: "nowhere", ref: "openai:a" }, false, words_)).toBe("Try again uses a, which is not the model chosen now, so nothing is sent to a model.");
    for (const said of [agent, AGENT_OLLAMA]) expect(said).not.toMatch(NOT_WRITTEN);
  });
});
