"use client";

/**
 * Settings — provider configuration and appearance, as preferences.
 *
 * The conceptual model is small and honest: Hosted AI, or Local AI as Ollama or
 * any OpenAI-compatible server, or Scripted. Local AI is CONFIGURED here — an
 * endpoint, an optional credential, a connection test, model discovery, model
 * choice — but the browser is only a client: it can't reach localhost by
 * itself, so the local agent is the bridge. The browser keeps the endpoint and
 * hands it, and any key, to the agent; it never stores a credential. Provider choice changes only
 * how a proposal is generated; the governance and rendering are identical.
 */
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { hostedLabel, useHostedAccess } from "../hosted-access";
import { HOSTED_NOT_HERE, HOSTED_UNNAMED, hostedSends, KEY_PLACEHOLDER, LOCAL_LEAD, LOCAL_SAVED, localSettings, ollamaSaved, PAGE_VISITS, pilotKeeps } from "../disclosure";
import { useComposer } from "../state";
import { Eyebrow } from "../ui";
import { agentTestProvider } from "../agent-client";
import { OLLAMA_DEFAULT_URL, OPENAI_DEFAULT_URL, modelOf, localKindOf, type LocalKind } from "../providers";
import { THEMES, getStoredTheme, applyTheme, type ThemeId } from "../appearance";
import type { ExperimentalPreferences } from "../experimental";

type TestState = { status: "idle" | "testing" | "ok" | "error"; models: string[]; error?: string };
/**
 * Workspace appearance (experimental, T4): neutral and custom appearances compiled by the shared theme compiler.
 * Only an experimental build has it; the literal flag check folds the import away in the default build, which keeps
 * the three governed themes below.
 */
const WorkspaceAppearance =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
    ? dynamic(() => import("../../experimental/workspace/appearance-settings").then((m) => m.WorkspaceAppearance), { ssr: false })
    : null;

const IDLE: TestState = { status: "idle", models: [] };

/**
 * Hosted AI's description, after why it is not there for this person, or until when it is (A7, H-5). The redesigned
 * words (H3): what it is sent, or that it is not there; and under that, on the pilot, what is kept.
 */
