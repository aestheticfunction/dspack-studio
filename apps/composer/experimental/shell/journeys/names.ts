/**
 * V6b (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criterion 1): a draft is named from its request, so the
 * artboard's title says what the screen is ("Expense report for approval"), not the sentence that asked for it. The
 * designer can rename it in the Inspector before keeping it.
 *
 * The rule is plain and predictable: drop a leading instruction ("make", "create me"), an article, and a generic kind
 * word with the connective that follows it ("a form to submit", "a screen for", "a page that shows"); keep the rest,
 * capitalised, cut on a word at about 48 characters, and never left ending on a joining word ("…showing where the").
 * Nothing is invented: every word in the name is the designer's.
 */
import { uniqueJourneyName } from "./model";

const INSTRUCTION = new Set(["make", "create", "build", "design", "draw", "show", "add", "give", "generate", "sketch"]);
const PRONOUN = new Set(["me", "us"]);
const ARTICLE = new Set(["a", "an", "the", "my", "our", "some"]);
const KIND = new Set(["form", "screen", "page", "view", "panel", "dialog", "modal", "list", "layout", "ui", "interface", "card", "step", "flow", "window"]);
/** A connective after a kind word, and whether a verb follows it ("to submit", "that shows"). */
const CONNECTIVE: Record<string, boolean> = { to: true, that: true, which: true, where: true, for: false };

export const NAME_LIMIT = 48;

/**
 * Words that join a name to what follows. A name cut at the limit never ends on one; a name that was not cut keeps the
 * designer's own last word.
 */
const JOINING = new Set([
  ...ARTICLE,
  ...Object.keys(CONNECTIVE),
  ...["of", "with", "and", "or", "in", "on", "at", "by", "from", "into", "about", "who", "when", "whose", "while", "if", "as"],
]);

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
  const taken: string[] = [];
  let length = 0;
  for (const w of kept) {
    const next = taken.length ? length + 1 + w.length : w.length;
    if (next > NAME_LIMIT && taken.length) break;
    taken.push(w);
    length = next;
  }
  if (taken.length < kept.length) {
    while (taken.length > 1 && JOINING.has(taken[taken.length - 1].toLowerCase().replace(/[,;:]+$/, ""))) taken.pop();
  }
  let name = taken.join(" ");
  if (name.length > NAME_LIMIT) name = name.slice(0, NAME_LIMIT).trimEnd();
  name = name.replace(/[,;:]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** A screen's name unique among the project's screens: "Name", then "Name 2"… An empty request is an untitled screen. */
export function uniqueScreenName(name: string, existing: readonly string[]): string {
  return uniqueJourneyName(name.trim() || "Untitled screen", existing);
}
