# Task Spec: u2 federation-foundation: Composed serve, build checks, MFE count, standalone check and the desk browser scripts

> Branch: `LOCAL-77-ab2-team-a-federation-foundation-u2`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st1-u2`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Write scripts/: the composed serve, the dev helper, the check:build checks (build output, serve, MFE count), the standalone check, scripts/browser-mount-check.mjs and the two desk wrappers; measure which assetPrefix form works.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261`, `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`, `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 4.2 D1 and OD-1, item 7 (scripts)
- Dependencies: u1 integrated (i1): needs the built host and six MFE dists. Last unit of st1.
- Sub-task: st1 (federation-foundation, ticket LOCAL-77); unit ticket LOCAL-77; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e new.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- scripts/**
- apps/host/modern.config.ts
- mfes/*/modern.config.ts
**Out of scope:**
1. Manifests, root configs and the skeleton sources (u1) except the named config lines below, Playwright config and specs (st10-st13).
**Do NOT create:**
1. A `webServer` block or any server started by tests other than the scripts named here.
2. Any script that binds a fixed port 41080-41096 when `FUNGLR_DEV_PORT_BASE` or `FUNGLR_SERVE_PORT_BASE` is set; `standalone-check.mjs` refuses to run when `FUNGLR_SERVE_PORT_BASE` is unset.
3. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
4. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
5. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
6. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261` | TC-3 scripts incl. `check:build`, TC-11 serving layout and fallback | contracts/toolchain.md |
| `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a` | PT-1, PT-2 serve, PT-3 CORS and SPA fallback, PT-4 e2e URL, fixed rows 41080-41096 | contracts/ports.md |
| `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68` | MF-5, MF-6, MF-7 | contracts/mfe-interface.md |
| `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479` | RT-5 deep link fallback, RT-6 failure text | contracts/routes.md |

## 5. Inherited Module API
From u1: root scripts `serve`, `check:build`, `desk:browser-mount`, `desk:e2e` already point at `scripts/serve.mjs`, `scripts/check-build.mjs`, `scripts/desk-browser-mount.mjs`, `scripts/desk-e2e.mjs` (the map is owned by `.tasks/u1-federation-foundation.md` section 5); built host and six MFE dists. This unit owns, as the one document of that interface (this section): `scripts/serve.mjs` (host on base+0 and each remote on base+offset from `FUNGLR_SERVE_PORT_BASE`, default 41090, CORS `*`, SPA fallback), `scripts/count-mfes.mjs` (prints `MFES: 6`), `scripts/standalone-check.mjs <mfe>` (serves that MFE and its MF-6 siblings from `dist` on `FUNGLR_SERVE_PORT_BASE`, GETs `/` for 200, stops the servers, prints one `PASS` or `FAIL <n>` line; builds a missing sibling dist first; the MFE units of st4-st9 call it), `scripts/browser-mount-check.mjs`, `scripts/desk-browser-mount.mjs` and `scripts/desk-e2e.mjs`, and the three tests `scripts/build-output.test.ts`, `scripts/serve.test.ts`, `scripts/count-mfes.test.ts` run by `check:build`.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| built dists | u1 | run `pnpm build` first |
| Playwright package | u1 lockfile (`@playwright/test`) | the browser run is the desk's; the executor never starts Chromium (facts.md:57) |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| desk wrappers | each starts `pnpm serve` on the fixed 41090 block, runs `scripts/browser-mount-check.mjs` (desk-browser-mount) or `pnpm e2e` with `FUNGLR_BASE_URL=http://localhost:41090` (desk-e2e), stops the server, prints exactly one `PASS` or `FAIL <n>` line, exit 0 on PASS | leaves a server running; prints several result lines | architecture.md item 4.2 OD-1 (a) |
| desk-e2e file selection | runs the `e2e/*.spec.ts` files changed against the merge base with `ab2/team-a`; when none changed, all (the final bar) | always the whole suite at a unit gate (owner R203) | plan P10 rule (proposed) |
| second browser-mount run | a non-default base: dev 41061, serve 41071 (lane/d block of the plan port table) | any port outside 41000-41099 | contracts/ports.md PT-1; plan P8 |
| serve layout | seven servers of ports.md; fall back to the single-server layout of TC-11 only if measured to fail, and report the change to the lead | silently switching layout | contracts/toolchain.md TC-11 |
| lane ports (lane/a) | `FUNGLR_DEV_PORT_BASE=41001`, `FUNGLR_SERVE_PORT_BASE=41011`; dev ports base..base+6, serve ports base..base+6; no use of 41000 or of 41080-41096 | the pre-override anchors 41000+20k / 41010+20k (PT-1 lane anchors are ports.lane_base 41001 + 20*k; 41000 is occupied by a leftover process, run-1-20261205 conductor report) | plan P8 port table (ports.lane_base override 41001) against contracts/ports.md PT-1 |

## 8. Acceptance Criteria
- [ ] `pnpm build` then `pnpm check:build` exit 0: build-output, serve (a stopped `mfe_auth` does not blank `/login`: the AN-5 failure text shows, nav and footer still render) and MFE-count checks pass; `count-mfes` prints `MFES: 6` and does not count the host.
- [ ] `pnpm serve` answers 200 on the host serve port and the host renders the stub of one remote from that remote's own port.
- [ ] Items 8 and 9 of the ticket are measured and recorded in the hand-back: `localhost` on both loopback families, deep-link fallback to the host index, which absolute `output.assetPrefix` form works (or the single-server fallback and its report to the lead).
- [ ] `desk:browser-mount` and `desk:e2e` script files exist here and their root entries exist (u1); `scripts/browser-mount-check.mjs` is written but not run by the executor (OD-1).