function DescriptionWithAccess(props: { className: string; children: ReactNode }) {
  const access = useHostedAccess();
  const { buildModels, generationAvailability, mode } = useComposer();
  // Nothing is said of hosted AI until the endpoint has answered: either answer would be a guess.
  const sends = buildModels.includes("hosted-ai")
    ? hostedSends(hostedLabel())
    : access
      ? hostedSends(HOSTED_UNNAMED)
      : generationAvailability === "unknown"
        ? null
        : HOSTED_NOT_HERE;
  return (
    <>
      {access && (
        <p className="af-hint" data-testid="hosted-access" style={{ marginBottom: 6 }}>
          {access.available
            ? `${access.label}.${access.until ? ` Your session is open until ${new Date(access.until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.` : ""}`
            : access.message}
        </p>
      )}
      <p className={props.className} data-testid="hosted-sends">
        {sends}
      </p>
      {access && (
        <p className={props.className} data-testid="pilot-kept" style={{ marginTop: 6 }}>
          {pilotKeeps(mode === "agent")}
        </p>
      )}
    </>
  );
}
/** H3: one sentence, on both sites. The local demonstration's artifact is served from this computer, unmeasured. */
function PageVisits() {
  // Both flags, the first literal: the second is unset outside the local build, and alone it would stay a runtime read
  // that a default build carries the `process` polyfill for.
  if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && process.env.NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER === "1") return null;
  return (
    <section aria-labelledby="visits-h" style={{ marginTop: "clamp(32px,5vw,52px)" }}>
      <h2 id="visits-h" className="af-h2" style={{ marginBottom: 6 }}>
        Page visits
      </h2>
      <p className="af-hint" data-testid="page-visits">
        {PAGE_VISITS}
      </p>
    </section>
  );
}
/** A default build has the paragraph alone, as before. */
const HostedDescription = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? DescriptionWithAccess : "p";

export function SettingsView() {
  const {
    buildModels,
    activeModel,
    setActiveModel,
    providerConfig,
    configuredProviders,
    openaiKey,
    setOpenaiKey,
    configureLocalProvider,
    agentUp,
    mode,
    experimental,
    setExperimental,
  } = useComposer();
  const [theme, setTheme] = useState<ThemeId>("default");
  useEffect(() => setTheme(getStoredTheme()), []);
  const pickTheme = (id: ThemeId) => {
    setTheme(id);
    applyTheme(id);
  };

  const hostedAvailable = buildModels.includes("hosted-ai");
  const activeKind = localKindOf(activeModel); // "ollama" | "openai" | null

  // Local form state (endpoints persist as you configure; the key is memory-only).
  const [ollamaUrl, setOllamaUrl] = useState(configuredProviders.ollama?.baseUrl ?? OLLAMA_DEFAULT_URL);
  const [openaiUrl, setOpenaiUrl] = useState(configuredProviders.openai?.baseUrl ?? OPENAI_DEFAULT_URL);
  const [openaiManual, setOpenaiManual] = useState("");
  const [ollamaTest, setOllamaTest] = useState<TestState>(IDLE);
  const [openaiTest, setOpenaiTest] = useState<TestState>(IDLE);

  const runTest = async (kind: LocalKind) => {
    const set = kind === "ollama" ? setOllamaTest : setOpenaiTest;
    set({ status: "testing", models: [] });
    const res =
      kind === "ollama"
        ? await agentTestProvider("ollama", ollamaUrl)
        : await agentTestProvider("openai", openaiUrl, openaiKey || undefined);
    set(res.ok ? { status: "ok", models: res.models } : { status: "error", models: [], error: res.error });
  };

  const activeLabel = (() => {
    if (activeModel === "hosted-ai") return process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? `Hosted · ${hostedLabel()}` : "Hosted · Claude Haiku";
    if (activeModel === "scripted") return "Scripted · replays a surface";
    if (activeKind) return `Local · ${modelOf(activeModel)} (${activeKind})`;
    return activeModel || "—";
  })();

  return (
    <div className="af-page af-page--prose">
      <header style={{ marginBottom: "clamp(24px,4vw,40px)" }}>
        <Eyebrow>Preferences</Eyebrow>
        <h1 className="af-display" style={{ fontSize: "clamp(26px,3.4vw,40px)" }}>
          Settings
        </h1>
      </header>

      <section aria-labelledby="providers-h" style={{ marginBottom: "clamp(32px,5vw,52px)" }}>
        <h2 id="providers-h" className="af-h2" style={{ marginBottom: 6 }}>
          How AI runs
        </h2>
        <p className="af-lead" style={{ marginTop: 6, fontSize: 14 }}>
          The provider generates the first proposal. Every proposal is then checked and rendered the same way — the
          result is governed no matter which you choose.
        </p>
        <p className="af-hint" data-testid="active-provider" style={{ marginTop: 10 }}>
          Active: <strong style={{ color: "var(--fg)" }}>{activeLabel}</strong>
        </p>

        <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
          {/* Hosted */}
          <article style={{ border: "1px solid var(--line)", borderRadius: 5, background: "var(--bg-1)", padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
              <span className="af-h2" style={{ fontSize: 15 }}>
                Hosted AI
              </span>
              <span className={`af-pill${hostedAvailable ? " af-pill--ok" : ""}`} data-testid="hosted-availability">
                {hostedAvailable ? "Available" : "Unavailable"}
              </span>
              <button
                className={`st-btn${activeModel === "hosted-ai" ? " st-btn--active" : ""}`}
                style={{ marginLeft: "auto" }}
                disabled={!hostedAvailable}
                onClick={() => setActiveModel("hosted-ai")}
                data-testid="provider-use-hosted"
              >
                {activeModel === "hosted-ai" ? "In use" : "Use hosted"}
              </button>
            </div>
            <HostedDescription className="af-hint">
              {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
                ? null
                : "Managed Claude through the governed AI Gateway. No API key ever enters your browser, and the deterministic checks run entirely in this browser. Immediate — nothing to set up."}
            </HostedDescription>
          </article>

          {/* Local */}
          <article style={{ border: "1px solid var(--line)", borderRadius: 5, background: "var(--bg-1)", padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
              <span className="af-h2" style={{ fontSize: 15 }}>
                Local AI &amp; your own provider
              </span>
              <span className={`af-pill${agentUp ? " af-pill--ok" : ""}`} data-testid="agent-status">
                <span className="af-pill__dot" />
                {agentUp ? "Agent connected" : "Agent not running"}
              </span>
            </div>
            {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? (
              <>
                <p className="af-hint" style={{ marginBottom: 6 }}>
                  {LOCAL_LEAD}
                </p>
                <p className="af-hint" style={{ marginBottom: 6 }} data-testid="local-sends">
                  {localSettings(ollamaSaved(configuredProviders))}
                </p>
                <p className="af-hint" style={{ marginBottom: 4 }} data-testid="local-saved">
                  {LOCAL_SAVED}
                </p>
              </>
            ) : (
              <p className="af-hint" style={{ marginBottom: 4 }}>
                Run models on your own machine. A browser can&rsquo;t reach <code>localhost</code> by itself — the local
                agent is the bridge, and it holds the endpoint and any key. Configure a provider below; the browser never
                stores a secret.
              </p>
            )}

            {!agentUp && (
              <ol style={{ margin: "10px 0 0", paddingLeft: 18, display: "grid", gap: 7 }} data-testid="local-onboarding">
                <li className="af-hint">
                  Install a runner — <code>Ollama</code> (ollama.com), <code>LM Studio</code>, llama.cpp, vLLM, or any
                  OpenAI-compatible server.
                </li>
                <li className="af-hint">
                  Start the Composer agent beside your project: <code>pnpm --filter agent dev</code>.
                </li>
                <li className="af-hint">The configuration below activates once the agent is connected.</li>
              </ol>
            )}

            {/* Ollama */}
            <fieldset
              disabled={!agentUp}
              style={{ border: "1px solid var(--line-soft)", borderRadius: 4, padding: 14, marginTop: 14, opacity: agentUp ? 1 : 0.55 }}
              data-testid="provider-ollama"
            >
              <legend style={{ fontFamily: "var(--mono)", fontSize: 11, textTransform: "uppercase", color: "var(--fg-dim)", padding: "0 6px" }}>
                Ollama
              </legend>
              <div className="af-field" style={{ margin: 0 }}>
                <label className="af-label" htmlFor="ollama-url">
                  Endpoint
                </label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    id="ollama-url"
                    className="af-input af-input--mono"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    placeholder={OLLAMA_DEFAULT_URL}
                    style={{ flex: 1, minWidth: 220 }}
                    data-testid="ollama-url"
                  />
                  <button className="st-btn" onClick={() => void runTest("ollama")} data-testid="ollama-test">
                    {ollamaTest.status === "testing" ? "Testing…" : "Test connection"}
                  </button>
                </div>
              </div>
              <ProviderResult
                test={ollamaTest}
                testId="ollama"
                activeModel={activeKind === "ollama" ? modelOf(activeModel) : null}
                onPick={(m) => configureLocalProvider("ollama", ollamaUrl, m)}
              />
            </fieldset>

            {/* OpenAI-compatible */}
            <fieldset
              disabled={!agentUp}
              style={{ border: "1px solid var(--line-soft)", borderRadius: 4, padding: 14, marginTop: 12, opacity: agentUp ? 1 : 0.55 }}
              data-testid="provider-openai"
            >
              <legend style={{ fontFamily: "var(--mono)", fontSize: 11, textTransform: "uppercase", color: "var(--fg-dim)", padding: "0 6px" }}>
                OpenAI-compatible · LM Studio, llama.cpp, vLLM, LocalAI
              </legend>
              <div className="af-field" style={{ margin: 0 }}>
                <label className="af-label" htmlFor="openai-url">
                  Base URL
                </label>
                <input
                  id="openai-url"
                  className="af-input af-input--mono"
                  value={openaiUrl}
                  onChange={(e) => setOpenaiUrl(e.target.value)}
                  placeholder={OPENAI_DEFAULT_URL}
                  data-testid="openai-url"
                />
              </div>
              <div className="af-field" style={{ margin: "10px 0 0" }}>
                <label className="af-label" htmlFor="openai-key">
                  API key <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--fg-dim)" }}>· optional, most local servers need none</span>
                </label>
                <input
                  id="openai-key"
                  className="af-input af-input--mono"
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder={process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? KEY_PLACEHOLDER : "sk-… (stays in memory; sent only to the agent)"}
                  data-testid="openai-key"
                />
              </div>
              <div style={{ marginTop: 10 }}>
                <button className="st-btn" onClick={() => void runTest("openai")} data-testid="openai-test">
                  {openaiTest.status === "testing" ? "Testing…" : "Test connection"}
                </button>
              </div>
              <ProviderResult
                test={openaiTest}
                testId="openai"
                activeModel={activeKind === "openai" ? modelOf(activeModel) : null}
                onPick={(m) => configureLocalProvider("openai", openaiUrl, m)}
              />
              {openaiTest.status === "ok" && openaiTest.models.length === 0 && (
                <div className="af-field" style={{ margin: "10px 0 0" }} data-testid="openai-manual">
                  <label className="af-label" htmlFor="openai-model">
                    This endpoint doesn&rsquo;t list models — enter one
                  </label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <input
                      id="openai-model"
                      className="af-input af-input--mono"
                      value={openaiManual}
                      onChange={(e) => setOpenaiManual(e.target.value)}
                      placeholder="e.g. local-model"
                      style={{ flex: 1, minWidth: 200 }}
                      data-testid="openai-model-input"
                    />
                    <button
                      className="st-btn st-btn--primary"
                      disabled={!openaiManual.trim()}
                      onClick={() => configureLocalProvider("openai", openaiUrl, openaiManual.trim())}
                      data-testid="openai-model-use"
                    >
                      Use this model
                    </button>
                  </div>
                </div>
              )}
            </fieldset>
          </article>

          {/* Scripted */}
          <article style={{ border: "1px solid var(--line)", borderRadius: 5, background: "var(--bg-1)", padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
              <span className="af-h2" style={{ fontSize: 15 }}>
                Scripted
              </span>
              <button
                className={`st-btn${activeModel === "scripted" ? " st-btn--active" : ""}`}
                style={{ marginLeft: "auto" }}
                onClick={() => setActiveModel("scripted")}
                data-testid="provider-model-scripted"
              >
                {activeModel === "scripted" ? "In use" : "Use scripted"}
              </button>
            </div>
            <p className="af-hint">
              Replays a saved surface behind one deliberately-wrong first attempt — a deterministic tour of the
              governance actually working, with no model call.
            </p>
          </article>
        </div>
      </section>

      {/* Appearance */}
      {WorkspaceAppearance ? (
        <WorkspaceAppearance />
      ) : (
      <section aria-labelledby="appearance-h">
        <h2 id="appearance-h" className="af-h2" style={{ marginBottom: 6 }}>
          Appearance
        </h2>
        <p className="af-lead" style={{ marginTop: 6, fontSize: 14 }}>
          The governed themes Composer is rendered in. A choice, not a demonstration.
        </p>
        <div className="af-grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", marginTop: 16 }} data-testid="appearance">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`af-choice${theme === t.id ? " af-choice--active" : ""}`}
              onClick={() => pickTheme(t.id)}
              aria-pressed={theme === t.id}
              data-testid={`theme-${t.id}`}
            >
              <span className="af-choice__title">{t.label}</span>
            </button>
          ))}
        </div>
      </section>
      )}

      {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && (
        <>
          <PageVisits />
          <ExperimentalSection experimental={experimental} setExperimental={setExperimental} />
        </>
      )}
    </div>
  );
}

