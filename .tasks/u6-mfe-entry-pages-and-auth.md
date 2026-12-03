# Task Spec: u6 mfe-entry-pages-and-auth: MFE entry (behaviours 5, 8-12, 14): e2e

> Branch: `<key>-mfe-entry-pages-and-auth` (`<key>` = the latest `tickets.tsv` key of slug `mfe-entry-pages-and-auth`, read by the lead at launch; sub-task st3)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st3-u6`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Write `e2e/entry.spec.ts` for behaviours 5, 8, 9, 10, 11, 12 and 14 against the entry standalone host.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/ui-names.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st3)
- Dependencies: blocked-by unit u5 (its Integrator item `i5` is merged first)
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- e2e/entry.spec.ts
**Out of scope:**
1. any file other than `e2e/entry.spec.ts`
2. the build unit's files (a defect found in them is reported to the lead as a fix to u5, not edited here)
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no `describe` block, no title without a leading behaviour number
5. no network call, no fixed sleeps longer than 250 ms (use Playwright auto-waiting and `expect`)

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
Playwright test API, helpers of st1.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| Playwright config and helpers | sub-task st1 (`playwright.config.*`, `e2e/helpers/**`) | import the helpers, do not copy them |
| standalone host of this MFE with stubs | built by the verifier with `FUNGLR_STUBS=1` and served on `FUNGLR_PORT_BASE` + index | set `E2E_BASE_URL`; never hard-code a port |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| title rule | every leaf title starts with its behaviour number | describe-prefixed or unnumbered titles | brief section 5 step 7 |
| port | read `E2E_BASE_URL` | a literal port | `contracts/workspace-and-ports.md` |

## 8. Acceptance Criteria
- [ ] Test titles start with 5, 8, 9, 10, 11, 12 or 14, for example "5 home about and contact show their headings", "8 signup submit is disabled until the form is valid", "9 signup with a new email lands on /user/<id>", "10 a duplicate email shows an error and creates nothing", "11 login submit is disabled until valid", "12 login with right credentials lands on /user/<id>", "12 wrong credentials show LOGIN FAILED", "14 the stored password is a SHA-256 hash, not plain text".
- [ ] syn3-1: tests 9 and 12 assert the browser ends on `/user/<id>` after signup and after login (router `replace`: Back does not return to the form); the composed shell case is owned by u18.
- [ ] syn3-1 Back check: tests titled `9 after signup the Back button does not return to /signup` and `12 after login the Back button does not return to /login` click Back and assert the URL is not the form (the verifier requires both titles).
- [ ] Test 14 reads the stored record from IndexedDB in page context as an assertion only (named in the spec header); the signup itself is typed through the UI.
- [ ] e2e rules (architecture.md item 7 (f), brief section 5 step 7): real Playwright clicks and typing only; no `dispatchEvent`, no `element.click()` in page JS, no `force: true`, no `.only`, no `test.skip`/`fixme`; page-context seeding through `@funglr/shared` repository calls is allowed for setup only, never for the action under test, and is named in the spec file header; every leaf test title starts with its behaviour number (1-35) and there is no `describe` prefix; the same test must pass against the standalone stub host and against the real remote.
- [ ] The spec passes on the standalone host with stubs (verifier) and is written so it also passes on the composed build with real remotes (st10 reruns it).
- [ ] No `.click()` (or `.focus()`, `.submit()`, `.requestSubmit()`) inside any `evaluate`, `evaluateAll`, `evaluateHandle`, `$eval` or `$$eval` callback; real Playwright locator actions only (brief step 7; the verifier greps single and multi-line forms).

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U6-OK e2e entry e2e/entry.spec.ts
```
Done token: `U6-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U6-OK e2e entry e2e/entry.spec.ts` (exit 0, last stdout line equals the token).
The verifier needs `FUNGLR_PORT_BASE` exported by the lead from the claimed lane block (`lane/e2e-a`); it never uses a port the lead did not claim.

## 10. Branch and Worktree
`<key>-mfe-entry-pages-and-auth` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u6.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
