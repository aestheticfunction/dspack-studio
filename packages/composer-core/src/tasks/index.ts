/**
 * Tasks (S2a): the shared rules of a declared task, as plain data and pure functions, moved from the experimental
 * workspace so that the local Playground and a future server authority use the same ones (docs/repositioning/s2a).
 *
 * - catalog.ts: the agent-facing description of a composition version, and the catalog a planner selects from;
 * - contract.ts: task contracts, their validation, goal matching and declaration-based selection;
 * - planning.ts: what a planner proposes, a scripted task's declared behaviour, and the validation of proposals;
 * - records.ts: the records of a run (its trace);
 * - completeness.ts: whether a run accomplished its task, judged from its own records only;
 * - hotel.ts, estimate.ts: the two reference tasks, with their synthetic fixtures, tools and scripted behaviour.
 *
 * Nothing here stores, fetches, reads a browser API, approves, decides eligibility, accepts an action or executes a
 * tool. The Planner interface, the scripted planner and the Playground session stay in the experimental workspace,
 * which re-exports these. Not imported by any default build.
 */
export * from "./catalog";
export * from "./contract";
export * from "./planning";
export * from "./records";
export * from "./completeness";
export * from "./hotel";
export * from "./estimate";