/**
 * Interface blocks (experimental; docs/BLOCKS.md). Rendered only in an
 * experimental build: the literal flag check above folds this away in the
 * default build, and the block status is read through the guarded import.
 */
function ExperimentalSection({ experimental, setExperimental }: { experimental: ExperimentalPreferences; setExperimental: (next: ExperimentalPreferences) => void }) {
  type Status = Array<{ referenceId: string; label: string; binding: string; usable: Array<{ id: string; name: string; status: string }>; disabled: Array<{ block: string; issues: string[] }>; issues: string[] }>;
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      void import("../../experimental/blocks-runtime")
        .then(async (runtime) => {
          const next = await runtime.experimentalStatus();
          if (!cancelled) setStatus(next);
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <section aria-labelledby="experimental-h" style={{ marginTop: "clamp(32px,5vw,52px)" }}>
      <h2 id="experimental-h" className="af-h2" style={{ marginBottom: 6 }}>
        Experimental
      </h2>
      <p style={{ fontSize: 13, color: "var(--fg-body)", maxWidth: 640 }}>
        This is an experimental build. Interface blocks are governed interface patterns with typed data, state, and host-owned actions: the
        model fills a small call, and deterministic machinery expands it into an ordinary surface before every gate. They are offered only to
        packaged reference projects and example sessions on their unedited design system, built in the browser. Composer never executes an
        action, and nothing here changes the default build.
      </p>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, margin: "10px 0" }}>
        <input type="checkbox" checked={experimental.blocks} onChange={(e) => setExperimental({ blocks: e.target.checked })} data-testid="experimental-blocks" />
        Use interface blocks when a goal matches one
      </label>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: 12, fontFamily: "var(--mono)" }} data-testid="experimental-blocks-status">
        {status === null && <li style={{ color: "var(--fg-dim)" }}>Reading the draft blocks…</li>}
        {(status ?? []).map((ref) => (
          <li key={ref.referenceId} style={{ padding: "4px 0", borderTop: "1px solid var(--line-soft)" }} data-testid={`experimental-blocks-${ref.referenceId}`}>
            {ref.label}: binding {ref.binding}
            {ref.usable.length > 0 && <span> · {ref.usable.map((b) => `${b.id} (${b.status})`).join(", ")}</span>}
            {ref.disabled.map((d) => (
              <span key={d.block} style={{ display: "block", color: "var(--warn)" }}>
                {d.block} disabled: {d.issues.join("; ")}
              </span>
            ))}
            {ref.issues.map((issue) => (
              <span key={issue} style={{ display: "block", color: "var(--err)" }}>
                {issue}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <DiagnosticsExport />
    </section>
  );
}

/**
 * The beta's diagnostics file (experimental; docs/blocks/BETA-OPERATIONS.md):
 * saved only when the user asks, on this device, and sent nowhere. It holds
 * each build's call records, timings, outcome and block-trace shape for the
 * builds Build lists, built by composer-core diagnosticsExport, which carries
 * nothing anyone wrote. The runtime is read when the section opens, so saving
 * makes no request.
 */
function DiagnosticsExport() {
  const { buildTurns } = useComposer();
  type BlockRuntime = typeof import("../../experimental/blocks-runtime");
  const [runtime, setRuntime] = useState<BlockRuntime | "loading" | "failed">("loading");
  useEffect(() => {
    let cancelled = false;
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      void import("../../experimental/blocks-runtime").then(
        (loaded) => {
          if (!cancelled) setRuntime(loaded);
        },
        () => {
          if (!cancelled) setRuntime("failed");
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, []);
  const save = () => {
    if (typeof runtime !== "object") return;
    const exportedAt = new Date().toISOString();
    const blob = new Blob([`${JSON.stringify(runtime.diagnosticsFile(buildTurns, exportedAt), null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `composer-beta-diagnostics-${exportedAt.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const builds = buildTurns.length;
  return (
    <section aria-labelledby="diagnostics-h" data-testid="diagnostics" style={{ marginTop: 18 }}>
      <h3 id="diagnostics-h" style={{ fontSize: 14, fontWeight: 600, margin: "0 0 6px" }}>
        Diagnostics
      </h3>
      <p style={{ fontSize: 13, color: "var(--fg-body)", maxWidth: 640 }}>
        Save a file that describes the builds listed in Build, to share with the beta&apos;s operator if you choose. Build starts a new list
        whenever a project is opened or closed. The file holds each build&apos;s call records, timings, outcome and the shape of its block
        trace. It holds no prompt, schema, generated output, surface content, credential, entered value or action parameter, and no local
        model&apos;s name. Saving it sends nothing anywhere. It is field data from one browser session: descriptive only, and never ADR-B3
        decision evidence.
      </p>
      <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: "8px 0" }} data-testid="diagnostics-status">
        {runtime === "failed"
          ? "The diagnostics could not be prepared in this session."
          : builds === 0
            ? "There are no builds listed in Build yet."
            : `The file covers the ${builds} ${builds === 1 ? "build" : "builds"} listed in Build.`}
      </p>
      <button type="button" className="st-btn" onClick={save} disabled={builds === 0 || typeof runtime !== "object"} data-testid="diagnostics-export">
        Download build diagnostics
      </button>
    </section>
  );
}

/** Connection-test result: an error, or discovered models as pick-able chips. */
function ProviderResult({
  test,
  testId,
  activeModel,
  onPick,
}: {
  test: TestState;
  testId: string;
  activeModel: string | null;
  onPick: (model: string) => void;
}) {
  if (test.status === "idle") return null;
  if (test.status === "testing") {
    return (
      <p className="af-hint" style={{ marginTop: 10 }}>
        Reaching the endpoint…
      </p>
    );
  }
  if (test.status === "error") {
    return (
      <p className="af-hint" data-testid={`${testId}-status`} style={{ marginTop: 10, color: "var(--err)" }}>
        {test.error ?? "Could not reach the endpoint."}
      </p>
    );
  }
  return (
    <div style={{ marginTop: 10 }} data-testid={`${testId}-status`}>
      <p className="af-hint" style={{ color: "var(--ok)", marginBottom: 8 }}>
        Connected{test.models.length ? ` — ${test.models.length} model${test.models.length === 1 ? "" : "s"}` : ""}. Choose one to use it.
      </p>
      {test.models.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} data-testid={`${testId}-models`}>
          {test.models.map((m) => (
            <button
              key={m}
              className={`af-choice${activeModel === m ? " af-choice--active" : ""}`}
              style={{ padding: "6px 10px" }}
              onClick={() => onPick(m)}
              aria-pressed={activeModel === m}
              data-testid={`${testId}-model-${m}`}
            >
              <span className="af-choice__title" style={{ fontSize: 13 }}>
                {m}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
