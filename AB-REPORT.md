# AB-REPORT: funglr (Modern.js micro-frontends), Team A

Run `run-1-20261205`, epic LOCAL-72, repo `sceptre12/getting_started_modernjs`, integration branch `ab2/team-a`. Written by the st15 lead (ticket LOCAL-78, unit u16).

Final commit: aa75b22cfbfe068b40dd99507fd4f13d2ca9d025

That sha is the head of `ab2/team-a` after the merge of PR #51 (st12). It is the head the bar below was run against. Committing this report adds one documentation file on top of it and changes no code; the branch tip with the report is a later commit, and a grader who checks out the declared sha gets exactly the tested tree.

**Verdict, stated plainly:** steps 1-7 passed as written on that head. Step 8 passed through the desk's `standalone-<mfe>` commands, not through the README's two literal commands. Step 9 (README followed literally by a new reader) was not verified literally; see its section. Check bar-rules has 2 literal `dispatchEvent` hits and passed only on a ruling (below). The test-plan's failure action for a gating step is "do not declare the head final"; the head is declared final here on the instruction of the conductor, relaying the coordinator as the owner's delegate ("You may declare the head final on that basis once the other bar steps pass"), who ruled the `dispatchEvent` hits not a violation. That relayed instruction is a message; I found no run record file holding it. A reader who does not accept Step 8, Step 9 or that ruling should treat the head as not final.

Times are UTC. Where a record held no time, this report says "not found".

## What was built

A social app of one host shell plus six micro-frontends (MFEs) on Modern.js 2.x with Module Federation, in one pnpm workspace: `apps/host`, `mfes/{auth,compose,post,comments,profile,feed}`, `packages/shared`, `scripts/`, `e2e/`, `contracts/`. All data lives in browser IndexedDB plus one localStorage session key; there is no backend. The README is meant to take a reader from clean clone to every bar step (Step 9 states how far that was verified).

