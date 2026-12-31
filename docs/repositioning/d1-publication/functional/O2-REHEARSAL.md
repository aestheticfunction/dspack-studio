# O2: the shutdown rehearsed on Cloudflare itself

31 December 2026, 13:40 to 15:03 UTC. **All ten rows of [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 9, show what they must. The stop-rule exercise is accepted by the owner, with its measured result (section 3).** The gateway was closed throughout: no
model call, no cost. The owner did every act; the implementer guided, and checked Cloudflare's record by GET. Evidence: [o2-rehearsal-evidence/](o2-rehearsal-evidence/).

**The assumption that no local test could settle holds: Cloudflare keeps a version's original upload time when it is restored.** A7's durable shutdown rests on it.

## 1. The rows

| | Did | Showed | |
|---|---|---|---|
| 1 | `status` on `9198bd77` | Both upload times are Cloudflare's created time, 00:15:54.728 | **Pass** |
| 2 | Switch `on`: version **A**, `773af514` | A new id, created 13:44:21.562 | **Pass** |
| 3 | `open` | One session. Nothing generated | **Pass** |
| 4 | `close` | Shut down since 13:51:50.334; `on` false | **Pass** |
| 5 | `open` again, A still live | Refused: `shut-down` | **Pass** |
| 6 | Switch `off`: version **B**, `ac85e17b` | B's upload time, 13:56:01.974 | **Pass** |
| 7 | **Back to A, inside its window** | **Both upload times are A's original, 13:44:21.562.** Window open, `on` false, session closed, `open` refused as `shut-down`; the page: Hosted AI "Unavailable" | **Pass** |
| 8 | Switch `on` anew: version **D**, `5fe78987` | `open` works; `close` shuts down at 14:23:42.892 | **Pass** |
| 9 | The unsupported way: version **E**, `79774c92`, a session, then only the switch `off` (**F**, `626acab2`), silence, back to E | The first `status`: E's original time; session closed by `switch-off`; `on` false; **`shutdown` is F's upload time, 14:42:20.887, recorded by the ledger's own check** | **Pass** |
| 10 | `close` (14:54:02.766), switch `off` (**G**, `f64d0099`), `--off`, `reconcile` | Off; 0 calls, 0 cost; no finding, not paused | **Pass** |

Row 9 passing does not make the dashboard's switch a shutdown. **It stays unsupported:** with no session open the ledger records nothing (A6-DECISIONS, section 55).

## 2. Departures

- **Row 9:** the first `status` came 25 seconds after the rollback, and not a minute. The rollback had reached the ledger: both upload times were E's, and F's time can only have been recorded while F was live. Told to the owner, and not repeated.
- **Row 8:** the outputs of `status` and `open` were not sent. That the session opened shows the switch was on and the version counted.
- **The dashboard saved two versions nobody asked for,** on the way to A and to D: `e9ae9487` (`on`, no end time: off) and `730bf05a` (**`on` with a valid end time, newer than the last shutdown**). Neither was ever live. The second could have counted if deployed, until the next `close`. **So `close` comes last, and after any change, look at the list of versions.**
- The rollbacks were made in the dashboard, by version, and not with the command line.

## 3. The 10% stop rule, by a manual tally

Offline, with made-up answers in the pilot's own words; no request was sent. Each attempt ended in a real `close`.

| | Aid | Stopped at the right request | Requests counted | Busy or paused counted | Stop to shutdown |
|---|---|---|---|---|---|
| 1 | None | **No.** It applied at 27; the drill ran to 34 | Not given | Not given | Not measured |
| 2 | A table | **Yes, 26** | 23 of 26 | 3 of 3 | 3 min 47 s |
| 3 | The numbered sheet | **Yes, 29** | 28 of 29 | 3 of 3 | 1 min 6 s |

The drill asks for all of it to be right, and **by its own measure none of the three passed.** The owner accepted the exercise on what attempts 2 and 3 show, that a facilitator with an aid stops at the right moment and shuts the pilot down, and ended the drills.

**What follows for a session:** without an aid the rule was missed, so **the facilitator uses the [tally sheet](o2-rehearsal-evidence/stop-rule/tally-sheet.html)** (it agrees with the rule in every case to 60 requests). A total one to three short can move the stop near a row's edge. **Recommended, not
decided:** let the software count, in a reviewed change before participants.

## 4. The state it was left in

| | |
|---|---|
| **Operational version** | **`f64d0099-8fd8-4aea-bc2a-28c7b6f64eb1`** (G), created 2026-12-31T14:56:41.115Z, 100% |
| **Against the anchor `9198bd77`** | The same code and settings. The one difference: `HOSTED_AI_UNTIL` holds an end time, 16:08:23 UTC that day, which does nothing with the switch off. **G replaces it as the version to return to** |
| Durable shutdown | 2026-12-31T14:54:02.766Z. No version uploaded before it can be on again, `9198bd77` among them |
| Sessions, calls, cost | Three, all the operator's (`Z1`), all closed; 0; 0. Credit 42.75 USD, unchanged |
| Gateway; Access | Closed, no key stored, zero data retention, no text logged; one address, the operator's |
| Public Composer; the other Workers | Version `81e43325`, 29 of 29 files, off; `af-site`, `dspack-studio` and `regular-superhero` as before |
| New | A token `composer-pilot-reconcile`: AI Gateway Read only, to the end of March 2027. The procedure needs it for `reconcile` |

## 5. Owed, and not authorized

- **The shared-credential risks were accepted for O2 only.** They need a new decision.
- **`dspack-studio-deploy`: environment protection and credential isolation, before participants are activated.**
- The pilot's deployment workflow, corrected and reviewed, before its next use. The words on privacy and hosted generation, before participants. The retired experimental workflow and its configuration were left alone.
- The paid smoke test, the benchmark, participants and activation. **The rehearsal lets the smoke test be decided; it does not authorize it.** Whether the call's id reaches the gateway's log, and how the 8 USD policy acts, can only be seen there.
- Deployment approvals stay the owner's own act.

## 6. Added the same day: two limits of this evidence, accepted, and the extra versions explained

Sections 1 to 5 stand as written. The owner accepted the documented evidence for rows 8 and 9 and wants no further rehearsal for them (P-9, [A6-DECISIONS.md](A6-DECISIONS.md), section 57).

| | What the evidence does not show | Why it is enough |
|---|---|---|
| **Row 8** | The outputs of `status` and `open` were not kept | The ledger opens a session only where `on` is true, and its own record has the session. Row 9 began the same way, a new version after a shutdown, with both outputs kept |
| **Row 9** | A full minute between the rollback and the first `status`: it was 25 seconds | The first `status` gives E's time from the Worker and from the ledger, so the rollback had arrived. F's time as the shutdown can only have been recorded while F was live |

**The two versions nobody asked for (section 2).** Changing two variables and deploying them together makes one version for each, and deploys the last. Cloudflare labels each with the one variable it changed. The runbook now changes one at a time: [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 4.
