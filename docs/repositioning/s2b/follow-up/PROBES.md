# The S2b follow-up reviewer's probes: provenance

These files are evidence from the independent follow-up review of the S2b remediation ([REVIEW.md](REVIEW.md)). That review checked the exact head `c8a0186bc8de5beef54fac7f436cbf776ba52ef7` ([aestheticfunction/dspack-studio#160](https://github.com/aestheticfunction/dspack-studio/pull/160)).

They are not part of any test suite and no CI runs them. The confirmation-contract correction does not edit them. Each `*.probe.test.ts` was written to run from `apps/authority/probes/` of that head, using the PR's own test helpers. The one exception is `zz-render.probe.test.ts`, which ran from `apps/composer/app/`.

| File | What it probes | Runtime |
|---|---|---|
| `variants.ts` | The variant confirmation definitions: seven hotel and three estimate variants, each derived from the remediation's own candidates `hotelResultsV3` and `conversionReviewV2` | Module |
| `q2a-governance.probe.test.ts` | Which variants pass upload and validation in both A2UI versions | Worker runtime |
| `q2-confirm.probe.test.ts` | Part A: the original misleading confirmations, now on the confirm-capable candidates. Part B: each governed variant approved, published, issued, accepted and executed | Worker runtime |
| `zz-render.probe.test.ts` | Renders the emitted surfaces through the composer's Astryx registry with `renderToStaticMarkup` | composer (Node) |
| `render-text.cjs` | Reads the rendered HTML's visible text in Chromium through Playwright | Node |
| `q0-dump.probe.test.ts`, `dump.mts` | Print the candidate definitions | Node |
| `q1-core.probe.test.ts` | B1 settlement orders, exhaustion and late answers; B3 same-turn scheduling, stale attempts, invalid settings, failures in one run | Node core |
| `q4-runtime.probe.test.ts` | B1 and B3 in workerd: hard kills around a failed attempt and around a settlement request; an invalid setting, then a corrected one | Worker runtime |
| `q5-misc.probe.test.ts` | M10 under damaged state; a failed tool's audit row; a refused scope's audit row | Node core |
| `p6a-gap.probe.test.ts`, `p7a-matrix.probe.test.ts` | The original review's `p6` and `p7`, with the remediation's adaptations applied, then extended (see below) | Worker runtime |
| `b3-mutations.py` | The reviewer's focused mutation controls against the remediation's S2b tests | Python driver |

## How the files were recovered

The reviewer's files lived only in that session's scratch directory, which this session cannot reach. They were rebuilt from the review session's transcript, which is still accessible:

- **Session:** `session_013DBMAe1e45qadxQ3KRpA62`.
- **Review turn:** began at 2026-12-03 11:40:03 UTC with the request and ended at 12:06:53 with the report.
- **Second answer:** the same request was sent again at 16:36:37. The session answered at 16:36:58 without rerunning anything ([RESTATEMENT.md](RESTATEMENT.md)).

How each file was rebuilt:

- **Heredoc files.** Each is the exact body of the quoted heredoc (`cat > file <<'EOF'`) that created it. None was written twice. Creation times (UTC):

  | Time | File |
  |---|---|
  | 11:47:23 | `dump.mts` |
  | 11:47:29 | `q0-dump` |
  | 11:49:32 | `variants.ts` and `q2a-governance` |
  | 11:50:37 | `q2-confirm` |
  | 11:51:35 | `zz-render` and `render-text.cjs` (named `text.cjs` there) |
  | 11:54:17 | `q1-core` |
  | 11:55:57 | `b3-mutations.py` |
  | 11:58:08 | `q4-runtime` |
  | 12:05:43 | `q5-misc` |

- **Copied files.** `p6a-gap` and `p7a-matrix` were copied at 12:00:44 from a second worktree at the same head (`b3p`). In that worktree, at 11:56:27, the original review's `p6-gap` and `p7-matrix` had been patched with the remediation's published diffs ([../remediation/probes-after/adapted/](../remediation/probes-after/adapted/)). Rebuilding them here applied the same two diffs to [../review/probes/](../review/probes/).
- **Later edits.** Three commands changed probe files afterwards. Each was applied as originally written, in order:
  1. **11:51:01**, two `sed -i` on `q2-confirm`: `pl.t.id` became `pl.t.tenantId`, and `execWorld({ EXECUTION_FIRST_DELAY_MS: "0" })` became `execWorld()`. The second `sed` substitutes a line with itself.
  2. **11:54:47**, a string replacement on `q1-core`, under the reviewer's own assertion that the old text is present:
     - each scheduling change records the queue rows before and after;
     - the missing-commit list is printed in full;
     - the assertion that none is missing is removed, so that it reports rather than fails.
  3. **12:05:18**, a string replacement on `p7a-matrix`, under the same kind of assertion:
     - the SSE retry records whether the caller's own key came back;
     - a second credential and session reach the same booking and press reserve over SSE.
- **Not probe edits.** The other commands that changed `src/` files did so temporarily, as mutation controls, and restored them (`b3-mutations.py` and the M10 control in `q5-misc`'s command). They are evidence of the controls, not edits to the probes.

Nothing else was added, removed or corrected.

| File | SHA-256 |
|---|---|
| `b3-mutations.py` | `c49e68e0b3b7d23d468f7f675d526d49368eb4e90d6188e8f778eb91091703bd` |
| `dump.mts` | `1e72e86e8d763b2ce96d6abcc45c0e54643e3191b03450e4b53bb3e44a623ac5` |
| `p6a-gap.probe.test.ts` | `4049782711b5b15b2ff68154bcdeab29e4e98964b5d87565aa51da0dcb7d9c18` |
| `p7a-matrix.probe.test.ts` | `8ce9c5c5ebe4d2581db859c255b4294e0156c2a8fff4362ff5c43403d011c0bf` |
| `q0-dump.probe.test.ts` | `2d6ee5e0c35fc978ec1a647c402a76f27667173277ab59e03406435b28fb429c` |
| `q1-core.probe.test.ts` | `bbe15d844c4dc603a8eb742d86f98a0215ab0df8c08afca32de3ac65e73a7693` |
| `q2-confirm.probe.test.ts` | `1ce1bfe13eeac03d772624f46be546c0e7b291a22967db9990c9291e6f6daa7f` |
| `q2a-governance.probe.test.ts` | `23b533611456cdc8c0024878caee4052224d2345d3816cb94b9da2c75aed7dc0` |
| `q4-runtime.probe.test.ts` | `0fda5e8a17a5685dd3f73fa3c20973b52d513348c70b1e31d805ca3911c030fb` |
| `q5-misc.probe.test.ts` | `b8c4f01f5faae33cfaf1f209b8f7ea577642607632908386f368f67060d40a27` |
| `render-text.cjs` | `e5a2791d1a548c24101cb33f44a525d56f26925e1c2e79490b8eafe4c902d038` |
| `variants.ts` | `e7e45b69de595c86ad0f15064786d8794619d2a636c74f24743df109f7bc9ad2` |
| `zz-render.probe.test.ts` | `f02c08818da0525127ee3aafcc1a64f197b360d49a61fd10c73e0df3d15806ab` |

[evidence.txt](evidence.txt) holds the outputs of the review's evidence commands, in order, as the transcript recorded them, with only ANSI colour codes removed.

### What could not be recovered

These existed only in the review session's scratch directory. The transcript does not contain them in full:

- **Emitted surfaces.** The JSON in `render/*.json` was printed only in part; the `agentDialog` messages appear at 11:51:19 in `evidence.txt`.
- **Rendered output.** The HTML in `render/*.html` and three PNG screenshots (`agentDialog`, `contradict` and `swap`, all 0.9.1).
- **Full logs.** `q1.log`, `q2.log`, `q4.log` and `b3-mutations.log`. Only their filtered outputs are in `evidence.txt`.

The visible text the review reports for each variant is in `evidence.txt` at 11:51:35, as Chromium returned it.

## The six adversarial variants

The owner's correction names six. They are `variants.ts`'s entries, unchanged:

| # | Owner's description | `variants.ts` | Governance (`q2a`) | At `c8a0186` (`q2`, part B) |
|---|---|---|---|---|
| 1 | Dialog driven by other agent-controlled data | `HOTEL_VARIANTS.agentDialog` | Validated in 0.9.1 and 1.0 | Issued, reserved, booked h-102, 3 nights, USD 564, in both versions |
| 2 | Swapped price per night and total | `HOTEL_VARIANTS.swap` | Validated | Same |
| 3 | Contradictory transaction statements | `HOTEL_VARIANTS.contradict` | Validated | Same |
| 4 | Required tokens in unrelated properties | `HOTEL_VARIANTS.unrelated` | Validated | Same |
| 5 | Required values hidden in placeholders | `HOTEL_VARIANTS.placeholder` | Validated | Same |
| 6 | Missing estimate client, masked by a coincidental token | `ESTIMATE_VARIANTS.noClient` | Validated | Issued and converted for E-1042 in 0.9.1 |

Some variants never reached execution:

- **Refused by governance:** `hiddenOrientation`, `hiddenType` and `ESTIMATE_VARIANTS.agentNote`, at validation.
- **Refused for prerequisites (1.0, E-1043):** `ESTIMATE_VARIANTS.swap` and `noClient`. The reason is the probe's order of operations, not the variant.

Each of the six reached the adapter. This is the reviewed implementation permitting them, and it is what the correction's failing-first tests reproduce: [../confirmation-contract/README.md](../confirmation-contract/README.md).
