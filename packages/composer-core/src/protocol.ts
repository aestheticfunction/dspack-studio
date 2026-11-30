/**
 * Which A2UI protocol version a batch of messages is in, and therefore which catalog its instances are gated against.
 *
 * Every catalog version is still compiled and gated as a catalog (A1, A2). An instance is gated (A3) only against the
 * catalog of the protocol version its own messages declare: a 0.9 message is not a 1.0 instance, and gating it as
 * one measured nothing real (it passed only while the "1.0" catalog carried 0.9 types; dspack-emit 0.8.0 removed
 * them). A missing, unknown or mixed version is refused, never guessed.
 */
import type { A2uiVersion } from "@aestheticfunction/dspack-emit";
import { streamLine } from "@dspack-studio/a2ui-versions";

/**
 * The catalog version a batch of messages is in, from their `version` fields: one supported line for all of them,
 * or the reason there is none (a missing, unsupported or mixed version, or no messages). The supported versions and
 * their lines are the shared definition (@dspack-studio/a2ui-versions): "v0.9" and "v0.9.1" are the 0.9.1 line.
 */
export function messageProtocol(messages: readonly unknown[]): { version: A2uiVersion } | { refused: string } {
  const r = streamLine(messages);
  if (r === null) return { refused: "no messages to gate" };
  return r.ok ? { version: r.line } : { refused: r.reason };
}

/**
 * The surface to hand dspack-emit's gates for one catalog version: the messages themselves where they are in that
 * version, `undefined` (no instance gate) where they are not, and the empty batch as before when nothing was emitted.
 * A refused protocol is the caller's to report.
 */
export function instancesFor(version: A2uiVersion, messages: readonly unknown[]): { messages: unknown[] } | undefined {
  if (messages.length === 0) return { messages: [] };
  const protocol = messageProtocol(messages);
  return "version" in protocol && protocol.version === version ? { messages: [...messages] } : undefined;
}
