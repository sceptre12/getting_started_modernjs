# Task Spec: u1 federation-foundation: Workspace, pins, manifests, lockfile, host and six MFE skeletons

> Branch: `LOCAL-77-ab2-team-a-federation-foundation-u1`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st1-u1`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Turn the single-package demo repo into the pnpm workspace with the host skeleton and six MFE skeletons: pins, manifests, shared configs, unit-test setup, root scripts block, demo removal, the federation wiring and the committed lockfile.

## 2. Context Package
- Relevant contracts: `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`, `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a`, `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (host and MFE rows), 4.1, 4.2 D1 and D2, 5 and 7
- Dependencies: None before it in st1: it is the head of the chain and every later unit builds on its head. Needs the desk for the first INSTALL (non-frozen workspace add) and for later frozen restores. Blocks u2.
- Sub-task: st1 (federation-foundation, ticket LOCAL-77); unit ticket LOCAL-77; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- package.json
- pnpm-workspace.yaml
- pnpm-lock.yaml
- .nvmrc
- .eslintrc.js
- tsconfig.json
- tsconfig.base.json
- vitest.config.ts
- vitest.setup.ts
- .gitignore
- modern.config.ts
- src/**
- e2e/tsconfig.json
- apps/host/**
- mfes/**
- packages/shared/package.json
- packages/shared/tsconfig.json
- packages/shared/src/index.ts
- packages/shared/src/remotes.d.ts
**Out of scope:**
1. `scripts/**` (u2), Playwright config and specs (st10-st13), README, AB-REPORT.
2. Real feature code of any MFE, the data layer (st2), the host pages, guard and route table (st3).
**Do NOT create:**
1. `scripts/**` files (u2 owns them): this unit only names them in the root `package.json` scripts.
2. Any real feature behaviour: stubs only, typed by MF-3; a seventh MFE folder or any `@funglr/mfe-*` import between MFEs (MF-4).
3. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
4. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
5. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/toolchain.md@2e045938f633aedc4fc9edee68b428dbbacc6261` | TC-1 pins, TC-2 layout, TC-3 root scripts, TC-4 per-package scripts, TC-5 vitest setup and include globs, TC-7 dependencies, TC-9 no rule off, TC-10 remote settings, TC-11 serving layout | contracts/toolchain.md |
| `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68` | MF-1 remote entry, MF-2, MF-3 props, MF-4 ESLint no-restricted-imports, MF-5 standalone and no-session behaviour, MF-6 consumption map, MF-8 remotes.d.ts stub | contracts/mfe-interface.md |
| `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a` | PT-1 environment variables, PT-5 range | contracts/ports.md |
| `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479` | RT-1 route-to-remote map used by the host stub route | contracts/routes.md |

## 5. Inherited Module API
Nothing is inherited at runtime except Modern.js 2.58.2 (`@modern-js/app-tools`, `@modern-js/runtime`), React ~18.2, TypeScript ~5.0, husky and lint-staged already in the base `package.json`. This unit creates the workspace that every later unit inherits. Script names it defines are the cross-unit contract with u2 (this section is the one owning document of that map): `serve` -> `node scripts/serve.mjs`; `check:build` -> `node scripts/check-build.mjs`; `desk:browser-mount` -> `node scripts/desk-browser-mount.mjs`; `desk:e2e` -> `node scripts/desk-e2e.mjs`; `e2e` -> `playwright test`; `lint`, `typecheck`, `test`, `build` per TC-3 (root `build` builds the host and the six MFEs). The host reads remote URLs from a config derived from `FUNGLR_SERVE_PORT_BASE`, never from `location`, storage or user input (TC-11).
URL source rule (F1; owner of the URL source is this unit; the one rule is `contracts/toolchain.md` TC-11): remote URLs and `assetPrefix` are resolved at BUILD time from `FUNGLR_SERVE_PORT_BASE` (default block 41090 when unset) and baked into the build output; a lane unit exports the same lane `FUNGLR_DEV_PORT_BASE` and `FUNGLR_SERVE_PORT_BASE` on the build that its check serves. u4-u10 carry a pointer to this rule.
Demo seed (F5; `contracts/mfe-interface.md` MF-5): this unit renders the `Start demo session` button on each MFE index page as a stub with a no-op click handler, because `packages/shared/src/index.ts` is handed over empty and `seedDemoUser()` is owned by u3; u5-u10 wire the stub to `seedDemoUser()` once u3 has landed. No MFE hashes a password itself.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| Node 24.18.0 and pnpm 9.15.9 | profile `node.prefix_cmd`, `corepack pnpm@9.15.9` | use these; the dev shell Node may differ (facts.md:11, :12) |
| Modern.js 2.58.2, React ~18.2, TypeScript ~5.0 | base `package.json` | keep; do not upgrade Modern.js (TC-8) |
| husky pre-commit and lint-staged | `.husky/pre-commit`, base `package.json` `lint-staged` | keep; guard `prepare` (`husky install || true` style) and record the choice (TC-1) |
| desk INSTALL | the lead sends it for you: first request manager `pnpm`, non-frozen workspace add with exact versions, `--ignore-scripts`; later restores `corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts` | you cannot install: write every manifest, hand back `INSTALL-NEEDED` with the spec and stop; the lead sends the INSTALL and relaunches you in the same worktree |
| Spike result | facts.md:51-57 of the plan folder | plugin `@module-federation/enhanced/rspack` 2.9.7 through `tools.rspack`; `@module-federation/modern-js` crashes on 2.58.2 |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| `.nvmrc` | `24.18.0` | `lts/hydrogen` (the base value) | contracts/toolchain.md TC-1 |
| `packageManager` | `pnpm@9.15.9` | unset or another version | contracts/toolchain.md TC-1 |
| federation tool | `@module-federation/enhanced` 2.9.7, `rspack` entry, appended through `tools.rspack`, bundler `experimental-rspack` | `@module-federation/modern-js` (crashes on 2.58.2) | `facts.md:52` of PLANS_DIR (plugin, `tools.rspack`, bundler `experimental-rspack` measured by Spike spike-mf); `facts.md:25` (base `modern.config.ts` already has bundler `experimental-rspack`); contracts/toolchain.md TC-7, TC-10 cite facts.md:52 for the plugin and remote settings but do not state the bundler value themselves |
| remote settings | `src/routes/layout.tsx`, `dts: false`, `output.disableTsChecker: true` | no layout file (build fails) | contracts/toolchain.md TC-10 |
| exposed modules | auth `./App`; compose `./App`, `./ComposeBar`; post `./App`, `./PostCard`; comments `./App`, `./Comments`; profile `./App`; feed `./App` | extra or missing exposes | contracts/mfe-interface.md MF-3 |
| remote entry | `dist/static/remoteEntry.js` in each of exactly six MFEs | a seventh entry or a missing one | contracts/mfe-interface.md MF-1 |
| no-session text | `Start demo session` button; `Start a demo session from the index page` | blank page or a crash | contracts/mfe-interface.md MF-5 |
| remote URL source | `FUNGLR_SERVE_PORT_BASE`-derived config | `location`, storage or user input | contracts/toolchain.md TC-11 |
| port range | all ports inside 41000-41099; the demo `dev.port` 3001 removed | any port outside the range | contracts/ports.md PT-5 |

## 8. Acceptance Criteria
- [ ] `.nvmrc` holds 24.18.0 and `package.json` has `packageManager` `pnpm@9.15.9`.
- [ ] The workspace file lists `apps/*`, `mfes/*`, `packages/*`; the host, six MFE and shared manifests exist with the scripts of TC-3 and TC-4.
- [ ] Six MFE folders each with `src/routes/layout.tsx`, a standalone entry and index page per MF-5, stub exposed modules typed by MF-3 and one placeholder test file; the host loads one stub remote at runtime from that remote's own origin and port.
- [ ] Root `lint` leaves `git status` clean; root `typecheck` exits 0 and includes `e2e/tsconfig.json`; `test` and `build` exit 0 and six `mfes/*/dist/static/remoteEntry.js` exist.
- [ ] `vitest.config.ts` has the TC-5 include globs and `setupFiles` pointing at `vitest.setup.ts`; ESLint `no-restricted-imports` blocks MF-4 violations with no rule turned off.
- [ ] The demo entries and the root `modern.config.ts` are removed; no port outside 41000-41099 remains.
- [ ] The lockfile is written by the desk INSTALL and `corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts` restores it.
- [ ] Carried rows R1-21 and R1-22 are discharged in the hand-back.

## 9. Verification Commands
```bash
# criterion 1: pins
grep -qx 24.18.0 .nvmrc && grep -q 'packageManager.*pnpm@9.15.9' package.json
# criterion 2: lint
pnpm lint && git diff --quiet
# criterion 3: typecheck
pnpm typecheck
# criterion 4: test
pnpm test
# criterion 5: build and count
pnpm build && ls mfes/auth/dist/static/remoteEntry.js mfes/compose/dist/static/remoteEntry.js mfes/post/dist/static/remoteEntry.js mfes/comments/dist/static/remoteEntry.js mfes/profile/dist/static/remoteEntry.js mfes/feed/dist/static/remoteEntry.js
```
Done token: `U1-OK`; verifier: `grep -qx 24.18.0 .nvmrc && grep -q 'packageManager.*pnpm@9.15.9' package.json && pnpm lint && pnpm typecheck && pnpm test && pnpm build && ls mfes/auth/dist/static/remoteEntry.js mfes/compose/dist/static/remoteEntry.js mfes/post/dist/static/remoteEntry.js mfes/comments/dist/static/remoteEntry.js mfes/profile/dist/static/remoteEntry.js mfes/feed/dist/static/remoteEntry.js && git diff --quiet && echo U1-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-77-ab2-team-a-federation-foundation-u1` from the sub-task branch `LOCAL-77-ab2-team-a-federation-foundation` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st1`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u1.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: Lockfile: `pnpm-lock.yaml` is a sensitive path of the profile; the plan grants it to this unit only (P13 `grant.st1.1`). The lockfile is written by the desk INSTALL, not by hand. `modern.config.ts` and `src/**` are removed with `git rm`. Gate note: this single unit carries the whole skeleton so that its head passes the full gate command (`pnpm lint && pnpm typecheck && pnpm test && pnpm build`); a split would leave a head whose `pnpm build` fails. No browser run here: the browser mount (Scenario 4) is proved by u2's `scripts/browser-mount-check.mjs`, run by the desk, blocked on OD-1. Size: this unit is larger than the profile median (`durations.unit_median_min` 20); the lead treats `budget_min` as the median, not a hard stop.

