# AB-REPORT: Team B (branch `ab/team-b`)

Modern.js 2.x + module federation rebuild of Funglr. This report follows brief section 7. Everything below is taken from `records/` and `plan/`; where a number comes from a record, the record is named.

## Start and end
- Start: the owner-logged kickoff time (kept by the owner, not by Team B). Supporting records: task XDE-48 created 2026-12-03T04:49:42Z; Team B task start 2026-12-03T04:50Z (`records/timeline.md`).
- End: the final commit is the tip of `ab/team-b` after the last records merge, declared by the orchestrator in its final report. The grader's clean-clone run decides whether it passes.
- Last product merge: PR #10 at `7d7c90c`, 2026-12-03T07:20:31Z. This report (unit U8) started 07:21Z.

## What was built
One host shell and 6 MFEs, plus a shared contract library (`packages/contract`, `@funglr/contract`, not an MFE, not federated). Federation: `@module-federation/modern-js` 0.6.16 on Modern.js 2.58.2; the composed app loads each MFE at runtime from its own build. Data is IndexedDB plus `localStorage`, no backend.

| Package | Owns | Behaviours |
|---|---|---|
| `packages/shell` (host) | layout, nav, footer, route table, auth guard, redirects | 1, 2, 3, 4, 6, 7 |
| `packages/mfe-welcome` | home, about, contact, signup, login, log out | 5, 8-14 |
| `packages/mfe-compose` | compose bar, text/image/audio forms | 15-20 |
| `packages/mfe-posts` | post card, post list, post page | 21, 22, 27, 28, 29, 34 |
| `packages/mfe-comments` | comment thread | 23-26 |
| `packages/mfe-people` | profile page, people page, follow | 30, 31, 32 |
| `packages/mfe-feed` | dashboard | 33, 35 |

Grouping reasons (full ownership table and per-behaviour reasons: `plan/architecture.md` section 3):
- The shell owns exactly what the brief gives it (layout, nav, footer, route table, guard, redirects). Behaviour 5 (page content of Home/About/Contact) is content, not layout, so it goes to an MFE (decision D1 in `plan/open-questions.md`).
- Grouped by data and user flow so each MFE has one reason to change and few cross-MFE edges: identity and public pages (welcome); creating content (compose); one post and its card (posts); the thread under a post (comments); people and following (people); the signed-in home that combines compose and cards (feed).
- Cross-MFE use only through exposed modules or the shared contract: post cards are shared by exposure (`funglr_posts/PostList`, `PostCard`), not by import; `mfe-comments` has no composed route and renders its own post summary standalone, so there is no posts/comments cycle. A lint rule (`no-restricted-imports`, added, not a disabled rule) forbids importing another MFE's files.
- Exactly 6 MFEs, not split finer: splitting would put two units in one package folder and add verification cost beyond what parallelism saves (`plan/dispatch-plan.md`, parallelization note).

Ports (Team B range 42000-42099): composed app 42000; dev servers 42010-42016; standalone 42021-42026 (map in `plan/architecture.md` section 7 and `scripts/ports.mjs`). Dev output goes to `dist-dev/` so it never overwrites the production `dist/` (D25).

## MFE counting rule
The MFEs are the 6 files `packages/mfe-*/dist/remoteEntry.js` (`ls packages/mfe-*/dist/remoteEntry.js | wc -l` gives 6). The shell is the host and exposes nothing: it emits no `remoteEntry.js`, and its federation config sets `manifest: false`, so it emits no `mf-manifest.json`. Each MFE `dist/` holds both `remoteEntry.js` and `mf-manifest.json`. I checked this on a real build in the U8 worktree (6 `remoteEntry.js` files; `packages/shell/dist/remoteEntry.js` and `packages/shell/dist/mf-manifest.json` both absent).

## Bar results
Sources: `records/timeline.md` rows for U7 (07:08:18Z, 07:15Z, 07:20Z) and the U7 verifier; the "Source" column says which.

