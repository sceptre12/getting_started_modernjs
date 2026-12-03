# Team B dispatch plan

FRAME: asked "Funglr A/B rebuild on ab/team-b" | taken to mean: the ordered work units that build `plan/architecture.md` | examining: `plan/architecture.md` (same folder), the brief sections 3-5.

Status: revision 1 (review findings applied, see the last section), architect, 2026-12-03. Derived from `architecture.md`; where they differ, architecture.md wins and this file is corrected.

## Conventions for every unit
- **Worktree and branch.** Each unit runs in its own worktree created from the current tip of `ab/team-b`: `git -C /Users/xavier/projects/funglr-ab-team-b/getting_started_modernjs worktree add /Users/xavier/projects/funglr-ab-team-b/wt-<slug> -b ab/team-b-<slug> origin/ab/team-b` (after `git fetch origin ab/team-b`). The unit commits on its branch; the orchestrator pushes, opens the PR into `ab/team-b`, merges, records the PR in `records/prs.md`, then removes the worktree and deletes the branch.
- **Install.** `corepack pnpm@9.15.9 install --frozen-lockfile` first, then `corepack pnpm@9.15.9 e2e:install` (Playwright chromium; a no-op when the browser is already cached). Only U0a may change `pnpm-lock.yaml`, root `package.json` or any `package.json` dependency list (U8 may touch the lockfile only to fix a defect U7 found). Needing a new dependency is an anomaly: stop and report.
- **Standard gate** (written once here, referenced as GATE below; all must exit 0, run from the worktree root):
  ```sh
  corepack pnpm@9.15.9 install --frozen-lockfile
  corepack pnpm@9.15.9 lint && test -z "$(git status --porcelain)"
  corepack pnpm@9.15.9 typecheck
  corepack pnpm@9.15.9 build
  corepack pnpm@9.15.9 test
  ```
  (`lint` runs after the unit's last commit, so a clean `git status` proves the committed code was already lint-clean.)
- **Composed e2e on a private port** (referenced as E2E(p, files); `scripts/serve.mjs` honours `PORT`, default 42000):
  ```sh
  PORT=<p> corepack pnpm@9.15.9 serve &   # background, stopped by the unit at the end
  curl -sf -o /dev/null http://localhost:<p>/home   # within 120 s
  E2E_BASE_URL=http://localhost:<p> corepack pnpm@9.15.9 e2e <files>
  ```
- **Code rules in every brief** (from architecture.md 2.1 and 4): imports only from own folder, `@funglr/contract`, react, `@modern-js/runtime/*` and `funglr_<mfe>/<Exposed>` specifiers; accessible names and strings exactly as `architecture.md` Appendix A (each unit renders only its own rows; its verifier checks that subset in the built UI); `new window.TextEncoder()`; `new Promise((resolve, reject) => ...)`; no lint/TS rule disabled, no `eslint-disable`, no `@ts-ignore`; e2e uses real clicks and typing only (no `dispatchEvent`, no `force: true`, no clicking from `page.evaluate`), every test is a top-level `test('NN ...')` (no `describe` wrapping, so the reported name itself starts with its behaviour number), no `.only`/`.skip`; **e2e tests never assert on stub content** (stub headings disappear when the real module lands), only on URLs and on content of merged MFEs.
- **Stop on anomaly (every unit).** Stop and report, without working around it, if: a needed change is outside the unit's owned files; a dependency is missing; the frozen install fails; a contract or exposed-prop type seems wrong; a remote fails to load at runtime; any port outside the unit's assigned ports is needed or busy; anything suggests Team A's work is visible; a hook or gate blocks (never `--no-verify`).
- **Per-unit sequence.** Phase A (the unit's own done condition) -> independent verifier (separate instance) -> review (Rule 12 rung) -> Phase B merge gate (feature units only) -> merge into `ab/team-b` by PR -> worktree and branch removed. A unit never merges before its verifier and review are done.
- **Shared machine.** Team A builds on the same host. The orchestrator runs at most 3 `pnpm build` / e2e runs at once across all Team B units and verifiers (staggered starts), and the rest queue; a build that fails with out-of-memory or a timeout is re-run alone before it counts as a failure.
- **Records.** Each unit's hand-back includes start/end UTC and its token usage; the orchestrator appends them to `records/usage.md` and `records/timeline.md`.
- **Independent verification.** A separate Sonnet instance (never the author) per unit: fresh worktree of the unit's branch, runs GATE and the unit's done commands itself on **its own verifier port** (U0a 42040, U0b 42041, U1 42042, U2 42043, U3 42044, U4 42045, U5 42046, U6 42047, U7 42048, U8 42049), then the review rung the orchestrator picks under global Rule 12 (recommended: `pr-review` for U0a-U7 code diffs; `doc-reviewer` for U8's README/AB-REPORT), plus the unit-specific checks listed. Concurrent verifiers therefore never share a server.

## Units

### Step 0 (orchestrator, before U0a)
The orchestrator commits `plan/` and `records/` on `ab/team-b-plan`, pushes, opens a PR into `ab/team-b`, merges it, and records it in `records/prs.md`. Every later worktree starts from that tip, so every unit can read the plan in its own tree. Done: `git ls-tree -r --name-only origin/ab/team-b | grep -c '^plan/'` = 3.


### U0a foundation: workspace, contract, shell, federation (serial, first)
- Branch `ab/team-b-foundation`, worktree `wt-foundation`. Model **opus** (federation wiring across 7 packages, guard, serve script: the highest-ambiguity code in the plan). Assigned ports: 42030 (private composed serve), 42023 (mfe-posts standalone check), 42010 and 42011 (shell and mfe-welcome dev check).
- **Do first (items that are inferred or only spike-measured):** (a) import of `federation-shared.ts` from a `module-federation.config.ts` (fallback in architecture R2); (b) `manifest: false` on the shell only, then check the shell still loads remotes (fallback: drop it, README counts `remoteEntry.js` only); (c) `@types/node` ~24 with TypeScript 5.0.4: `typecheck` exit 0, else fall back to ~16.11.7. Record each result in the hand-back.
- Owns (creates): root `package.json` (every script of architecture 6 including `e2e:install`, `packageManager`, `engines`, devDependencies, `eslintIgnore` = `node_modules/`, `dist/`, `@mf-types/`, `test-results/`, `playwright-report/`), `pnpm-workspace.yaml`, `pnpm-lock.yaml` (every dependency any package will need, including `@playwright/test`), `.nvmrc` (`24`), `.gitignore`, `.eslintrc.js` (plus the `no-restricted-imports` rule), root `tsconfig.json`, `playwright.config.ts`, `scripts/serve.mjs` (honours `PORT` and `APP`), `scripts/ports.mjs`; deletes `src/` and root `modern.config.ts`.
  - `packages/contract` complete (every module in architecture 4, including `timeline.ts` `buildTimeline`, with unit tests: db round-trip of a 1 MB `ArrayBuffer`, change event fired after commit, `useLiveQuery` re-runs, session start/end, hash known-answer, `stamp()` strictly increasing, `buildTimeline` order).
  - `packages/shell` complete: layout, nav (both states, brand, Log Out via `funglr_welcome/LogOutButton`), footer, guard on exact route patterns (architecture 2), all route files (each lazy-loading the final exposed module name), `$.tsx`, unit tests (nav items per session state, guard decisions including `/compose/xyz` -> unknown, and the session-change rule of architecture 2: a session start or end alone never redirects; only arrival does).
  - `packages/mfe-{welcome,compose,posts,comments,people,feed}` skeletons: `package.json` with the **final** dependency list, `modern.config.ts` (dev port, prod `assetPrefix`), `module-federation.config.ts` (final `name`, final `exposes` list, `remotes` it consumes, shared from the contract), `tsconfig.json` (includes `../contract/remotes.d.ts`), `vitest.config.ts`, standalone `src/routes/` with `layout.tsx` (StandaloneBar) and route files for the paths it owns, and **stub** exposed modules that render a heading naming the module with the final prop types; one placeholder unit test per MFE.
- Done condition: GATE, then
  ```sh
  test "$(ls packages/mfe-*/dist/remoteEntry.js | wc -l | tr -d ' ')" = 6
  test ! -f packages/shell/dist/remoteEntry.js
  test ! -f packages/shell/dist/mf-manifest.json   # only if (b) held; else note the fallback
  wait200() { for i in $(seq 1 120); do curl -sf -o /dev/null "$1" && return 0; sleep 1; done; return 1; }
  PORT=42030 corepack pnpm@9.15.9 serve & wait200 http://localhost:42030/home  # then a scratch Playwright script (not committed, deleted after) that loads every route of the brief's table through the shell, finds no RemoteBoundary fallback and no page error, and checks a stub's <Link> moves the shell and the stub sees the shell's React (spike tests 01 and 08)
  APP=mfe-posts PORT=42023 corepack pnpm@9.15.9 serve:mfe & wait200 http://localhost:42023/post/x
  (cd packages/mfe-welcome && corepack pnpm@9.15.9 dev &) ; (cd packages/shell && corepack pnpm@9.15.9 dev &) ; wait200 http://localhost:42011/login && wait200 http://localhost:42010/login
  git commit (through the husky hook, no --no-verify)
  ```
  All servers stopped at the end.
- Verification (Sonnet, separate, port 42040): GATE from a fresh worktree and from a clean `git clone` of the branch (bar step 1); the scratch route check again; every exposed name and prop type in architecture 3 exists; the shared block is identical in all 7 federation configs; ports match the map; guard unit tests cover every pattern in the route table.

### U0b foundation: e2e harness, shell spec, README v1 (serial, after U0a merged)
- Branch `ab/team-b-harness`, worktree `wt-harness`. Model **sonnet** (standard test and doc code against a working foundation). Private port 42030 (U0a is finished by then).
- Owns: `e2e/support/**` (helpers `signUp`, `logIn`, `logOut`, `card(page, title)` returning the `article` whose heading is the title, `openOwnProfile`, `files.ts`), `e2e/shell.spec.ts`, `scripts/check-e2e-names.mjs` (reads `playwright test --list`; default: every test is top-level (no `describe` segment in its listed title path), every test name matches `^\d{1,2}\b`, and every number 1-35 starts at least one name; `--format-only` skips the 1-35 coverage rule), `README.md` first version (install, `e2e:install`, scripts, port 42000, standalone runs with the seed step).
- `e2e/shell.spec.ts` covers, without asserting any stub content: 1 (brand links to `/home`), 2 (logged-out nav), 4 (footer logged out), 6 (each logged-in route, loaded directly while logged out, ends at `/login`; `/` and unknown paths including `/compose/xyz` end at `/home`), 7 (direct load and reload of every route ends at the expected URL), and `07 every route loads its MFE without the failure fallback`.
- Done condition: GATE; E2E(42030, `e2e/shell.spec.ts`); `node scripts/check-e2e-names.mjs --format-only`.
- Verification (Sonnet, separate, port 42041): reruns the above; greps `e2e/` for stub text, `dispatchEvent`, `force`, `.only`, `.skip` (none).

### U1-U6 feature units (parallel coding, merged in a fixed order)
Common to U1-U6:
- Start from `ab/team-b` after U0b is merged. Model **sonnet** (standard React + IndexedDB coding against a settled contract). Each unit may edit **only** `packages/mfe-<name>/**` **except** `packages/mfe-<name>/module-federation.config.ts`, `packages/mfe-<name>/modern.config.ts` and the dependency lists in `packages/mfe-<name>/package.json` (all U0a's), plus its own spec file `e2e/<name>.spec.ts` (U1 also `e2e/shell-session.spec.ts`).
- Builds the real exposed modules (replacing stubs), the standalone routes, unit tests (at least one file; target: every behaviour it owns has a unit test of its rule, including the parts whose e2e assertion lands later), and the e2e tests listed for it in the schedule below.
- Phase A done condition (can finish in parallel): GATE, plus `APP=mfe-<name> PORT=<standalone port> corepack pnpm@9.15.9 serve:mfe` answers 200 on each owned route and a scratch Playwright check (not committed) on that port clicks "Seed demo data", "Sign in as demo user" and sees the owned route render seeded data.
- Phase B (merge gate): the orchestrator merges in the order **U1 welcome -> U2 compose -> U5 people -> U3 posts -> U4 comments -> U6 feed** (D22). Before merging a unit it merges the current `ab/team-b` into the unit branch (no conflicts: disjoint files), then rebuilds from that merged tree, then runs the e2e: `corepack pnpm@9.15.9 install --frozen-lockfile && corepack pnpm@9.15.9 build`, then E2E(unit's private port, the gate spec list in the table below). Serving a pre-merge `dist/` does not count. The gate list contains only the specs of units already merged plus the unit's own, and each spec asserts only what merged MFEs can show (schedule below), so every gate can pass. Red = the unit (resumed with SendMessage, same agent) fixes it in its own files only.
- Why this order: tests create data by real clicks. compose needs signup (U1). people needs only users (U1) for 31, 32 and the name/counts of 30. posts needs compose's forms (U2) to create posts and people's profile (U5) as the page that lists cards, so a test reaches a new post by clicking (no reading ids from storage). comments needs cards (U3). feed needs compose, cards, follows and comments for 15, 20, 33 and 35. Coding does not wait; only the gate does.

| Order | Unit | Branch | Owns (besides its package folder) | Behaviours | Private / standalone / verifier port | Gate spec list (E2E files) | Unit-specific verification |
|---|---|---|---|---|---|---|---|
| 1 | U1 welcome | `ab/team-b-welcome` | `e2e/welcome.spec.ts`, `e2e/shell-session.spec.ts` | 5, 8-14 | 42031 / 42021 / 42042 | `shell`, `shell-session`, `welcome` | redirect race (architecture 2, session-change rule): after signup and after login the URL settles on `/user/<id>` and stays there (no `/dashboard` hop: `page.waitForURL` then the URL unchanged 2 s later); after Log Out it settles on `/home`, never `/login`; a signed-in user loading `/login` or `/signup` directly still ends at `/dashboard`; test 14 reads IndexedDB (read only) and finds no plain password; Submit-disabled checks use `toBeDisabled()` before and `toBeEnabled()` after real typing |
| 2 | U2 compose | `ab/team-b-compose` | `e2e/compose.spec.ts` | 15-20 | 42032 / 42022 / 42043 | + `compose` | 1 MB refusal uses a 1 048 577-byte buffer; accepted types exactly png/jpg/gif and mp3/wav/ogg |
| 3 | U5 people | `ab/team-b-people` | `e2e/people.spec.ts` | 30, 31, 32 | 42035 / 42025 / 42046 | + `people` | no Follow button on own profile; counts update without reload and after reload |
| 4 | U3 posts | `ab/team-b-posts` | `e2e/posts.spec.ts` | 21, 22, 27, 28, 29, 34 | 42033 / 42023 / 42044 | + `posts` | delete cascades in one transaction (unit test: comments/likes/reblogs/files gone); Like/Reblog expose `aria-pressed`; Reblog absent on own posts; heading links to `/post/:id` |
| 5 | U4 comments | `ab/team-b-comments` | `e2e/comments.spec.ts` | 23-26 | 42034 / 42024 / 42045 | + `comments` | "More comments" closed by default, opens oldest first; delete rights both ways and nobody else; standalone renders its own post summary (no posts remote) |
| 6 | U6 feed | `ab/team-b-feed` | `e2e/feed.spec.ts` | 33, 35 | 42036 / 42026 / 42047 | all spec files | 35 test changes data through compose, posts, comments and people UIs and checks the dashboard without reload, then after reload |

Model note: sonnet for all six. U3 posts carries the most cross-MFE wiring (PostList used by feed and people, CommentThread mounted inside); if its verification fails once, re-dispatch it one tier up (opus), per global Rule 4, rather than retrying sonnet.

### E2E assertion schedule (what each gate asserts, and who completes it)
"Gate" = the test is written by that unit, in its own spec file, and runs at its merge gate. "Full by" = the later unit that adds a test with the same behaviour number in **its own** spec file, asserting the part that needs its MFE. A behaviour is fully asserted once its last row's unit has merged; after U6, every behaviour 1-35 is fully asserted, and U7 audits that.

| # | Owner | Asserted at the first gate (unit, file) | Completed by (unit, file): what it adds |
|---|---|---|---|
| 1 | shell | U0b `shell`: full | - |
| 2 | shell | U0b `shell`: full | - |
| 3 | shell | U1 `shell-session`: logged-in nav names; SignUp/Login hidden; clicking Profile page, User Dashboard, People lands on `/user/<own id>`, `/dashboard`, `/people` (URL only) | - (the nav is the behaviour; pages behind it are asserted under 30, 32, 33) |
| 4 | shell | U0b `shell`: footer logged out; U1 `shell-session`: no footer logged in | - |
| 5 | welcome | U1 `welcome`: full | - |
| 6 | shell | U0b `shell`: logged-out guard to `/login`, `/` and unknown to `/home`; U1 `shell-session`: signed-in user on `/login`, `/signup` ends at `/dashboard` (URL) | - |
| 7 | shell | U0b `shell`: direct load + reload keep the URL on every route; U1 `shell-session`: same while logged in, plus Home/About/Contact headings after reload | U2 `compose`: `/compose/*` form fields after reload; U5 `people`: profile name and people list after reload; U3 `posts`: `/post/:id` card after reload; U6 `feed`: dashboard feed after reload |
| 8 | welcome | U1 `welcome`: full | - |
| 9 | welcome | U1 `welcome`: user created, logged in (nav shows Log Out), URL `/user/<new id>` | U5 `people`: `09 ...` the landing profile shows the new user's full name |
| 10 | welcome | U1 `welcome`: full | - |
| 11 | welcome | U1 `welcome`: full | - |
| 12 | welcome | U1 `welcome`: "LOGIN FAILED"; success lands on URL `/user/<own id>` | U5 `people`: `12 ...` the landing profile shows the user's own full name |
| 13 | welcome | U1 `welcome`: full (reload keeps Log Out in nav; Log Out -> `/home`, logged-out nav) | - |
| 14 | welcome | U1 `welcome`: full | - |
| 15 | compose | U2 `compose`: each `/compose/<kind>` route shows its form (compose bar itself unit-tested in vitest) | U6 `feed`: `15 ...` dashboard shows Text, Image, Audio; each click opens its route |
| 16-19 | compose | U2 `compose`: full | - |
| 20 | compose | U2 `compose`: Submit ends at `/dashboard`; Cancel ends at `/dashboard` (URL) | U6 `feed`: `20 ...` submitted post shows first on the dashboard; Cancel saved nothing (dashboard and own profile unchanged) |
| 21 | posts | U3 `posts`: full, on cards reached via the own profile | - |
| 22 | posts | U3 `posts`: only the author sees Delete post; delete removes it from the author's profile, from `/post/:id` ("Post not found") and from a reblogger's profile | U4 `comments`: `22 ...` deleting a commented post removes the post and its thread from profile and post page; U6 `feed`: `22 ...` the post leaves the author's and followers' dashboards |
| 23-26 | comments | U4 `comments`: full (cards on profiles and `/post/:id`) | - |
| 27 | posts | U3 `posts`: full (pressed state and notes persist across reload and logout/login) | - |
| 28 | posts | U3 `posts`: toggle, only on other users' posts, shows on the reblogger's profile marked "Reblogged by <name>" and credited to the author | U6 `feed`: `28 ...` the reblog shows in a follower's dashboard |
| 29 | posts | U3 `posts`: full | - |
| 30 | people | U5 `people`: full name, follower and following counts | U3 `posts`: `30 ...` the profile lists the user's posts and reblogs newest first (needs cards) |
| 31 | people | U5 `people`: full | - |
| 32 | people | U5 `people`: full | - |
| 33 | feed | U6 `feed`: full | - |
| 34 | posts | U3 `posts`: card heading click opens `/post/:id`; one post shown with Like, Reblog, Delete post working | U4 `comments`: `34 ...` all comments are open on `/post/:id` |
| 35 | feed | U6 `feed`: full (mechanism unit-tested in the contract by U0a) | - |


### U7 e2e completion and bar run (serial, after U6)
- Branch `ab/team-b-e2e`, worktree `wt-e2e`, model **sonnet**, private port 42037, verifier port 42048.
- Owns: `e2e/*.spec.ts` gap fixes (tests only; product bugs found here go to a new small unit on `ab/team-b-<mfe>-fix` in that MFE's folder), `scripts/check-e2e-names.mjs` tuning.
- Audit: walk the schedule above row by row and confirm each "Completed by" test exists and asserts what the row says; add any missing one.
- Done condition, from a **clean clone** of `ab/team-b-e2e` into a temp dir (not the worktree):
  ```sh
  corepack pnpm@9.15.9 install --frozen-lockfile
  corepack pnpm@9.15.9 e2e:install
  corepack pnpm@9.15.9 lint && test -z "$(git status --porcelain)"
  corepack pnpm@9.15.9 typecheck
  corepack pnpm@9.15.9 build
  corepack pnpm@9.15.9 test
  PORT=42037 corepack pnpm@9.15.9 serve &  ; curl -sf -o /dev/null http://localhost:42037/home   # within 120 s
  E2E_BASE_URL=http://localhost:42037 corepack pnpm@9.15.9 e2e
  node scripts/check-e2e-names.mjs
  ! grep -rnE '\.only\(|\.skip\(|force: ?true|dispatchEvent' e2e packages/*/tests
  test "$(ls packages/mfe-*/dist/remoteEntry.js | wc -l | tr -d ' ')" = 6
  ```
  then stop the 42037 server and check the default port once: `corepack pnpm@9.15.9 serve &` (no `PORT`), `curl -sf -o /dev/null http://localhost:42000/home` within 120 s, stop it. Port 42000 is otherwise left for the grader.
- Verification (Sonnet, separate, port 42048): repeats the clean-clone run with `PORT=42048`, then reads the test names against brief section 3 line by line (does each test exercise its behaviour, not just carry its number).

### U8 README, AB-REPORT and records (serial, last)
- Branch `ab/team-b-report`, model **sonnet** (synthesis from records; not mechanical enough for haiku), verifier port 42049.
- Owns: `README.md`, `AB-REPORT.md`, `records/*` final fill. May touch `pnpm-lock.yaml` only if U7 found a lockfile problem.
- README must contain: clean clone -> bar steps 1-7 in order, with `pnpm e2e:install` after the install step; that `pnpm serve` needs `pnpm build` first and serves `http://localhost:42000` (`PORT` overrides); step 8 for each of the 6 MFEs, each MFE section **opening with the data step** (first lines of the section, before the commands' details) then the standalone command and port 42021-42026; the data step: "Seed demo data" then "Sign in as demo user", or the `PORT=42000` option, stating that "shared storage" is read as the shared storage contract, D4); dev servers and ports; how MFEs are counted (the 6 `packages/mfe-*/dist/remoteEntry.js`; the shell has an `mf-manifest.json` but no `remoteEntry.js`).
- AB-REPORT must contain: what was built, the 6 MFEs and grouping reasons (pointing to `plan/architecture.md`), bar results with U7's exact outputs, the MFE counting rule above, known gaps, where every record lives (`plan/`, `records/`).
- Done condition: GATE; `grep -n 42000 README.md`; `grep -n remoteEntry README.md AB-REPORT.md`; `grep -n e2e:install README.md`; a fresh reader agent (haiku, separate) follows README from a clean clone (`PORT=42049` where a port is free to choose) and reaches step 8 for one MFE, seeing seeded data, without asking anything.
- Verification: `doc-reviewer` (Rung 1) on README.md and AB-REPORT.md against the U7 run output and `records/`, including that each MFE's README section opens with the data step.

## Shared-file ownership
| File or folder | Owner | Others |
|---|---|---|
| `pnpm-lock.yaml`, root `package.json`, every `packages/*/package.json` dependency list | U0a (U8 only on a lockfile defect) | read-only; a needed dependency = stop and report |
| `packages/contract/**` (types, keys, exposed prop types, `remotes.d.ts`, `federation-shared.ts`, `timeline.ts`) | U0a | read-only; a defect becomes a small serial unit `ab/team-b-contract-fix` (opus if it changes a type), merged before dependants continue |
| `packages/shell/**` (route table, guard, nav, footer) | U0a | read-only for everyone after |
| `module-federation.config.ts` and `modern.config.ts` of each MFE | U0a | read-only for the MFE's unit |
| `packages/mfe-<name>/**` (everything else) | that MFE's unit | nobody else |
| `playwright.config.ts`, `scripts/serve.mjs`, `scripts/ports.mjs` | U0a | read-only |
| `e2e/support/**`, `e2e/shell.spec.ts`, `scripts/check-e2e-names.mjs` | U0b | read-only (U7 may fix tests and tune the checker only) |
| `e2e/shell-session.spec.ts` | U1 | U7 |
| `e2e/<mfe>.spec.ts` | that MFE's unit (including "completed by" tests for other owners' behaviours, per the schedule) | U7 |
| `README.md` | U0b first version, U8 final | - |
| `AB-REPORT.md`, `records/**` | orchestrator during the run, U8 at the end | - |
| `plan/**` | this architect unit | corrected only through the orchestrator |

## Parallelization note
6 of 10 units (U1-U6) are safely parallel for coding (no shared state): each edits only its own `packages/mfe-<name>/` folder (minus the two U0a config files) and its own `e2e/<name>.spec.ts`, works in its own worktree and branch, installs its own `node_modules` from the frozen lockfile, and uses its own private, standalone and verifier ports (42031-42036, 42021-42026, 42042-42047) and its own browser contexts. Assessed against a ~30-agent ceiling. Kept serial: U0a and U0b (every other unit depends on the contract, shell, skeletons, lockfile and e2e helpers; split in two so a verified checkpoint exists before the larger harness work, D23), the merge gates of U1-U6 (their e2e tests create data through upstream MFEs' UIs, so composed e2e runs in the order welcome -> compose -> people -> posts -> comments -> feed even though coding does not wait), U7 (needs every MFE merged) and U8 (needs U7's bar results). Not split finer: splitting an MFE (for example posts into card and post-page units) would put two units in one package folder (same files, same `module-federation.config.ts`), and the extra verification step per split would cost more than the time it saves; 6 coding agents plus 6 verifiers is already the useful width. Shared machine resources checked: ports are disjoint per unit and per verifier (map in architecture 7); the pnpm store is shared but pnpm handles concurrent frozen installs; Playwright's browser cache is read-only after `e2e:install`.

## Revision 1 (review findings)
(Line numbers in this table refer to the files as they stood after Revision 1; Revision 2 shifted them.)
Source: doc-reviewer pass on `plan/` (1 Blocking, 3 Medium, advisories), relayed by the orchestrator 2026-12-03. D = dispatch-plan.md, A = architecture.md, Q = open-questions.md.

| Finding | Resolution | Where |
|---|---|---|
| 1 Blocking: merge-order e2e gates could not pass | Gate spec lists hold only merged units' specs; e2e never asserts stub content; per-behaviour schedule says what each gate asserts (URL only where a page is still a stub) and which later unit adds the full assertion in its own spec file; merge order changed to welcome -> compose -> people -> posts -> comments -> feed so posts tests reach cards by clicking; U7 audits the schedule | D:25, D:62-63, D:65-72, D:76-110, D:115; A:260; Q:28 (D22) |
| 2 Medium: standalone data | Interpretation of "routes working against the shared storage" stated; README step 8 must include the seed step (default) or the `PORT=42000` option for every MFE; Phase A checks the seed path | A:223-225; Q:10 (D4); D:61, D:136 |
| 3 Medium: verifier ports | One verifier port per unit, 42040-42049; 42038/42039 removed everywhere | D:28, D:48, D:55, D:67-72, D:131, D:134; A:277 |
| 4 Medium: Playwright browser install | Root script `e2e:install` (`playwright install chromium`); in every unit's install step, U7's clean-clone run and the README requirements | A:247; D:9, D:34, D:119, D:136, D:138 |
| 5 MFE counting | Count = 6 `packages/mfe-*/dist/remoteEntry.js`; shell has `mf-manifest.json` but no `remoteEntry.js`; checked in U0a and U7; required in README and AB-REPORT | A:90; D:40-41, D:128, D:136-138 |
| 6 Guard on exact patterns | `matchPath` against the route table; `/compose/xyz` is unknown -> `/home`; shell unit test and U0b e2e cover it | A:57; D:36, D:53 |
| 7 Card heading link | Heading links to `/post/:postId`; U3 verification checks it; 34 is reached by that click | A:99; D:70, D:108 |
| 8 Comments standalone | Renders its own minimal post summary from contract data; no posts remote, no cycle | A:219; D:71 |
| 9 Timeline builder | `buildTimeline` (pure, ordering only) in the contract, used by feed and people; selection stays in each MFE | A:169; D:35 |
| 10 Behaviour 35 ownership | feed owns 35 and its e2e test; mechanism in the contract, unit-tested by U0a | A:149; D:109 |
| 12 One `test` script form | `node $npm_execpath -r --filter "./packages/*" test` (same form for `typecheck` and `build`) | A:245 |
| 13 serve honours PORT; U7 port row | U7 runs serve and e2e on 42037, then checks the default 42000 once and stops it | A:246; D:19, D:116-130 |
| 16 ESLint ignore list | `eslintIgnore`: `node_modules/`, `dist/`, `@mf-types/`, `test-results/`, `playwright-report/` in U0a's root files | D:34; A:236 |
| 17 MFE units' edit scope | Own folder except `module-federation.config.ts`, `modern.config.ts` and dependency lists (U0a's) | D:59, D:147-148 |
| 18 Split U0 (optional) | Taken: U0a (Opus) workspace/contract/shell/federation, U0b (Sonnet) harness/shell spec/README v1; reason: checkpoint that survives interruptions, cheaper model for the standard half | D:32, D:50; Q:29 (D23) |
| 19 FollowButton | Dropped from exposes; internal to mfe-people, used on `/people` and profiles | A:86, A:97, A:168; Q:30 (D24) |

## Revision 2 (blind check)
Source: fresh blind read after the Revision 1 fix check (0 Blocking, 7 Medium, advisories), relayed by the orchestrator 2026-12-03. Line numbers are for the files after this revision.

| Item | Resolution | Where |
|---|---|---|
| M1 Phase B rebuild | Merge `ab/team-b` into the unit branch, then `install --frozen-lockfile` and `build`, then serve and E2E; a pre-merge `dist/` does not count | D:71 |
| M2 Redirect race | Guard redirects fire on navigation arrival only; signup/login do `startSession` + `navigate('/user/<id>')` in one tick; Log Out navigates to `/home` then ends the session; U0a unit-tests it, U1 verifier checks it end to end | A:58; D:43, D:76 |
| M3 MFE count | Shell sets `manifest: false` (measured in the spike: shell `dist/` has no manifest, 4 e2e passed); U0a re-checks first, fallback = README counts `remoteEntry.js` only | A:91; D:40, D:49 |
| M4 `pnpm e2e` installs the browser | `e2e` = `playwright install chromium && playwright test` | A:249 |
| M5 `@types/node` 24 | Measured in the spike: 24.19.4 with TS 5.0.4, root and package `tsc --noEmit` exit 0 (`skipLibCheck: true` in the base config); U0a re-measures first, fallback ~16.11.7 | A:231; D:40 |
| M6 Exact UI strings | Appendix A lists every literal and accessible name from brief section 3 with its owner; units render only their rows and verifiers check that subset | A:297-321; D:25 |
| M7 README data step prominent | Each MFE's README section opens with the data step; U8's verifier checks it | D:145, D:148 |
| A8 Step 0 | Orchestrator merges `plan/` and `records/` into `ab/team-b` by PR before U0a | D:34-35 |
| A9 Top-level tests | Code rule: top-level `test('NN ...')` only; `check-e2e-names.mjs` rejects any `describe` segment | D:25, D:61 |
| A10 Contract wording | "No per-MFE business rules; shared helpers only" | A:156 |
| A11 Wait loop, inferred items first | `wait200` loop in U0a's done condition; "Do first" list (federation-shared import, `manifest: false`, `@types/node`) | D:40, D:50-53 |
| A12 Per-unit sequence | Phase A -> verifier -> review -> Phase B gate -> merge -> cleanup | D:27 |
| A13 Shared machine | At most 3 concurrent builds/e2e runs across Team B, staggered; OOM/timeouts re-run alone | D:28 |
| Tidy: U0a ports | 42030, 42023, 42010, 42011 assigned to U0a | D:39 |
| Tidy: stale "U0" | Now "U0a" | A:150, A:287 |
