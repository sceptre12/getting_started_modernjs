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

## Orchestrator runs (Paperclip)
- 7f3a99a5-51d3-4bb5-b566-c4115b7ca486 (failed 05:01:24Z)
- 7453e9c9-b60d-4aaa-beb1-ac5036e823a1 (started 05:02:01Z, cancelled 05:04:52Z)
- 07fc6a7e-01aa-41c4-a4de-e96ec4a7325c (started 05:05Z)
