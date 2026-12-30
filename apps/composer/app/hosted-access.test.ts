/** H-5: which of the hosted endpoint's words reach the person, and the sign-in that ended (hosted-access.ts). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REFUSALS } from "../worker/pilot/refusals.mjs";

type Access = typeof import("./hosted-access");
let access: Access;
let gatewayAdapter: typeof import("./hosted-build").gatewayAdapter;
const load = async (experimental: string) => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_EXPERIMENTAL", experimental);
  access = await import("./hosted-access");
  ({ gatewayAdapter } = await import("./hosted-build"));
};
beforeEach(() => load("1"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const REQUEST = { system: "s", messages: [{ role: "user", content: "u" }], jsonSchema: {} };
const failure = async (reply: () => Response | object) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => reply());
  vi.stubGlobal("fetch", fetch);
  const error = await gatewayAdapter().generate(REQUEST).then(() => undefined, (e: Error & { calls: unknown[] }) => e);
  return { error, init: fetch.mock.calls[0]?.[1] };
};
const refusal = (code: string, message = "Words.") => () => new Response(JSON.stringify({ error: code, message, calls: [] }), { status: 403 });

describe("H-5: a refusal's own words", () => {
  it("every refusal the pilot's Worker can give a participant is shown as it was written", async () => {
    access.noteHostedAccess({ available: false, error: "no-session", message: "None open." });
    for (const [code, { message }] of Object.entries(REFUSALS)) {
      if (code === "invalid-request") continue; // The page's own fault, never the participant's.
      const { error } = await failure(refusal(code, message));
      expect(access.refusalIn(error?.message), code).toBe(message);
    }
  });

  it("other words stay behind the general sentence: an unknown code, no code, or an endpoint that does not answer for the caller", async () => {
    access.noteHostedAccess({ available: true, label: "Claude Haiku 4.5" });
    for (const reply of [refusal("invalid-request"), refusal("surprise"), () => new Response("<html>Words.</html>", { status: 503 })]) expect(access.refusalIn((await failure(reply)).error?.message)).toBeUndefined();
    access.noteHostedAccess(undefined);
    expect(access.refusalIn((await failure(refusal("rate-limited"))).error?.message)).toBeUndefined();
  });

  it("an ended sign-in, which Access answers with a redirect, is said to be one, and no model call is recorded", async () => {
    const { error, init } = await failure(() => ({ type: "opaqueredirect", ok: false, status: 0 }));
    expect(init?.redirect).toBe("manual");
    expect(access.refusalIn(error?.message)).toBe(access.SIGNED_OUT);
    expect(error?.calls).toMatchObject([{ source: "none", outcome: "refused" }]);
  });

  it("the model is named as the endpoint names it, and as before where it names none", () => {
    expect(access.hostedLabel()).toBe("Claude Haiku");
    access.noteHostedAccess({ available: true, label: "Claude Haiku 4.5", until: 5 });
    expect(access.hostedLabel()).toBe("Claude Haiku 4.5");
    access.noteHostedAccess({ available: false, error: "surprise", message: "x" });
    expect(access.hostedLabel()).toBe("Claude Haiku");
  });

  it("a default build sends the request it always has, and keeps nothing", async () => {
    await load("");
    const { init } = await failure(refusal("day-budget"));
    expect(Object.keys(init ?? {})).toEqual(["method", "headers", "body"]);
    expect(access.refusalIn("Words.")).toBeUndefined();
  });
});
