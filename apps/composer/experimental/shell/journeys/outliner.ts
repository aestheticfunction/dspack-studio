/**
 * V6 close W3 and W8: a journey outlined without a model, from the designer's own words.
 *
 * The deterministic outline in composer-core is shared with the default build and stays as it is. It makes one step per
 * list item or sentence; a journey written as one sentence of parts ("Sign up, verify email, choose a plan") becomes the
 * whole sentence as one step, with an invented "Review the outcome" step after it. In the experimental build, such an
 * outline is made again here:
 *
 * - **Split** into list items, else sentences, else the sentence's parts, separated by commas, semicolons, "then" or
 *   arrows. Parts are steps only when each reads as one: a few words, not starting with "a" or "the" (so "a hotel, a date
 *   and a room" stays one step). At most six steps; more are grouped with their neighbours.
 * - **Titled** in a few words, in sentence case, without "then", "first" or "the user can".
 * - **Nothing invented**: a journey that cannot be split is one step, and the designer adds the rest.
 */
import { planDeterministic, type FlowPlan, type FlowPlanStep } from "@dspack-studio/composer-core";

const MAX_STEPS = 6;
const TITLE_WORDS = 6;
const PART_WORDS = 8;
const ITEM = /(?:^|\n)\s*(?:\d+[.)]\s+|[-*•]\s+)/;
const STARTS_WITH_ITEM = /^\s*(?:\d+[.)]\s+|[-*•]\s+)/;
/** Words that lead a part without saying what it is. */
const LEAD = /^(?:(?:and\s+)?then|and|next|finally|first(?:ly)?|lastly|after\s+that|afterwards|so)\b[,\s]*/i;
/** "The user can", "they", "customers should"…: who does it, which a step's title leaves out. */
const WHO = /^(?:the\s+)?(?:user|users|customer|customers|visitor|visitors|person|people|they|you|we)\s+(?:can\s+|could\s+|should\s+|will\s+|must\s+|may\s+)?/i;
/** A part that starts with one of these is part of a list of things, not a step. */
const NOT_A_STEP = /^(?:a|an|the|their|your|my|our|his|her|its|some|any|each|every|one|two|three|\d+)\b/i;
/** Words a shortened title does not end on. */
const JOINING = new Set(["a", "an", "the", "to", "of", "and", "or", "for", "with", "on", "in", "at", "by", "from", "their", "your", "its"]);

const words = (s: string) => s.split(/\s+/).filter(Boolean);
const trimEnds = (s: string) => s.replace(/^[\s\-*•\d.)]+/, "").replace(/[\s.!?:;,]+$/, "").trim();

function cluster(chunks: string[]): string[] {
  if (chunks.length <= MAX_STEPS) return chunks;
  const size = Math.ceil(chunks.length / MAX_STEPS);
  const out: string[] = [];
  for (let i = 0; i < chunks.length; i += size) out.push(chunks.slice(i, i + size).join(" "));
  return out;
}

/** The journey's steps, in the designer's words: list items, else sentences, else the parts of one sentence. */
export function journeyChunks(goal: string): string[] {
  const text = goal.trim();
  if (!text) return [];
  if (ITEM.test(text)) {
    const parts = text
      .split(new RegExp(ITEM.source, "g"))
      .map((p) => p.trim())
      .filter(Boolean);
    const items = STARTS_WITH_ITEM.test(text) ? parts : parts.slice(1);
    if (items.length >= 2) return cluster(items);
  }
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length >= 2) return cluster(sentences);
  const parts = trimEnds(text)
    .split(/\s*(?:;|,\s*(?:and\s+then\s+|then\s+|and\s+)?|\s+(?:and\s+then|then)\s+|->|→)\s*/i)
    .map((p) => p.replace(LEAD, "").trim())
    .filter(Boolean);
  if (parts.length >= 2 && parts.every((p) => words(p).length <= PART_WORDS && !NOT_A_STEP.test(p))) return cluster(parts);
  return [text];
}

/** A step's title from its words: a few of them, in sentence case, without who does it or "then". */
export function stepTitle(chunk: string, index = 0): string {
  let text = trimEnds(chunk).replace(LEAD, "").replace(WHO, "").trim();
  // A sentence's first clause says what the step is; the rest says how.
  text = text.split(/\s*[,;:]\s+|\s+(?:so that|so|because|where|which)\s+/i)[0] ?? text;
  let kept = words(text);
  if (kept.length > TITLE_WORDS) {
    kept = kept.slice(0, TITLE_WORDS);
    while (kept.length > 1 && JOINING.has(kept[kept.length - 1]!.toLowerCase())) kept.pop();
  }
  const title = kept.join(" ").replace(/[\s.!?:;,]+$/, "");
  if (!title) return `Step ${index + 1}`;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** The journey's name: the outline's own, shortened on a word, or "Untitled journey". */
export function journeyName(name: string): string {
  const text = trimEnds(name);
  if (!text) return "Untitled journey";
  if (text.length <= 60) return text.charAt(0).toUpperCase() + text.slice(1);
  // Cut at 60 characters, dropping a word the cut falls inside.
  const kept = words(text.slice(0, 60));
  if (/[\w’']/.test(text.charAt(60))) kept.pop();
  while (kept.length > 1 && JOINING.has(kept[kept.length - 1]!.toLowerCase())) kept.pop();
  const short = kept.join(" ").replace(/[\s.!?:;,]+$/, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/**
 * A deterministic outline made again from the designer's words (see above). A model's outline is the model's and is
 * returned as it is.
 */
export function outlineFromWords(goal: string, plan: FlowPlan, contract: Record<string, unknown>): FlowPlan {
  if (plan.source !== "scripted") return plan;
  const chunks = journeyChunks(goal);
  if (chunks.length === 0) return plan;
  const steps: FlowPlanStep[] = chunks.map((chunk, i) => ({
    title: stepTitle(chunk, i),
    goal: trimEnds(chunk).slice(0, 300) || stepTitle(chunk, i),
    intent: planDeterministic(chunk, contract).intent,
  }));
  return {
    ...plan,
    name: journeyName(plan.name),
    steps,
    reason: "Outlined from your words with no model: one step for each item, sentence or part. Nothing was added. Edit the steps before anything is drafted.",
  };
}
