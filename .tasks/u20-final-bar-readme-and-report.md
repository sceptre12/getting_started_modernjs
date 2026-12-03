# Task Spec: u20 final-bar-readme-and-report: Clean-clone bar, fixes and AB-REPORT.md

> Branch: `<key>-final-bar-readme-and-report` (`<key>` = the latest `tickets.tsv` key of slug `final-bar-readme-and-report`, read by the lead at launch; sub-task st10)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st10-u20`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

> First action (wait for the lead's marker, then verify; the wave controller releases this unit at the gate pass of i19, before PR A can be merged, so it cannot hold you, and the wait is a lead-written marker handshake): poll `/Users/xavier/delivery/run-1-20261203/st10/BAR_SHA` (non-empty one-line file holding the 40-hex merge sha S of PR A; the lead writes it only after the desk merged PR A, the conductor pulled `ab/team-a` and this worktree was re-cut detached at S) with `mkdir -p /Users/xavier/delivery/run-1-20261203/st10; [ -s /Users/xavier/delivery/run-1-20261203/st10/.u20-wait-start ] || date +%s > /Users/xavier/delivery/run-1-20261203/st10/.u20-wait-start; i=0; while [ ! -s /Users/xavier/delivery/run-1-20261203/st10/BAR_SHA ] && [ $i -lt 15 ]; do sleep 30; i=$((i+1)); done; if [ -s /Users/xavier/delivery/run-1-20261203/st10/BAR_SHA ]; then echo READY; elif [ $(( $(date +%s) - $(cat /Users/xavier/delivery/run-1-20261203/st10/.u20-wait-start) )) -ge 3600 ]; then echo EXPIRED; else echo WAITING; fi`, repeating that one command until it prints READY or EXPIRED (run every call with the Bash tool parameter `timeout` set to 600000 ms: the default 120000 ms would cut a 7.5-minute call at 2 minutes; a call that is cut or returns without READY or EXPIRED counts as WAITING, so call again); hard bound is a clock: the first call writes the start time to `/Users/xavier/delivery/run-1-20261203/st10/.u20-wait-start` and EXPIRED prints at 3600 s (60 minutes) with no marker, inside budget_min 180 (120 of work + the 60-minute wait); waiting consumes no fix loop. After READY verify that `cat /Users/xavier/delivery/run-1-20261203/st10/BAR_SHA` is a 40-hex sha equal to `git -C /Users/xavier/delivery/worktrees/run-1-20261203-st10-u20 rev-parse HEAD`. If EXPIRED printed with no marker or a check fails: run `mkdir -p /Users/xavier/delivery/run-1-20261203/st10/.decisions` and write `/Users/xavier/delivery/run-1-20261203/st10/.decisions/u20.md` (absolute path: the unit worktree may be re-cut, so a relative path is lost; the lead looks only here) with first line `HOLD-U20 <marker never written | failed check>`, print `HOLD-U20` as the last output line, commit nothing, never print `U20-OK`, and stop.

## 1. Objective
Run brief section 5 steps 1-9 from a clean clone at the merge sha S of PR A, fix failures in `st10-fix-<n>` PRs, and write `AB-REPORT.md` (PR B) naming the verified final commit.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st10)
- Dependencies: blocked-by unit u19 (its Integrator item `i19` is merged first)
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- AB-REPORT.md
- README.md
- src/**
- mfes/**
- packages/**
- e2e/**
- .eslintrc.js
- tsconfig*.json
- .gitignore
- .prettierrc
- playwright.config.*
- vitest.config.*
- scripts/**
Note, not a glob: README.md is edited only in an `st10-fix-<n>` PR, after PR A (u19).
**Out of scope:**
1. root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `modern.config.ts`, `.nvmrc`, and inside the in-scope `mfes/**`: `mfes/*/package.json` and `mfes/*/modern.config.ts` (a need is a stop: DEP-NEEDED to the lead; the glob `mfes/**` still reaches these two files, so scope-check cannot block an edit and the PR review must)
2. new features beyond behaviours 1-35
3. editing a spec file except to correct a defect in it
4. `contracts/**`, `plans/**`
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no new sub-task id: fixes are PRs `st10-fix-<n>` under the id st10

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/data-model.md` | types, repository API, limits | `contracts/data-model.md@e23134aed42b459421c501cdb27e7dabb68d71e9` |
| `contracts/events.md` | change events, session event, cross-tab rule | `contracts/events.md@c013aa0895e6ddc50e5e6e62ff28e85d21fa336f` |
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |
| `contracts/ui-names.md` | accessible names, route table | `contracts/ui-names.md@fc9455e827b99163460bf3f621e36d957ae3d3e0` |
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
none

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| verifier script | `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/clean-clone-bar.sh` (clones the local primary clone at S; no web) | run it through `row.sh bar` with `BAR_SHA` = S (env `BAR_SHA`, or else the file `/Users/xavier/delivery/run-1-20261203/st10/BAR_SHA`; env wins; no env passing is needed); env `BAR_RULES_REVIEWED=<sha256 of rules.diff>` accepts a rules diff that was reviewed (the script prints the sha with the diff) |
| S | the merge sha of PR A (README) on `ab/team-a`, given by the lead after the desk merged PR A (between i19 and this unit; the lead re-cuts this worktree detached at S and then writes S to `/Users/xavier/delivery/run-1-20261203/st10/BAR_SHA` (the lead-written marker; `verify/row.sh bar` reads it when env BAR_SHA is unset); the same again after each `st10-fix-<n>` merge); the conductor pulls `ab/team-a` (ff-only) before the run | the 40-hex sha, never a branch name |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| bar steps | 1 frozen install, 2 lint then clean `git status --porcelain`, 3 typecheck, 4 build, 5 test (each of six MFEs has a test file), 6 serve polled to 200 on 41000 within 120 s, 7 e2e + titles 1-35 + forbidden-pattern greps, 8 each MFE build+serve 200 on 41001-41006, 9 README commands in a second clone | skipping or reordering a step | test-plan.md B clean-clone-bar |
| final commit wording | the report names S and says the branch head differs from S only by the report file | naming the report merge sha | architecture.md item 7 st10 procedure |

## 8. Acceptance Criteria
- [ ] Procedure (architecture.md item 7): PR A (README, unit u19) merged; the bar runs on its merge sha S; a failure is fixed in a PR `st10-fix-<n>` (files of rows st1-st9 except the five root files) and the bar repeats on the new merge sha; PR B is `AB-REPORT.md` alone.
- [ ] Additional checks run by the bar script (syn3-5; and the Low panel finding syn3-15, not an H1 binding requirement): no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `.skip(`, `.only(`, `.todo(`, `xit(`, `xdescribe(` in `*.ts|tsx|js` outside `node_modules` and `dist`; the diff of `.eslintrc.js` and `tsconfig*.json` against `a7235eb` is reviewed (any `.eslintrc*` or `tsconfig*.json` at any depth) and shows no weaker rule: when the script lists a suspicious line and you judge it harmless, rerun with `BAR_RULES_REVIEWED=<sha256 of rules.diff>` as the script prints it; record the review verdict in the report; stopping the step 6 serve stops all seven servers and ports 41000-41006 refuse.
- [ ] Behaviours 33 and 35 tests (st8 stubs) and every other spec pass on the composed build with real remotes (step 7).
- [ ] `AB-REPORT.md` names the 40-hex sha S, the nine step results, the federation tool, the weaker-rule review verdict, known gaps, and where the section 7 records live (PR table, token usage, incidents, plan).
- [ ] Verifier: `BAR_SHA=<S> bash row.sh U20-OK bar` exits 0 with `BAR-OK <S>` printed by the script and the token last.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
BAR_SHA=<S> bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U20-OK bar
```
Done token: `U20-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U20-OK bar` (exit 0, last stdout line equals the token).
Verifier coverage: `row.sh bar` runs the clean-clone bar script and checks AB-REPORT.md for S, the federation tool, a weaker-rule verdict, known gaps and a result for each of steps 1-9; the report's accuracy is a review item of the PR.

## 10. Branch and Worktree
st10 tail (dispatch plan P10): (1) PR A (u19 README) is merged by the desk; (2) the conductor pulls `ab/team-a` (ff-only) and the lead gives S; this unit's worktree above is re-cut detached at S and then S is written to `/Users/xavier/delivery/run-1-20261203/st10/BAR_SHA`; (3) on a bar failure each fix is a branch `<key>-st10-fix-<n>` cut from the current S in this worktree, committed by the Integrator, pushed by the lead, merged by the desk; after its merge the conductor pulls, the lead gives S', re-cuts this worktree detached at S' and rewrites `/Users/xavier/delivery/run-1-20261203/st10/BAR_SHA` with S'; honest limit: nothing holds the u20 gate for the re-cut. After a fix agent hands back, the u20 gate agent is dispatched at once, reads the old BAR_SHA, clones the old S and fails the same way, so a bar failure ends as follows: the u20 fix loops run at the old S (each fails the same way), a `fix-loop-cap-exhausted` escalation follows and the controller halts; the lead then runs the PR sequence (branch `<key>-st10-fix-<n>`, push, desk merge, conductor pull, S' re-cut, rewrite of `st10/BAR_SHA`), asks the coordinator for an `ANSWER` that closes `escalations/u20.md` (CV34; no fresh invocation starts while it is open), and makes a fresh invocation; this unit's first-action check then passes at once (BAR_SHA equals the re-cut HEAD); the +5 per fix PR in `dispatch_budget` covers the re-dispatch; at most 3 fix PRs (n <= 3): a 4th bar failure is a stop-the-line (the lead writes `.decisions/u20.md`, reports to the conductor and stops); `budget_min` restarts at each re-cut; the st10 `dispatch_budget` is 20 + 5 per fix PR (max 35); (4) PR B: branch `<key>-final-bar-readme-and-report-b` cut from the last S' containing `AB-REPORT.md` only, naming S' as the verified final commit; the lead re-cuts the st10 sub-task worktree as branch `<key>-final-bar-readme-and-report-b` at the last S' before i20 and then writes S' with `printf '%s\n' <S'> > /Users/xavier/delivery/run-1-20261203/st10/PRB-READY` (the marker i20 polls, bound 30 minutes), and i20 merges this unit's work into it, not into the pre-S sub-task branch. Never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u20.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
- a 4th bar failure after `st10-fix-3`: stop and report the failing steps to the lead; no `st10-fix-4` without an instruction