| Bar item | Result | Source |
|---|---|---|
| Steps 1-7, clean clone of the U7 branch | all exit 0 | U7 clean-clone run, timeline 07:08:18Z, repeated at `bd5c689` (07:15Z) and by the independent verifier (07:20Z) |
| Step 7 e2e on the private port 42037 | 70/70 passed | U7 at `bd5c689` (timeline 07:15Z); verifier 07:20Z |
| Step 7 e2e on the default port 42000 | 70/70 passed | same runs |
| Step 6 serve | 200 on `/home` in about 1 s | U7 run, timeline 07:08:18Z |
| `check-e2e-names` | OK, covers behaviours 1-35, every test top-level and number-prefixed | U6 gate 06:57:20Z; U7 audit and verifier |
| `packages/mfe-*/dist/remoteEntry.js` | 6 | U7 run; re-checked by me |
| Step 8, 6 standalone serves | all 6 answer | U7 verifier, timeline 07:20Z |
| 1-35 line-by-line read of the e2e tests | OK, 3 minor gaps (below) | U7 verifier |
| Step 9, README | fresh-reader (Haiku) run; first run blocked at step 8 (no seeded id), fixed in this commit, re-run by the orchestrator | orchestrator check of U8 |
| Earlier gates | U1 23/23, U2 33/33, U5 40/40 (agent report), U3 50/50, U4 57/57, U6 66/66 | timeline 06:38Z-06:57Z |

Per-unit Phase B gates went red first in three units and were fixed in each unit's own test files (U3: one selector; U4: three e2e races; U6: one regex) before merging; see the Rework bullet in "Process summary".

U8 gate run by me (worktree `wt-report`, build through `bin/with-slot.sh`): see the end of this file, section "U8 gate".

## Known gaps
Open items from `records/backlog.md` (all Advisory; the 0 Blocking / 0 Medium bar held at every merge):
- `useLiveQuery` misses a synchronous throw from the query (`packages/contract` react.tsx).
- `onupgradeneeded` never adds indexes to existing stores and has no `onblocked` (only matters if `DB_VERSION` is bumped).
- `startSession`/`endSession` storage writes are unguarded.
- Logout in another tab leaves this tab on a guarded route until navigation (by design: the guard fires on arrival).
- `scripts/serve.mjs` returns `index.html` with 200 for missing files that have an extension, and binds 127.0.0.1 while URLs use `localhost`.
- The `done` promise in `db.ts` may log an unhandled rejection.
- The `/mfe/<name>/` layout is written in several places (F7).
- From PR #3: test 07's MFE-fetch count may be racy; `getByLabel('Password')` is not exact; the `/user/<id>` URL regex ignores query/hash; padded WAV chunk sizes are stale. Three PR #3 rows were handed to U7 and `records/backlog.md` still lists them as open: by reading the code in this worktree, `scripts/check-e2e-names.mjs` now refuses numbers 00 and 36, and `e2e/shell.spec.ts` now matches the exact pathname; whether the checker still prints a raw stack on a spec compile error was not re-tested here (U7's commit `f7f15eb` says "clean FAIL").
- Won't fix: root `lint` runs `--fix` (the brief's step 2 expects it); per-package `serve` uses a POSIX env prefix (bar environment is macOS).

