# Task Spec: u1 funglr-ab-team-a-rebuild: Plan PR: three contract edits, pin refresh, .tasks and repo plan docs

> Branch: `<key>-plan-pr` (`<key>` = the latest `tickets.tsv` key of slug `funglr-ab-team-a-rebuild`, read by the lead at launch; sub-task st0)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st0-u1`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Apply the three H1-accepted contract edits (syn3-9 in `contracts/events.md`, syn3-10 in `contracts/workspace-and-ports.md`, the syn3-1 route-table note in `contracts/ui-names.md`), refresh every contract pin across the plan files, and commit `contracts/`, `.tasks/` and `plans/repo-profile.md` on the st0 branch.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/workspace-and-ports.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st0)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- contracts/**
- .tasks/**
- plans/**
Note, not a glob: u1 also edits the contract pin lines of the PLANS_DIR files named in section 8 (outside the repo, edited in place, not committed, not scope-checked).
**Out of scope:**
1. any other contract edit: `data-model.md` and `mfe-interfaces.md` keep their content, and `ui-names.md` changes only by the one route-table note below (syn3-8 is carried by the task files of st2 and st4 only; syn3-1 by st3 and st9 as well)
2. any source file, root manifest or lockfile
3. editing `.tasks` content beyond the pin refresh
**Do NOT create:**
1. no new contract file
2. no change to a contract table row not named below
3. no pin written by hand: compute it with `git hash-object contracts/<file>.md` after the last edit
4. no file outside section 3 and the PLANS_DIR pin lines

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/data-model.md` | types, repository API, limits | `contracts/data-model.md@e23134aed42b459421c501cdb27e7dabb68d71e9` |
| `contracts/events.md` | change events, session event, cross-tab rule | `contracts/events.md@c013aa0895e6ddc50e5e6e62ff28e85d21fa336f` |
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |
| `contracts/ui-names.md` | accessible names, route table (+ syn3-1 note) | `contracts/ui-names.md@fc9455e827b99163460bf3f621e36d957ae3d3e0` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
none (documents only)

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| contracts/*.md | primary_repo working tree (untracked there), copied into your worktree by the lead before this unit | edit your copy; the five files carry `version: 1` front matter |
| .tasks/*.md | primary_repo working tree (untracked there, 20 files written by the dispatch plan) | refresh pins inside them; do not rewrite them |
| plans/repo-profile.md | primary_repo working tree (untracked there) | commit unchanged |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| lane block base | `41000 + 10*k`, k = 1..8, ports base..base+6 | k = 0 or k > 8, ports beyond 41099 | `contracts/workspace-and-ports.md` (as edited by this unit; authority) |
| env name | `FUNGLR_PORT_BASE`, default 41000 | any other name, no default | architecture.md item 7 Ports |

## 8. Acceptance Criteria
- [ ] `contracts/events.md` states: a message received on `BroadcastChannel('funglr')` is re-dispatched as the same window event in this tab only and is never forwarded again; every message carries a per-tab origin id (syn3-9).
- [ ] `contracts/workspace-and-ports.md` replaces the "claimed one by one" sentence with: lane block k (k = 1..8) is base `41000+10k`, ports base..base+6 (41010-41016 ... 41080-41086), claimed as a whole block by the dispatch plan; env `FUNGLR_PORT_BASE` (default 41000) maps shell = base, remotes `mfe_entry`..`mfe_feed` = base+1..base+6; remote entry URLs of a composed serve resolve at runtime from `FUNGLR_PORT_BASE`; the fixed ports 41000-41006 are used only by st1, st9, st10 and the clean-clone bar, serially, with no parallel row alive; every number stays inside 41000-41099 (syn3-10).
- [ ] `contracts/ui-names.md` route table gets one note under the table (syn3-1): the signed-in redirect of `/login` and `/signup` to `/dashboard` applies on route entry (direct load, link click) only, and a successful signup or login navigates to `/user/<id>` with router `replace` in the same step as `setSession`; no table row, name or path changes. Every `contracts/ui-names.md@<40-hex>` pin is refreshed.
- [ ] Pin refresh: after the last edit, every `contracts/<file>.md@<40-hex>` pin in these files equals `git hash-object contracts/<file>.md`: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md`, `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/test-plan.md`, `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/release-plan.md`, `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/dispatch-plan.md`, `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/drafts/*.md`, `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/subtasks/**/*.md` (outside the repo: edit them in place, they are not committed), and `.tasks/*.md` (in the repo).
- [ ] `contracts/**` (5 files), `.tasks/**` (20 files) and `plans/repo-profile.md` are tracked on the branch; the working tree is clean.
- [ ] Gate for this row is lint and build only (the only gate scripts at the base).

## 9. Verification Commands
Who does what: you (the implementer) edit and stage the repo files only (`git add`, no commit) and edit the PLANS_DIR pin lines in place (outside the repo, never committed); the Integrator commits the staged changes; the lead then runs the verifier below in the st0 worktree (the u1 unit worktree `...-st0-u1` is the st0 sub-task worktree, cut on branch `<key>-plan-pr`; `row.sh st0` runs there), after that commit and before pre-pr-gate (`row.sh st0` needs the files tracked and the tree clean).
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U1-OK st0
```
Done token: `U1-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U1-OK st0` (exit 0, last stdout line equals the token).

## 10. Branch and Worktree
`<key>-plan-pr` from `ab/team-a` in the unit worktree above; never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u1.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
