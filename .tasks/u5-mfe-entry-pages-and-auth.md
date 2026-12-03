# Task Spec: u5 mfe-entry-pages-and-auth: MFE entry (behaviours 5, 8-12, 14): build

> Branch: `<key>-mfe-entry-pages-and-auth` (`<key>` = the latest `tickets.tsv` key of slug `mfe-entry-pages-and-auth`, read by the lead at launch; sub-task st3)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st3-u5`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Deliver `mfes/entry`: Home, About, Contact, Signup and Login pages, session start and SHA-256 password hashing (behaviours 5, 8-12, 14).

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st3)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- mfes/entry/**
**Out of scope:**
1. `mfes/entry/package.json` dependency lists and `mfes/entry/modern.config.ts` exposes (st1 only)
2. root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.nvmrc`, root `modern.config.ts` (st1 only; a need is a stop: report DEP-NEEDED to the lead, never install or edit them; a config need after st1 is a stop, never a unit edit: DEP-NEEDED to the lead, who has the conductor merge an st1-scope exception PR before any other pending row (syn3-2))
3. `contracts/**` and `plans/**` (st0 only)
4. every other package, and any import of a path inside another package (a cross-MFE internal import is a Blocking finding)
5. behaviours not listed in section 1
6. e2e/entry.spec.ts (unit u6)
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no stub kept in another package
7. user text (titles, subjects, bodies, comments, names) is rendered as text only, never as HTML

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
`@funglr/shared` repositories, `useStore`, `onChange`; exposed modules of this remote per `contracts/mfe-interfaces.md`; each lives at `mfes/<name>/src/exposed/<Module>.tsx` (created by u2): replace the content, never move the file.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| stubs and standalone host | sub-task st1 (`mfes/entry/standalone/**`, `FUNGLR_STUBS=1`) | fill the stub files of your package only |
| `@funglr/shared` | sub-task st2 | the only data access; import from the package name |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| names | exactly the labels, buttons and texts of the contract | paraphrased labels | `contracts/ui-names.md` |
| data access | only `@funglr/shared` repository calls | opening IndexedDB directly or importing another MFE path | `contracts/data-model.md`, `contracts/mfe-interfaces.md` |
| live update | `useStore`/`onChange` of `contracts/events.md` so a change shows without reload | polling or a reload | `contracts/events.md` |

## 8. Acceptance Criteria
- [ ] Home, About and Contact each render a heading with the page name and some text (5).
- [ ] Signup: labels "First Name", "Last Name", "Email address", "Password"; "Submit" is natively `disabled` until the form is valid (8); a new email creates the user, calls `setSession`, and in the SAME step navigates to `/user/<id>` with router `replace` (9, syn3-1); a duplicate email shows an error message (`role="alert"`) and creates nothing (10).
- [ ] Login: "Submit" `disabled` until valid (11); wrong credentials show "LOGIN FAILED"; right credentials call `setSession` and in the SAME step navigate to `/user/<id>` with router `replace` (12, syn3-1). The redirect of a signed-in visitor away from `/login` and `/signup` belongs to the shell and applies on route entry only; this MFE never navigates to `/dashboard` itself.
- [ ] The password is stored as lowercase-hex SHA-256 via Web Crypto through the repository functions of `@funglr/shared` (14); the plain password is never stored or logged.
- [ ] Stub `standalone/stubs/UserPage.tsx` renders the route `/user/:userId` with the user's "First Last" read through `getUser`, so the landing after signup and login is observable standalone.
- [ ] Unit tests: at least one `*.test.ts(x)` beside the code under `mfes/entry/src`, real assertions, no skipped test.
- [ ] Gate (lint, typecheck, test, build) exits 0 on the head.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U5-OK build entry
```
Done token: `U5-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U5-OK build entry` (exit 0, last stdout line equals the token).
Verifier coverage: gate, a test file, the UserPage stub file and a router `replace` use. Labels, Submit disabled and the landing on `/user/<id>` are covered by the e2e unit u6 of this sub-task.

## 10. Branch and Worktree
`<key>-mfe-entry-pages-and-auth` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u5.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
