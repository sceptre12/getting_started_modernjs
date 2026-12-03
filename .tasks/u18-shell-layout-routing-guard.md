# Task Spec: u18 shell-layout-routing-guard: Shell: e2e on the composed build

> Branch: `<key>-shell-layout-routing-guard` (`<key>` = the latest `tickets.tsv` key of slug `shell-layout-routing-guard`, read by the lead at launch; sub-task st9)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st9-u18`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Write `e2e/shell.spec.ts` for behaviours 1-4, 6, 7, 13 plus the 9/12 landing case against the composed `pnpm serve` with the real remotes.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st9)
- Dependencies: blocked-by unit u17 (its Integrator item `i17` is merged first)
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- e2e/shell.spec.ts
**Out of scope:**
1. any file other than `e2e/shell.spec.ts`
2. defects in unit u17 files (report to the lead as a fix to u17)
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no `describe` block
5. no fixed sleeps longer than 250 ms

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
Playwright test API, st1 helpers.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| composed build with real remotes | verifier runs `pnpm serve` on the fixed lane (base 41000) after rebasing on ab/team-a with st3-st8 merged | set `E2E_BASE_URL` |
| helpers | sub-task st1 `e2e/helpers/**` | reuse |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| title rule | leading behaviour number, no describe prefix | unnumbered titles | brief section 5 step 7 |
| route list for 7 | the route table of `contracts/ui-names.md:12-22` (every route row, logged-out and logged-in; read it there, this file keeps no second copy) | one route only | `contracts/ui-names.md:12-22` (H1 syn3-3) |

## 8. Acceptance Criteria
- [ ] Test titles start with 1, 2, 3, 4, 6, 7, 9, 12 or 13: nav and footer per state, guarded redirects, `/` and unknown to `/home`, session survives reload, Log Out goes to `/home`.
- [ ] Behaviour 7 (syn3-3): the `7` tests loop over every route of the list in the risky-values table; for each, a direct `page.goto` and a `page.reload` render that route's own content and keep the URL (titles like "7 /people direct load and reload"). The route titles are exactly `7 <route> direct load and reload` for these twelve routes (the table of `contracts/ui-names.md:12-22` is the source; the list here is the title form only): `/home`, `/about`, `/contact`, `/signup`, `/login`, `/dashboard`, `/compose/text`, `/compose/image`, `/compose/audio`, `/user/<id>`, `/people`, `/post/<id>` (the verifier requires a title for each).
- [ ] Behaviours 9 and 12 (syn3-1): "9 signup through the composed build ends on /user/<id>" and "12 login through the composed build ends on /user/<id> without a detour through /dashboard".
- [ ] e2e rules (architecture.md item 7 (f), brief section 5 step 7): real Playwright clicks and typing only; no `dispatchEvent`, no `element.click()` in page JS (in particular no `.click()` inside any `evaluate` callback; the verifier greps single and multi-line forms), no `force: true`, no `.only`, no `test.skip`/`fixme`; page-context seeding through `@funglr/shared` repository calls is allowed for setup only, never for the action under test, and is named in the spec file header; every leaf test title starts with its behaviour number (1-35) and there is no `describe` prefix; the spec runs against the composed build with the real remotes only.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U18-OK e2e composed e2e/shell.spec.ts
```
Done token: `U18-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U18-OK e2e composed e2e/shell.spec.ts` (exit 0, last stdout line equals the token).
The verifier needs `FUNGLR_PORT_BASE` exported by the lead from the claimed lane block (`lane/fixed-ports`); it never uses a port the lead did not claim.

## 10. Branch and Worktree
`<key>-shell-layout-routing-guard` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u18.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
