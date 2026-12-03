# Task Spec: u19 final-bar-readme-and-report: README (PR A)

> Branch: `<key>-final-bar-readme-and-report` (`<key>` = the latest `tickets.tsv` key of slug `final-bar-readme-and-report`, read by the lead at launch; sub-task st10)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st10-u19`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Write `README.md` taking a reader from a clean clone to the whole bar, naming the port, the standalone MFE runs and the browser install.

## 2. Context Package
- Relevant contracts: `contracts/workspace-and-ports.md`, `contracts/mfe-interfaces.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st10)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- README.md
**Out of scope:**
1. any file other than `README.md`
2. AB-REPORT.md (unit u20)
**Do NOT create:**
1. no command that is not in the repo root scripts or the profile commands
2. no claim of a result the bar has not produced
3. no file outside section 3

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
none

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| root scripts and ports | merged rows st1-st9 | read `package.json` scripts, do not invent |
| federation tool | the root `package.json` dependency that is present (`@module-federation/modern-js` or `@module-federation/enhanced`) | name the one in the file |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| shell port | 41000 (override `FUNGLR_PORT_BASE`) | any other | `contracts/workspace-and-ports.md` |
| browser install | `corepack pnpm@9.15.9 exec playwright install chromium` (frozen install with ignored scripts does not fetch it) | omitting it | dispatch-plan.md P10a install-chromium row (`corepack pnpm@9.15.9 exec playwright install chromium`) |

## 8. Acceptance Criteria
- [ ] `README.md` has the heading `## Run the bar` followed by exactly one fenced code block with one command per line, in order, every line in the one pinned form `corepack pnpm@9.15.9 <cmd>` (P5 choice, so a clean shell needs no global `pnpm` shim; the bar harness supplies only the Node 24.18.0 PATH, brief section 5 names the bare `pnpm` forms only as shorthand for the same scripts): `corepack pnpm@9.15.9 install --frozen-lockfile`, `corepack pnpm@9.15.9 exec playwright install chromium`, `corepack pnpm@9.15.9 lint`, `corepack pnpm@9.15.9 typecheck`, `corepack pnpm@9.15.9 build`, `corepack pnpm@9.15.9 test`, `corepack pnpm@9.15.9 serve` (the bar script backgrounds this line and polls 41000), `corepack pnpm@9.15.9 e2e`. The README also tells a reader to use Node 24.18.0 (`.nvmrc`).
- [ ] It states port 41000 and `FUNGLR_PORT_BASE`, the standalone run of each of the six MFEs (`corepack pnpm@9.15.9 --filter @funglr/mfe-<name> dev|serve`, port base+1..base+6), and the federation tool in use.
- [ ] Gate exits 0 on the head; `row.sh readme` passes.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U19-OK readme
```
Done token: `U19-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U19-OK readme` (exit 0, last stdout line equals the token).
Verifier coverage: `row.sh readme` checks the keyword set and that the `## Run the bar` section holds exactly one fenced block whose lines equal the eight commands in order.

## 10. Branch and Worktree
`<key>-final-bar-readme-and-report` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u19.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
