# Limits of this review

1. **One commit.** The verdict covers `217464fbe490de75ed7ab6cfd1558a935cb74cf7` only.
2. **One browser.** Every browser run here used Chromium in a Linux container. Firefox, Safari, other platforms and real
   assistive technology were not used; the accessibility observations of the first review (L-6) stay under A8.
3. **The full browser regression was not rerun locally.** This review ran 180 browser tests at the head (56 A6.3a, 10
   connected, 28 of the first review's probes, 86 legitimate-workflow tests). The complete suites (experimental 1,002,
   smoke 131, local-only 69, agent mode 90, web 109, real agent 10) rest on the two CI runs, read from their logs.
4. **`production-hosted-ai-off` did not run.** It is skipped on every pull request. It is reported as skipped, never as
   passed. Production was instead read directly, read-only, at one moment (2026-12-18T03:11Z).
5. **Concurrency is simulated.** Another tab's writes were injected into storage between a writer's steps (through
   storage hooks, a mocked await, or a second library over the same store). No two real tabs were raced. The windows that
   remain after each late check (I-3 and I-5 in the review) cannot be closed without the coordination deferred to A6.3b,
   and this review did not try to measure how often they occur.
6. **Mutation testing is a sample.** The 33 mutants were chosen by this reviewer against the corrections' code. A mutant
   that no test detects shows a coverage gap; the absence of one in a place not mutated shows nothing. `library.tsx` was
   mutated only by the three page-level controls, which were applied together in one build and attributed by which
   tests failed.
7. **Performance was read, not measured.** The Overview ratios come from the two CI runs. This review did not rerun the
   measurement and did not recalibrate the watch range or the hard limit.
8. **Builds are not bit-reproducible.** Each build carries a build id, per-build keys and, in the experimental artifact,
   two embedded build times. Comparisons separate those from content; the default artifact's 27 other files are
   byte-identical between `main` and the head.
9. **The probes share the first review's harness.** `zz-accept-writers.test.ts` uses `zz-review-harness.ts` from the
   first review for its fixtures. An error in that harness would affect both reviews; its fixtures were checked against
   the product's own records by the first review's probe A, which passes at the head.
10. **Wording was judged, not tested with designers.** Section 8 of the review reports what is shown and whether it is
    true and actionable. Whether designers understand it is not something this review can establish.
11. **The first review's browser probes used their stored seeds.** The K and U probes were rerun unmodified with the seed
    files the first review committed (`a6-3a-review/probes/output/probe-k-seed.json`, `probe-u-seed.json`); the seeds
    were not regenerated at the head. The stored-record formats they contain are unchanged by this pull request.
12. **Inherited.** One earlier manifest verifies at 27 of 28 (`a6-2-evidence/main-ci-failure`, a log never committed). It
    predates this work and is unchanged.
