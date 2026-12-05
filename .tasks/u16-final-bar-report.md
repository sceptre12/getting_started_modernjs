# Task Spec: u16 final-bar-report: Clean-clone bar run and AB-REPORT.md

> Branch: `LOCAL-78-ab2-team-a-final-bar-report-u16`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st15-u16`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Prove the bar on a clean clone of the integration head (steps 1-9) and write AB-REPORT.md naming the final commit.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@b16d7777c8142cb13234a787819dbaab4ba5be9f`, `contracts/ports.md@78936df7c386714693cd5745c8eeec58241f0714`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 8, 9 and test-plan.md section B
- Dependencies: Every other sub-task landed (st1-st14). Bar step 7 is blocked on OD-1 until the profile refresh has landed.
- Sub-task: st15 (final-bar-report, ticket LOCAL-78); unit ticket LOCAL-78; budget 20 min (profile `durations.unit_median_min`); review rung 1; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- AB-REPORT.md
**Out of scope:**
1. Any code change (defects found are filed as new sub-tasks), other docs.
**Do NOT create:**
1. A fix for a bar failure: report it; the head is not declared final.
2. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
3. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
4. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
5. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/toolchain.md@b16d7777c8142cb13234a787819dbaab4ba5be9f` | bar commands, TC-1 install forms | contracts/toolchain.md |
| `contracts/ports.md@78936df7c386714693cd5745c8eeec58241f0714` | fixed ports 41080-41096, PT-4 one owner of 41090 | contracts/ports.md |

## 5. Inherited Module API
No code is imported. Bar steps 1-9 and the rows bar-install .. bar-rules of test-plan.md section B are the procedure; each row's evidence owner is in that table.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| clean clone | a new empty directory under the worktree base, cloned from the integration head by the lead's desk fetch | never the unit worktrees |
| desk INSTALL | bar-install: manager `pnpm`, spec exactly `corepack pnpm@9.15.9 install --frozen-lockfile`, no `--ignore-scripts` | the executor cannot install; steps 2-5, 8, 9 start after the `INSTALLED` reply |
| desk e2e line | bar-e2e, evidence owner `desk` | blocked on OD-1 until the profile refresh lands |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| bar-serve | serve answers 200 on `http://localhost:41090` and the server is stopped afterwards | leaving 41090 occupied for the desk e2e line | contracts/ports.md PT-4 |
| bar-e2e | exit 0; titles match `^\d{1,2}\b` and cover 1-35 | running Chromium in the executor | test-plan.md B bar-e2e |
| final commit | the sha that was actually tested, 40-hex | the branch name or an abbreviated sha | test-plan.md section B |
| fixed ports (lane/fixed) | 41080-41086 dev and 41090-41096 serve of contracts/ports.md, one process at a time, each server stopped by its starter | binding a fixed port while a desk e2e or browser-mount job runs | contracts/ports.md PT-4; plan P8 fixed rows |

## 8. Acceptance Criteria
- [ ] `AB-REPORT.md` has one heading per bar step, each `### Step <n> ...`, steps 1-9 with exit code and output tail, plus bar-check-build and bar-rules.
- [ ] It names the files and locations of every record of brief section 7 (PR list with number, branch, opened and merged UTC; usage; incidents; the plan with the 6-MFE grouping) and a line `Final commit: <40-hex>` that was the head tested.
- [ ] A bar failure is stated honestly and the head is not declared final.

## 9. Verification Commands
```bash
# criterion 1: rows
test $(grep -Ec '^### Step [1-9]' AB-REPORT.md) -eq 9
# criterion 2: final commit
grep -Eq 'Final commit: [0-9a-f]{40}' AB-REPORT.md
```
Done token: `U16-OK`; verifier: `test $(grep -Ec '^### Step [1-9]' AB-REPORT.md) -eq 9 && grep -Eq 'Final commit: [0-9a-f]{40}' AB-REPORT.md && echo U16-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-78-ab2-team-a-final-bar-report-u16` from the sub-task branch `LOCAL-78-ab2-team-a-final-bar-report` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st15`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u16.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: Lane lane/fixed: this unit binds the fixed rows of the plan port table (41080-41096) one process at a time and stops each server; see plan P8 for the claim rule. Evidence for bar steps run by the desk (1, 7, and the install line of 9) is the desk reply, quoted in the report.

blocked on OD-1: bar step 7 (bar-e2e) only; the hold lifts when the refresh has landed (OD-1 option (a)).

## 12 Carried review rows (plan review r1)
(Section number 11 is already used by "Decision Gate Reminder"; this is the next free number.)
- PLAN-R1-10 | Medium | the verifier `grep -Ec '^### Step [1-9]' AB-REPORT.md` = 9 miscounts `### Step 4b` and `### Step 10` headings, failing a correct report | fix: In T16 section 8 specify: the nine bar steps use headings `### Step <1-9> ...` and the two sub-checks use `### Check bar-check-build ...` and `### Check bar-rules ...`; keep the verifier regex but anchor it `'^### Step [1-9]( |$)'` in P4, W15 line 10 and T16:64, identical text. | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