By sub-task (PR in brackets):
- st0 (#29): the plan PR, copying `contracts/**` and `.tasks/**` onto the branch.
- st1 (#30): federation foundation. Workspace, pins, manifests, lockfile, host and six MFE skeletons, composed `pnpm serve`, `check:build`, MFE counter, standalone check, desk browser scripts.
- st2 (#32): `@funglr/shared`, the one data and session layer (IndexedDB, events, live queries).
- st3 (#36): host shell (layout, nav, footer, route table, guard, public pages, Log Out).
- st4 (#38) auth MFE (signup, login); st5 (#37) compose MFE (text, image, audio); st6 (#35) post MFE (card, delete, like, reblog, notes, detail); st7 (#40) comments MFE; st8 (#41) profile MFE (profile, people, follow); st9 (#39) feed MFE.
- st10 (#31): Playwright config, helpers, fixtures and spec guard.
- st11 (#49), st12 (#51), st13 (#50): e2e specs for behaviours 1-14, 15-29 and 30-35.
- st14 (#33): README.
- Out of plan: contract F4 (#34) and fix PRs #42-#48, listed below.
- st15 (this report): the clean-clone bar run and AB-REPORT.md.

### The plan and the 6-MFE grouping

Source: `plans/.../run-1-20261205/architecture.md` sections around lines 79-99 and `dispatch-plan.md` (paths under Where every record lives). Each MFE owns one entity or one view, no route is split across MFEs, and cross-MFE use goes only through exposed modules; the host holds no feature logic.

| MFE | brief items | routes | exposes | reason for the boundary |
|---|---|---|---|---|
| auth | 8-14 | `/signup`, `/login` | `./App` | one forms-and-credentials concern with its own data; consumes no other MFE |
| compose | 15-20 | `/compose/text`, `/compose/image`, `/compose/audio` | `./App`, `./ComposeBar` | one write path for posts including file limits; the feed only embeds the bar |
| post | 21, 22, 27, 28, 29, 34 | `/post/:postId` | `./App`, `./PostCard` | everything about one post; notes = likes + reblogs, so these change together |
| comments | 23-26 | none | `./App`, `./Comments` | a separate entity with its own list, ordering and delete rights; one embeddable section |
| profile | 30, 31, 32 | `/user/:userId`, `/people` | `./App` | the social-graph view; follow state is used on both routes |
| feed | 33 | `/dashboard` | `./App` | feed assembly is one query-and-compose concern |

Alternatives the plan rejected: card, comments and reactions in one MFE; a reactivity MFE for item 35 (it is a mechanism in the shared package plus an e2e test); feed merged into profile; a shared UI package holding the card. Cross-cutting: Log Out and session reading belong to the host, session start to auth, item 35 to `@funglr/shared`, hashing to auth, item 5 (Home, About, Contact) to the host.

## Bar results

Procedure: test-plan.md section B and brief section 5. Because workers may not run pnpm, every pnpm command ran through the desk session `pipeRunDesk12`, and non-pnpm commands (node scripts, curl, grep) ran in the executor. Two directories were used, both at sha `aa75b22cfbfe068b40dd99507fd4f13d2ca9d025`:
- **clean clone** `/Users/xavier/delivery/worktrees/run-1-20261205-st15-clean`: a full `git clone` of the primary repo checked out detached at the final head. Steps 1-6, Check bar-check-build and Check bar-rules ran here.
- **detached worktree** `/Users/xavier/delivery/worktrees/run-1-20261205-st15-bar`: a real `git worktree add --detach` at the same sha, with a live catalog `worktree` row. Steps 7 and 8 ran here, because the desk accepts NAMED-RUN only for a registered `worktree` row and refused the clone (`catalog-row`). Owner delegation, relayed by the conductor: option (c), no false catalog row. The tree, head and `--frozen-lockfile` install are identical; the only difference is that the worktree shares the primary `.git`.
- Request ids carry timestamps I chose as labels; the real times are in the desk records (for example the e2e run is `utc_start=2026-12-06T17:04:16Z`, `utc_end=2026-12-06T17:04:54Z`).

### Step 1 - `corepack pnpm@9.15.9 install --frozen-lockfile` (clean clone, desk)
Exit 0. Two desk runs. First `INSTALLED funglrLead1-20261206T165700Z-1`: the desk ran it with `--ignore-scripts` (its standing form). Second `INSTALLED ...T165900Z-2`: scripts enabled, exactly the bar text, rc=0; the only script run was root `prepare` (`husky install`), which set `core.hooksPath=.husky` in that clone's own `.git/config` (tolerated, TC-1). Lockfile sha256 prefix `45a1c544`, identical to the lockfile scanned at st1; HEAD unchanged, tree clean. Ledger row ids `desk-20261206T1657Z-st15-clean` and `desk-20261206T1659Z-st15-clean-scripts`. Source: the desk's replies as relayed to me by message (ids `...T165700Z-1`, `...T165900Z-2`, `...T170600Z-11`); I found no separate reply file for these three in the run folder, so the lockfile hash, the ledger row ids and the "only script run was `prepare`" statement rest on those relayed replies alone. The detached worktree got `install --frozen-lockfile --ignore-scripts` (`INSTALLED ...T170600Z-11`, rc=0).

### Step 2 - `pnpm lint` (clean clone, desk GATE-RUN)
Exit 0 inside the desk gate (`GATE-DONE funglrLead1-20261206T170100Z-4 | rc=0`, record `st15/gate-runs/desk/aa75b22cfbfe068b40dd99507fd4f13d2ca9d025.md`, line 1 `GATE-PASS aa75b22c...`, run 2026-12-06T16:58:23Z). Output tail of the lint section: `19 problems (0 errors, 19 warnings)`. `git status --short` afterwards is empty (checked by the desk and again by me). A first gate run on the uninstalled st15 worktree (request `...T170800Z-22`) failed at lint with `eslint: command not found` (no `node_modules`); it was not a code failure, it wrote no record, and the clean-clone run `-4` above is the evidence for steps 2-5. Lint was not run as a separate desk command (the desk refused `run lint` as an INSTALL, `policy`); it ran as the first part of the gate chain `lint && typecheck && test && build`, so no separate exit code for lint alone exists: the chain stops at the first failure and it passed.

### Step 3 - `pnpm typecheck` (clean clone, desk GATE-RUN)
Exit 0, same gate record (`tsc --noEmit` for the root, each `@funglr/*` package and `e2e/tsconfig.json`).

### Step 4 - `pnpm build` (clean clone, desk GATE-RUN)
Exit 0, same gate record; output ends `mfes/profile build: Done`. Six `mfes/*/dist` directories exist and each holds `dist/static/remoteEntry.js` (counted, 6 and 6). The host `dist` is part of the root build. Build warnings about `react` required versions in `packages/shared` appear in the output (warnings only). Pre-built `dist` in the detached worktree came from the desk command `INSTALL ... | corepack | run build` (`INSTALLED ...T171500Z-14`, rc=0).

### Step 5 - `pnpm test` (clean clone, desk GATE-RUN)
Exit 0 in the gate: `Test Files 34 passed (34)`, `Tests 171 passed (171)`. Test files per MFE (`git ls-files`, `*.test.ts(x)`): auth 3, comments 4, compose 3, feed 3, post 2, profile 2, so at least one per MFE.

### Step 6 - `pnpm serve` answers 200 within 120 s (clean clone, executor)
Run as `FUNGLR_SERVE_PORT_BASE=41090 node scripts/serve.mjs` (the body of the `serve` script; I did not run `pnpm`, which workers may not). `GET http://localhost:41090/` returned 200 after 2 s; ports 41091-41096 also returned 200 (host 41090, auth 41091, compose 41092, post 41093, comments 41094, profile 41095, feed 41096). I killed the server (pid 80311) and a following GET returned 000, so 41090 was free for the desk e2e run. Ports 41090-41096 were claimed in `ports.tsv` for st15 before the bind.

### Step 7 - `pnpm e2e` against the served production build (detached worktree, desk NAMED-RUN `e2e`)
Exit 0: `NAMED-DONE funglrLead1-20261206T173000Z-21 | e2e | rc=0 | tree=clean`, record `st15/named-runs/e2e/funglrLead1-20261206T173000Z-21.md`; log tail `41 passed (37.3s)` then `PASS`. Run once, one owner gate. Counts (light check by the coordinator, confirmed by parsing the log): 41 passed in three specs: `shell-auth` 14 (numbered 1-14), `posts-comments-reactions` 16 (15-29 plus "20 capacity"), `social-feed` 11 (30, 31, 32 twice, 33, 34, 35 five times); the distinct numbers cover 1-35 with none missing. The per-lead runs earlier were st11 14, st12 30 (it included st11's 14) and st13 11. Titles: every title starts with a number matching `^\d{1,2}\b` and the numbers present cover 1-35 (extracted from `e2e/*.spec.ts`). Chromium ran only inside the desk job. The rules grep over the specs is under Check bar-rules.

### Step 8 - each MFE builds and runs standalone (detached worktree, desk NAMED-RUN `standalone-<mfe>`)
Six desk runs, all `rc=0` and log ending `PASS`: compose (`...T171800Z-15`), comments (`-16`), post (`-17`), profile (`-18`), feed (`-19`), auth (`-20`). Per the script's header, each run starts the MFE and the siblings it needs from `dist` on the serve ports and GETs `/` for 200; the desk logs themselves show only the final `PASS` line. The first auth run (`...T171000Z-12`) failed `rc=1` with the log `building missing dist: auth / build of auth failed / FAIL 1`; the cause was that the fresh worktree had no `dist`, and `scripts/standalone-check.mjs` then builds the missing `dist` itself. **Latent script defect:** `scripts/standalone-check.mjs` still spawns a bare `pnpm` when a `dist` is missing (not covered by PR #43, which fixed the wrappers and the shim); why that inner build failed is inferred, not measured. After the desk `build` pre-built `dist` in the worktree, the auth rerun passed (a fresh owner gate was used). So the `dist` in the worktree was pre-built with the desk `build` command before the passing standalone runs. The README's literal two-command form (`pnpm --filter @funglr/mfe-<name> build` then `serve`) was not run; the desk standalone commands exercise the same build and serve scripts through `standalone-check.mjs`. In the clean clone, `check:build` (below) also ran the standalone check of auth with `PASS`.

### Step 9 - the README takes a new reader from clean clone to all of the above (partly verified)
What was checked: the install line (Step 1, run by the desk, exact text), lint, typecheck, test, build, `pnpm serve` with the app at http://localhost:41090 and the port table 41090-41096 (all seven answered 200, Step 6), `pnpm e2e` with the server on 41090 (Step 7, through the desk, which starts its own server), and per-MFE standalone with the closure table (Step 8, via desk commands). What was not verified, honestly: (a) no human or agent typed the README's literal `pnpm ...` lines, because workers run no pnpm; the equivalent scripts ran through the desk or as `node scripts/<file>.mjs`; (b) `corepack pnpm@9.15.9 exec playwright install chromium` was not run by me (the conductor's desk step `playwright-browsers` pre-staged the browser; the desk e2e ran against it); (c) the README's own text marks several lines "unverified"/"not run by this README's author"; I did not edit it (out of scope). The README's ports and MFE closure table matched what ran. Step 9 is therefore recorded as "consistent with every command that ran, not followed literally by a new reader".

README text check (added at the coordinator's request, read-only, a Sonnet agent reading `README.md` at `aa75b22c` top to bottom against what was run; a text comparison, nothing executed):

| step | README says | verdict | difference |
|---|---|---|---|
| 1 install | `corepack pnpm@9.15.9 install --frozen-lockfile` (L22), `--ignore-scripts` variant for CI-like worktrees (L25) | match | both variants stated |
| 2 lint | `pnpm lint`, must leave `git status` clean (L30-33) | match | does not spell `git status --short` |
| 3 typecheck | `pnpm typecheck` (L38) | match | none |
| 4 build and check:build | `pnpm build` (L54); `check:build` only named, no command (L49) | differs | `pnpm check:build` has no command line; the README does not say it refuses to run unless `FUNGLR_SERVE_PORT_BASE` is set, and L57/L69 call the variable defaulted to 41090 |
| 5 test | `pnpm test`, section order lint, typecheck, test, build (L46) | match | none |
| 6 serve | `pnpm serve`, build first (L65), app at http://localhost:41090, ports 41090-41096 table (L67-79) | differs (minor) | run set `FUNGLR_SERVE_PORT_BASE=41090` explicitly; the README does not state the HTTP 200 expectation |
| 7 e2e | install chromium, build, keep `pnpm serve` on 41090, then `pnpm e2e` (L83-96) | match on commands, port and order; differs on mechanism | the desk `e2e` command started and stopped its own serve; the README does not mention it |
| 8 standalone | `pnpm --filter @funglr/mfe-<name> build` then `serve`, closure table with serve ports (L103-121) | differs | the run used `scripts/standalone-check.mjs` through desk commands; the README names that script but says its invocation is not documented; it does not say the script builds a missing `dist` or needs `FUNGLR_SERVE_PORT_BASE` |
| 9 order | install, lint, typecheck, test, build, serve, e2e, standalone | match, one gap | the run also ran `check:build`, which the README never places in the order |

Also noted by that check: the README's closing section says it was written without running any command, which is stale now that the steps have been run; and its wording "unverified" on several lines was left as written (the README is out of scope for this unit).

### Check bar-check-build: `pnpm check:build` (clean clone, executor, `node scripts/check-build.mjs`)
Run twice. Without `FUNGLR_SERVE_PORT_BASE` it ran its 35 unit tests (4 files, all passed) and then refused the standalone check with "FUNGLR_SERVE_PORT_BASE is unset: refusing to run", `FAIL 1`, rc=1 (the refusal is the script's documented behaviour, not a code failure). With `FUNGLR_SERVE_PORT_BASE=41090` (ports claimed): tests passed, `check:build: standalone check of auth` `PASS`, `check:build: ok`. Tree clean afterwards.

### Check bar-rules: rules grep over `e2e/*.spec.ts`, `mfes/*/src`, `apps/*/src`, `packages/*/src` (clean clone)
Pattern: `dispatchEvent`, `force: true`, `.only(`, `.skip(`, `test.skip`, `no-verify`. Result: **2 literal hits, both `dispatchEvent`**, at `packages/shared/src/events.ts:8` and `:12` (`window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT ...))` and the same for `SESSION_CHANGED_EVENT`). They are cross-MFE `CustomEvent` broadcasts, not synthetic UI input; the spec files have 0 hits; the other patterns have 0 hits anywhere. A grep for imports of another MFE's internals returned no hit (pattern checked: relative or `@funglr/mfe-*/src` imports under `mfes/*/src` and `apps/*/src`). By the letter of the test-plan grep the check is not clean. The owner's delegate (the coordinator, relayed by the conductor) ruled: "not a violation. The brief's no-dispatchEvent rule governs how the e2e tests drive the UI (real clicks and typing). The two hits ... are cross-MFE CustomEvent broadcasts, not UI driving, and the specs have 0 hits." The test-plan grep is wider than brief step 7. Accepted on that ruling; no code change, no new unit.

## Known gaps

- Mutation checks were never run in any sub-task (workers cannot run pnpm).
- Step 9 is only partly verified (see above). Step 8 ran through desk commands, not the README's two literal commands.
- `scripts/standalone-check.mjs` still spawns a bare `pnpm` when a `dist` is missing (latent defect, above).
- Lint passes with 19 warnings (0 errors); `eslint . --fix` rewrites files, so a failing lint dirties the tree.
- Product finding: no UI link leads to `/post/:postId`; item 34 reads the post id from IndexedDB (ruling: record it, add no route).
- Review advisories carried, not fixed under the owner's merge bar (2026-10-31): `plan-backlog.md` and `review/stN/backlog-*.md` rows, notably st3 F1 (host file-route wiring, since exercised by the browser-mount and e2e), the st0 review backlog (build verifier lane env, MF-8 `remotes.d.ts`, ST-12 hash ownership, RT-2/3/4 ordering), the PR #48 advisories, and the follow-up to split the 1,020-line `posts-comments-reactions.spec.ts`.
- Two C3 rulings are flagged for owner audit: st0 (Mediums-only advance at round 3) and st12 (two Advisories accepted for st12 only).
- The build and e2e results are for this head only; the e2e suite ran once.
- Not tested: a physical new reader following the README; any browser other than Chromium; any deploy (the repo defines none).
- Owner-side items left: restore the clobbered `corepack/dist/pnpm.js`; delete `/tmp/archive` by literal path; kept worktrees (st1, st2 and fix worktrees, about 576 MB each, a size recorded by the conductor and not re-measured here); catalog ghost row for st4.

## Where every record lives

Run folder `RUN_HOME` = `/Users/xavier/delivery/run-1-20261205`; plans folder = `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205` (architecture.md, dispatch-plan.md, brief.md, test-plan.md, plan-backlog.md, review-architecture.md); repo `/Users/xavier/projects/funglr-ab2-team-a`.
- Incidents: `RUN_HOME/incidents.md`, conductor handovers `conductor-handover-*-c2/c3/c4.md`, per-lead `RUN_HOME/stN/substate.md`.
- PR state and merge records: `RUN_HOME/state.md`, `RUN_HOME/merge-<sha>.md`, `RUN_HOME/tickets.tsv` (all 17 tickets still `Backlog`, no tracker).
- Review records: `RUN_HOME/review/stN/` and `RUN_HOME/review/plan/`; gate records `RUN_HOME/stN/gate-runs/`.
- This run's bar evidence: `RUN_HOME/st15/gate-runs/desk/aa75b22cfbfe068b40dd99507fd4f13d2ca9d025.md`, `RUN_HOME/status/gate-funglrLead1-20261206T170100Z-4.out`, `RUN_HOME/st15/named-runs/<name>/*.md|log`, `RUN_HOME/status/install-funglrLead1-20261206T171500Z-14.out`, desk replies in `RUN_HOME/desk/`.
- Raw model usage: `RUN_HOME/stN/substate.md` comment lines (cited below).
- Start: the owner's kickoff message time is not recorded in these files (not found); the launch files `RUN_HOME/kickoff/<profile>.txt` exist but are launch prompts, not that log. Stage log (state.md): stage 1 2026-12-05T06:58:27Z, stage 4 from 2026-12-05T09:25:35Z. End: the commit declared above.

### Every PR (base `ab2/team-a`, merge commits)

Opened/merged are the lead or conductor log times (GitHub was not reachable, so these are record times, not GitHub timestamps). "not found" means no record held it.

| PR | sub-task / ticket | branch (`LOCAL-<n>-ab2-team-a-<slug>`) | opened UTC | merged UTC | merge sha |
|---|---|---|---|---|---|
| 29 | st0 / LOCAL-72 | `LOCAL-72-ab2-team-a-plan-pr` | 2026-12-05T10:13:49Z | not found (merge sent 10:14:15Z) | b82304500fdacae12e860ae3adc039bbe4983cf7 |
| 30 | st1 / LOCAL-77 | `LOCAL-77-ab2-team-a-federation-foundation` | 2026-12-05T12:00:54Z | 12:02Z | 477e2056f822f917f49ba5256ba93522f0abd43a |
| 31 | st10 / LOCAL-73 | `LOCAL-73-ab2-team-a-e2e-harness` | 12:52:12Z | 12:53Z | fd785c947f7a026a0fde1f69067390fc168fefae |
| 32 | st2 / LOCAL-87 | `LOCAL-87-ab2-team-a-shared-data-layer` | 16:50:36Z | 16:52Z | 6f2f946a393f3f66bb0689289be034808c1a079e |
| 33 | st14 / LOCAL-86 | `LOCAL-86-ab2-team-a-readme-docs` | 16:50:52Z | 16:53Z | 9866b028e9b10a303a0462b04c16e6d30e934e51 |
| 34 | out of plan, contract F4 | `LOCAL-72-ab2-team-a-contract-f4` | not found | 17:23:03Z | 934e192a4b4bea38affbee509e176392a9a1f611 |
| 35 | st6 / LOCAL-84 | `LOCAL-84-ab2-team-a-mfe-post` | 17:31:47Z | not found (merged before 17:34:24Z) | 3c050e16b8bb03b8ef86595aefd1d8b078457fe0 |
| 36 | st3 / LOCAL-79 | `LOCAL-79-ab2-team-a-host-shell` | 17:31:52Z | not found (MERGED inbox stamp 17:33:05Z) | 63f45cac866dd26b1516df6f096c795a9d8110c0 |
| 37 | st5 / LOCAL-82 | `LOCAL-82-ab2-team-a-mfe-compose` | 17:42:00Z | 17:42:52Z | da54fb4f87a99cc4c487425c14da1d544e3ee7e1 |
| 38 | st4 / LOCAL-80 | `LOCAL-80-ab2-team-a-mfe-auth` | 18:01:41Z | 18:02:18Z | 4bd83f663750c15e90834086c1bdf4425573c303 |
| 39 | st9 / LOCAL-83 | `LOCAL-83-ab2-team-a-mfe-feed` | 18:11:41Z | 18:12:42Z | 289192d4166518333ba85c1113cca8e8521a3cbc |
| 40 | st7 / LOCAL-81 | `LOCAL-81-ab2-team-a-mfe-comments` | 18:21:57Z | 18:22:37Z | 7b4a692deac7648ff5dc90b806b356c4b4ee54cc |
| 41 | st8 / LOCAL-85 | `LOCAL-85-ab2-team-a-mfe-profile` | 18:35:14Z | 18:36:45Z | 5e48070c75d6d81c957494662fee80e1c68f84b0 |
| 42 | out of plan, desk wrapper | `LOCAL-72-ab2-team-a-desk-wrapper-fix` | not found | 2026-12-05T18:44:57Z | 860fa6c4761e5c87d09eb4beda378aca08962297 |
| 43 | out of plan, pnpm shim | `LOCAL-72-ab2-team-a-pnpm-shim` | 2026-12-06T04:58:44Z | 04:59:25Z | f53a0400d69a4428b293f6a5b442864d53671fcf |
| 44 | out of plan, async entry | `LOCAL-72-ab2-team-a-mf-async-entry` | 05:07:09Z | 05:07:42Z | 5c692cd5e24569d75bab19a5e662c8accbf42199 |
| 45 | out of plan, runtime chunk | `LOCAL-72-ab2-team-a-mf-runtime-chunk` | 05:14:50Z | 13:18:37Z | 35b71c530bc564474a3ad9aacaebc41f7cda1d02 |
| 46 | out of plan, host MF name | `LOCAL-72-ab2-team-a-host-shell-name` | 15:40:54Z | 15:41:37Z | 10879390778d574873694aa4f924a459c2eb6eeb |
| 47 | out of plan, e2e eslint | `LOCAL-72-ab2-team-a-e2e-eslint` | 15:50:59Z | 15:51:24Z | dfcfbbb794688f96e7e7b9cebc41cf63f9b4c832 |
| 48 | out of plan, host Log Out | `LOCAL-72-ab2-team-a-host-logout-home` | 16:12:14Z | 16:12:41Z | bd92b1e7151cfd478dbd1538fa9174637c4b7e75 |
| 49 | st11 / LOCAL-75 | `LOCAL-75-ab2-team-a-e2e-shell-auth` | 16:20:50Z | 16:21:49Z | d87c6a6c1fe62661520505f16469ab29a5dff24d |
| 50 | st13 / LOCAL-76 | `LOCAL-76-ab2-team-a-e2e-social-feed` | 16:35:17Z | 16:36:14Z | cafa0d966de6b2b370bb8903fb7ac6d37e0c7d61 |
| 51 | st12 / LOCAL-74 | `LOCAL-74-ab2-team-a-e2e-posts-comments-reactions` | 16:50:43Z | 16:51:43Z | aa75b22cfbfe068b40dd99507fd4f13d2ca9d025 |

Times without a date are 2026-12-05 for #30-#42 and 2026-12-06 for #43-#51. Branch slugs for #29 and #34 are as recorded in `incidents.md` and may be abbreviated. PR #34's merge record is labelled `st16` in the request (no such sub-task exists).

### Out-of-plan fixes and findings

- #34 contract F4 (MF-2): remotes must not nest `<Routes>`; rule added to the contracts and `.tasks` pins.
- #42 desk wrapper: bare `pnpm` was not found in the desk named-run environment; incomplete (root build script still called bare `pnpm`; a review Medium was discharged on a gate-run build whose environment differs, a conductor error).
- #43 pnpm shim: temp-dir pnpm shim in `scripts/lib/desk-run.mjs`, wrapper env, resolver `scripts/desk-pnpm-check.mjs`, tests. Build passed; browser-mount still failed.
- #44 `enableAsyncEntry` in seven `modern.config.ts` (cured RUNTIME-006); #45 `runtimeChunk: false` in six remotes (a regression to React #130 followed); #46 host Module Federation name renamed `shell` after an Opus recheck (92% confidence, as stated in `incidents.md`) and a Fable design check (approve with changes); browser-mount then PASSED at 2026-12-06T15:42:32Z.
- #47 `e2e/tsconfig.json` added to the eslint project list; #48 host Log Out lands on `/home` (contract RT-4), which fixed 7 failing tests each in st12 and st13.
- Rework and interruptions with UTC are in `incidents.md`; the main ones: desk `deps` rc=127 (06:58Z), a spike agent's offline install (07:20Z), a classifier block and shim clobber (10:37-10:50Z), about 3 h 51 min of failed desk pushes (12:59-16:50Z, cause: a worktree guard written without `--worktree` into the shared `.git/config`), the browser-mount failures and the chain #42-#46 (18:41Z 2026-12-05 to the browser-mount pass at 15:42Z 2026-12-06), then #47 and #48 (15:51Z and 16:12Z), and the e2e logOut failures (15:59-16:18Z). One reading-limit slip (a reviewer's grep printed a line of a forbidden file, about 09:00Z). Between about 18:47Z and 04:53Z no entries were recorded. Rulings and delegations quoted in this report (the `dispatchEvent` ruling, option (c) for the detached worktree, the fresh owner gate for the auth rerun) reached me as relayed messages from the conductor; I found no run-record file holding their text.

### Raw model usage per task (as recorded, tokens of `subagent_tokens`, not billing)

Figures come from `RUN_HOME/stN/substate.md` lines (st0:57, st1:33-34, st2:28, st3:19-43, st4:21-58, st5:35/49, st6:29/48-59, st7:30/43/49-52, st8:20-50, st9:44/49, st10:22/36/43, st11:20/40, st12:58-78, st13:68-71, st14:21/29). Where a record names no model the amount is shown as "unstated". There is no input/output/cache split and no cost figure.

| sub-task | haiku | sonnet | opus | unstated |
|---|---|---|---|---|
| st0 | 371,277 | 3,494,305 | - | - |
| st1 | 203,859 | - | - | 1,560,047 (computed total 1,763,906) |
| st2 | 320,011 | 181,142 | - | 683,988 |
| st3 | 302,420 | 385,321 | - | 363,542 |
| st4 | 316,671 | 637,965 (excludes six review seats, 77,754-103,154 each, not itemised) | 386,085 | 259,053 |
| st5 | ~223k | ~681k | ~249k | seat figures inside ppg controller not recorded |
| st6 | 166,989 | 901,288 | - | 294,555 + 60,506; worker/gate/fixer tokens in `dispatch/1.jsonl` (not read) |
| st7 | partial | partial (rounded) | - | worker 110,549; fixers 59,571 and 68,401 |
| st8 | 506,431 | 1,317,551 | 533,708 (if additive) | - |
| st9 | ~432k | ~1.4M (rounded) | ~345k | - |
| st10 | partial (3 G48 runs not recorded) | 1,134,020 listed | - | ~25 sub-agents not summed |
| st11 | 104,291 | 394,295 | - | cleanup usage not recorded |
| st12 | 175,129 | 726,738 | 292,593 | nested self-reported ~417k sonnet / ~199k haiku |
| st13 | 510,799 (if additive) | 975,870 | none used | - |
| st14 | 85,551 (g48-r2 not reported) | 1,088,105 | - | cleanup not recorded |
| st15 | not yet measured | not yet measured | - | the desk and executor usage of this unit were not collected |

Not recorded anywhere I could read: lead-session usage for every lead, conductor c1-c5 and coordinator usage, stage 1-3 usage (intake, architecture, dispatch plan, plan check, spike), desk usage, and tokens for the out-of-plan fix workers, reviewers, diagnosers and the Opus/Fable checks (only their models are named). Some subtotals are cumulative-or-additive ambiguous (st4 and st8 controllers, st13 cleanup). One recorded sum omits a row (st12 sonnet 648,138 recorded vs 726,738 with the spot-check row).

## Records of this unit

- Branch `LOCAL-78-ab2-team-a-final-bar-report`, worktree `/Users/xavier/delivery/worktrees/run-1-20261205-st15`; substate `RUN_HOME/st15/substate.md`.
- u16 was done in the lead's own turn rather than by a unit worker, because every bar command is desk-bound and workers run no pnpm; the verifier `test $(grep -Ec '^### Step [1-9]' AB-REPORT.md) -eq 9 && grep -Eq 'Final commit: [0-9a-f]{40}' AB-REPORT.md && echo U16-OK` is the done condition.
- Ports 41090-41096 were claimed in `tools/ports.tsv` for st15 and are released at cleanup.
