/**
 * V6b (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criterion 1): a draft is named from its request, so the
 * artboard's title says what the screen is ("Expense report for approval"), not the sentence that asked for it. The
 * designer can rename it in the Inspector before keeping it.
 *
 * The rule is plain and predictable: drop a leading instruction ("make", "create me"), an article, and a generic kind
 * word with the connective that follows it ("a form to submit", "a screen for", "a page that shows"); keep the rest,
 * capitalised, cut on a word at about 48 characters. Nothing is invented: every word in the name is the designer's.
 */
import { uniqueJourneyName } from "./model";

const INSTRUCTION = new Set(["make", "create", "build", "design", "draw", "show", "add", "give", "generate", "sketch"]);
const PRONOUN = new Set(["me", "us"]);
const ARTICLE = new Set(["a", "an", "the", "my", "our", "some"]);
const KIND = new Set(["form", "screen", "page", "view", "panel", "dialog", "modal", "list", "layout", "ui", "interface", "card", "step", "flow", "window"]);
/** A connective after a kind word, and whether a verb follows it ("to submit", "that shows"). */
const CONNECTIVE: Record<string, boolean> = { to: true, that: true, which: true, where: true, for: false };

export const NAME_LIMIT = 48;

export function nameFromRequest(request: string): string {
  const words = request
    .trim()
    .replace(/[.!?]+$/, "")
    .split(/\s+/)
    .filter(Boolean);
  const low = (i: number) => (words[i] ?? "").toLowerCase();
  let i = 0;
  if (INSTRUCTION.has(low(i)) && words.length > 1) {
    i++;
    if (PRONOUN.has(low(i))) i++;
  }
  if (ARTICLE.has(low(i))) i++;
  if (KIND.has(low(i)) && low(i + 1) in CONNECTIVE) {
    const verb = CONNECTIVE[low(i + 1)];
    const rest = i + 2 + (verb ? 1 : 0);
    // Only when something is left to name: "a page to submit" stays as it is.
    if (rest < words.length) {
      i = rest;
      if (ARTICLE.has(low(i)) && i + 1 < words.length) i++;
    }
  }
  const kept = words.slice(i);
  if (kept.length === 0) return "";
  let name = "";
  for (const w of kept) {
    const next = name ? `${name} ${w}` : w;
    if (next.length > NAME_LIMIT && name) break;
    name = next;
  }
  if (name.length > NAME_LIMIT) name = name.slice(0, NAME_LIMIT).trimEnd();
  name = name.replace(/[,;:]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** A screen's name unique among the project's screens: "Name", then "Name 2"… An empty request is an untitled screen. */
export function uniqueScreenName(name: string, existing: readonly string[]): string {
  return uniqueJourneyName(name.trim() || "Untitled screen", existing);
}