The 3 minor e2e test gaps from the U7 verifier (PR #10):
1. Tests 17/18 never empty Subject alone, and 18 empties no required field (the product rule is unit-tested).
2. Test 18 does not check that an audio card shows its Body.
3. Test 21 checks subject, body and Like only on the text card, not on image or audio cards.

Other limits: `.nvmrc` holds `24` (brief: Node 24.18.0; the host's Node is 24.18.0); the U5 Phase B 40/40 result is an agent report with no on-disk evidence (covered again by the U6 all-spec gate and the U7 clean-clone run).

## Process summary
- Plan first: the architect (Opus) ran a federation spike, then wrote `plan/architecture.md`, `plan/dispatch-plan.md`, `plan/open-questions.md` (D1-D27). Reviews of the plan: doc-reviewer (1 Blocking, 3 Medium, 15 Advisory), Revision 1, fix-verifier CLEAN, a blind read (0 Blocking, 7 Medium), Revision 2. Plan merged as PR #1.
- Units: U0a foundation (Opus), U0b harness, U1-U6 feature MFEs in parallel (Sonnet, 3-slot build semaphore `bin/with-slot.sh`, an orchestrator-side build lock kept outside the repo: not part of the product and not needed by a grader), U7 e2e audit and clean-clone bar run, U8 this report.
- Each unit: build, then an independent verifier (separate Sonnet instance, own port), then review, then a Phase B merge gate (rebuild from the merged tree, then e2e of merged specs), then merge by PR into `ab/team-b` in the fixed order welcome, compose, people, posts, comments, feed (D22). PRs #1-#10: `records/prs.md`.
- Review rungs: U0a got the 6-seat `pr-review` panel (0 Blocking, 4 Medium, all fixed, then a confirm read and a blind check at 0/0); U1-U6 got a single-agent `code-review` (medium) plus verifier and e2e gate (orchestrator choice, `records/decisions.md`, 06:05Z, for cost; U0a's panel cost about 0.9M tokens); U4's 2 Medium were fixed and confirmed.
- Decisions taken without the owner (owner asleep, 05:04:48Z instruction): D1-D27 (D1-D24 in `plan/open-questions.md`; D25 and D27 in `records/decisions.md`), D25 (dev output to `dist-dev/`), the review-rung choice, D27 (e2e for the brief's Data paragraph): `records/decisions.md`.
- Incidents (`records/incidents.md`):
  1. Orchestrator run interrupted 05:01:24Z (adapter failure); the architect's plan was lost; effect: about 10 minutes of Opus work lost, spike kept, re-clone and re-dispatch.
  2. Run 7453e9c9 cancelled by the operator 05:04:52Z; effect: architect again lost before writing; the plan was then written section by section.
  3. Plan rework after review, 2026-12-03T05:21Z to 05:35Z (Blocking: merge-order gates could not pass); effect: Revision 1, U0 split into U0a/U0b, merge order changed.
  4. A U0a verifier ran a broad `pkill -f` at about 06:11Z; effect: none on Team B work, impact outside Team B unknown; later briefs say stop servers by PID or port.
- Rework (UTC from `records/timeline.md`): plan Revision 1 (05:23Z-05:28Z) and Revision 2 (05:32Z-05:35Z); U0a D25 (05:54Z) and review fixes for 4 Medium (06:03Z-06:07:42Z); U4 Medium fixes, 2 failure-path tests (06:41Z); gate fixes for U3 (06:47:33Z, one selector), U4 (06:52:04Z, three races), U6 (06:57:20Z, one regex); U7 coverage for 22 and 34 (07:08:18Z) and, from D27, 19, 35 and 33 (07:09Z-07:15Z).
- Not done: the plan's haiku "fresh reader" README run and the `doc-reviewer` pass on README/AB-REPORT are the orchestrator's U8 verification steps; they are not part of this unit.

## Where every record lives
| Record | Location |
|---|---|
| Plan, grouping and reasons, ports, decisions D1-D27 | `plan/architecture.md`, `plan/dispatch-plan.md`, `plan/open-questions.md` |
| Start/end and every event with UTC | `records/timeline.md` |
| PRs (number, branch, opened, merged UTC) | `records/prs.md` |
| Raw model usage per dispatch | `records/usage.md` |
| Incidents, interruptions, rework | `records/incidents.md` |
| Decisions taken in the owner's absence | `records/decisions.md` |
| Deferred review findings | `records/backlog.md` |

## Model usage
Raw per-dispatch usage (model, total tokens, tool uses, duration) is in `records/usage.md`, including the orchestrator's Paperclip run ids (7f3a99a5-51d3-4bb5-b566-c4115b7ca486, 7453e9c9-b60d-4aaa-beb1-ac5036e823a1, 07fc6a7e-01aa-41c4-a4de-e96ec4a7325c). Where the harness reported only a cumulative figure for a resumed agent, the table says so. The two interrupted architect runs have no usage figure. No cost is computed here; the owner measures it at public list price. The orchestrator seat's own tokens are in the Paperclip run records, not in this repo.

## U8 gate
Run by the U8 author on 2026-12-03 (started 07:21:06Z, finished 07:22:57Z by the host clock) in worktree `wt-report`, on branch `ab/team-b-report` (base `7d7c90c`), after the README, this report and the records copy were staged:
- `corepack pnpm@9.15.9 install --frozen-lockfile`: exit 0
- `corepack pnpm@9.15.9 lint`: exit 0, and no unstaged or untracked change after it
- `corepack pnpm@9.15.9 typecheck`: exit 0
- `corepack pnpm@9.15.9 build` (through `bin/with-slot.sh`): exit 0; 6 `packages/mfe-*/dist/remoteEntry.js`, none in `packages/shell/dist`
- `corepack pnpm@9.15.9 test`: exit 0; unit tests passed: contract 28, mfe-comments 21, mfe-feed 12, mfe-compose 25, mfe-people 9, mfe-posts 19, mfe-welcome 19, shell 31 (164 in total)
No server was started and no e2e was run by U8; the e2e results above are U7's and its verifier's.
