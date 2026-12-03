# Task Spec: u17 shell-layout-routing-guard: Shell: layout, nav, footer, route table, guard (build)

> Branch: `<key>-shell-layout-routing-guard` (`<key>` = the latest `tickets.tsv` key of slug `shell-layout-routing-guard`, read by the lead at launch; sub-task st9)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st9-u17`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Deliver the host shell under `src/`: layout, nav in both states, footer, route table with guard and redirects, deep links, session persistence and Log Out (behaviours 1-4, 6, 7, 13).

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st9)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- src/**
**Out of scope:**
1. `e2e/shell.spec.ts` (unit u18)
2. root `package.json`, lockfile, workspace file, `.nvmrc`, root `modern.config.ts` (st1 only; remote map entries are already registered; a config need after st1 is a stop, never a unit edit: DEP-NEEDED to the lead, who has the conductor merge an st1-scope exception PR before any other pending row (syn3-2))
3. `contracts/**`, `plans/**`
4. any MFE package
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no ambient remote declaration under `src/` (the types live in `packages/shared/src/remotes.d.ts`)
7. the temporary `/__probe` route and its components must be removed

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
`@modern-js/runtime` router; remote modules per `contracts/mfe-interfaces.md`; `@funglr/shared` session functions.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| six real remotes, merged and built | sub-tasks st3-st8 (rebased onto ab/team-a before the gate) | load them through the registered remote names |
| `@funglr/shared` | st2 | session via `getSessionUserId`, `onSession`, `clearSession` |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| names | exactly the labels, buttons and texts of the contract | paraphrased labels | `contracts/ui-names.md` |
| route table | exactly the table of the contract (12 paths plus the `/` redirect, redirects `/` and unknown to `/home`, logged-out to `/login`) | extra or missing routes | `contracts/ui-names.md` |
| signed-in redirect | applies on route entry only (direct load or link), never on a `funglr:session` event | redirect on a session event mid-submit | H1 syn3-1 |
| footer | "© Copyright 2058, Funglr Corporation" only when logged out | footer when logged in | `contracts/ui-names.md` |

## 8. Acceptance Criteria
- [ ] Nav: brand "Funglr" linking to `/home`; logged out: Home, About, Contact, SignUp, Login; logged in: Profile page, User Dashboard, People, Log Out (1-3). Footer only when logged out (4).
- [ ] Route table of `contracts/ui-names.md` implemented with each path mapped to its remote module; `/` and unknown paths go to `/home`; a logged-out visit to a logged-in route goes to `/login` (6); every route works on direct load and on refresh (7).
- [ ] Signed-in redirect (syn3-1): a signed-in visitor on `/login` or `/signup` is sent to `/dashboard` on route entry only (direct load, link click); the shell does not redirect on a `funglr:session` event while the entry remote is mid-submit, so signup or login ends on `/user/<id>` (the entry remote navigates there with router `replace`).
- [ ] Session survives a reload; "Log Out" clears it and goes to `/home` (13).
- [ ] The `/__probe` route of the skeleton is removed; every route loads its remote from the remote's own build.
- [ ] Unit tests beside the code under `src` (guard, nav state); gate exits 0.
- [ ] `src/.eslintrc.js` carries no `eslint-disable` comment (delete the comment or rewrite the file without it; the root `.eslintrc.js` keeps its rules, none weakened); `grep -rnE 'eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error' --include=*.ts --include=*.tsx --include=*.js . --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git` prints nothing (the bar, syn3-5).

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U17-OK build shell
```
Done token: `U17-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U17-OK build shell` (exit 0, last stdout line equals the token).
Verifier coverage: gate, a test file, absence of `/__probe` in `src`, every route path and the footer text present in `src`. Routing behaviour is covered by the e2e unit u18 of this sub-task.

## 10. Branch and Worktree
`<key>-shell-layout-routing-guard` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u17.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
