/**
 * The reviewed confirmation contracts: the S2b follow-up review's B2 correction (docs/repositioning/s2b/follow-up).
 *
 * The follow-up review showed that a definition passing the project's governance could still show a person something
 * other than what the server executes. Its dialog could read the agent's other data, it could swap labels, contradict
 * the transaction, or carry the material values only in a button label or a placeholder. The token-presence check
 * (confirmation.ts, `shows`) could not tell these apart from an honest confirmation, and no general check can.
 *
 * So, for this synthetic pilot, a surface carrying a consequential action is issued, and accepted, only for an exact
 * immutable definition whose confirmation was reviewed by a person and entered here, in source. Each contract names:
 *   - the task and its version;
 *   - the composition, its version and the exact SHA-256 of its stored definition (AUTH-3: the server's hash of the
 *     stored text, never a client's);
 *   - the state whose template is the reviewed confirmation;
 *   - the consequential action's declaration, exactly as the reviewed definition states it;
 *   - the server-owned confirmation data. The task's snapshot supplies each value, and the agent's data must equal it.
 *   - The other declared data the agent may supply. The reviewed confirmation template reads none of it, so none of it
 *     reaches what is emitted (test/s2b-contract.test.ts checks both).
 *
 * Nothing enters this list because an agent submitted it, because governance validated, approved or published it, or
 * because its composition id or version matches. A contract is an additional requirement, never a replacement for
 * validation, approval, publication or current authorization: each is still checked where it was before. Another
 * definition, including another version of the same composition, needs its own review and its own entry.
 *
 * What was reviewed for each entry: test/candidates.ts builds the definition, and the hash below is the server's hash of
 * it. The rendered confirmation (labels with their values, and the dialog's text) is recorded in
 * docs/repositioning/s2b/confirmation-contract/README.md.
 */
import { canonical } from "./confirmation";

type Json = Record<string, unknown>;

export interface ConfirmationContract {
  /** A stable name, for records and review. */
  id: string;
  task: { id: string; version: number };
  composition: string;
  version: number;
  /** The exact immutable definition reviewed. */
  definitionSha256: string;
  /** The state whose template is the reviewed confirmation. */
  state: string;
  /** The consequential action's declaration, as the reviewed definition states it. */
  action: Json;
  /** The server-owned confirmation data: the task's snapshot supplies each, and the agent's data must equal it. */
  material: readonly string[];
  /** Other declared data the agent may supply; the reviewed confirmation template reads none of it. */
  context: readonly string[];
}

const RESERVE = { name: "reserve", node: "reserve", states: ["confirm"], payload: { hotelId: { $prop: "confirmation.hotelId" } }, consequential: true };
const CONVERT = { name: "convert", node: "convert", states: ["confirm"], payload: { estimateId: { $prop: "estimate.id" } }, consequential: true };

const hotel = (version: number, definitionSha256: string): ConfirmationContract => ({
  id: `reserve-hotel/1:hotel-results/${version}`,
  task: { id: "reserve-hotel", version: 1 },
  composition: "hotel-results",
  version,
  definitionSha256,
  state: "confirm",
  action: RESERVE,
  material: ["confirmation"],
  context: ["destination", "nights", "hotels"],
});

const estimate = (version: number, definitionSha256: string): ConfirmationContract => ({
  id: `convert-estimate/1:conversion-review/${version}`,
  task: { id: "convert-estimate", version: 1 },
  composition: "conversion-review",
  version,
  definitionSha256,
  state: "confirm",
  action: CONVERT,
  material: ["estimate", "project"],
  context: [],
});

function freeze<T>(v: T): T {
  if (v && typeof v === "object") {
    for (const x of Object.values(v as object)) freeze(x);
    Object.freeze(v);
  }
  return v;
}

/**
 * The reviewed contracts. Two candidates, and the one further immutable version of each that the cross-version
 * uniqueness tests need (test/s2b-identity.test.ts). Each further version is the same reviewed content under another
 * version number; it was reviewed and entered explicitly, not inferred from its composition or content.
 */
export const CONFIRMATION_CONTRACTS: readonly ConfirmationContract[] = freeze([
  hotel(3, "f58f9c98aa9de8a2a908515dfe10ed6c71999d1132ecf23e30454fae62dfd38e"),
  hotel(4, "1fb2f07fc2a420552e9b40b5fe5a1cde97b7df8d0ac1c4b47b23cbca51350a26"),
  estimate(2, "2986550f2a958a3c82ad3b28a67808fc96c6d6e581cad0e65b8d0f52f39b87b1"),
  estimate(3, "c2e82b18882da420b7f1625017683ace926d2511123eef8210641070b54e355a"),
]);

/** What a contract is matched against: the session's task, the stored definition, and the instance's state. */
export interface ContractQuery {
  task: { id: string; version: number; action: string } | null;
  composition: string;
  version: number;
  definitionSha256: string;
  /** The stored definition's declared actions. */
  actions: ReadonlyArray<{ name: string; consequential?: boolean }>;
  state: string;
}

/**
 * The one reviewed contract for exactly this task, definition and state, or null. Every part must match:
 *   - the task and its version;
 *   - the composition, its version and the definition's exact hash;
 *   - the state;
 *   - the definition's one consequential action, declared exactly as reviewed and named as the task's operation.
 */
export function contractFor(q: ContractQuery, registry: readonly ConfirmationContract[] = CONFIRMATION_CONTRACTS): ConfirmationContract | null {
  if (!q.task) return null;
  const c = registry.find((x) => x.task.id === q.task!.id && x.task.version === q.task!.version && x.composition === q.composition && x.version === q.version && x.definitionSha256 === q.definitionSha256);
  if (!c || c.state !== q.state || c.action.name !== q.task.action) return null;
  const declared = q.actions.filter((x) => x.consequential);
  if (declared.length !== 1 || canonical(declared[0]) !== canonical(c.action)) return null;
  return c;
}

/** The contract as the confirmation's canonical form binds it: every reviewed part, by value. */
export function contractIdentity(c: ConfirmationContract): Json {
  return { id: c.id, task: c.task, composition: c.composition, version: c.version, definitionSha256: c.definitionSha256, state: c.state, action: c.action, material: c.material, context: c.context };
}
