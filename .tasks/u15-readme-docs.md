# Task Spec: u15 readme-docs: README from a clean clone to every bar step

> Branch: `LOCAL-86-ab2-team-a-readme-docs-u15`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st14-u15`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/docs-writer.md

## 1. Objective
Write the README that takes a new reader from a clean clone to every step of the bar, replacing the base README.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261`, `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 9 and 4.2 D6
- Dependencies: None (independent sub-task st14). Cites the scripts of st1 by their contract names.
- Sub-task: st14 (readme-docs, ticket LOCAL-86); unit ticket LOCAL-86; budget 20 min (profile `durations.unit_median_min`); review rung 1; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- README.md
**Out of scope:**
1. Product code, scripts, config, `AB-REPORT.md`.
**Do NOT create:**
1. Any command not present in contracts/toolchain.md or contracts/ports.md.
2. Extra docs files; the base README is replaced, not extended.
3. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
4. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
5. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261` | TC-1 install forms, TC-3 and TC-4 scripts | contracts/toolchain.md |
| `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a` | fixed ports 41080-41096, PT-1 | contracts/ports.md |
| `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68` | MF-5 standalone runs and sibling needs | contracts/mfe-interface.md |

## 5. Inherited Module API
No code is imported. The README cites the root scripts (`lint`, `typecheck`, `build`, `test`, `serve`, `e2e`) and the per-MFE scripts of TC-4.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| script and port names | contracts/toolchain.md, contracts/ports.md | copy; invent none |
| resolved test-tool versions | recorded by u1 (carried row there) | cite them once they exist; if st1 has not landed, state the TC-7 rule instead and say so |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| install line | `corepack pnpm@9.15.9 install --frozen-lockfile` (the brief form) | plain `pnpm install` | contracts/toolchain.md TC-1 |
| app URL and port | `http://localhost:41090` (port 41090) | port 3001 (the base demo) | contracts/ports.md |
| MFE serve ports | 41091 auth, 41092 compose, 41093 post, 41094 comments, 41095 profile, 41096 feed | other ports | contracts/ports.md |

## 8. Acceptance Criteria
- [ ] Sections for prerequisites (Node 24.18.0, corepack pnpm 9.15.9), install, lint, typecheck, build, test, serve with the URL and port 41090, e2e, and the six standalone MFE runs with their ports and the sibling-remote needs of the feed, profile and post MFEs as the transitive closure of MF-6 (feed needs compose, post and comments served; profile needs post and comments; post needs comments).
- [ ] Every command appears in contracts/toolchain.md or contracts/ports.md; the base README content is replaced.

## 9. Verification Commands
```bash
# criterion 1: structure
grep -q 'corepack pnpm@9.15.9 install --frozen-lockfile' README.md && grep -q 41090 README.md && grep -q 41091 README.md && grep -q 41096 README.md && ! grep -q 'pnpm new' README.md
```
Done token: `U15-OK`; verifier: `grep -q 'corepack pnpm@9.15.9 install --frozen-lockfile' README.md && grep -q 41090 README.md && grep -q 'pnpm lint' README.md && grep -q 'pnpm typecheck' README.md && grep -q 'pnpm build' README.md && grep -q 'pnpm test' README.md && grep -q 'pnpm serve' README.md && grep -q 'pnpm e2e' README.md && grep -q 41091 README.md && grep -q 41096 README.md && ! grep -q 'pnpm new' README.md && echo U15-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-86-ab2-team-a-readme-docs-u15` from the sub-task branch `LOCAL-86-ab2-team-a-readme-docs` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st14`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u15.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: The README install line is run by the desk as an INSTALL request at the final bar (bar-install, bar-readme); st15 follows the README literally and files defects back as new sub-tasks.

## 12 Carried review rows (plan review r1)
(Section number 11 is already used by "Decision Gate Reminder"; this is the next free number.)
- PLAN-R1-11 | Medium | a README written to the letter of u15's Do-NOT rule cannot reproduce bar step 7 (`pnpm e2e` needs the Chromium install and `pnpm serve` on 41090) on a clean machine | fix: Amend T15 section 3 item 1 and AC 1: the README must also state `corepack pnpm@9.15.9 exec playwright install chromium` before `pnpm e2e` and that `pnpm serve` must be running on 41090 (cite profile desk_commands `playwright-browsers`, plan P10 C3 (i), and PT-4 as the sources); no contract edit needed. | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
