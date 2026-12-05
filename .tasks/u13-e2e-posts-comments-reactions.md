# Task Spec: u13 e2e-posts-comments-reactions: Playwright specs for brief items 15-29

> Branch: `LOCAL-74-ab2-team-a-e2e-posts-comments-reactions-u13`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st12-u13`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/e2e-writer.md

## 1. Objective
Write the Playwright specs for brief items 15-29 (compose, cards, comments, likes, reblogs) and the 20-posts capacity test.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261`, `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`, `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b`, `contracts/ports.md@78936df7c386714693cd5745c8eeec58241f0714`, `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (e2e row), 8
- Dependencies: st3-st10 landed (host, six MFEs, e2e helpers). Blocked on OD-1 until the conductor's profile refresh (plan P10 step C3) has landed and the Scenario 4 proof has passed once.
- Sub-task: st12 (e2e-posts-comments-reactions, ticket LOCAL-74); unit ticket LOCAL-74; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e new.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- e2e/posts-comments-reactions.spec.ts
**Out of scope:**
1. Helpers (u11), product code, other spec files.
**Do NOT create:**
1. Helper or config files (u11 owns `e2e/support/**` and `playwright.config.ts`); a defect there is reported to the lead as a serial fix of u11.
2. Product code: a failing test may be a product defect and is reported to the lead as SOURCE_BUG, never fixed here.
3. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
4. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
5. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
6. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261` | selectors, routes, titles | contracts/toolchain.md |
| `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479` | selectors, routes, titles | contracts/routes.md |
| `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b` | selectors, routes, titles | contracts/a11y-names.md |
| `contracts/ports.md@78936df7c386714693cd5745c8eeec58241f0714` | PT-4 base URL | contracts/ports.md |

## 5. Inherited Module API
From u11: the helpers of `e2e/support/`, `check-titles.mjs`, the guard and the fixture files; from st1 u2: `scripts/desk-e2e.mjs` (the desk runs only specs changed against the merge base). Run against the served production build at `FUNGLR_BASE_URL`.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| helpers and fixtures | u11 | use; do not copy or extend them here |
| desk e2e line | repo profile `desk_commands` `e2e` (added by the conductor) | the desk runs Chromium; you never do |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| title | `^\d{1,2}\b`, every item 15-29 covered | unnumbered titles | contracts/toolchain.md TC-6; brief section 5.7 |
| clicks | real clicks and typing; selectors by role and name scoped to the post card | `dispatchEvent`, `force: true`, `element.click()` in page JS | contracts/toolchain.md TC-6 |
| base URL | `FUNGLR_BASE_URL` | hard-coded 41090 in the spec | contracts/ports.md PT-4 |

## 8. Acceptance Criteria
- [ ] Every test asserts the observable outcome of its test-plan row (selector, text, `aria-pressed` or URL).
- [ ] Item 19 covers the over-limit refusal with a real file chooser and both boundary fixtures (1048576 accepted, 1048577 refused); item 20 covers Submit and Cancel; one extra test titled `20 ...` saves 20 posts with 1 MB files and shows them, with an explicit timeout (the duplicate-`20` title row is `owner to decide`; parked owner question in plan P10).
- [ ] Items 27 and 28 cover persistence across reload and logout and the reblog marker on the reblogger's profile and a follower's feed.
- [ ] The guard and `check-titles.mjs` pass on the spec; `playwright test <spec> --list` lists every test.
- [ ] The desk `e2e` run on the unit head reports `PASS` (evidence owner `desk`, OD-1); the executor runs no browser.

## 9. Verification Commands
```bash
# criterion 1: list
pnpm exec playwright test e2e/posts-comments-reactions.spec.ts --list
# criterion 2: typecheck
pnpm typecheck
# criterion 3: titles
node e2e/support/check-titles.mjs e2e/posts-comments-reactions.spec.ts 15 29
# criterion 4: lint
pnpm lint && git diff --quiet
# criterion 5: browser half (desk, OD-1)
desk NAMED-RUN `e2e` on the unit head; expected line `PASS`
```
Done token: `U13-OK`; verifier: `pnpm exec playwright test e2e/posts-comments-reactions.spec.ts --list && pnpm typecheck && node e2e/support/check-titles.mjs e2e/posts-comments-reactions.spec.ts 15 29 && pnpm lint && git diff --quiet && echo U13-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-74-ab2-team-a-e2e-posts-comments-reactions-u13` from the sub-task branch `LOCAL-74-ab2-team-a-e2e-posts-comments-reactions` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st12`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u13.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: Uses the boundary fixtures delivered by u11 (the carried row is discharged there; this unit consumes them).

Carried review rows (plan review r1, pointer only):
- PLAN-R1-8 | Medium | the guard CLI (u11) is part of this unit's verifier: run the guard on `e2e/posts-comments-reactions.spec.ts` with `check-titles.mjs` in the verifier and the Done condition, not only in the acceptance text | carried u13, pointer only; verifier text unchanged here, the owning row is in u11 section 12 | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md

blocked on OD-1: the whole unit starts only after the conductor's profile refresh (plan P10 step C3) and the Scenario 4 proof; the hold lifts when the refresh has landed (OD-1 option (a)).
