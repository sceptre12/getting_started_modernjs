# AB-REPORT: Funglr A/B rebuild, Team A (modular Modern.js: 1 shell + 6 MFEs)


Branch: `ab/team-a` in /Users/xavier/projects/funglr-ab-team-a (remote sceptre12/getting_started_modernjs). Epic LOCAL-51. Delivery run run-1-20261203, run start 2026-12-03T04:49Z.

**Verified final commit: `e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae`** (S', the merge commit of the fix PR 27 on `ab/team-a`). Two other commits are named in this report: S = `c52ecfc41af219fdc8d30abdfc20cd10968f54fe`, the merge commit of PR A (README, PR 26), and `eeff3db5746c6c3ccfff3975cd8855d8e751325f`, the head of the fix PR 27 branch `LOCAL-61-st10-fix-1`, the head the passing bar run (run -85) ran on, before the merge. The bar failed twice (run -82 at S, run -84 on the first fix commit) and passed on the second fix head (run -85, `BAR-OK eeff3db5746c6c3ccfff3975cd8855d8e751325f`, `U20-OK`, rc=0); the confirming run on S' is named in section 3 (slot below the step table). The branch head differs from S' only by this report file (PR B, `AB-REPORT.md` alone). The final commit is named again as the last line of this report.

## 1. What was built
- One host shell (repo root `src/**`, port 41000) and exactly six micro-frontends (MFEs), each its own package, build output and remote entry: `mfe_entry` (41001), `mfe_compose` (41002), `mfe_posts` (41003), `mfe_engage` (41004), `mfe_profiles` (41005), `mfe_feed` (41006), all data in browser storage (IndexedDB, files as Blobs) through one shared package `@funglr/shared` (`packages/shared`). Behaviours 1-35 of the owner's brief section 3. Modern.js 2.58.2, pnpm 9.15.9, Node 24.18.0.
- Module federation tool: `@module-federation/enhanced` 2.9.5 (rspack config). The plan's first choice `@module-federation/modern-js` 2.9.5 failed under Modern.js 2.58.2 in the st1 spike (decision gate 2026-12-03T12:10Z). Verified at S (grep, 2026-12-03T18:46Z): root `package.json` line 45 lists `@module-federation/enhanced` `2.9.5`; `@module-federation/modern-js` appears in no `package.json` of the root or of `mfes/*` at S. The architecture contract (`contracts/mfe-interfaces.md`) proposed `@module-federation/modern-js`; the repo uses `@module-federation/enhanced` (see Known gaps).
- Sub-task to MFE mapping and PRs: see the PR table (section 8) and the plan (section 11).
- Behaviours covered by test: the e2e specs are `e2e/scaffold.spec.ts`, `entry`, `compose`, `posts`, `engage`, `profiles`, `feed` and `shell` (`.spec.ts`). Bar step 7 in run -85 (on the fix branch head `eeff3db5746c6c3ccfff3975cd8855d8e751325f`) ran 65 Playwright tests, all passed (scaffold 2, entry 10, compose 9, posts 4, engage 9, profiles 5, feed 6, shell 20), and the leading numbers of their titles, as printed in the log, cover exactly 1-35 (every number from 1 to 35 appears at least once; the bar script also checks this and failed nothing). Details in section 3.

## 2. How to run it (pointer)
README.md at `c52ecfc41af219fdc8d30abdfc20cd10968f54fe` ("Run the bar" section) takes a new reader from a clean clone to every bar step; the app URL is http://localhost:41000 (`pnpm serve`). README.md at S says the shell listens on 41000 and the six remotes on 41001-41006 (movable with `FUNGLR_PORT_BASE`), and runs `serve` as `corepack pnpm@9.15.9 serve` (README lines 9, 22, 39, 47).

## 3. The bar results, steps 1-9
The bar was run three times, each time by the conductor through the hash-pinned desk CMD-RUN `cmd/bar-run.sh` (outside the lead's sandbox: corepack is denied in the lead tier; the lead and the report writers did not run it). RUN_HOME=/Users/xavier/delivery/run-1-20261203; records and logs: `cmd-runs/bar-run/<run id>.md` and `.log`; every record line `CMD-RAN bar-run e8b158f1a608b07fe4deac2b802991fe96ad845decd3fba30dfc9472b87ff21b`, runner desk-main, `timeout=no`, `withheld=none`.

| run | UTC (record) | commit it ran on | result |
|---|---|---|---|
| pipeConductor-20261203T184827Z-82 | 2026-12-03T18:48:37Z to 18:50:34Z, rc=1 | S = `c52ecfc41af219fdc8d30abdfc20cd10968f54fe` (PR A merge; per the conductor's decision-log entry 18:57Z; the log header prints `head=b5ce2720cfefab4e3f53d6ae93f11e9e736c8b47`, the st10 worktree head of the gate part, and does not print the BAR_SHA) | FAILED at step 7: `BAR-FAIL step 7: pnpm e2e (failed or over 1200 s)`; unit tests all green; 64 e2e passed, 1 failed |
| pipeConductor-20261203T185540Z-84 | 2026-12-03T18:55:50Z to 18:59:30Z, rc=1 | fix commit `fe1c653cd5eec130e48e4fe72806a0752113117e` (log header `head=fe1c653c...`) | FAILED at step 7: 63 e2e passed (1.3 min), 2 failed |
| pipeConductor-20261203T185959Z-85 | 2026-12-03T19:00:10Z to 19:03:53Z, rc=0 | fix branch head `eeff3db5746c6c3ccfff3975cd8855d8e751325f` (log header `head=eeff3db5...`, before the merge of PR 27) | PASSED: `BAR-OK eeff3db5746c6c3ccfff3975cd8855d8e751325f`, `U20-OK`, `E2E-RUN end rc=0`; 65 e2e passed |

**Run -82 (failed, step 7).** The failing test was `e2e/posts.spec.ts:139:1` test 34 "the post page shows every comment open without a More comments button" (e2e test number 20 in that run's output): after seeding six comments (`comment one` .. `comment six`) it waited 10 s for `getByText('comment two', { exact: true })` at `e2e/posts.spec.ts:155` and found no element. The decision log (18:57Z) records what the page showed: comment one and a "More comments" button, comments two to six absent. Root cause, read from the source at S: `CommentThread` in `mfes/engage/src/exposed/CommentThread.tsx` takes `expanded` in its props and writes it to the `data-expanded` attribute, but renders `<CommentList key={props.postId} rows={...} userId={userId} postAuthorId={...} />` without passing it on; `CommentList` (`mfes/engage/src/components/CommentList.tsx`) kept `showAll` state starting false and showed `rows.slice(0, 1)`. So the post page (`expanded=true`) behaved like the collapsed card. It was a real defect first exposed by the composed run of all six remotes, not a flake: the desk's description of the failure as a flake was wrong (the cause is in the source at S, and test 34 passed in run -84 and run -85 once the fix was in).
**Run -84 (failed, step 7), on fix commit fe1c653 (`fix(engage): show every comment when CommentThread is expanded`, committed 2026-12-03T18:52:14Z).** Test 34 passed. Two engage tests failed: `e2e/engage.spec.ts:162:1` test 25 "the oldest comment shows and More comments reveals the rest oldest first" (expected 1 list item, received 3; line 171) and `e2e/engage.spec.ts:183:1` test 26 "the comment author deletes their own comment and only that comment" (clicking "More comments" timed out after 60 s; line 193); 63 passed. Both tests relied on the bug: the fix removes the More comments button on the post page, and the post page is also the composed mode of that spec (and the standalone engage host mounted the thread with `expanded` too). The review of the fix had flagged exactly this as Blocking S1 (record of round 1 written 18:55:04Z by file time, 46 seconds before run -84 started).
**Run -85 (passed), on the fix branch head `eeff3db5746c6c3ccfff3975cd8855d8e751325f` (commit `fix(engage): collapsed-thread e2e and standalone host after expanded fix`, 2026-12-03T18:57:27Z).** The fixer round changed the standalone host to `expanded={false}`, made tests 25 and 26 of the engage spec branch on the mode (standalone: collapsed card with More comments; composed: the post page, all comments open, no button) and updated the `CommentList` docstring. Run -85 ran on the fix branch head before the merge of PR 27; the confirming run on the merge commit S' is the final verification (slot below).

Command used for the confirming run: `BAR_SHA=e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U20-OK bar` (runs the gate in the st10 bar worktree, the marker greps and `verify/clean-clone-bar.sh e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae` from a clone of the local primary clone). The step table below is derived from run -85 (log `/Users/xavier/delivery/run-1-20261203/cmd-runs/bar-run/pipeConductor-20261203T185959Z-85.log`, record `/Users/xavier/delivery/run-1-20261203/cmd-runs/bar-run/pipeConductor-20261203T185959Z-85.md`); "not shown in the log" means the log has no line for that detail (the bar prints no "step N" headers; the step is mapped from `clean-clone-bar.sh`, and a failed step would have printed `BAR-FAIL step N`, which does not appear).

Confirming bar run on S': bar-run pipeConductor-20261203T190543Z-86 PASSED: `BAR-OK e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae`, `U20-OK`, rc=0, 65 e2e tests passed in 11.6s (record /Users/xavier/delivery/run-1-20261203/cmd-runs/bar-run/pipeConductor-20261203T190543Z-86.md and its .log). The S' tree (04eb85440553a38b7ecdb14fc36bbfb6e89c4f19) is byte-identical to the tree of the fix head eeff3db, which passed run -85.

| step | what | result (run -85, fix head eeff3db) | evidence |
|---|---|---|---|
| step 1 | `corepack pnpm@9.15.9 install --frozen-lockfile` | PASS. "Lockfile is up to date, resolution step is skipped"; `Packages: +1175`, resolved 1175, reused 1168, downloaded 0, added 1175; `Done in 6.1s using pnpm v9.15.9`. The run installs from the local store (offline), see Known gaps | log lines 450-492 (clean clone c1) |
| step 2 | `pnpm lint`, `git status --porcelain` clean afterwards | PASS: `0 errors, 2 warnings` (both `max-lines`, maximum 300: `e2e/shell.spec.ts` 348 lines, `mfes/posts/src/PostCardView.test.tsx` 442 lines; they are warnings, not errors, and are the same two warnings the desk gate printed). The clean `git status --porcelain` check prints nothing on success: not shown in the log; no `BAR-FAIL step 2` | log lines 494-509 |
| step 3 | `pnpm typecheck` | PASS: `tsc --noEmit` Done in 7 of 8 workspace projects (`packages/shared`, `mfes/compose`, `engage`, `entry`, `feed`, `posts`, `profiles`), then the root `tsc --noEmit -p tsconfig.json` with no error output | log lines 511-528 |
| step 4 | `pnpm build` (shell and every MFE) | PASS: six MFE `modern build`s in sequence (compose, engage, entry, feed, posts, profiles), then the shell `modern build` (total 643.1 kB, 204.6 kB gzipped), then `scripts/check-remote-entries.mjs` printed `ok mfe_entry`, `ok mfe_compose`, `ok mfe_posts`, `ok mfe_engage`, `ok mfe_profiles`, `ok mfe_feed`: "container with init/get, exposes resolve". Build durations: not shown in the log | log lines 530-797 |
| step 5 | `pnpm test` (unit; at least one test file per MFE) | PASS, 44 test files and 289 tests passed: shared 9 files / 78 tests; mfe compose 6 / 28; engage 6 / 34; entry 5 / 37; feed 4 / 11; posts 7 / 42; profiles 3 / 17; shell (root vitest) 4 / 42. Each of the six MFEs has at least one test file (the script's check printed nothing). Package durations 0.6 s to 2.6 s, as printed | log lines 798-938 |
| step 6 | `pnpm serve` answers 200 on 41000 within 120 s | PASS by progress: the run went on to step 7 and the e2e run against that server passed; the 200 poll and its time print no line: not shown in the log | log lines 939-945 (first e2e line follows the serve start) |
| step 7 | `pnpm e2e` against the served production build; titles start with their number and cover 1-35; forbidden-pattern greps | PASS: `Running 65 tests using 8 workers`, `65 passed (12.2s)` (scaffold 2, entry 10, compose 9, posts 4, engage 9, profiles 5, feed 6, shell 20). Titles covered, as printed in the log: the leading numbers 1, 2, 3 ... 35, every number from 1 to 35 (computed from the 65 titles; several numbers have more than one test, for example 7, 9, 12 and 26). The title-number check, the forbidden e2e patterns, the marker grep (`eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `.skip`, `.only`, `.todo`, `xit`, `xdescribe`) and the rules-diff gate printed no failure; the log prints `rules diff accepted by review (BAR_RULES_REVIEWED matches)` | log lines 941-1015 |
| step 8 | each MFE standalone build and serve answers 200 on 41001-41006 | PASS by progress: the log shows the six `modern build` runs of `@funglr/mfe-entry`, `compose`, `posts`, `engage`, `profiles`, `feed` in that order, each followed by the script stopping its `serve` process (`Terminated: 15` lines); the 200 answer on each port and the refused-port checks print no line: not shown in the log; the script ended with `BAR-OK` | log lines 1017-1247 |
| step 9 | README commands from a second clean clone (only README lines matching the eight allowlisted commands run) | PASS: a second clone c2; the eight lines of the README block `Run the bar` (`install --frozen-lockfile`, `exec playwright install chromium`, `lint`, `typecheck`, `build`, `test`, `serve`, `e2e`) all ran: install `Packages: +1175`, `Done in 6.2s`; lint 0 errors, 2 warnings; typecheck; build (shell total 643.1 kB, six `ok mfe_*` container lines); test (the same per-package counts as step 5); e2e `65 passed (11.3s)`. The output of `playwright install chromium` and the serve 200 poll: not shown in the log | log lines 1248-1809 |

End of run -85 log: `BAR-OK eeff3db5746c6c3ccfff3975cd8855d8e751325f`, `U20-OK`, `E2E-RUN end rc=0`. Before the clean-clone part, the same run executed the gate in the st10 bar worktree (log lines 1-446: lint, typecheck, test with the same 289 unit tests, build and the six `ok mfe_*` lines) and printed no failure. Timings are shown only where the log prints them (the install, unit-test and e2e durations above); the record gives the wall time of the whole run, 19:00:10Z to 19:03:53Z (3 min 43 s).
Results of the two failed runs (-82, -84): steps 1-6 passed in both (unit tests: all packages green; in run -82 `mfes/engage` had 33 tests, in run -84 and -85 34, the fix added one unit test); step 7 failed as described above; steps 8 and 9 did not run in those runs.
Fixes needed by the bar: one, the PR `st10-fix-1` (PR 27, branch `LOCAL-61-st10-fix-1`): `mfes/engage/src/exposed/CommentThread.tsx` (passes `expanded` on, 1 line), `mfes/engage/src/components/CommentList.tsx` (new `expanded` prop), `mfes/engage/standalone/routes.tsx` (host mounts the thread collapsed), `mfes/engage/src/exposed/engage.test.tsx` (one unit test) and `e2e/engage.spec.ts` (tests 25 and 26 per mode): 5 files, 55 insertions and 13 deletions between S and the fix head; no config, package, lockfile, README or contract file touched. The bar repeated on the fix head (run -85) and is to repeat once more on the merge sha S' (the confirming run).

## 4. Weaker-rule review (lint, type and test rules)
Checks run by the bar (syn3-5): no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `.skip(`, `.only(`, `.todo(`, `xit(`, `xdescribe(` in `*.ts|tsx|js` outside `node_modules` and `dist`; the diff of every `.eslintrc*`, `tsconfig*.json`, `package.json` and `.eslintignore` against the base `a7235eb` was reviewed for a weaker rule.
Verdict on whether any rule is weaker than the base: no weaker rule found. Lead review 2026-12-03 at ab/team-a 6d84204a (notes: /Users/xavier/delivery/run-1-20261203/st10/report-work/rules-review.md); PR A is README-only and the fix PR 27 touched no config file (its five files are listed in section 3), so the result holds at S and at S'. In run -85 the bar recomputed `rules.diff` against `a7235eb` on the fix head, accepted it (`rules diff accepted by review (BAR_RULES_REVIEWED matches)`) and printed no weaker-rule failure. `rules.diff` against `a7235eb` (`git diff a7235eba6e91f0e1ed8a3d2383219e73cb1f12fd -- ':(glob)**/.eslintrc*' ':(glob)**/tsconfig*.json' package.json ':(glob)**/package.json' ':(glob)**/.eslintignore'`) is 465 lines, sha256 `d975894dc79a703dcf4a58e3adf8069535c6c58fc96ff3ff5862af43e4302c2e`, passed by the conductor as `BAR_RULES_REVIEWED`; the same sha256 was recomputed on the fix head eeff3db while writing this report. Each part judged harmless: the root `.eslintrc.js` only adds `parserOptions.project` (typed linting, stricter); `src/.eslintrc.js` only drops an eslint-disable comment; the tsconfigs extend `@modern-js/tsconfig/base`, add include globs and `declaration:false` (an emit option), set no strict flag to false, exclude neither `src` nor tests, and no `ignorePatterns` was added. Also noted: the root `lint` script changed from `modern lint` to `eslint --ext ... --no-error-on-unmatched-pattern src mfes packages e2e scripts modern.config.ts vitest.config.mts` (same ruleset through `.eslintrc.js`, wider path set; unmatched-pattern errors are tolerated), and `@modern-js-app/eslint-config` moved between dependency sections at the same version 2.58.2. Both lint warnings of the bar (max-lines in two files) are warnings of the base ruleset, not a weakened rule.
Other disclosures about hooks: commits made with inline `HUSKY=0` where the hook shim was missing or not run (st2 commit 900236c3, st5 fixer commit a847bcb5) and `git -c core.hooksPath=/dev/null` by u2 worker u2-f70f7a; no `--no-verify` and no config change was recorded (see incidents 16, 25, 30). Check on the fix branch head eeff3db: `git log` messages of the 87 commits reachable from it contain no `no-verify`, `HUSKY=0` or `hooksPath` text (at S: 85 commits, no match); the two fix commits were made through the normal commit hook (the fixer's report says: lint-staged eslint passed, no bypass). An inline environment bypass leaves no trace in a commit, so the list above comes from the run logs only and cannot be proven complete from git.

## 5. Known gaps
- Known gaps recorded during the run: LOCAL-65 (an email's letter case is not normalised: a contract decision for the owner or st0 scope; Backlog); LOCAL-66 (stale shell-probe comment on two counter readers; Backlog); LOCAL-67 flaky unit tests (fixed in PR 21, merged 2026-12-03T17:51:08Z; ticket status in tickets.tsv was still Backlog at 17:22Z); the e2e helper `e2e/helpers/shared.ts` `callShared` fails RUNTIME-006 in standalone hosts, so each row prewarms react and react-dom inside its own spec, helper consolidation left as backlog (decision 2026-12-03T16:32:56Z); grep operand quirk in `verify/row.sh` lines 172/188/232/255 (noise only, 2026-12-03T17:36:06Z).
- The st1 spike proved only the composed shell host; no standalone host had rendered in a browser, so the standalone-host defect (RUNTIME-006) surfaced late (2026-12-03T16:36:35Z). The root-cause evidence for the per-row fix was jsdom, not verified in Chromium at that time.
- Review depth: st0 review was one doc-reviewer plus a mechanical diff check and a lint-and-build-only gate; st2-st10 used a lighter 3-seat review with at most one fix round (owner via coordinator, 2026-12-03T16:05Z); on st4 PR 17 the plan-checker, G48 and mutation checks were not run on the final head.
- The repo has no CI workflows (ci/13.md-15.md: checks [], aggregate success); a merge deploys nothing.
- Branch names `LOCAL-<n>-<slug>` instead of the owner's `<your-branch>-<slug>` form (deviation from brief section 2; desk pr-create accepts ticket keys only).
- Unverified items the grader should check independently: the report is written from records and logs, and items not shown in a record are marked "not shown in the log" in section 3 (steps 6 and 8 print no 200 line; the clean `git status` check and the chromium install print nothing). Known earlier: st6 lane d e2e-run -52 failed once (test 26 ERR_EMPTY_RESPONSE, infra flake) and the rerun -53 passed. The desk once described bar run -82's failure as a flake: it was not (root cause in section 3; run -84 and -85 show test 34 passing after the fix).
- Behaviour gaps the original left open were decided by the plan's defaults (owner choices 9.1-9.6 of the brief: comment delete rights 26, reblog of own posts 28, notes = likes + reblogs 29, 1 MB limit 19, SHA-256 passwords 14): in run -85 e2e tests with those leading numbers passed: three tests numbered 26 (comment author deletes; post author deletes a comment by someone else; a third user gets no Delete comment), 28 (Reblog missing on your own post), 29 (notes count rises by 2), 19 (a file over 1 MB refused; twenty near-1 MB image posts survive reload) and 14 (stored password is a SHA-256 hash). Whether each default is the right product choice is not judged here.
- The bar clones the local primary clone (/Users/xavier/projects/funglr-ab-team-a, synced fast-forward only with origin/ab/team-a), not a fresh GitHub clone.
- The install runs with `npm_config_offline=true` from the local package store, so a cold-network install is not shown.
- Step 9 runs only README lines that match an allowlist of the eight exact commands; the README block must stay exactly those eight commands (`bar-run.sh` was re-pinned with `clean-clone-bar.sh` pinned).
- The bar ran outside the lead's sandbox through a hash-pinned desk CMD-RUN (`cmd/bar-run.sh`); the lead did not run it, because corepack is denied in the lead tier.
- Federation tool mismatch with the contract: the repo uses `@module-federation/enhanced` 2.9.5, while `contracts/mfe-interfaces.md` proposed `@module-federation/modern-js` (the README names the one in the repo).
- The README and PR A review was the lighter 3-seat review.
- Composed mode no longer covers the collapsed card (behaviour 25) in e2e after fix round 1: the composed engage e2e mounts the thread on the post page (expanded, no More comments button), so no composed e2e test shows the collapsed card with More comments; behaviour 25 is covered by the standalone e2e (the standalone host now mounts the thread collapsed) and by unit tests. Recorded as Advisory A1 of /Users/xavier/delivery/run-1-20261203/review/st10/record-eeff3db5746c6c3ccfff3975cd8855d8e751325f.md (the rating is the lead's judgement; no seat re-read the files after the fix, one fix round only).
- The fix PR 27 was reviewed by three seats (integration-architect, fullstack-engineer, strategic-reviewer) in one round plus one fixer round; pr-check seats 1, 4, 6 and 8 were not run (UNRESOLVED, not clean), and no seat re-read the files after the fix; a non-author verifier checked the fixer delta (`VERIFY: CLEAN`, static trace; the changed e2e lines were proven only by the bar run -85).
- The bar passed (run -85) on the fix branch head before the merge; the confirming run on the merge sha S' is the final verification (section 3). Unit test and e2e counts differ from the first run: `mfes/engage` has 34 unit tests since the fix (33 at S).
- The desk once described run -82's failure as a flake. It was a real defect (root cause in section 3).

## 6. Where every record lives
| record | where |
|---|---|
| task start and end times | start 2026-12-03T04:49Z (coordinator, owner rule); end: the declared final commit `e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae` (S', merge of the fix PR 27); S = `c52ecfc41af219fdc8d30abdfc20cd10968f54fe` is the PR A merge, merged 2026-12-03T18:44:15Z (merge-c52ecfc41af219fdc8d30abdfc20cd10968f54fe.md); bar runs 18:48:37Z-18:50:34Z, 18:55:50Z-18:59:30Z, 19:00:10Z-19:03:53Z (section 3); section 7 below; the owner logs both |
| PR table | section 8 below; sources: /Users/xavier/delivery/run-1-20261203/desk/*.out (pr-create and pr-merge results), merge-<sha>.md, ci/ |
| token usage | section 9 below (raw tokens per model per task); sources and method stated there; per-agent rows in /Users/xavier/delivery/run-1-20261203/st10/report-work/token-usage-agents.tsv |
| incidents | section 10 below; full log /Users/xavier/delivery/run-1-20261203/decisions-and-incidents.md and ab-report-incidents.md |
| plan, MFE grouping and reasons | section 11 below; full plan /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/{architecture.md,dispatch-plan.md,test-plan.md,brief.md} |

## 7. Timeline
Run start 2026-12-03T04:49Z (coordinator; owner rule "Your start time is when this message was sent"). Stage log: intake 04:51:03Z-04:55:18Z; architecture 04:55:18Z-06:15:31Z (H1); dispatch plan 06:15:31Z-08:37:06Z; build from 08:37:06Z. First PR merged 09:18:51Z (PR 13); row PRs merged 16:55:51Z (PR 16) to 17:57:19Z (PR 22); PR 23 (st7) merged 18:00:33Z; PR 24 (LOCAL-68) merged 18:16:15Z; PR 25 (st9) merged 18:25:29Z; PR A (PR 26) merged 18:44:15Z (S). Bar run -82 18:48:37Z-18:50:34Z (failed, step 7); fix commit fe1c653 18:52:14Z; desk GATE-RUN of fe1c653 sent 18:52:31Z, GATE-DONE rc=0 18:53:18Z; fix review round 1 record written 18:55:04Z (1 Blocking); bar run -84 on fe1c653 18:55:50Z-18:59:30Z (failed, step 7); fixer commit eeff3db 18:57:27Z; desk GATE-RUN of eeff3db sent 18:57:57Z, GATE-DONE rc=0 19:00:21Z; non-author verify of the fixer delta written 18:58:40Z; bar run -85 on eeff3db 19:00:10Z-19:03:53Z (passed); push of eeff3db 19:03:58Z; review record of eeff3db (`CODE-GATE-REVIEW: PASS`, 0 Blocking, 0 Medium) written 19:03:25Z; PR 27 opened 19:04:23Z, merged 2026-12-03T19:04:59Z (merge sha e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae) (section 8). Confirming bar run on S': section 3. PR B (this file): merge time not recorded when this file was written. Elapsed from 04:49Z to S: 13 h 55 min (18:44:15Z minus 04:49Z, computed); elapsed to the final report commit: not known at writing. (Times marked as written/review record are file modification times converted from the machine's local time, UTC minus 5 hours.)

## 8. PR table
Sources: RUN_HOME=/Users/xavier/delivery/run-1-20261203. "Opened UTC" = `utc` of the desk pr-create result (desk/*.out, verb pr-create, status DONE), i.e. when the desk recorded the PR created. "Merged UTC" = `utc` of merge-<sha>.md = desk pr-merge result (desk/*.out). "Git merge commit UTC" = committer time of the merge commit from `git log --merges ab/team-a` converted to UTC (matches the desk time to within about 10 seconds). PR titles as typed on GitHub are NOT recorded in the desk requests or results (the pr-create request has no title field); the "Title" column is the first heading of the PR body file (review/stN/pr-body*.md), and PR 13 and 14 have no heading (first line `## Summary`), so a short description from the body is given instead.
All merges: method merge, "a merge into ab/team-a deploys nothing (no workflows, no hosting)". CI for PR 13, 14, 15: GREEN with checks [] (no CI workflows; ci/13.md, ci/14.md, ci/15.md). CI for PR 23: GREEN with checks [] (ci/23.md, head 21bd0ac6). No ci/ record exists for PR 16-22 or 24-27 (RUN_HOME/ci/ holds only 13.md, 14.md, 15.md, 23.md).

| PR | Title (source: PR body first line) | Branch | Sub-task / ticket | Head sha | Opened UTC | Merged UTC (desk) | Git merge commit UTC | Merge sha |
|----|------------------------------------|--------|-------------------|----------|-----------|-------------------|----------------------|-----------|
| 13 | Plan PR for the Funglr A/B Team A rebuild (body `## Summary`; no H1) | LOCAL-51-plan-pr | st0 / LOCAL-51 | debbbf25e61c947f9a5192b73385dbe97a43c1b0 | 2026-12-03T09:17:13Z | 2026-12-03T09:18:51Z | 2026-12-03T09:18:40Z | 57b69b9599b185177efdbcde2b9d69dc68fd8475 |
| 14 | Docs-only plan fix: fill repo-profile.md values (body `## Summary`; no H1) | LOCAL-62-profile-values | st0 (reused label, chore lead) / LOCAL-62 | b9e0ad92b36de6a4df7a904b21971dacba04082d | 2026-12-03T14:27:20Z | 2026-12-03T14:28:50Z | 2026-12-03T14:28:40Z | cd73d223b71abf7e29e7f3deefb07a2a6c152ef6 |
| 15 | LOCAL-52 scaffold and federation spike (st1) | LOCAL-52-scaffold-and-federation-spike | st1 / LOCAL-52 | 75a429cfa1efbc5077144415809bfb5f9fbddee0 | 2026-12-03T15:37:45Z | 2026-12-03T15:39:01Z (merge-7389304b.md says 15:38:52Z; desk .out says 15:39:01Z) | 2026-12-03T15:38:51Z | 7389304b9ad0fa6cb8cb53df994fe7c7ade92ce8 |
| 16 | LOCAL-53 shared data layer (st2) | LOCAL-53-shared-data-layer | st2 / LOCAL-53 | d85bb2c2ee9448196788a53c0de598b6838a5105 | 2026-12-03T16:55:14Z | 2026-12-03T16:55:51Z | 2026-12-03T16:55:45Z | 0a8da44f76ca7f751c517e40e8904525cb4a0e9f |
| 17 | LOCAL-55 compose MFE (st4) | LOCAL-55-mfe-compose-posts | st4 / LOCAL-55 | 0e9928715aa7194689f4df4a4664829768b6ed11 | 2026-12-03T17:11:25Z | 2026-12-03T17:11:55Z | 2026-12-03T17:11:53Z | b85151937e9e047d8f6642b727ee6d9579498917 |
| 18 | LOCAL-57 mfe-engage-comments-and-reactions (st6) | LOCAL-57-mfe-engage-comments-and-reactions | st6 / LOCAL-57 | 295e50ab7e4064be5b5b7f9ce574837f704ae1e2 | 2026-12-03T17:11:36Z | 2026-12-03T17:12:43Z | 2026-12-03T17:12:40Z | efc09d536fcc2f151d92b35a43bddf2d2f978922 |
| 19 | feat(entry): MFE entry pages, signup and login (LOCAL-54) | LOCAL-54-mfe-entry-pages-and-auth | st3 / LOCAL-54 | 9c46f8b55d8dc1acfcacbc8e00ed139b50a900d6 | 2026-12-03T17:40:24Z | 2026-12-03T17:40:56Z | 2026-12-03T17:40:53Z | ad3101923d2dbfc228ecef6bb69877a1b76e2c69 |
| 20 | LOCAL-56 MFE posts: card, delete and post page (st5) | LOCAL-56-mfe-posts-card-and-view | st5 / LOCAL-56 | d45948fe74787773a174db211f0b5ecfd3696a99 | 2026-12-03T17:47:00Z | 2026-12-03T17:47:34Z | 2026-12-03T17:47:31Z | 713f3f8996a256dd01f521fd6f95a8bf94a89ac2 |
| 21 | test(engage): wait for the seeded post id before comparing across mounts (LOCAL-67) | LOCAL-67-engage-seed-test-race | st3 follow-up / LOCAL-67 | af60db77c6f7b542a590a0bb20263d4a65d584cc | 2026-12-03T17:50:09Z | 2026-12-03T17:51:08Z | 2026-12-03T17:51:06Z | 8deeb1a1d9f80cca3894ab14b852e208ca9c2430 |
| 22 | LOCAL-59 feed dashboard MFE (st8) | LOCAL-59-mfe-feed-dashboard | st8 / LOCAL-59 | 97cc76a3d4b7a0fcbcdc79f422dd3a06b3be5496 | 2026-12-03T17:56:39Z | 2026-12-03T17:57:19Z | 2026-12-03T17:57:17Z | 042eed1bd9e72a847b53b80910271e5e403c7245 |
| 23 | LOCAL-58 mfe-profiles-people-and-follow (st7; body heading `# LOCAL-58 mfe-profiles-people-and-follow (st7)`) | LOCAL-58-mfe-profiles-people-and-follow | st7 / LOCAL-58 | 21bd0ac6ad3d333b5457a77d0de73cbb0559c584 | 2026-12-03T18:00:03Z | 2026-12-03T18:00:33Z | 2026-12-03T18:00:31Z | a84c9752908e9348045dae1f8fa549adcea02905 |
| 24 | fix(LOCAL-68): resolve the federation remote base from the page host, not each container | LOCAL-68-mf-runtime-base-composed | st9 (st1-scope exception) / LOCAL-68 | fffa0807f03ea4ba6d35ad7d45362441b4e704df | 2026-12-03T18:15:41Z | 2026-12-03T18:16:15Z | 2026-12-03T18:16:13Z | 8515ad1f3dedcbcf6ea036d9a974672e8359f6a3 |
| 25 | feat(LOCAL-60): shell layout, nav, footer, route table and guard | LOCAL-60-shell-layout-routing-guard | st9 / LOCAL-60 | 027f97fbfcc2a153684a390c47f2670b05fe87d2 | 2026-12-03T18:24:59Z | 2026-12-03T18:25:29Z | 2026-12-03T18:25:27Z | 6d84204a2cabfde3d2f6dfe9f64f10165854d70b |
| 26 | docs(LOCAL-61): README with the bar commands, ports and standalone MFE runs (PR A) | LOCAL-61-final-bar-readme-and-report | st10 / LOCAL-61 | 6a71d1c383e0bebe47889899670eb9d05e320c99 | 2026-12-03T18:43:45Z | 2026-12-03T18:44:15Z | 2026-12-03T18:44:13Z | c52ecfc41af219fdc8d30abdfc20cd10968f54fe (= S) |
| 27 | fix(LOCAL-61): CommentThread honours expanded so the post page shows every comment (st10-fix-1) | LOCAL-61-st10-fix-1 | st10 (fix of the bar failure) / LOCAL-61 | eeff3db5746c6c3ccfff3975cd8855d8e751325f | 2026-12-03T19:04:23Z | 2026-12-03T19:04:59Z (desk pr-merge result, merge-e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae.md) | 2026-12-03T19:04:56Z | e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae (= S') |
| B | AB-REPORT.md (this file, PR B) | LOCAL-61-final-bar-readme-and-report-b | st10 / LOCAL-61 | the PR B head (a commit cannot name its own sha; see the PR) | not recorded in this file (it is part of the PR itself; see the desk result) | not recorded in this file (it is part of the PR itself; see the desk result) | not recorded in this file (it is part of the PR itself; see the desk result) | not recorded in this file (it is part of the PR itself; see the desk result) |

### Not in the table
- Any further `st10-fix-<n>` PR: none was needed (one fix PR, number 27). PR 27: opened UTC from the desk pr-create result run-1-20261203-st10-20261203T190402Z-78.out (status DONE, `utc` 2026-12-03T19:04:23Z, `pr` 27, head eeff3db5746c6c3ccfff3975cd8855d8e751325f); its title is the first heading of review/st10/pr-body-fix1.md; its merge details are filled from the desk pr-merge result when the final version is built. PR B: opened and merged UTC and merge sha pending (`this PR B (number assigned at creation)`).
- Latest commit on ab/team-a when the PR 26 row was collected (2026-12-03T18:46Z, `git log --merges`): c52ecfc4 (PR 26, S); the PR 27 merge is the commit S' after it.

### Notes (from decisions-and-incidents.md)
- Branch form deviation: work branches are `LOCAL-<n>-<slug>` instead of the brief's `<your-branch>-<slug>` (desk pr-create accepts ticket-key branches only); every PR targets ab/team-a only.
- PR 14 (LOCAL-62) was run by abaLead0 relaunched as a one-job chore lead on the label st0; state.md lists st0 with pr 13 only, so PR 14 is known only from desk/*.out, merge-cd73d223.md, ci/14.md and git.
- PR 21 (LOCAL-67) is a follow-up for flaky unit tests found in the st3 gate (incident 2026-12-03T17:22:57Z); state.md records st3 with pr 19 only.
- The merge commit list in git also shows four non-PR merge commits (not PRs): 1d1f663e (12:13:00Z, `Merge commit ac21216 into HEAD`), 11f421d5 (13:29:13Z, `Merge commit 3692fe9 into HEAD`), 2940155c (14:10:35Z, `Merge commit 3728e07 into HEAD`; these three are unit integrations inside st1) and e9056d84 (14:31:04Z, `Merge ab/team-a (cd73d223, repo profile values) into LOCAL-52-...`, the st1 base merge in decisions 14:31:20Z). They reach ab/team-a through the PR 15 merge.
- st0 (PR 13): review shortened to one doc-reviewer plus a mechanical diff check, gate lint+build once by the desk (decision 09:13:47Z). st2-st10: lighter 3-seat review, max 1 fix round, from 16:05Z (owner via coordinator).


## 9. Token usage
Collected 2026-12-03T19:06Z by re-running `python3 -I /Users/xavier/delivery/run-1-20261203/st10/report-work/token-usage.py` (script start 19:06:24Z, end 19:06:27Z; it writes only token-usage-tables.md and token-usage-agents.tsv under report-work/; the script printed `rows 499`). The st10 lane (lead, report writers, review seats), the conductor, the desk and the coordinator were still active at that time, so their totals are partial and lower than the final totals; the report commit comes after. Earlier collections (18:00Z, 18:45Z, 18:55Z) are superseded by these tables. Run start for all windows: 2026-12-03T04:49Z.
### Method
- Source counted: the Claude Code session transcripts (`*.jsonl`) under `/Users/xavier/claude-profiles/<profile>/config/projects/**`, field `message.usage` of each `assistant` entry: `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`; model = `message.model` as the API returned it.
- Streaming repeats: the same assistant `message.id` appears on several transcript lines; each id is counted once (the line with the largest `output_tokens`).
- Window: only entries with timestamp on or after 2026-12-03T04:49:00Z. Session files whose last timestamp is before that (six older pipeConductor sessions, 2026-11-16 to 2026-12-01) were left out whole.
- Subagent transcripts WERE counted: they live beside the lead session at `<session-id>/subagents/agent-<id>.jsonl` with a `.meta.json` (agentType, description, model). Nested subagents (spawnDepth 2) are in the same folder.
- Seats counted (profile -> seat): abaLead0..abaLead10 -> st0..st10 (lead main session plus all subagent files), pipeConductor -> conductor (one session, e9135b11, plus its 122 subagent files), pipeRunDesk11 -> desk (session 82b10ad4 plus 43 subagent files), touriCoordinator -> coordinator.
- Per-task attribution: a lead profile is one sub-task lane (abaLeadN = stN), so a lane total is exact for transcripts found. A "unit" row (table D) is only the subagents whose first prompt contains `agent_id=<unit>-...` or `unit <id>` (implementers, gate checkers and integrators); controllers, review seats, validators, plan-checkers, fixers and cleanup executors fall in the lane's "non-unit" row. Unit rows therefore under-count a unit's real cost (its review and fix work sits in the non-unit row). One row per agent with description is in `token-usage-agents.tsv`.
- Reading the columns: `input_tokens` is only the uncached part of the prompt (most input is cache reads), so it is tiny; do not read it as total input.

### What could NOT be counted or is uncertain
- The coordinator seat (touriCoordinator) is one long session that began 2026-11-16 and also does non-run work: only its messages from 2026-12-03T04:49Z on are counted (452 messages at 19:06Z; 6,765 earlier entries skipped), and the figure may include work that is not this run. It is therefore reported separately (table C2 leaves it out).
- Model `<synthetic>` (1 message in st1, all zero) is a placeholder entry, not a real call.
- Any session not under these profile folders is not counted: the owner's own sessions, the `desk` profile (not this run's desk; this run's desk is pipeRunDesk11), the harness-side model calls that leave no transcript (for example hidden summaries or compaction calls if they are not written to the transcript), and calls made by tools the transcript does not log. A transcript that was archived, truncated or compacted before collection would also be missing; none was found, but this was not proven.
- Transcript files carry no per-call cost data; this file does not compute cost.
- Wall times of subagents (budgets) were not recorded in the dispatch jsonl (`stN/dispatch/*.jsonl` holds agent_id, role, unit, persona, tier, backend, utc only: no tokens), `stN/status/*.md`, `review/` and the cleanup records hold no token fields either (a text search for input_tokens/total_tokens found only plan-review notes and h1-originals/architecture.md, which are not usage records).
- All lanes st1-st9 have merged; st10, the conductor, the desk and the coordinator were still active at collection, so those rows are partial.
- `abaLead10` figures include the records-collector and report-writer subagents and the lead session as far as the transcripts were written at collection time.

### Tables
#### A. Per seat, main session vs subagent transcripts (messages timestamped on or after 2026-12-03T04:49Z)

| group | model | assistant messages | input_tokens | output_tokens | cache_creation_input_tokens | cache_read_input_tokens |
|---|---|---:|---:|---:|---:|---:|
| st0 lead/seat main session (2 transcript files) | claude-sonnet-5-5 | 187 | 486 | 95,551 | 360,857 | 27,353,482 |
| st0 subagents (13 transcript files) | claude-haiku-5-5 | 22 | 44 | 25,921 | 217,746 | 1,428,862 |
| st0 subagents (13 transcript files) | claude-sonnet-5-5 | 74 | 148 | 44,374 | 535,877 | 3,686,047 |
| st1 lead/seat main session (1 transcript files) | <synthetic> | 1 | 0 | 0 | 0 | 0 |
| st1 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 363 | 942 | 261,940 | 796,348 | 83,192,545 |
| st1 subagents (61 transcript files) | claude-haiku-5-5 | 34 | 68 | 46,755 | 182,350 | 2,267,899 |
| st1 subagents (61 transcript files) | claude-sonnet-5-5 | 750 | 1,566 | 464,138 | 4,197,364 | 50,154,353 |
| st2 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 127 | 316 | 91,420 | 305,865 | 24,369,632 |
| st2 subagents (24 transcript files) | claude-haiku-5-5 | 98 | 196 | 94,097 | 370,444 | 7,289,476 |
| st2 subagents (24 transcript files) | claude-sonnet-5-5 | 195 | 402 | 148,879 | 1,134,299 | 12,504,216 |
| st3 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 206 | 572 | 96,416 | 290,701 | 40,609,515 |
| st3 subagents (28 transcript files) | claude-haiku-5-5 | 13 | 26 | 13,299 | 86,177 | 776,816 |
| st3 subagents (28 transcript files) | claude-opus-5-5 | 121 | 242 | 82,315 | 449,013 | 9,058,348 |
| st3 subagents (28 transcript files) | claude-sonnet-5-5 | 340 | 774 | 187,350 | 1,682,420 | 24,106,045 |
| st4 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 166 | 442 | 95,475 | 273,950 | 29,148,946 |
| st4 subagents (23 transcript files) | claude-sonnet-5-5 | 234 | 496 | 136,585 | 1,196,166 | 14,399,629 |
| st5 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 203 | 552 | 132,267 | 353,637 | 45,158,460 |
| st5 subagents (34 transcript files) | claude-sonnet-5-5 | 468 | 980 | 246,821 | 1,953,002 | 30,177,714 |
| st6 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 172 | 466 | 101,522 | 287,702 | 33,443,117 |
| st6 subagents (30 transcript files) | claude-sonnet-5-5 | 335 | 706 | 210,542 | 1,867,430 | 23,258,532 |
| st7 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 103 | 262 | 49,445 | 204,624 | 15,356,342 |
| st7 subagents (27 transcript files) | claude-sonnet-5-5 | 279 | 578 | 178,985 | 1,480,877 | 17,697,333 |
| st8 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 113 | 296 | 78,321 | 255,847 | 20,264,510 |
| st8 subagents (23 transcript files) | claude-sonnet-5-5 | 229 | 502 | 121,950 | 1,150,986 | 14,343,570 |
| st9 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 178 | 484 | 130,897 | 354,918 | 41,689,326 |
| st9 subagents (26 transcript files) | claude-sonnet-5-5 | 199 | 398 | 160,341 | 1,261,484 | 10,579,478 |
| st10 lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 154 | 410 | 103,869 | 335,219 | 36,564,174 |
| st10 subagents (30 transcript files) | claude-haiku-5-5 | 38 | 76 | 54,291 | 262,145 | 2,605,729 |
| st10 subagents (30 transcript files) | claude-sonnet-5-5 | 305 | 626 | 206,152 | 1,679,671 | 21,291,040 |
| conductor lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 915 | 2,542 | 496,004 | 1,869,853 | 230,387,336 |
| conductor subagents (122 transcript files) | claude-haiku-5-5 | 538 | 1,076 | 1,154,299 | 3,895,561 | 64,314,592 |
| conductor subagents (122 transcript files) | claude-sonnet-5-5 | 1,810 | 3,840 | 1,685,814 | 9,693,839 | 194,815,417 |
| desk lead/seat main session (1 transcript files) | claude-sonnet-5-5 | 1,009 | 2,658 | 420,934 | 1,222,280 | 234,388,000 |
| desk subagents (43 transcript files) | claude-haiku-5-5 | 84 | 172 | 32,099 | 1,037,901 | 2,150,565 |
| desk subagents (43 transcript files) | claude-sonnet-5-5 | 53 | 110 | 23,290 | 362,820 | 2,114,400 |
| coordinator lead/seat main session (1 transcript files) | claude-opus-5-5 | 452 | 1,254 | 176,202 | 821,795 | 109,363,450 |

#### B. Per seat total (main + subagents)

| group | model | assistant messages | input_tokens | output_tokens | cache_creation_input_tokens | cache_read_input_tokens |
|---|---|---:|---:|---:|---:|---:|
| st0 | claude-haiku-5-5 | 22 | 44 | 25,921 | 217,746 | 1,428,862 |
| st0 | claude-sonnet-5-5 | 261 | 634 | 139,925 | 896,734 | 31,039,529 |
| st1 | <synthetic> | 1 | 0 | 0 | 0 | 0 |
| st1 | claude-haiku-5-5 | 34 | 68 | 46,755 | 182,350 | 2,267,899 |
| st1 | claude-sonnet-5-5 | 1,113 | 2,508 | 726,078 | 4,993,712 | 133,346,898 |
| st2 | claude-haiku-5-5 | 98 | 196 | 94,097 | 370,444 | 7,289,476 |
| st2 | claude-sonnet-5-5 | 322 | 718 | 240,299 | 1,440,164 | 36,873,848 |
| st3 | claude-haiku-5-5 | 13 | 26 | 13,299 | 86,177 | 776,816 |
| st3 | claude-opus-5-5 | 121 | 242 | 82,315 | 449,013 | 9,058,348 |
| st3 | claude-sonnet-5-5 | 546 | 1,346 | 283,766 | 1,973,121 | 64,715,560 |
| st4 | claude-sonnet-5-5 | 400 | 938 | 232,060 | 1,470,116 | 43,548,575 |
| st5 | claude-sonnet-5-5 | 671 | 1,532 | 379,088 | 2,306,639 | 75,336,174 |
| st6 | claude-sonnet-5-5 | 507 | 1,172 | 312,064 | 2,155,132 | 56,701,649 |
| st7 | claude-sonnet-5-5 | 382 | 840 | 228,430 | 1,685,501 | 33,053,675 |
| st8 | claude-sonnet-5-5 | 342 | 798 | 200,271 | 1,406,833 | 34,608,080 |
| st9 | claude-sonnet-5-5 | 377 | 882 | 291,238 | 1,616,402 | 52,268,804 |
| st10 | claude-haiku-5-5 | 38 | 76 | 54,291 | 262,145 | 2,605,729 |
| st10 | claude-sonnet-5-5 | 459 | 1,036 | 310,021 | 2,014,890 | 57,855,214 |
| conductor | claude-haiku-5-5 | 538 | 1,076 | 1,154,299 | 3,895,561 | 64,314,592 |
| conductor | claude-sonnet-5-5 | 2,725 | 6,382 | 2,181,818 | 11,563,692 | 425,202,753 |
| desk | claude-haiku-5-5 | 84 | 172 | 32,099 | 1,037,901 | 2,150,565 |
| desk | claude-sonnet-5-5 | 1,062 | 2,768 | 444,224 | 1,585,100 | 236,502,400 |
| coordinator | claude-opus-5-5 | 452 | 1,254 | 176,202 | 821,795 | 109,363,450 |

#### C. Per model, all seats

| group | model | assistant messages | input_tokens | output_tokens | cache_creation_input_tokens | cache_read_input_tokens |
|---|---|---:|---:|---:|---:|---:|
| ALL SEATS | <synthetic> | 1 | 0 | 0 | 0 | 0 |
| ALL SEATS | claude-haiku-5-5 | 827 | 1,658 | 1,420,761 | 6,052,324 | 80,833,939 |
| ALL SEATS | claude-opus-5-5 | 573 | 1,496 | 258,517 | 1,270,808 | 118,421,798 |
| ALL SEATS | claude-sonnet-5-5 | 9,167 | 21,554 | 5,969,282 | 35,108,036 | 1,281,053,159 |

#### C2. Per model, all seats except the coordinator seat (conductor, desk and lead seats st0-st10)

| group | model | assistant messages | input_tokens | output_tokens | cache_creation_input_tokens | cache_read_input_tokens |
|---|---|---:|---:|---:|---:|---:|
| NO-COORDINATOR | <synthetic> | 1 | 0 | 0 | 0 | 0 |
| NO-COORDINATOR | claude-haiku-5-5 | 827 | 1,658 | 1,420,761 | 6,052,324 | 80,833,939 |
| NO-COORDINATOR | claude-opus-5-5 | 121 | 242 | 82,315 | 449,013 | 9,058,348 |
| NO-COORDINATOR | claude-sonnet-5-5 | 9,167 | 21,554 | 5,969,282 | 35,108,036 | 1,281,053,159 |

#### D. Per sub-task and unit (subagent transcripts only; unit parsed from `agent_id=<unit>-...` or `unit <id>` in the first prompt)

| group | model | assistant messages | input_tokens | output_tokens | cache_creation_input_tokens | cache_read_input_tokens |
|---|---|---:|---:|---:|---:|---:|
| st0 / u1 (1 agents) | claude-sonnet-5-5 | 4 | 8 | 2,722 | 63,151 | 165,532 |
| st0 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (12 agents) | claude-haiku-5-5 | 22 | 44 | 25,921 | 217,746 | 1,428,862 |
| st0 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (12 agents) | claude-sonnet-5-5 | 70 | 140 | 41,652 | 472,726 | 3,520,515 |
| st1 / u2 (3 agents) | claude-sonnet-5-5 | 14 | 28 | 4,331 | 101,068 | 546,157 |
| st1 / u3 (5 agents) | claude-sonnet-5-5 | 81 | 182 | 42,170 | 304,813 | 4,989,687 |
| st1 / u19 (1 agents) | claude-sonnet-5-5 | 26 | 52 | 22,838 | 102,063 | 2,153,843 |
| st1 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (52 agents) | claude-haiku-5-5 | 34 | 68 | 46,755 | 182,350 | 2,267,899 |
| st1 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (52 agents) | claude-sonnet-5-5 | 629 | 1,304 | 394,799 | 3,689,420 | 42,464,666 |
| st2 / u4 (4 agents) | claude-sonnet-5-5 | 62 | 136 | 57,146 | 302,308 | 4,791,288 |
| st2 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (20 agents) | claude-haiku-5-5 | 98 | 196 | 94,097 | 370,444 | 7,289,476 |
| st2 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (20 agents) | claude-sonnet-5-5 | 133 | 266 | 91,733 | 831,991 | 7,712,928 |
| st3 / i5 (2 agents) | claude-sonnet-5-5 | 14 | 36 | 4,409 | 105,126 | 553,209 |
| st3 / u5 (4 agents) | claude-opus-5-5 | 35 | 70 | 22,172 | 106,946 | 3,125,706 |
| st3 / u5 (4 agents) | claude-sonnet-5-5 | 61 | 136 | 34,824 | 344,239 | 4,140,954 |
| st3 / u6 (3 agents) | claude-sonnet-5-5 | 55 | 126 | 28,555 | 339,131 | 4,147,709 |
| st3 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (19 agents) | claude-haiku-5-5 | 13 | 26 | 13,299 | 86,177 | 776,816 |
| st3 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (19 agents) | claude-opus-5-5 | 86 | 172 | 60,143 | 342,067 | 5,932,642 |
| st3 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (19 agents) | claude-sonnet-5-5 | 210 | 476 | 119,562 | 893,924 | 15,264,173 |
| st4 / u7 (1 agents) | claude-sonnet-5-5 | 4 | 8 | 1,588 | 35,172 | 154,098 |
| st4 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (22 agents) | claude-sonnet-5-5 | 230 | 488 | 134,997 | 1,160,994 | 14,245,531 |
| st5 / u9 (5 agents) | claude-sonnet-5-5 | 162 | 340 | 59,227 | 316,036 | 11,270,533 |
| st5 / u10 (4 agents) | claude-sonnet-5-5 | 25 | 50 | 10,660 | 155,188 | 1,103,776 |
| st5 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (25 agents) | claude-sonnet-5-5 | 281 | 590 | 176,934 | 1,481,778 | 17,803,405 |
| st6 / u11 (3 agents) | claude-sonnet-5-5 | 32 | 64 | 24,797 | 155,549 | 1,973,075 |
| st6 / i12 (1 agents) | claude-sonnet-5-5 | 4 | 8 | 1,406 | 31,138 | 146,234 |
| st6 / u12 (4 agents) | claude-sonnet-5-5 | 53 | 114 | 31,058 | 297,915 | 3,428,697 |
| st6 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (22 agents) | claude-sonnet-5-5 | 246 | 520 | 153,281 | 1,382,828 | 17,710,526 |
| st7 / u13 (2 agents) | claude-sonnet-5-5 | 9 | 18 | 3,577 | 66,372 | 331,174 |
| st7 / u14 (1 agents) | claude-sonnet-5-5 | 5 | 10 | 1,477 | 31,401 | 191,716 |
| st7 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (24 agents) | claude-sonnet-5-5 | 265 | 550 | 173,931 | 1,383,104 | 17,174,443 |
| st8 / u15 (4 agents) | claude-sonnet-5-5 | 68 | 150 | 23,249 | 198,546 | 4,731,112 |
| st8 / u16 (6 agents) | claude-sonnet-5-5 | 49 | 98 | 28,850 | 284,134 | 2,466,081 |
| st8 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (13 agents) | claude-sonnet-5-5 | 112 | 254 | 69,851 | 668,306 | 7,146,377 |
| st9 / u17 (2 agents) | claude-sonnet-5-5 | 25 | 50 | 15,271 | 110,811 | 1,701,324 |
| st9 / u18 (2 agents) | claude-sonnet-5-5 | 17 | 34 | 13,883 | 93,835 | 884,771 |
| st9 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (22 agents) | claude-sonnet-5-5 | 157 | 314 | 131,187 | 1,056,838 | 7,993,383 |
| st10 / u19 (3 agents) | claude-sonnet-5-5 | 17 | 34 | 9,727 | 126,023 | 781,753 |
| st10 / u20 (2 agents) | claude-sonnet-5-5 | 42 | 84 | 24,070 | 148,204 | 3,194,478 |
| st10 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (25 agents) | claude-haiku-5-5 | 38 | 76 | 54,291 | 262,145 | 2,605,729 |
| st10 / (non-unit subagents: controller/reviewers/validators/checkers/fixers) (25 agents) | claude-sonnet-5-5 | 246 | 508 | 172,355 | 1,405,444 | 17,314,809 |
| conductor / (subagents) (122 agents) | claude-haiku-5-5 | 538 | 1,076 | 1,154,299 | 3,895,561 | 64,314,592 |
| conductor / (subagents) (122 agents) | claude-sonnet-5-5 | 1,810 | 3,840 | 1,685,814 | 9,693,839 | 194,815,417 |
| desk / (subagents) (43 agents) | claude-haiku-5-5 | 84 | 172 | 32,099 | 1,037,901 | 2,150,565 |
| desk / (subagents) (43 agents) | claude-sonnet-5-5 | 53 | 110 | 23,290 | 362,820 | 2,114,400 |

## 10. Incidents
Sources: /Users/xavier/delivery/run-1-20261203/decisions-and-incidents.md (D) and /Users/xavier/delivery/run-1-20261203/ab-report-incidents.md (A), and for incidents 36-39 the bar-run records and logs under /Users/xavier/delivery/run-1-20261203/cmd-runs/bar-run/, the desk results desk/*.out and the review records under review/st10/. Times are UTC as written in the sources; an entry with no clock time in the source says so. Wording marked in quotes is verbatim; everything else is a condensed restatement of the cited log line(s). The two source files are not appended to this report: read them at the paths above. Collected 2026-12-03T18:00Z, extended on 18:46Z with the log entries up to 18:44Z (incidents 34 and 35) and on 19:06Z with the bar runs and the fix PR (incidents 36-39); the log keeps growing.

### Summary table (condensed; one row per incident)

| # | UTC | Incident | Cause | Resolution |
|---|-----|----------|-------|------------|
| 1 | 2026-12-03T08:50Z | Preflight pipeRunDesk11 NO-GO P4 | the desk profile reaches the npm registry; the probe expects it blocked | accepted by the coordinator (the desk needs the registry for GATE-RUN installs) |
| 2 | 2026-12-03T09:08:02Z / 09:09:18Z | st0 gate-runner agent command denied; desk GATE-RUN of the profile gates.command failed rc=254 | the permission system denied the lint+build line (no path named); the base repo has no typecheck or test scripts (plan: st0 gate is lint and build only) | coordinator decision 09:09:30Z: one desk GATE-RUN at debbbf25 of `lint && build`; full gates.command from st1 on; GATE-PASS rc 0 |
| 3 | 2026-12-03T09:24:14Z | desk REJECTED INSTALL pipeConductor-20261203T092300Z-1 (st1 federation batch) | policy/worker-anomaly: audit worker scratch write outside its dir; scans 1-4 clean; nothing installed | re-sent once as ...T092700Z-2 on the desk's instruction; coordinator informed |
| 4 | 2026-12-03T09:30:19Z | st1 stopped (human-step): executor tier denies `Bash(corepack *)`, all plan commands are `corepack pnpm@9.15.9 ...` | executor tier deny list | coordinator "approve c" 09:31:53Z: desk installs pnpm 9.15.9 run-locally; leads use plain `pnpm` on a run-local PATH; desk INSTALL ...T093400Z-4 done; st1 released 11:56:12Z (about 2h25m after the stop) |
| 5 | 2026-12-03T12:10:10Z | u2 DEP-NEEDED: `@module-federation/modern-js` 2.9.5 breaks under Modern.js 2.58.2 | tool incompatible | plan-row install-federation-alt: desk INSTALLED `enhanced` 2.9.5 (12:11:34Z); committed ac212168; u2 re-run |
| 6 | 2026-12-03T12:30:01Z | u3 held: stray listener on 41000-41006 trips row.sh portfree; Chromium cannot launch in the executor sandbox (bootstrap_check_in 1100) | stray process; sandbox | stray process killed 13:02Z (see 7); e2e rows run through the desk (CMD-RUN e2e-run.sh, hash-pinned, outside the sandbox) |
| 7 | 2026-12-03T13:03:05Z | stray `node scripts/run-composed.mjs serve` (PID 29229, cwd st1-u2 worktree, running since 07:06Z) held 41000-41006 | a unit/verify script started serve and did not stop it | owner approved the kill, done 13:02Z. Rule: every script that starts serve stops it on exit (trap) |
| 8 | 2026-12-03T13:07:12Z to 13:20:04Z | first e2e CMD-RUNs failed (rc=1) twice; u2 skeleton routed only `/` and `/__probe`; then `#RUNTIME-001` remoteEntry failure | test defect (expectations beyond the skeleton) then a real federation defect in u2 | spec fix approved 13:08:34Z; u2 reopened 13:20:04Z with a container init/get check; rework |
| 9 | 2026-12-03T13:56:31Z | row.sh st1 required HEAD~1 to hold the probe, failed run ...T135508Z-10 although browser tests passed | row.sh design limit | patched: probe runs from the parent of the commit that removed it; row.sh sha 58b32d4d to 9dccb651; e2e-run.sh ROW_SHA updated; approval of d39ce019 replaced |
| 10 | 2026-12-03T13:57:05Z | unverified claim in a commit message: u3 commit 3d29fa7 said the probe ran; it had never run | worker claim not checked against a record | first real run 13:58:22Z failed (data-counter not visible on /__probe); st1 6-seat review told to check commit messages and evidence claims vs records |
| 11 | 2026-12-03T14:00:44Z | probe route defect: Modern.js 2.58 treats `routes/__probe/` as a pathless group, `/__probe` renders router 404 | u2 code defect | option A (keep /__probe, one bounded try); st1 dispatch_budget 20 to 25 (14:01:00Z, coordinator, owner delegation); first passing e2e 14:13:41Z (rc=0, U3-OK) |
| 12 | 2026-12-03T14:17:26Z | st1 pre-PR stop: gates.min_free_kb and gates.runner_slots were profile sentinels | repo profile had unfilled values | LOCAL-62 chore (PR 14) values filled; profile re-pinned (blob f6eed5ee) 14:29:47Z |
| 13 | 2026-12-03T14:21:30Z | LOCAL-62 desk gate rc=1: st0 worktree had no node_modules (`modern: command not found`) | reused st0 worktree, no install | desk told lead to INSTALL (frozen lockfile, scripts off) and re-send; override held for b9e0ad92; worktree registered in the catalog |
| 14 | 2026-12-03T14:26:20Z | desk push of LOCAL-62 failed: repo-level `.git/config` held `remote.origin.pushurl=invalid`, empty `credential.helper`, `core.hooksPath=.husky`, `extensions.worktreeConfig=true` | (1) pushurl/credential lines written by abaLead1 at about 09:22Z with `git -C <worktree> config` without `--worktree`, following the launch-ask wording (conductor note: the ask did not say --worktree); (2) hooksPath/worktreeConfig written by a `pnpm install` with scripts on (husky prepare) at about 12:19:39Z, most likely gate agent i2-gate1-5429bb (not proven) | coordinator approved a command-line-only credential override for the desk push; guards stay; push DONE 14:26:35Z; rule: no install in executors, report hook failures, never --no-verify, no git config edits |
| 15 | 2026-12-03T14:26:44Z | `pnpm install` with lifecycle scripts on, run in the st1 worktree about 12:19:39Z | breaks two rules (installs only via desk INSTALL --ignore-scripts; no executor runs lifecycle scripts) | rule sent to abaLead1 and abaLead0; cause attribution above |
| 16 | 2026-12-03T14:27:06Z (fact from u2 worker, status/u2-f70f7a.md line 7) | hook bypass: u2 worker u2-f70f7a committed with `git -c core.hooksPath=/dev/null` because `.husky/_/husky.sh` was missing | missing generated gitignored `.husky/_` in the new worktree | equivalent to skipping hooks though the hook could not run; review seats to check commit history; rule: report, never bypass; see 22 |
| 17 | 2026-12-03T14:32:39Z | st1 e2e-run on e9056d84 failed from a collision with a desk GATE-RUN in the same worktree (dist rebuilt by both) | two desk jobs in one worktree | rule: never run GATE-RUN and e2e-run in one worktree at once; rerun passed 14:34:03Z |
| 18 | 2026-12-03T14:37:21Z to 14:39:07Z (A lines carry no clock time) | H1-accepted bytes of architecture.md and test-plan.md not recoverable (no copy at H1; plans dir not under git) after the lead's pin edit | hash audit: test-plan.md had stage-3 fix-round edits after H1; architecture.md had three contract-pin refreshes after H1 | architecture.md H1 hash reproduced by reversing four pin substitutions (fresh-reviewer H1-DEPARTURE-CHECK: no departure found, 14:39:07Z); test-plan.md H1 bytes unrecoverable, post-H1 edits listed (14:38:17Z); rule from 2026-12-03: copy the accepted bytes into RUN_HOME/gate-originals/<gate>/ at the gate |
| 19 | 2026-12-03T14:36:04Z / 14:36:48Z | plan-checker Low: test-plan.md, architecture.md and release-plan.md still pinned the old repo-profile blob | profile re-pin after LOCAL-62 | pin line edited (pointer change only) in each file; see 18 for the hash audit |
| 20 | 2026-12-03T15:14:04Z | interruption: abaLead1 stopped, "API Error: Your computer went to sleep mid-response" after the pr-review blind judge round 1 (about 14:45Z to about 15:12Z no st1 changes) | computer sleep | coordinator nudged it to resume from its records |
| 21 | 2026-12-03T15:19:21Z | st1 e2e on fe3cbf13 rc=1: both tests passed, row.sh titles_ok failed (leading numbers [1 2], expected [1]) | review fixer fix-st1-2 retitled scaffold test 2 with a "2 " prefix | told abaLead1 to restore "1 "; budget 25 to 28 (15:19:47Z); evidence at 75a429cf 15:22:27Z; budget 28 to 31 (15:27:14Z), then 32 (15:44:35Z) |
| 22 | 2026-12-03T15:44:48Z | st1 machine ledger row run-1-20261203-st1-l1.row (pid 51750 dead, live_count 31) not released by cleanup | cleanup missed the row | coordinator reaped it (kill -0 check, mv -n to .row.dead); rule: every later lead cleanup releases its machine row |
| 23 | 2026-12-03T15:57:34Z (also noted 15:39:19Z) | desk fetch request body written to a fixed temp name ($TMPDIR/fetch2.json) already holding another project's content (cavitian-main-site) | shared temp name | caught by cat before send; request ...T153910Z-24 never sent (renamed .req.noreply); correct fetch sent as ...T153919Z-25; rule: request bodies in unique files under RUN_HOME/tmp (mktemp), read back before sending |
| 24 | 2026-12-03T16:00:08Z | desk corrected INSTALLED ledger ids for st2 installs (-30, -31 to desk-20261203T160600Z-st2-a/-b); two malformed rows left, superseded | desk ledger id error | installs fine |
| 25 | 2026-12-03T16:12:05Z | st2 u4 could not commit: `.husky/_/husky.sh` missing in a new worktree (same as st1) | generated gitignored dir not present in new worktrees | conductor copied `.husky/_` from the archived st1 worktree into every st2-st6 worktree; no hook bypassed; rule: do this for every new worktree. st2 disclosed that commit 900236c3 used inline HUSKY=0 before the shim was restored (D 16:58:30Z) |
| 26 | 2026-12-03T16:12:05Z | st6 u11 ESCALATE decision-gate: base has no repositories (st2 not landed) | parallel launch before st2 merged | ruling: provisional base = st2 u4 commit 900236c3 (PASS verdict, not yet gated), rebase after st2 MERGED; sent to st3-st6 (16:12:19Z); rebase told 16:56:37Z |
| 27 | 2026-12-03T16:32:56Z to 16:36:35Z | standalone hosts render nothing (st3 entry, st4 compose, st5 posts); e2e helper `callShared` fails RUNTIME-006 | every MFE standalone host sets `entries.main={entry:./standalone/index.tsx, disableMount:true}`; `enableAsyncEntry:true` but @modern-js/runtime 2.58.2 wraps only auto-mount entries, so no `import(./bootstrap)` boundary; main.js runs sync and `loadShareSync(react)` throws RUNTIME-006 before createRoot, #root empty. The st1 spike missed it: it proved only the composed shell host; no standalone host had rendered in a browser. Evidence st4/status/u8-diag1.md (jsdom, not verified in Chromium) | per-package fix by each row (move `standalone/index.tsx` body to `standalone/bootstrap.tsx`, index = `import(./bootstrap)`), no shared-config PR (coordinator pre-approval 16:34:38Z); helper consolidation left as backlog for st10 |
| 28 | 2026-12-03T16:54:54Z | st6 lane d: e2e-run -52 8/9 (test 26 ERR_EMPTY_RESPONSE at 41034) | infra flake | same head rerun -53 rc=0 9/9; both records kept |
| 29 | 2026-12-03T17:11:44Z | st4 PR 17: lead disclosed one read-only `git ls-remote` by the validator in a worktree; plan-checker, G48 and mutation checks not run on this head to fit the 23-dispatch budget | budget and the owner's lighter review | disclosed; merged 17:11:55Z |
| 30 | 2026-12-03T17:15:11Z | st5 fixer commit a847bcb5 used inline HUSKY=0 (hook not run, shim present) | hook shim | lead re-ran eslint over the 5 changed files rc 0; no --no-verify, no config change; disclosed in the PR body |
| 31 | 2026-12-03T17:22:57Z | flaky unit tests in the gate under load (seen in e2e-run-a -66 on st3 head 64e586dd): mfes/engage `routes.test.tsx` "seeds the post once across mounts" (findAllByText(0 notes) matches before the seeded data-postid exists; race, merged in st6 PR 18) and mfes/entry `bootstrap.test.tsx` "index loads bootstrap" (1047 ms vs the 1000 ms findBy default) | race in a test; timeout under load | desk GATE-RUN of the same head had passed minutes earlier; ticket LOCAL-67; rerun -67 sent; PR 21 (LOCAL-67) merged 17:51:08Z |
| 32 | 2026-12-03T17:36:06Z | note: row.sh lines 172/188/232/255 use `grep -- pattern dir --include=...`; the includes become file operands (stderr noise, looser file filter, no wrong pass/fail) | script quirk | not changed (a change re-hashes all e2e-run scripts); backlog: fix with the single re-approval if row.sh must change before the st10 bar |
| 33 | 2026-12-03T16:56:42Z | timing correction: the conductor's earlier "5.5 hours" elapsed figure was wrong | start time mis-stated | run start for AB-REPORT and all elapsed figures = 2026-12-03T04:49Z (coordinator, owner rule: "Your start time is when this message was sent") |
| 34 | 2026-12-03T18:08Z | abaLead10 finding: corepack is denied in the lead tier and `clean-clone-bar.sh` uses it | executor tier deny list (same cause as incident 4) | decision (a): the bar runs through a desk CMD-RUN `cmd/bar-run.sh` (hash-pinned; P13 H-prod.bar-run added); needs the owner or coordinator GATE line before use |
| 35 | 2026-12-03T18:12Z (root cause 18:16Z) | st9 composed e2e -77 FAILED on f8d6de47 (9/18: `/` not redirecting to `/home`; feed Dashboard remote not shown after login/signup). First composed run of six real remotes | `scripts/mf-runtime-plugin.ts` (st1) computes base = `window.location.port` minus own offset, wrong for nested remotes (feed, profiles) loaded in the shell page: manifest URLs 40996/40998 | st1-scope exception PR LOCAL-68 (PR 24, merged 18:16:15Z, scripts/** only); part B (root redirect, trackPaths recursion, marker asserts) in the st9 PR (PR 25) |
| 36 | 2026-12-03T18:48:37Z to 18:50:34Z (record); logged 18:57Z | bar run -82 FAILED at step 7 on S: e2e 64 passed, 1 failed (`e2e/posts.spec.ts:139` test 34, `comment two` not found; the post page showed comment one and a More comments button) | real defect: `CommentThread` took `expanded` but never passed it to `CommentList` (first composed run of the six real remotes exposed it). The desk described it as a flake; it was not | st10-fix-1 assigned to abaLead10 (log 18:57Z); fix commit fe1c653 18:52:14Z |
| 37 | 2026-12-03T18:55:50Z to 18:59:30Z (record) | bar run -84 FAILED at step 7 on fix commit fe1c653: 63 passed, 2 failed (`e2e/engage.spec.ts` tests 25 and 26) | the two tests relied on the bug: the fix removes the More comments button on the post page, which is also the composed mode of that spec; the review of round 1 had flagged exactly this (Blocking S1) | fixer round (eeff3db 18:57:27Z): standalone host collapsed, tests 25 and 26 per mode; log 19:05Z: "Not flaky: test 34 now passes", the desk's flaky reading is wrong |
| 38 | 2026-12-03T19:00:10Z to 19:03:53Z (record) | bar run -85 PASSED on the fix branch head eeff3db (`BAR-OK`, `U20-OK`, rc=0, 65 e2e passed, unit tests green in every package) | the fix and the fixer round (incidents 36, 37, 39) | PR 27 pushed 19:03:58Z, opened 19:04:23Z; the confirming bar on the merge sha S' follows (section 3) |
| 39 | 2026-12-03T18:52Z to 19:04Z (review and gate of the fix PR) | fix PR review incident: round 1 (three seats, lighter review) read fe1c653 and found 1 Blocking (S1: `e2e/engage.spec.ts` tests 25 and 26 click "More comments", which the fix hides in both modes of that spec), 0 Medium, 2 Advisory; its record was written 18:55:04Z, 46 s before bar run -84 started, and -84 failed on exactly those tests. Desk GATE-RUN of fe1c653 (sent 18:52:31Z) finished rc=0 at 18:53:18Z; the desk GATE-RUN of eeff3db was sent 18:57:57Z and finished rc=0 at 19:00:21Z, i.e. after bar run -84 ended at 18:59:30Z, and just after -85 started at 19:00:10Z (consistent with the desk gate waiting behind the bar run; the request and result files do not state a queue, so this is an inference from the times) | the review seats and the bar ran at the same time instead of in sequence (lesson in the decision log: the composed smoke test belongs where each MFE lands, not only at the end) | one fixer round (eeff3db; fixer report written 18:57:47Z), non-author delta verify `VERIFY: CLEAN` 18:58:40Z, review record `CODE-GATE-REVIEW: PASS head=eeff3db5746c6c3ccfff3975cd8855d8e751325f blocking=0 medium=0` 19:03:25Z; Advisory A1 stays open (Known gaps) |

Other entries in the logs that are decisions, not incidents, and that the report may cite: 06:12Z stage 2 review hit the D7 round-3 stop (0/10/18) and stage 3 plan review met the bar after 2 rounds; 08:50Z branch-form deviation (LOCAL-<n>-<slug> instead of the brief's form, desk pr-create accepts ticket keys only); 09:13:47Z st0 review shortened; 16:04:39Z owner lighter 3-seat review and max parallelism; 16:29:31Z owner: "No needto throttle keep going" (heavy-job throttle cancelled before use).

### Rework counts that are recorded
- st1 dispatch budget raised 20 to 25 (14:01:00Z), 28 (15:19:47Z), 31 (15:27:14Z), 32 (15:44:35Z); final st1 dispatch count 32/32 (D 15:44:35Z).
- u2 reopened twice (federation `#RUNTIME-001` 13:20:04Z; `/__probe` pathless group 14:00:44Z); u3 e2e failed at 13:07Z, 13:19Z, 13:55Z (run -10), 13:58Z before passing at 14:13Z.
- Evidence redone at new heads after the base merge (C3) e9056d84 and after later fixes: e2e-run ...T143109Z-13 (collision), ...T143243Z-14 (pass), GATE-RUN and e2e-run at 8e6db64b, 75a429cf.

### Lesson recorded in the decision log
- 2026-12-03T19:00Z LESSON, as logged: owner words relayed 18:55Z "This is the second time i'm asking and ushing for parallisim why is that not being defaulted despite the rules?"; the composed posts+engage e2e first ran at st10 and the shell composed e2e at st9 because every row's e2e ran only on its standalone host with stubs and the only test loading all six MFEs together sat at the end of the DAG; fix for next time: run a composed smoke e2e as soon as each MFE lands, and run the bar on the fix head in parallel with review and gate.

### Gaps
- Interruptions other than the 15:14Z abaLead1 sleep are not recorded in either log. Whether other interruptions occurred is unknown: not confirmed with the coordinator.
- Incidents after the final collection (19:06Z) are not in this version; the log's entries to about 19:05Z (bar runs, PR 27 merge) are covered in incidents 36-39.

## 11. Plan
Sources: /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/{brief.md, architecture.md (items 1-7, 10), dispatch-plan.md (P1, P4-P10)}, /Users/xavier/delivery/run-1-20261203/state.md (stage_log), decisions-and-incidents.md. Owner's brief: /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-20261202/team-a-message.md (sections 1-9). Run start 2026-12-03T04:49Z (coordinator, owner rule).

### What was planned
Rebuild funglr (a small Tumblr-like blog) on the existing Modern.js 2.58.2 repo (/Users/xavier/projects/funglr-ab-team-a, remote sceptre12/getting_started_modernjs, branch ab/team-a, base a7235eb): one host shell plus exactly 6 micro-frontends (MFEs) covering behaviours 1-35; all data in browser storage (IndexedDB, files as Blobs) behind one shared package `@funglr/shared`; each MFE its own package, build and remote entry; no cross-MFE internal imports; steps 1-9 of the owner's bar proved from a clean clone by the final row (st10).

Pipeline stages and times (state.md stage_log, UTC): stage 1 intake 04:51:03-04:55:18; stage 2 architecture 04:55:18-06:15:31 (H0 ok 04:55:07, H1 ok 06:15:31); stage 3 dispatch plan 06:15:31-08:37:06; stage 4 build from 08:37:06. Stage 2 review hit the D7 round-3 stop (recorded as 0/10/18 at round 3, the log does not label the three numbers; the 10 Mediums syn3-1..10 were accepted at H1 as binding requirements); the stage 3 plan review met the bar after 2 rounds (decisions-and-incidents.md 06:12Z).

### The 6-MFE grouping and the reasons (architecture.md item 3)
Each MFE owns one user-facing job and its routes; each cut follows a seam in the data.

| MFE (package) | Owns | Behaviours | Why this cut |
|---|---|---|---|
| mfe-entry (`mfe_entry`, port 41001) | logged-out pages Home, About, Contact; Signup, Login; session start | 5, 8-12, 14 | the logged-out visitor journey |
| mfe-compose (`mfe_compose`, 41002) | /compose/text, /image, /audio and the compose bar | 15-20 | creating posts; the only writer of posts |
| mfe-posts (`mfe_posts`, 41003) | PostCard (reused card), delete post, /post/:postId | 21, 22, 34 | showing one post and deleting it; reads posts |
| mfe-engage (`mfe_engage`, 41004) | comments, likes, reblogs, notes | 23-29 | everything a reader does on a post; reads/writes only comments, likes, reblogs |
| mfe-profiles (`mfe_profiles`, 41005) | /user/:userId, /people, follow and unfollow | 30-32 | people and the follow graph |
| mfe-feed (`mfe_feed`, 41006) | /dashboard follow feed, empty message; mounts mfe_compose/ComposeBar | 33, 35 (28 labels) | the logged-in landing |

Shell (repo root `src/**`, port 41000): layout, nav (logged out / in), footer, route table, auth guard, redirects (behaviours 1-4, 6, 7, 13).
Alternatives rejected (architecture.md item 3): public pages as their own MFE (too thin; they share the visitor journey with signup and login); one big "social" MFE (profiles and feed change for different reasons and would serialise work); card plus engage in one MFE (comments and reactions are the largest piece; separating them lets two rows build in parallel behind one exposed interface).
Locked choices (item 4): Modern.js 2.x; pnpm 9.15.9 with committed lockfile; IndexedDB for all data (a localStorage quota cannot hold 20 posts of 1 MB); one shared package for repository code; Playwright for e2e and Vitest for unit tests. Open at plan time: federation tool, proposed `@module-federation/modern-js`, alternative `@module-federation/enhanced` with rspack config, to be decided by the st1 spike (see "Federation tool outcome" below).

### Sub-task tree, merge order, scope (architecture.md item 5; dispatch-plan P1) with the tickets and PRs actually used
Branch form deviation: planned `<key>-<slug>` with key `LOCAL-<n>`; the owner's brief names `<your-branch>-<slug>`; the desk pr-create accepts ticket-key branches only; coordinator accepted under the owner's delegation (decisions 08:50Z). Tracker none; tickets minted locally in tickets.tsv (LOCAL-51 epic, LOCAL-52..61, later LOCAL-62, 65, 66, 67).

| sub-task | scope | depends on | merge order | ticket / branch | PR |
|---|---|---|---|---|---|
| st0 | contracts/, .tasks/, plans/ (the plan PR; three contract edits syn3-9, syn3-10, ui-names note) | independent | 1 | LOCAL-51 / LOCAL-51-plan-pr | 13 (and chore LOCAL-62 PR 14) |
| st1 | root workspace files (package.json with serve and e2e scripts, pnpm workspace and lockfile, .nvmrc, modern.config.ts, lint/ts config, playwright config, e2e/scaffold.spec.ts, e2e/helpers/**), shell skeleton, mfes/* and packages/shared skeletons, federation proof | st0 | 2 | LOCAL-52 / LOCAL-52-scaffold-and-federation-spike | 15 |
| st2 | packages/shared/** (types, IndexedDB repositories, session, change events, remote types) | st1 | 3 | LOCAL-53 / LOCAL-53-shared-data-layer | 16 |
| st3 | mfes/entry/**, e2e/entry.spec.ts | st2 | 4 | LOCAL-54 / LOCAL-54-mfe-entry-pages-and-auth | 19 (+21 LOCAL-67 follow-up) |
| st4 | mfes/compose/**, e2e/compose.spec.ts | st2 | 5 | LOCAL-55 / LOCAL-55-mfe-compose-posts | 17 |
| st5 | mfes/posts/**, e2e/posts.spec.ts | st2 | 6 | LOCAL-56 / LOCAL-56-mfe-posts-card-and-view | 20 |
| st6 | mfes/engage/**, e2e/engage.spec.ts | st2 | 7 | LOCAL-57 / LOCAL-57-mfe-engage-comments-and-reactions | 18 |
| st7 | mfes/profiles/**, e2e/profiles.spec.ts | st2 | 8 | LOCAL-58 / LOCAL-58-mfe-profiles-people-and-follow | 23 |
| st8 | mfes/feed/**, e2e/feed.spec.ts | st2 | 9 | LOCAL-59 / LOCAL-59-mfe-feed-dashboard | 22 |
| st9 | src/** (shell), e2e/shell.spec.ts | st2-st8 | 10 | LOCAL-60 / LOCAL-60-shell-layout-routing-guard | 25 (and LOCAL-68 PR 24, st1-scope exception) |
| st10 | README.md (PR A), AB-REPORT.md (PR B), `st10-fix-<n>` PRs for bar failures (files of rows st1-st9, never the five root files) | st3-st9 | 11 | LOCAL-61 / LOCAL-61-final-bar-readme-and-report | PR A = 26; fix PR 27 (st10-fix-1); PR B = this file's PR (number assigned at creation) |

Plan sizes: 20 units (u1-u20): u1 plan PR; u2-u3 st1 (scaffold and federation proof); u4 st2; u5/u6 st3 (build, e2e); u7/u8 st4; u9/u10 st5; u11/u12 st6; u13/u14 st7; u15/u16 st8; u17/u18 st9; u19 README; u20 clean-clone bar, fixes, AB-REPORT. Each row: build unit, integrator unit, e2e unit, gate agent per unit. Landing: `ready-order`; longest landing chain st0, st1, st2, st3, st9, st10. Per sub-task `dispatch_budget`: st1 20 (raised to 25, 28, 31, 32 during the run), st2 12, st3-st10 24 or 23 (st10 26) after the coordinator's 20% margin and the owner's lighter-review decision.

Serial/parallel: st0, st1, st2 serial; st3-st8 parallel once st2 merged (disjoint paths), in launch slots A (st3 then st6, lane e2e-a), B (st4 then st7, e2e-b), C (st5 then st8, e2e-c); st9 after st3-st8 merged; st10 last. At run time the owner's 2026-12-03 instruction ("Keep pushing things to work faster and in parallel safely", "No needto throttle keep going") released leads st3-st9 early with provisional bases and per-row e2e lanes a..f; st10 was released at 17:59Z to prepare README, report skeleton and bar dry-check while st9 was open.

### Shared-file owners and rules (item 7, P5)
- Root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `modern.config.ts`, `.nvmrc`: st1 only; a later dependency need is a stop (DEP-NEEDED to the lead; one INSTALL via the desk, merged as its own st1-scope PR).
- `packages/shared/src/remotes.d.ts`: st2 only. Every e2e spec file has exactly one owning row; st10 owns no spec, it runs all.
- Ports 41000-41006 (shell 41000, remotes 41001-41006) used only by st1, st9, st10 and the clean-clone bar, serially; parallel rows use lane blocks (candidates 41020, 41040, 41060; later per-row lanes a..f), `FUNGLR_PORT_BASE`.
- E2E model: each row st3-st8 runs its own Playwright spec against its own standalone host with stubs for modules and routes owned by other rows (`FUNGLR_STUBS=1`, `standalone/stubs/<Module>.tsx`); st9 runs the shell spec against the composed `pnpm serve`; st10 runs every spec against the composed build with real remotes. Real clicks/typing only; no `dispatchEvent`, `element.click()` in page JS, `force: true`, `.only`, skips.
- Gate on every row: lint, typecheck, test, build (profile gates.command, full repo) except st0: lint and build only (the typecheck and test scripts did not exist at the base). Gate and browser e2e runs by the desk (outside the executor sandbox): GATE-RUN and the hash-pinned CMD-RUN scripts e2e-run (later per-lane a..f).
- st10 procedure: (1) PR A README.md only, merged by the desk; (2) the clean-clone bar (test-plan.md B steps 1-9) on the merge sha S of PR A; (3) a failure is fixed in a PR `st10-fix-<n>` (at most 3) and the bar repeats on the new merge sha; (4) PR B AB-REPORT.md alone naming the final commit as the verified final commit; at run time the verified commit became S' (the merge of the fix PR 27) because the bar failed on S, and the report states the branch head differs from S' only by the report file.

### Binding requirements accepted at H1 (dispatch-plan P10)
syn3-1 entry navigates to `/user/<id>` with router `replace` in the same step as setSession, shell redirect on route entry only; syn3-2 `pnpm serve` returns shell HTML for nested paths on direct load and refresh; syn3-3 shell tests loop over every route for direct load and reload; syn3-4 real-Chromium e2e of 20 near-1 MB image posts; syn3-5 clean-clone row greps for eslint-disable, @ts-ignore, @ts-nocheck, @ts-expect-error, .skip/.only/.todo, xit, xdescribe and reviews the diff of .eslintrc.js and tsconfig for weaker rules; syn3-6 the two-remote singleton probe is a script with its own config, removed in st1's last commit; syn3-7 per-MFE standalone hosts with stubs; syn3-8 compose refuses off-list mime and oversize files; syn3-9 BroadcastChannel re-dispatch in this tab only with a per-tab origin id (contract edit by st0); syn3-10 lane blocks k=1..8, FUNGLR_PORT_BASE mapping, st9 in the fixed-port list (contract edit by st0).

### Risks named in the plan (architecture item 10)
Federation does not load a remote in the served production build under Modern.js 2.58.2 (stop-the-line: st1 stops, no MFE row starts); load above 16; 20 posts with 1 MB files exceeding storage; cross-MFE internal imports (Blocking finding); a new dependency needed mid-run (INSTALL via the desk).

### Review and process decisions during the run (from decisions-and-incidents.md)
- st0: review reduced to one doc-reviewer (Rung 1) plus a mechanical diff check; gate lint and build only (09:13Z, coordinator under the owner's delegation).
- st1: full 6-seat review. From 16:05Z (owner via coordinator) st2-st10: lighter 3-seat PR review, max 1 fix round; st2 ran the 3-seat review by hand because the 6-seat pr-review refuses a seat subset.
- Run-local pnpm 9.15.9 installed by the desk (executor tier denies `corepack`) - plan command form override recorded at the head of dispatch-plan.md.
- Federation tool outcome: `@module-federation/modern-js` 2.9.5 broke under Modern.js 2.58.2 (decision gate 12:10Z); the plan's alternative `@module-federation/enhanced` 2.9.5 was installed as a devDependency by the desk (INSTALL ...T120958Z-6). The spike's stop rule was met at 14:13Z (desk e2e-run rc=0: remote loads in a real browser from the served production build; singleton probe passed). Confirmed at S: `package.json` names `@module-federation/enhanced` 2.9.5.


## 12. Final commit
Verified final commit: `e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae` (S', the merge commit of the fix PR 27 on `ab/team-a`; PR A's merge S = `c52ecfc41af219fdc8d30abdfc20cd10968f54fe` was the first candidate and failed the bar at step 7; the bar passed on the fix branch head `eeff3db5746c6c3ccfff3975cd8855d8e751325f` and is confirmed on S' as stated in section 3). The branch head differs from S' only by this report file (`AB-REPORT.md`, PR B).

Verified final commit: e0f7b3c284c2ea8ebc1a3a6f60b30e6dec7b6cae
