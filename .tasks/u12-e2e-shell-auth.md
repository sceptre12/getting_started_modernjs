# Task Spec: u12 e2e-shell-auth: Playwright specs for brief items 1-14

> Branch: `LOCAL-75-ab2-team-a-e2e-shell-auth-u12`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st11-u12`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/e2e-writer.md

## 1. Objective
Write the Playwright specs for brief items 1-14 (shell, nav, guard, auth) against the served production build.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261`, `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`, `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b`, `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a`, `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed`, `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (e2e row), 8
- Dependencies: st3-st10 landed (host, six MFEs, e2e helpers). Blocked on OD-1 until the conductor's profile refresh (plan P10 step C3) has landed and the Scenario 4 proof has passed once.
- Sub-task: st11 (e2e-shell-auth, ticket LOCAL-75); unit ticket LOCAL-75; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e new.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- e2e/shell-auth.spec.ts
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
| `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a` | PT-4 base URL | contracts/ports.md |
| `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed` | DM-5 `passwordHash` of the stored user record (item 14) | contracts/data-model.md |
| `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98` | ST-1, ST-2 database `funglr`, store `users` read through the page's IndexedDB (item 14) | contracts/storage.md |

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
| title | `^\d{1,2}\b`, every item 1-14 covered | unnumbered titles | contracts/toolchain.md TC-6; brief section 5.7 |
| clicks | real clicks and typing; selectors by role and name scoped to the post card | `dispatchEvent`, `force: true`, `element.click()` in page JS | contracts/toolchain.md TC-6 |
| base URL | `FUNGLR_BASE_URL` | hard-coded 41090 in the spec | contracts/ports.md PT-4 |

## 8. Acceptance Criteria
- [ ] Every test asserts the observable outcome of its test-plan row (selector, text, `aria-pressed` or URL).
- [ ] Item 7 covers a direct load and a refresh of every path of contracts/routes.md; item 13 covers reload and Log Out; item 14 reads the stored record through the page's own IndexedDB with a read-only `page.evaluate` (no click shortcuts).
- [ ] The guard and `check-titles.mjs` pass on the spec; `playwright test <spec> --list` lists every test.
- [ ] The desk `e2e` run on the unit head reports `PASS` (evidence owner `desk`, OD-1); the executor runs no browser.

## 9. Verification Commands
```bash
# criterion 1: list
pnpm exec playwright test e2e/shell-auth.spec.ts --list
# criterion 2: typecheck
pnpm typecheck
# criterion 3: titles
node e2e/support/check-titles.mjs e2e/shell-auth.spec.ts 1 14
# criterion 4: lint
pnpm lint && git diff --quiet
# criterion 5: browser half (desk, OD-1)
desk NAMED-RUN `e2e` on the unit head; expected line `PASS`
```
Done token: `U12-OK`; verifier: `pnpm exec playwright test e2e/shell-auth.spec.ts --list && pnpm typecheck && node e2e/support/check-titles.mjs e2e/shell-auth.spec.ts 1 14 && pnpm lint && git diff --quiet && echo U12-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-75-ab2-team-a-e2e-shell-auth-u12` from the sub-task branch `LOCAL-75-ab2-team-a-e2e-shell-auth` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st11`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u12.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Carried review rows (stage 2 `review-architecture.md`, carried Mediums; owner R236):
- R1-11 | Medium | every test asserts the observable outcome of its row (selector, text, `aria-pressed` or URL) and the reviewer checks each against the contracts; the same requirement binds u13 and u14 (finding id carried here only) | carried u12 | /Users/xavier/delivery/run-1-20261205/review/architecture/fix-architecture-r1-20261205.md
- PLAN-R1-8 | Medium | the guard CLI (u11) is part of this unit's verifier: run the guard on `e2e/shell-auth.spec.ts` (with `check-titles.mjs`) in the verifier and the Done condition, not only in the acceptance text | carried u12, pointer only; verifier text unchanged here, the owning row is in u11 section 12 | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md

blocked on OD-1: the whole unit starts only after the conductor's profile refresh (plan P10 step C3) and the Scenario 4 proof; the hold lifts when the refresh has landed (OD-1 option (a)).