## 9. Verification Commands
```bash
# criterion 1: build (lane/a row env: remote URLs are baked at build time, TC-11)
FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm build
# criterion 2: check:build (lane/a row of section 7)
FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm check:build
# criterion 3: test
pnpm test
```
Done token: `U2-OK`; verifier: `FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm build && FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm check:build && pnpm test && echo U2-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-77-ab2-team-a-federation-foundation-u2` from the sub-task branch `LOCAL-77-ab2-team-a-federation-foundation` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st1`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u2.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: Blocked on OD-1 for the browser half only: Scenario 4 (`scripts/browser-mount-check.mjs` in Chromium) is run by the desk after the conductor adds the `browser-mount` and `e2e` lines to the repo profile `desk_commands` (plan P10 conductor step C3); it is not a condition of this unit's merge and is a gate of st11-st13. Lane: uses lane/a only for its own serve checks, with bases from the plan port table (dev base 41001, serve base 41011), never 41000 and never 41080-41096. This unit edits only the `output.assetPrefix` and remote-URL lines of `apps/host/modern.config.ts` and `mfes/*/modern.config.ts`, which u1 owns, after i1.

blocked on OD-1: the browser half of Scenario 4 only (not a condition of this unit's merge); the hold lifts when the refresh has landed (OD-1 option (a)).

## 12 Carried review rows (plan review r1)
- PLAN-R1-2 | Medium | The desk wrappers `desk-browser-mount.mjs` and `desk-e2e.mjs` are started by the desk with no environment, so no document says how the second browser-mount run (dev 41061, serve 41071 per Scenario 4) gets its bases, nor whether the wrapper builds first; `dist/` is git-ignored and `pnpm serve` never rebuilds. | fix: In T2 section 5/7 (and the matching one-line text of C3 in dispatch-plan P10) state: `desk-browser-mount.mjs` runs `pnpm build` if any `dist/static/remoteEntry.js` is missing, then performs run 1 on the fixed 41090 block and run 2 with `FUNGLR_DEV_PORT_BASE=41061 FUNGLR_SERVE_PORT_BASE=41071` inside the same invocation, stops every server it started, and prints exactly one `PASS` or `FAIL <n>` line (`FAIL` if either run fails); say the same for `desk-e2e.mjs` (build first when `dist` is absent). Change C3 (iii) to "one desk browser-mount run (it contains both runs)". | record: /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
- PLAN-R1-3 | Medium | Scripts other units depend on have no check in u2's done condition or test plan (`scripts/standalone-check.mjs`, `scripts/desk-browser-mount.mjs`, `scripts/desk-e2e.mjs`, the `dev` helper); section 5 omits `scripts/check-build.mjs`, which T1 section 5 names as the target of `check:build`. | fix: Add to u2 section 8/9 and to the u2 verifier: run `node scripts/standalone-check.mjs auth` (with the lane/a env of R1-1) once as part of `check:build` or as a named step, and a unit test for the changed-spec selection of `desk-e2e.mjs` (git merge-base against `ab2/team-a`, falls back to all specs) under `scripts/*.test.ts`; add `scripts/check-build.mjs` (and the `dev` helper if kept) to the owned-file list of T2 section 5; add the matching rows to test-plan.md A1 "federation-foundation". | record: /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
- PLAN-B2-1 | Medium | DISCHARGED (fix round 3, option V, text only): the u2 and u4-u10 verifiers now put the lane env on the build (P4 rows, section 9 and Done verifier, st1/st3-st9 01-build), done tokens unchanged; TC-11 unchanged. Original finding: the u2 done_condition runs `pnpm build` with no lane port variables, so remote URLs baked at build time use the default 41090 block and the lane check fails or touches the fixed block (same order in u5-u10) | fix: in u2 section 5 (`.tasks/u2-federation-foundation.md`) state which form the unit uses, and in the u2 verifier put the lane env on the build too: `FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm build && FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm check:build && pnpm test && echo U2-OK`, identical in P4 line 55, the st1 01-build u2 item and task :72/:66; for u5-u10 either prefix the same lane env on their `pnpm --filter <pkg> build` or add one sentence to each section 5/7 that remote URLs are resolved at runtime and never baked at build time (pick one rule, say it once in u1 section 5 as owner of the URL source). | record: /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
- PLAN-B2-2 | Medium | the A2 note has the lead run `pnpm check:build` with no port variables, so concurrent leads bind the same default block 41090-41096 that belongs to u16 and the desk e2e jobs | fix: in test-plan.md A2 note append "run with the lane bases of the sub-task's own lane (`FUNGLR_DEV_PORT_BASE=<anchor> FUNGLR_SERVE_PORT_BASE=<anchor+10>` from P8: st3 and st7 lane/a, st4 and st8 lane/b, st5 and st9 lane/c, st6 lane/d), never the default block; on the integrated head the gating row bar-check-build keeps the lane/fixed rule"; add the same clause to P10 (one line) so the lead's run and the P8 claim rule agree. | record: /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
- PLAN-B2-3 | Medium | C3 (iii) `browser-mount` named run has no worktree of the integrated head, no desk INSTALL and no P10b rows, so the Scenario 4 proof has no runnable path | fix: in C3 (iii) add the steps in order: create a worktree of `ab2/team-a` at the integrated head (path `/Users/xavier/delivery/worktrees/run-1-20261205-integrated`, after a desk `fetch`), send one desk INSTALL `corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts` for it, then `NAMED-RUN <id> | <that worktree> | <head sha> | browser-mount`; add the matching P10b rows (INSTALL by pipeConductor to pipeRunDesk12, kind install; desk `fetch` by pipeConductor, kind desk-verb) and register the worktree in catalog.tsv for delivery-cleanup. | record: /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
