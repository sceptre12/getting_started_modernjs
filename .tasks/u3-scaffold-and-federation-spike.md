# Task Spec: u3 scaffold-and-federation-spike: Federation proof: scaffold spec, Playwright harness, singleton probe

> Branch: `<key>-scaffold-and-federation-spike` (`<key>` = the latest `tickets.tsv` key of slug `scaffold-and-federation-spike`, read by the lead at launch; sub-task st1)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st1-u3`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

> First action (wait for the lead's marker, then verify; the wave controller releases this unit at the gate pass of i2, before the install rows can be INSTALLED, so it cannot hold you, and the wait is a lead-written marker handshake): poll `/Users/xavier/delivery/run-1-20261203/st1/INSTALLED-chromium` (non-empty; the lead writes it last, after install-workspace and install-chromium answered INSTALLED and this worktree was cut) with `mkdir -p /Users/xavier/delivery/run-1-20261203/st1; [ -s /Users/xavier/delivery/run-1-20261203/st1/.u3-wait-start ] || date +%s > /Users/xavier/delivery/run-1-20261203/st1/.u3-wait-start; i=0; while [ ! -s /Users/xavier/delivery/run-1-20261203/st1/INSTALLED-chromium ] && [ $i -lt 15 ]; do sleep 30; i=$((i+1)); done; if [ -s /Users/xavier/delivery/run-1-20261203/st1/INSTALLED-chromium ]; then echo READY; elif [ $(( $(date +%s) - $(cat /Users/xavier/delivery/run-1-20261203/st1/.u3-wait-start) )) -ge 3600 ]; then echo EXPIRED; else echo WAITING; fi`, repeating that one command until it prints READY or EXPIRED (run every call with the Bash tool parameter `timeout` set to 600000 ms: the default 120000 ms would cut a 7.5-minute call at 2 minutes; a call that is cut or returns without READY or EXPIRED counts as WAITING, so call again); hard bound is a clock: the first call writes the start time to `/Users/xavier/delivery/run-1-20261203/st1/.u3-wait-start` and EXPIRED prints at 3600 s (60 minutes) with no marker, inside budget_min 180 (120 of work + the 60-minute wait); waiting consumes no fix loop. After READY verify that the st1 sub-task head (`git -C /Users/xavier/delivery/worktrees/run-1-20261203-st1 rev-parse HEAD`, after the install-workspace commit) is an ancestor of this worktree's HEAD (no `ms-playwright` listing check: it already prints `chromium-1255` before the install row; the lead's marker proves the row and `row.sh st1` proves the browser). If EXPIRED printed with no marker or a check fails: run `mkdir -p /Users/xavier/delivery/run-1-20261203/st1/.decisions` and write `/Users/xavier/delivery/run-1-20261203/st1/.decisions/u3.md` (absolute path: the unit worktree may not exist yet or may be re-cut, so a relative path is lost; the lead looks only here) with first line `HOLD-U3 <marker never written | failed check>`, print `HOLD-U3` as the last output line, commit nothing, never print `U3-OK`, and stop.

## 1. Objective
Prove that the shell loads remotes from their own production builds with one instance of `react`, `react-dom`, the router and `@funglr/shared`, provide the Playwright harness and helpers, and leave `e2e/scaffold.spec.ts` asserting only what stays true on the final shell.

## 2. Context Package
- Relevant contracts: `contracts/mfe-interfaces.md`, `contracts/workspace-and-ports.md`, `contracts/events.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st1)
- Dependencies: blocked-by unit u2 (its Integrator item `i2` is merged first)
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- playwright.config.*
- e2e/helpers/**
- e2e/scaffold.spec.ts
- e2e/probe/**
**Out of scope:**
1. changes to any file of unit u2 (a configuration need found here is a fix to u2: report it so the lead reopens u2; you never edit its files)
2. any MFE behaviour
3. `contracts/**`, `plans/**`
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no probe file left in the final tree
7. no `describe` block in a spec

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |
| `contracts/events.md` | change events, session event, cross-tab rule | `contracts/events.md@c013aa0895e6ddc50e5e6e62ff28e85d21fa336f` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
Playwright test API; `@funglr/shared` counter export from unit u2; route `/__probe` of the skeleton.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| workspace, scripts, federation config, stubs | unit u2 (integrated in this sub-task branch) | build on it |
| @playwright/test and chromium | desk INSTALL batch | run `corepack pnpm@9.15.9 exec playwright test` |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| base URL | `E2E_BASE_URL`, default `http://localhost:${FUNGLR_PORT_BASE ?? 41000}` | a hard-coded port | `contracts/workspace-and-ports.md` |
| probe location | `e2e/probe/singleton.probe.ts` with `e2e/probe/playwright.probe.config.ts` (the verifier runs `playwright test -c e2e/probe/playwright.probe.config.ts` from HEAD~1); not collected by the spec run | a probe collected by the spec run | H1 syn3-6 |
| scaffold spec titles | start with `1 ` | any other leading number | brief section 5 step 7 |

## 8. Acceptance Criteria
- [ ] `playwright.config.*` reads `E2E_BASE_URL` (default the composed serve URL on `FUNGLR_PORT_BASE`, 41000 when unset) and has a single `testDir` and `timeout: 60000` with `expect.timeout: 10000`; `e2e/helpers/*.ts` offers a UI signup/login helper and a setup-only seeding helper through `@funglr/shared` repository calls in page context.
- [ ] Singleton probe (syn3-6): `e2e/probe/singleton.probe.ts` loads `/__probe` on the composed serve, asserts the counter of `@funglr/shared` reads the same value from both mounted remotes and that no invalid-hook console error appears. It lives at `e2e/probe/singleton.probe.ts` with its config `e2e/probe/playwright.probe.config.ts` (the verifier runs `playwright test -c e2e/probe/playwright.probe.config.ts` from HEAD~1); `playwright.config.*` sets `testDir` to `e2e` with the default `testMatch` (`*.spec.ts`), so `singleton.probe.ts` is not collected by `pnpm e2e`; the probe config sets its own `testDir` (`e2e/probe`) and `testMatch` (`*.probe.ts`); is committed in one commit and removed by the LAST commit of this unit (`git rm -r e2e/probe`, directly after the proving commit). The probe result goes in your hand-back for the PR description. After any later fix in this unit, restore the commit order so the removal commit is last and `HEAD~1` still holds `e2e/probe` (the verifier runs the probe from `HEAD~1`).
- [ ] `e2e/scaffold.spec.ts` (every title starts with `1 `) keeps only what stays true on the final shell: logged-out `/home` shows the brand "Funglr" and the Home heading from `mfe_entry` (loaded from its own production build); and (syn3-2) a direct `page.goto` and a `page.reload` of a nested path (for example `/compose/text`, which the guard sends to `/login`) return the shell and keep it rendered, not a 404.
- [ ] The same nested-path fallback is shown on one standalone production serve (verifier checks `/signup` on the entry host).
- [ ] Verifier `row.sh st1` passes: gate, composed serve, scaffold spec, nested paths, probe run from `HEAD~1`, probe absent at `HEAD`, ports 41000-41006 refuse after the serve is stopped.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U3-OK st1
```
Done token: `U3-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U3-OK st1` (exit 0, last stdout line equals the token).
The verifier needs `FUNGLR_PORT_BASE` exported by the lead from the claimed lane block (`lane/fixed-ports`); it never uses a port the lead did not claim.

## 10. Branch and Worktree
`<key>-scaffold-and-federation-spike` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u3.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
- the alternative federation tool also fails the spike: stop and report to the lead; no third tool
