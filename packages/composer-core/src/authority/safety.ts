/**
 * The sensitive-data rules a version must meet before it can be approved or used (S1a), as codes. Moved here from
 * the experimental workspace's interaction authoring (apps/composer/experimental/workspace/interaction.ts, which
 * builds its designer wording and its one-click fixes from these issues), so that a server authority refuses
 * what the browser refuses, by the same rule:
 *
 * - a private (sensitive) input's field must be masked on screen, in every state that shows it;
 * - a field drawn as a password is treated as holding a secret, so it must take a declared input, and that
 *   input must be private (safeguards R4), so its value is redacted from everything recorded.
 *
 * Issues name declared nodes and input names from the definition itself, never a value.
 */
import type { CompositionDefinition } from "../compositions/schema";

type Json = Record<string, any>;

export type SafetyIssue =
  /** A private input whose field shows what is typed. */
  | { code: "private-unmasked"; node: string; input: string }
  /** A field drawn as a password whose input is not private. */
  | { code: "password-not-private"; node: string; input: string }
  /** A field drawn as a password that takes no declared input. */
  | { code: "password-undeclared"; node: string };

/** Every template node with this id, in every state (a node can appear in several states). */
function nodesWithId(definition: CompositionDefinition, id: string): Json[] {
  const out: Json[] = [];
  const visit = (n: Json) => {
    if (!n || typeof n !== "object") return;
    if (n.id === id && typeof n.component === "string") out.push(n);
    for (const c of (n.children ?? []) as Json[]) visit(c);
    for (const c of (n.else ?? []) as Json[]) visit(c);
  };
  for (const s of definition.states) visit(s.template as unknown as Json);
  return out;
}

/** Whether every field bound to this node hides what is typed (the contract's TextInput type "password"). */
export function isMasked(definition: CompositionDefinition, nodeId: string): boolean {
  const nodes = nodesWithId(definition, nodeId);
  return nodes.length > 0 && nodes.every((n) => (n.props as Json | undefined)?.type === "password");
}

/** What a version still needs, beyond its checks, before it can be approved: private fields masked first, then passwords. */
export function safetyIssues(definition: CompositionDefinition): SafetyIssue[] {
  const unmasked: SafetyIssue[] = definition.inputs.filter((i) => i.sensitive && !isMasked(definition, i.node)).map((i) => ({ code: "private-unmasked", node: i.node, input: i.name }));
  const drawn = new Set<string>();
  const visit = (n: Json) => {
    if (!n || typeof n !== "object") return;
    if (n.component === "text-input" && typeof n.id === "string" && (n.props as Json | undefined)?.type === "password") drawn.add(n.id);
    for (const c of (n.children ?? []) as Json[]) visit(c);
    for (const c of (n.else ?? []) as Json[]) visit(c);
  };
  for (const st of definition.states) visit(st.template as unknown as Json);
  const notPrivate = [...drawn].flatMap((node): SafetyIssue[] => {
    const input = definition.inputs.find((i) => i.node === node);
    if (input?.sensitive) return [];
    return input ? [{ code: "password-not-private", node, input: input.name }] : [{ code: "password-undeclared", node }];
  });
  return [...unmasked, ...notPrivate];
}
