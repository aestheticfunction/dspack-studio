/**
 * The authority's shared rules (S1a): the authorization record, agent eligibility and the sensitive-data rules,
 * as pure functions over plain data. The experimental workspace applies them to its browser-local record; a server
 * authority applies the same rules to the records it keeps. Nothing here stores, fetches, or reads a browser API,
 * and nothing here counts an approval the caller did not pass explicitly.
 *
 * Not imported by any default build: only the experimental workspace imports it today.
 */
export * from "./record";
export * from "./safety";
export * from "./eligibility";
