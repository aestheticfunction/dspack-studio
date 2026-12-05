/**
 * The connection to the local test authority, for one page (D1.1b): the last answers the runner relayed, each kept
 * with the time it arrived; what this page sent and could not confirm; the authority's checks this session ran; and
 * what agents' keys were told when asked. Nothing here is stored on the device: a reload asks the authority again.
 *
 * Trust and recovery (PD20; critique §6.7):
 *   - loading: nothing is drawn from the authority until it has answered;
 *   - stale: a read that goes unanswered keeps the last answer, dated, and marks it old; writes wait;
 *   - partial: a multi-call action says what happened and what did not ("stored, but its checks did not run");
 *   - refused: the closed code's sentence (codes.ts), never a cause the page cannot establish;
 *   - uncertain: a write whose answer was lost is "outcome not known", never "nothing changed". "Check now" settles it
 *     from an authoritative read before anything is sent again (PUBLICATION.md §3, "Reconciling a lost write").
 *
 * No new idempotency and no new authority architecture: every write is one existing route, and every reconciliation
 * is one existing read.
 */
import { runnerClient, type Answer, type RunnerClient, type SessionKey } from "./client";
import { refusalSentence, type CodeContext } from "./codes";
import { approvalOf, liveKey, openWithdrawals, recordsOf, slugOf, type AuthorityState, type KeyKind, type Observation, type Pending, type Protocol, type PublicationRecord, type Publications, type RunnerSession, type StoredDefinition, type ValidationRecord } from "./model";

type Json = Record<string, any>;

export interface ConnectionState {
  /** The first read has finished (answered or not). */
  started: boolean;
  session: RunnerSession | null;
  definitions: StoredDefinition[] | null;
  authority: AuthorityState | null;
  publications: Publications | null;
  /** When the answers shown were received. */
  readAt: string | null;
  /** The latest read went unanswered: what is shown is from `since`. */
  stale: { since: string } | null;
  /** The latest read was refused, with this code (for instance while the runner seeds). */
  refused: string | null;
  /** The demonstration was reset, or the test person changed, after this page loaded. */
  sessionChanged: boolean;
  /** The authority's checks run in this session, by `id@version:sha:protocol`. They cannot be read back later. */
  validations: Record<string, ValidationRecord>;
  /** Writes whose outcome is not known, and multi-call actions that stopped part way, by `id@version`. */
  pending: Record<string, Pending>;
  /** What agents' keys were told, newest first, each with the live publication set it was asked under. */
  observations: Array<Observation & { liveKey: string }>;
  /** What is being asked or sent now, if anything. */
  busy: string | null;
}

export interface Outcome {
  tone: "ok" | "warn" | "bad";
  text: string;
  /** The raw code, for Technical details only. */
  code?: string;
}

export interface Target {
  id: string;
  version: number;
  name: string;
  sha: string;
}

const now = () => new Date().toISOString();
const vkey = (id: string, version: number) => `${id}@${version}`;
export const validationKey = (t: { id: string; version: number; sha: string }, p: Protocol) => `${t.id}@${t.version}:${t.sha}:${p}`;

export class Connection {
  private state: ConnectionState = { started: false, session: null, definitions: null, authority: null, publications: null, readAt: null, stale: null, refused: null, sessionChanged: false, validations: {}, pending: {}, observations: [], busy: null };
  private listeners = new Set<() => void>();
  /** The demonstration and person generation this page loaded under: every write names them. */
  private key: SessionKey | null = null;