Carried review rows (stage 2 `review-architecture.md`, carried Mediums; owner R236):
- R1-21 | Medium | record the exact resolved versions of vitest, jsdom, Testing Library, fake-indexeddb, @playwright/test and @rspack/core, and the @types handling, in this unit's hand-back and in the lockfile (the lockfile is this unit's output); readme-docs (st14) cites them; contracts/toolchain.md TC-7 stays "chosen at install time" (a contract edit would change the pin every draft cites) | carried u1 | /Users/xavier/delivery/run-1-20261205/review/architecture/fix-architecture-r1-20261205.md
- R1-22 | Medium | first step of this unit: record `node -v` and `corepack pnpm@9.15.9 --version`, rerun the spike build under pnpm 9.15.9 (the Spike ran pnpm 11, facts.md:56) and stop on a mismatch | carried u1 | /Users/xavier/delivery/run-1-20261205/review/architecture/fix-architecture-r1-20261205.md

## 12 Carried review rows (plan review r1)
(Section number 11 is already used by "Decision Gate Reminder"; this is the next free number.)
- PLAN-B2-1 | Medium | DISCHARGED (round 3, option V, text only), pointer only, owner row u2 section 12: the build of this unit runs with the lane env and the URL rule of section 5 (TC-11): remote URLs are baked at build time from `FUNGLR_SERVE_PORT_BASE`, so a lane check serves a build made with the same lane bases | pointer only (u1 owns the TC-11 rule text); see u2 section 12 for the verifier text | /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
- PLAN-R1-4 | Medium | AC "root typecheck includes `e2e/tsconfig.json`" can fail with TS18003/TS18002 because u1 may create no `.ts` under `e2e/` | fix: In T1 section 3/8 and P4/P5, either add one placeholder source path owned by u1 (for example `e2e/placeholder.d.ts`, added to the u1 scope globs in P4, P5 row 1 and `## 3` of T1) or state in T1 section 5 that the root typecheck script skips `e2e/tsconfig.json` while `e2e/**/*.ts` is empty; pick one and say it once. | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
- PLAN-R1-5 | Medium | four of u1's eight acceptance criteria (AC 3, 5, 6, 7) have no command in section 9 or in the verifier | fix: Add to T1 section 9 and to the u1 verifier (P4 cell, W1 line 10, T1 verifier line, identical text) cheap deterministic checks, for example: `test ! -e modern.config.ts && test ! -e src && ! grep -rn '3001' --include='*.ts' --include='*.json' --include='*.mjs' apps mfes packages package.json && grep -q 'no-restricted-imports' .eslintrc.js && grep -q 'setupFiles' vitest.config.ts` and name the browser-side AC 3 as covered by u2 Scenario 4 rather than u1. | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
- PLAN-R1-6 | Medium | carried R1-22 tells u1 to rerun a spike build whose tree no longer exists on disk; dispatch-plan.md:385 is stale | fix: Reword R1-22 in T1:123 and in the P10c unmeasured bullet to: "first step: record `node -v` and `corepack pnpm@9.15.9 --version`; after the desk INSTALL, rebuild the u1 skeleton (host and one MFE) under pnpm 9.15.9 and record that it builds (the Spike tree no longer exists on disk; its results are facts.md:51-55); stop on a mismatch with facts.md:52"; reword dispatch-plan.md:385 to say the three catalog rows point at a path that no longer exists (the conductor releases them under `delivery-cleanup`). | /Users/xavier/delivery/run-1-20261205/review/plan/doc-reviewer-plan-r1-20261205.md
