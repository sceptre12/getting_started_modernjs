# Model usage per task (raw, kept for the owner's cost measurement)

Each row is one subagent dispatch as reported by the harness (total tokens, tool uses, wall time). The orchestrator seat (Opus) usage is in the Paperclip run records for runs listed at the bottom.

| UTC done | Task | Model | Total tokens | Tool uses | Duration |
|---|---|---|---|---|---|
| (lost) | Architect + spike, run 1 (interrupted) | opus | not reported (run interrupted) | - | ~10 min |
| (lost) | Architect + spike, run 2 (cancelled) | opus | not reported (run cancelled) | - | ~2 min |
| 2026-12-03T05:18Z | Architect: spike result + plan (architecture, dispatch plan, decisions) | opus | 144,070 | 40 | 759 s |
| 2026-12-03T05:18Z | Spike re-run checker (dispatched by the architect; included in the row above) | sonnet | 77,971 | 12 | 69 s |
| 2026-12-03T05:21Z | Plan review (doc-reviewer): 1 Blocking, 3 Medium, 15 Advisory | sonnet | 94,254 | 7 | 158 s |
| 2026-12-03T05:28Z | Architect revision 1 (resumed same agent; harness reports 195,412 cumulative for the agent, so about 51,342 for this revision, inferred) | opus | 195,412 cumulative | 16 | 284 s |
| 2026-12-03T05:30Z | Fix check of Revision 1 (fix-verifier): CLEAN, 4 Advisory | sonnet | 85,471 | 6 | 73 s |
| 2026-12-03T05:32Z | Blind check read of plan (doc-reviewer): 0 Blocking, 7 Medium, 6 Advisory | sonnet | 106,747 | 11 | 147 s |
| 2026-12-03T05:35Z | Architect revision 2 (resumed; 214,128 cumulative for the agent, about 18,716 for this revision, inferred) | opus | 214,128 cumulative | 9 | 132 s |
| 2026-12-03T05:52Z | U0a foundation build (Phase A) | opus | 217,124 | 81 | 985 s |
| 2026-12-03T05:54Z | U0a D25 change (resumed; 225,788 cumulative for the agent, about 8,664 for this change, inferred) | opus | 225,788 cumulative | 7 | 86 s |
| 2026-12-03T06:01Z | U0a independent verifier: PASS (6/6 checks) | sonnet | 92,830 | 25 | 245 s |
| 2026-12-03T06:03Z | U0a pr-review panel orchestrator | sonnet | 91,410 | 17 | 344 s |
| 2026-12-03T06:03Z | U0a pr-review panel: 6 seats + synthesizer + judge (platform 109,054; devops 71,958; fullstack 138,042; integration 138,972; writer 128,251; strategic 110,468; synth 55,213; judge 49,760) | sonnet | 801,718 | - | - |
| 2026-12-03T06:07:42Z | U0a review fixes (resumed; 251,179 cumulative for the agent, about 25,391 for this fix, inferred) | opus | 251,179 cumulative | 16 | 197 s |
| 2026-12-03T06:11Z | U0a confirm read of fixes (fix-verifier): CLEAN | sonnet | 60,131 | 6 | 47 s |
| 2026-12-03T06:12Z | U0a blind check (code-review, medium): 0 Blocking, 0 Medium, 9 Advisory | sonnet | 38,786 | 3 | 99 s |
| 2026-12-03T06:17Z | U0b harness build | sonnet | 89,760 | 24 | 198 s |
| 2026-12-03T06:20Z | U0b verifier + code-review (medium): PASS, 0B/0M/7 Advisory | sonnet | 63,571 | 15 | 153 s |
| 2026-12-03T06:26Z | U1 welcome Phase A | sonnet | 142,661 | 26 | 308 s |
| 2026-12-03T06:27Z | U2 compose Phase A | sonnet | 135,398 | 33 | 392 s |
| 2026-12-03T06:27Z | U3 posts Phase A | sonnet | 131,731 | 28 | 347 s |
| 2026-12-03T06:25Z | U4 comments Phase A | sonnet | 117,088 | 26 | 248 s |
| 2026-12-03T06:25Z | U5 people Phase A | sonnet | 116,513 | 21 | 256 s |
| 2026-12-03T06:26Z | U6 feed Phase A | sonnet | 134,042 | 24 | 294 s |
| 2026-12-03T06:35Z | U5 people verifier + review: MERGE-READY, 0B/0M/4 Advisory | sonnet | 67,915 | 18 | 209 s |
| 2026-12-03T06:37Z | U3 posts verifier + review: MERGE-READY, 0B/0M/5 Advisory | sonnet | 67,106 | 18 | 240 s |
| 2026-12-03T06:37Z | U4 comments verifier + review: MERGE-READY, 0B/2M/3 Advisory | sonnet | 73,716 | 20 | 253 s |
| 2026-12-03T06:37Z | U2 compose verifier + review: MERGE-READY, 0B/0M/6 Advisory | sonnet | 71,872 | 16 | 269 s |
| 2026-12-03T06:37Z | U1 welcome verifier + review: MERGE-READY, 0B/0M/4 Advisory; composed gate 23/23 | sonnet | 73,985 | 22 | 280 s |
| 2026-12-03T06:38Z | U6 feed verifier + review: MERGE-READY, 0B/0M/3 Advisory | sonnet | 79,538 | 25 | 309 s |
| 2026-12-03T06:39:30Z | U2 compose Phase B gate (resumed; 137,898 cumulative for the agent) | sonnet | 137,898 cumulative | 3 | 59 s |
| 2026-12-03T06:41Z | U4 comments Medium fixes (resumed; 124,074 cumulative for the agent) | sonnet | 124,074 cumulative | 6 | 104 s |
| 2026-12-03T06:43:20Z | U5 people Phase B gate (resumed; 118,876 cumulative for the agent) | sonnet | 118,876 cumulative | 3 | 53 s |
| 2026-12-03T06:44Z | U4 confirm read of Medium fixes: CLEAN | haiku | 41,501 | 5 | 10 s |
| 2026-12-03T06:47:33Z | U3 posts Phase B gate + e2e selector fix (resumed; 136,607 cumulative for the agent) | sonnet | 136,607 cumulative | 5 | 124 s |
| 2026-12-03T06:52:04Z | U4 comments Phase B gate + 3 e2e race fixes (resumed; 133,239 cumulative for the agent) | sonnet | 133,239 cumulative | 6 | 216 s |
| 2026-12-03T06:57:20Z | U6 feed Phase B gate, all specs + test-35 regex fix (resumed; 141,311 cumulative for the agent) | sonnet | 141,311 cumulative | 5 | 207 s |
| 2026-12-03T07:08:18Z | U7 e2e audit + checker tuning + clean-clone bar run | sonnet | 125,708 | 43 | 461 s |
| 2026-12-03T07:15Z | U7 D27 Data-paragraph tests + clean-clone rerun (resumed; 136,168 cumulative for the agent) | sonnet | 136,168 cumulative | 9 | 266 s |
| 2026-12-03T07:20Z | U7 verifier: clean-clone bar run + 1-35 line-by-line read: MERGE-READY, 3 minor gaps | sonnet | 93,388 | 18 | 196 s |
| 2026-12-03T07:23Z | U8 README + AB-REPORT + records | sonnet | 87,255 | 16 | 125 s |
| 2026-12-03T07:25Z | U8 doc-reviewer: 0B/0M/9 Advisory | sonnet | 78,947 | 11 | 66 s |
| 2026-12-03T07:26Z | U8 fresh reader (README from clean clone): READER-BLOCKED at step 8 (no seeded post id) | haiku | 67,317 | 20 | 144 s |
| 2026-12-03T07:29Z | U8 README seeded ids + AB-REPORT doc fixes (resumed; 98,301 cumulative for the agent) | sonnet | 98,301 cumulative | 6 | 46 s |
| 2026-12-03T07:33Z | U8 fresh reader re-run (posts, people, feed step 8): READER-OK, 1 mismatch in README text (people list) | haiku | 55,757 | 14 | 157 s |
| 2026-12-03T07:34Z | U8 README wording fixes (resumed; 99,264 cumulative for the agent) | sonnet | 99,264 cumulative | 1 | 14 s |
| 2026-12-03T07:37Z | Final clean-clone bar run on 756573c: all steps exit 0, 70/70 e2e on default 42000 | haiku | 44,145 | 15 | 130 s |

## Orchestrator runs (Paperclip)
- 7f3a99a5-51d3-4bb5-b566-c4115b7ca486 (failed 05:01:24Z)
- 7453e9c9-b60d-4aaa-beb1-ac5036e823a1 (started 05:02:01Z, cancelled 05:04:52Z)
- 07fc6a7e-01aa-41c4-a4de-e96ec4a7325c (started 05:05Z; ran the whole build to the final commit; its own Opus orchestrator tokens are in the Paperclip run record)
