/**
 * V6b (V6.0 section 4, criterion 5): what "closely enough" means, when no model is connected.
 *
 * A no-model screen request opens the closest of the design system's examples, and a no-model journey step is filled
 * with one, only when the example matches the words closely enough. Relevance comes before completeness: when nothing
 * matches, the request opens nothing and the step waits, and each says so.
 *
 * The rule, from signals the project already holds:
 *
 * - **The step's words** are its title and sentence (or the request), read as Composer's deterministic planner reads a
 *   goal (`tokenize`: lower case, words longer than two letters, filler words dropped), without the words that name a
 *   kind of component or page ("dialog", "list", "form", "panel", "screen"…). Those say how something is laid out, not
 *   what it is for, so "a list of hotels" never matches "a list of workspace members".
 * - **An example's words** are its name and its brief (the prompt it was written for): what the example is, in the
 *   design system's own words. Its long description is not read: it describes components ("a Card with an
 *   AlertDialog"), which would match screens by their parts. Its purpose (intent) is not read either: every example of
 *   a purpose would match every step of that purpose.
 * - Two words **match** when they share a stem of four letters or more (`wordsMatch`: delete and deleting, plan and
 *   plans), as the planner matches them.
 * - An example is **close enough** when at least two of the step's words match its words and at least one of them is
 *   in its name; or when the step has a single word and it is the first word of the example's name, what the example
 *   is ("Sign up" and "Signup, name and email"). A single word that names only what an example acts on is not enough:
 *   "The project" is not "Delete project confirmation".
 * - The **closest** is the one with the most matching words, then the most in its name. When two or more examples are
 *   equally close, the words do not say which one is meant, so **none** is suggested: "The project" matches both
 *   "Project workspace panels" and "Delete project confirmation", and waits rather than being given either. The answer
 *   never depends on the order examples are listed in.
 * - An example that cannot be drawn now is **never** suggested.
 *
 * So "Delete my account" opens the account deletion example, while "Delete a photo" (one word of two, and only the
 * action) and "Show customer reviews" (one word of two) wait.
 */
import { tokenize, wordsMatch } from "@dspack-studio/composer-core";

export interface Candidate {
  id: string;
  name: string;
  intent: string;
  prompt?: string;
  /** Whether the example can be drawn now. One that cannot is never suggested. */
  drawable: boolean;
}

export interface CloseExample {
  id: string;
  /** The step's words that matched the example's, for the card to say why it was suggested. */
  matched: string[];
}

/** Words that name a kind of component or page, or only point at something: not what a screen is for. */
const GENERIC = new Set(
  "screen screens page pages view views panel panels form forms list lists table tables card cards dialog dialogs modal modals sheet sheets tab tabs section sections step steps button buttons field fields item items showing shows display displays one".split(
    " ",
  ),
);

/** The step's words: tokenized as the planner does, without generic component words, each once. */
export function stepWords(text: string): string[] {
  return [...new Set(tokenize(text).filter((w) => !GENERIC.has(w)))];
}

const anyMatch = (word: string, among: readonly string[]) => among.some((w) => wordsMatch(word, w));

/** The example closest to `text` that matches it closely enough, or null: then nothing is suggested, and the step waits. */
export function closeExample(text: string, candidates: readonly Candidate[]): CloseExample | null {
  const words = stepWords(text);
  if (words.length === 0) return null;
  let best: { id: string; matched: string[]; named: number } | null = null;
  let tied = false;
  for (const c of candidates) {
    if (!c.drawable) continue;
    const name = tokenize(c.name);
    const brief = [...name, ...tokenize(c.prompt ?? "")];
    const matched = words.filter((w) => anyMatch(w, brief));
    const named = words.filter((w) => anyMatch(w, name)).length;
    const close = (matched.length >= 2 && named >= 1) || (words.length === 1 && name.length > 0 && wordsMatch(words[0]!, name[0]!));
    if (!close) continue;
    if (best && matched.length === best.matched.length && named === best.named) {
      tied = true;
      continue;
    }
    if (!best || matched.length > best.matched.length || (matched.length === best.matched.length && named > best.named)) {
      best = { id: c.id, matched, named };
      tied = false;
    }
  }
  return best && !tied ? { id: best.id, matched: best.matched } : null;
}