  constructor(private readonly client: RunnerClient = runnerClient()) {}

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => void this.listeners.delete(f);
  };
  snapshot = () => this.state;
  private set(patch: Partial<ConnectionState>) {
    this.state = { ...this.state, ...patch };
    for (const f of this.listeners) f();
  }
  private ctx(t: Partial<Target>, p?: Protocol): CodeContext {
    return { name: t.name, version: t.version, protocol: p, roles: this.state.session?.roles };
  }

  // ---- Reads --------------------------------------------------------------------------------------------

  /** Ask the authority again: who is signed in, the stored definitions, its state and the publications. */
  async refresh(): Promise<boolean> {
    const names = ["session", "definitions", "authority", "publications"] as const;
    const answers = await Promise.all(names.map((n) => this.client.read(n)));
    const lost = answers.some((a) => a.kind === "lost");
    const refused = answers.find((a): a is Extract<Answer, { kind: "refused" }> => a.kind === "refused");
    if (lost || refused) {
      // Keep the last answers, dated; never restyle them as current.
      this.set({ started: true, stale: { since: this.state.readAt ?? now() }, refused: refused?.code ?? null });
      return false;
    }
    const [session, definitions, authority, publications] = answers.map((a) => (a as Extract<Answer, { kind: "ok" }>).result) as [RunnerSession, Json, AuthorityState, Publications];
    let sessionChanged = this.state.sessionChanged;
    if (!this.key) this.key = { instance: session.instance, personGeneration: session.personGeneration };
    else if (this.key.instance !== session.instance || this.key.personGeneration !== session.personGeneration) sessionChanged = true;
    this.set({ started: true, session: sessionChanged ? this.state.session ?? session : session, definitions: definitions.definitions as StoredDefinition[], authority, publications, readAt: now(), stale: null, refused: null, sessionChanged });
    return true;
  }

  private async write(name: Parameters<RunnerClient["write"]>[0], params: { composition?: string; version?: number; publication?: string }, body?: Json): Promise<Answer> {
    if (!this.key) return { kind: "refused", status: 0, code: "runner-session-changed" };
    const a = await this.client.write(name, this.key, params, body);
    if (a.kind === "refused" && a.code === "runner-session-changed") this.set({ sessionChanged: true });
    return a;
  }

  private pendingFor(t: { id: string; version: number }, p: Pending | null) {
    const pending = { ...this.state.pending };
    if (p) pending[vkey(t.id, t.version)] = p;
    else delete pending[vkey(t.id, t.version)];
    this.set({ pending });
  }

  private async busyWith<T>(what: string, f: () => Promise<T>): Promise<T> {
    this.set({ busy: what });
    try {
      return await f();
    } finally {
      this.set({ busy: null });
    }
  }

  // ---- Send for approval (PD18): the final definition, then the authority's checks for the A2UI version in view -----

  /** The second call of Send, and "Run the authority's checks": evidence, never an approval (AUTH-4). */
  async validate(t: Target, p: Protocol): Promise<Outcome & { record?: ValidationRecord }> {
    const a = await this.write("validate", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p });
    if (a.kind === "ok") {
      const record = { validationId: a.result.validationId as string, ok: a.result.ok === true, at: now() };
      this.set({ validations: { ...this.state.validations, [validationKey(t, p)]: record } });
      const failing = ((a.result.scenarios as Json[] | undefined) ?? []).filter((s) => !s.matches).length;
      return record.ok
        ? { tone: "ok", text: `The authority’s checks for A2UI ${p} pass for v${t.version}.`, record }
        : { tone: "bad", text: `The authority’s checks for A2UI ${p} fail for v${t.version}${failing ? `: ${failing} example${failing === 1 ? "" : "s"} behave${failing === 1 ? "s" : ""} differently there` : ""}. v${t.version} is stored and can’t change; start v${t.version + 1} from it to fix it.`, record };
    }
    if (a.kind === "lost") return { tone: "warn", text: `The authority’s checks for A2UI ${p} were asked for, and no answer came. Their result can’t be read back: run them again.` };
    return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
  }

  /**
   * Send a final definition. The device has already made it final (it can't change); this stores that exact content on
   * the authority under its number, then runs the authority's checks for `p`. Two calls: either can stop.
   */
  send(t: Target, definition: Json, p: Protocol, next: number): Promise<Outcome & { conflict?: boolean; stored?: boolean }> {
    return this.busyWith("send", async () => {
      const a = await this.write("send", {}, { definition });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "send", protocol: p, at: now() });
        await this.refresh();
        return { tone: "warn", text: `v${t.version} was sent, and no answer came: whether the authority stored it is not known. Check now reads the authority’s list.` };
      }
      if (a.kind === "refused") {
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, { ...this.ctx(t), next }), code: a.code, conflict: a.code === "version-conflict" };
      }
      if (a.result.definitionSha256 !== t.sha) {
        // Never expected: the authority's parse of the final form differs from the device's. Said, never hidden.
        await this.refresh();
        return { tone: "bad", text: `The authority stored v${t.version}, but with a different content hash than this device computed. Compare them under Technical details before going on.`, stored: true };
      }
      const checks = await this.validate(t, p);
      await this.refresh();
      if (!checks.record) {
        this.pendingFor(t, { kind: "partial", protocol: p, at: now() });
        return { tone: "warn", text: `v${t.version} is stored on the authority, but its checks did not run. ${checks.text}`, code: checks.code, stored: true };
      }
      this.pendingFor(t, null);
      return checks.record.ok
        ? { tone: "ok", text: `Sent: v${t.version} is stored on the authority and can’t change. Its checks for A2UI ${p} pass there. It is not approved yet.`, stored: true }
        : { tone: "bad", text: `v${t.version} is stored on the authority, and its checks for A2UI ${p} fail there. It can’t change; start v${t.version + 1} from it to fix it.`, stored: true };
    });
  }

  /** "Run the authority's checks", on its own (after a partial send, or before approving). */
  runChecks(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("validate", async () => {
      const r = await this.validate(t, p);
      if (r.record) this.pendingFor(t, null);
      await this.refresh();
      return r;
    });
  }

  // ---- Approve, withdraw, restore (per A2UI version; withdrawal covers every one) -------------------------

  /** Approve for `p`: the authority's checks first (this session's, or run now), then the approval at the generation read. */
  approve(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("approve", async () => {
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const standing = approvalOf(this.state.authority, t.id, t.version, t.sha, p);
      if (standing?.state === "approved") return { tone: "ok", text: `v${t.version} is already approved for A2UI ${p} on the authority.` };
      let record: ValidationRecord | undefined = this.state.validations[validationKey(t, p)];
      if (!record?.ok) {
        const r = await this.validate(t, p);
        if (!r.record) return r;
        if (!r.record.ok) return r;
        record = r.record;
        await this.refresh();
      }
      const a = await this.write("approve", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p, validationId: record.validationId, expectedGeneration: this.state.authority!.generation });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "approve", protocol: p, at: now() });
        return { tone: "warn", text: `Approval of v${t.version} for A2UI ${p} sent · outcome not known. Check now reads the authority’s state before anything is sent again.` };
      }
      if (a.kind === "refused") {
        if (a.code === "not-validated" || a.code === "stale-validation") {
          const validations = { ...this.state.validations };
          delete validations[validationKey(t, p)];
          this.set({ validations });
        }
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      }
      await this.refresh();
      return { tone: "ok", text: `Approved for A2UI ${p} on the authority: v${t.version}, exactly this content. A2UI ${p === "1.0" ? "0.9.1" : "1.0"} is approved separately. Nothing is published.` };
    });
  }

  withdraw(t: Target, reasonCode: string): Promise<Outcome> {
    return this.busyWith("withdraw", async () => {
      const before = recordsOf(this.state.publications, t.id, t.version, t.sha).filter((r) => r.state === "live");
      const a = await this.write("withdraw", { composition: t.id, version: t.version }, { definitionSha256: t.sha, reasonCode });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "withdraw", at: now() });
        return { tone: "warn", text: `Withdrawal of v${t.version} sent · outcome not known. Check now reads the authority’s state.` };
      }
      if (a.kind === "refused") {
        await this.refresh();
        return { tone: "bad", text: refusalSentence(a.code, this.ctx(t)), code: a.code };
      }
      await this.refresh();
      for (const g of new Set(before.map((r) => `${slugOf(this.state.publications, r.audienceId)}|${r.protocolVersion}`))) {
        const [slug, p] = g.split("|");
        if (slug) await this.observe(slug, "full", p as Protocol, false);
      }
      const ended = a.result.publicationsEnded as number | undefined;
      return { tone: "ok", text: `v${t.version}’s approval is withdrawn on the authority, in every A2UI version.${a.result.changed === false ? " It already was." : ended ? ` ${ended} publication${ended === 1 ? "" : "s"} ended with it and won’t come back by themselves.` : " It had no publications."}` };
    });
  }

  restore(t: Target, p: Protocol): Promise<Outcome> {
    return this.busyWith("restore", async () => {
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const open = openWithdrawals(this.state.authority, t.id, t.version);
      if (open.length === 0) return { tone: "ok", text: refusalSentence("not-withdrawn") };
      // A restoration needs checks begun after the withdrawal: always run them now.
      const r = await this.validate(t, p);
      if (!r.record || !r.record.ok) return r.record ? { tone: "bad", text: `Not restored: ${r.text}` } : r;
      const a = await this.write("restore", { composition: t.id, version: t.version }, { definitionSha256: t.sha, protocolVersion: p, validationId: r.record.validationId, withdrawalIds: open.map((w) => w.withdrawalId) });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "restore", protocol: p, at: now() });
        return { tone: "warn", text: `Restoration of v${t.version} for A2UI ${p} sent · outcome not known. Check now reads the authority’s state; restoring again is safe only if it is still withdrawn.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      return { tone: "ok", text: `v${t.version}’s approval is restored for A2UI ${p} only. A2UI ${p === "1.0" ? "0.9.1" : "1.0"} stays voided until it is approved again. Nothing is published again by this.` };
    });
  }

  // ---- Publish and stop publishing ------------------------------------------------------------------------

  publish(t: Target, p: Protocol, slug: string): Promise<Outcome> {
    return this.busyWith("publish", async () => {
      if (!(await this.refresh())) return { tone: "bad", text: "Can’t reach the authority, so nothing was sent. Try again." };
      const audience = this.state.publications?.audiences.find((a) => a.slug === slug);
      const standing = approvalOf(this.state.authority, t.id, t.version, t.sha, p);
      if (!audience) return { tone: "bad", text: `The authority has no agent group ${slug} now.` };
      if (standing?.state !== "approved" || !standing.approvalId || standing.generation === undefined) return { tone: "bad", text: `v${t.version} is not approved for A2UI ${p} on the authority now, so it can’t be published. Composer read it again.` };
      const a = await this.write("publish", {}, { composition: t.id, version: t.version, definitionSha256: t.sha, protocolVersion: p, approvalId: standing.approvalId, approvalGeneration: standing.generation, audienceId: audience.audienceId });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "publish", protocol: p, at: now() });
        return { tone: "warn", text: `Publication of v${t.version} to ${slug} sent · outcome not known. Check now reads the publication records.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, p)), code: a.code };
      await this.observe(slug, "full", p, false);
      return { tone: "ok", text: `Published v${t.version} to ${slug} for A2UI ${p}${a.result.changed === false ? " (it already was)" : ""}. What its agents get is below, as asked just now.` };
    });
  }

  stopPublishing(t: Target, record: PublicationRecord): Promise<Outcome> {
    return this.busyWith("stop-publishing", async () => {
      const slug = slugOf(this.state.publications, record.audienceId) ?? "the group";
      const a = await this.write("stop-publishing", { publication: record.publicationId });
      if (a.kind === "lost") {
        this.pendingFor(t, { kind: "uncertain", action: "stop-publishing", protocol: record.protocolVersion, at: now() });
        return { tone: "warn", text: `Stop publishing v${t.version} to ${slug} sent · outcome not known. Check now reads the publication records.` };
      }
      await this.refresh();
      if (a.kind === "refused") return { tone: "bad", text: refusalSentence(a.code, this.ctx(t, record.protocolVersion)), code: a.code };
      await this.observe(slug, "full", record.protocolVersion, false);
      return { tone: "ok", text: `Stopped publishing v${t.version} to ${slug} for A2UI ${record.protocolVersion}. Its approval stands; publishing again makes a new record.` };
    });
  }

  // ---- What agents get (asked by the runner with a key it keeps) -------------------------------------------

  async observe(slug: string, key: KeyKind, p: Protocol, own = true): Promise<Outcome> {
    const run = async (): Promise<Outcome> => {
      const a = await this.write("observe", {}, { protocolVersion: p, group: slug, key });
      // No answer: read again, so that if the runner is still not answering, every earlier answer is marked old (AC11).
      if (a.kind === "lost") await this.refresh();
      if (a.kind !== "ok") return { tone: "bad", text: a.kind === "lost" ? "The runner didn’t answer, so nothing was asked. Earlier answers stay as they were, dated." : refusalSentence(a.code), ...(a.kind === "refused" ? { code: a.code } : {}) };
      const o = a.result as Observation;
      const observations = [{ ...o, liveKey: liveKey(this.state.publications) }, ...this.state.observations.filter((x) => !(x.group === o.group && x.key.kind === o.key.kind && x.protocolVersion === o.protocolVersion))];
      this.set({ observations });
      return { tone: "ok", text: `Asked with the test key ${o.key.label}, in A2UI ${p}.` };
    };
    return own ? this.busyWith("observe", run) : run();
  }

  // ---- Reconciliation: "Check now" (PUBLICATION.md §3) ------------------------------------------------------

  /** Settle a write whose answer was lost, from the authority's own state. Says what is now known, and what is safe. */
  checkNow(t: Target): Promise<Outcome> {
    return this.busyWith("check", async () => {
      const pending = this.state.pending[vkey(t.id, t.version)];
      if (!(await this.refresh())) return { tone: "warn", text: "Still no answer from the authority. The outcome stays not known; nothing is sent again." };
      if (!pending || pending.kind !== "uncertain") return { tone: "ok", text: "Read again from the authority." };
      const p = pending.protocol;
      const stored = this.state.definitions?.find((d) => d.composition === t.id && d.version === t.version);
      const standing = p ? approvalOf(this.state.authority, t.id, t.version, t.sha, p) : null;
      const settle = (o: Outcome) => {
        this.pendingFor(t, null);
        return o;
      };
      switch (pending.action) {
        case "send":
          if (stored && stored.definitionSha256 === t.sha) {
            // Stored; its checks did not run (their answer could not have arrived either).
            this.pendingFor(t, { kind: "partial", protocol: p ?? "0.9.1", at: now() });
            return { tone: "ok", text: `The authority stores v${t.version} with exactly this content: the send happened. Its checks have not run in this session.` };
          }
          if (stored) return settle({ tone: "bad", text: `The authority stores a different v${t.version}. Yours was not stored.` });
          return settle({ tone: "ok", text: `The authority doesn’t store v${t.version}: the send did not happen. Sending again is safe.` });
        case "approve":
          return settle(standing?.state === "approved" ? { tone: "ok", text: `The authority’s state reads v${t.version} approved for A2UI ${p}: the approval happened.` } : { tone: "ok", text: `The authority’s state reads v${t.version} not approved for A2UI ${p}: the approval did not happen. Approving again is safe.` });
        case "withdraw":
          return settle(openWithdrawals(this.state.authority, t.id, t.version).length > 0 ? { tone: "ok", text: `The authority’s state reads v${t.version}’s approval withdrawn: the withdrawal happened, and its publications ended.` } : { tone: "ok", text: `The authority’s state reads v${t.version} not withdrawn: the withdrawal did not happen. Withdrawing again is safe.` });
        case "restore":
          return settle(openWithdrawals(this.state.authority, t.id, t.version).length === 0 ? { tone: "ok", text: `The authority’s state reads v${t.version} restored: the restoration happened.` } : { tone: "ok", text: `The authority’s state reads v${t.version} still withdrawn: the restoration did not happen. Restoring again is safe now.` });
        case "publish": {
          const live = recordsOf(this.state.publications, t.id, t.version, t.sha).filter((r) => r.state === "live" && r.protocolVersion === p);
          return settle(live.length > 0 ? { tone: "ok", text: `The publication records show v${t.version} published for A2UI ${p}: the publication happened.` } : { tone: "ok", text: `The publication records show no live publication of v${t.version} for A2UI ${p}: it did not happen. Publishing again is safe.` });
        }
        case "stop-publishing": {
          const live = recordsOf(this.state.publications, t.id, t.version, t.sha).filter((r) => r.state === "live" && r.protocolVersion === p);
          return settle(live.length === 0 ? { tone: "ok", text: `The publication records show v${t.version} no longer published for A2UI ${p}: stopping happened.` } : { tone: "ok", text: `The publication records still show v${t.version} published for A2UI ${p}: stopping did not happen. Stopping again is safe.` });
        }
        case "validate":
          return settle({ tone: "warn", text: "The authority’s checks can’t be read back. Run them again." });
      }
    });
  }

  /** The session key this page writes under, for tests of the page's own requests. */
  sessionKey(): SessionKey | null {
    return this.key ? { ...this.key } : null;
  }
}
