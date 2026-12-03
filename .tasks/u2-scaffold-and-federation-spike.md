# Task Spec: u2 scaffold-and-federation-spike: Workspace scaffold, shell skeleton, federation config, standalone hosts

> Branch: `<key>-scaffold-and-federation-spike` (`<key>` = the latest `tickets.tsv` key of slug `scaffold-and-federation-spike`, read by the lead at launch; sub-task st1)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st1-u2`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Create the pnpm workspace (root shell, six MFE packages, `@funglr/shared` skeleton), the root scripts, the federation configuration, the standalone hosts with the `FUNGLR_STUBS` switch, and one real smoke test per package, so the gate passes.

## 2. Context Package
- Relevant contracts: `contracts/workspace-and-ports.md`, `contracts/mfe-interfaces.md`, `contracts/events.md`, `contracts/data-model.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st1)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- package.json
- pnpm-workspace.yaml
- pnpm-lock.yaml
- .nvmrc
- modern.config.ts
- tsconfig*.json
- .eslintrc.js
- .gitignore
- .prettierrc
- src/**
- mfes/**
- packages/shared/**
- vitest.config.*
- scripts/**
**Out of scope:**
1. any MFE behaviour (the stubs only render the contract names)
2. `e2e/**`, `playwright.config.*` (unit u3)
3. `contracts/**` and `plans/**` (st0 only)
4. installing an external dependency (the desk INSTALL batch ran in the st1 sub-task worktree and was committed there by the conductor before this unit; your worktree is cut from that head; a further external package is DEP-NEEDED to the lead)
**Do NOT create:**
1. no new external dependency (INSTALL goes through the desk); you own `package.json` and `pnpm-lock.yaml`, so you may edit scripts, workspaces and `packageManager`, and run `corepack pnpm@9.15.9 install --no-frozen-lockfile --ignore-scripts` only to link the importers of your own new workspace packages (`mfes/*`, `packages/shared`); the lockfile may change for those importers and nothing else. After i2 the desk row `install-workspace` (`install --lockfile-only`) refreshes it once more and the conductor commits it on the st1 branch
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no `--passWithNoTests`
7. no ambient remote declaration under `src/` (the one declaration file is `packages/shared/src/remotes.d.ts`)

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |
| `contracts/events.md` | change events, session event, cross-tab rule | `contracts/events.md@c013aa0895e6ddc50e5e6e62ff28e85d21fa336f` |
| `contracts/data-model.md` | types, repository API, limits | `contracts/data-model.md@e23134aed42b459421c501cdb27e7dabb68d71e9` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
Modern.js 2.58.2 app-tools (rspack), `@modern-js/runtime` router; federation plugin per the spike; `@funglr/shared` skeleton exports a counter used by the probe.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| @module-federation/modern-js (or the alternative), vitest, jsdom, @testing-library/react, fake-indexeddb, @playwright/test | desk INSTALL batch (architecture.md item 4), run in the st1 sub-task worktree and committed there (`package.json`, `pnpm-lock.yaml`) before the unit starts; this worktree is cut from that head | use them, do not install your own |
| Node 24.18.0, pnpm 9.15.9 | repo-profile node.prefix_cmd; `corepack pnpm@9.15.9` | every shell call |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| ports | shell 41000, mfe_entry 41001, mfe_compose 41002, mfe_posts 41003, mfe_engage 41004, mfe_profiles 41005, mfe_feed 41006, all `FUNGLR_PORT_BASE + index` | a literal port in a built remote entry URL | `contracts/workspace-and-ports.md` |
| package names | `@funglr/mfe-<name>`, `@funglr/shared` | any other scope | `contracts/mfe-interfaces.md` |
| remote names | `mfe_entry`, `mfe_compose`, `mfe_posts`, `mfe_engage`, `mfe_profiles`, `mfe_feed` | camel-case or hyphenated names | `contracts/mfe-interfaces.md` |

## 8. Acceptance Criteria
- [ ] Root scripts `lint`, `typecheck`, `test`, `build` (shell and every MFE), `serve` (composed production build: shell on base, six remote builds on base+1..base+6), `e2e`, `dev` exist; root `package.json` has `"packageManager": "pnpm@9.15.9"`; `.nvmrc` is `24.18.0`; `pnpm-workspace.yaml` lists `mfes/*` and `packages/*`.
- [ ] The four demo entries under `src/` are replaced by a shell skeleton that loads one remote from its own production build, plus a temporary route `/__probe` mounting two remotes that read the shared counter of `@funglr/shared` (used only by the unit u3 probe; st9 replaces `src/**`). `react`, `react-dom`, the router and `@funglr/shared` are `singleton: true` in the root `modern.config.ts`; the root config registers all six remotes.
- [ ] Every `FUNGLR_PORT_BASE` use: env `FUNGLR_PORT_BASE` (default 41000) maps shell = base, remotes = base+1..base+6 for every dev, serve and Playwright port; remote entry URLs of the composed serve resolve at runtime from the base, not from a build-time literal (syn3-10; the verifier greps every `dist` directory for `localhost:410xx` and fails on a hit).
- [ ] Serve history fallback: `pnpm serve` (composed) and each package's `serve` answer 200 with the shell (or host) HTML for a nested path on direct load and on refresh (syn3-2). A configuration need found after this sub-task merges is a stop for that row, merged as an st1-scope exception PR before any other pending row.
- [ ] Each `mfes/<name>` has package `@funglr/mfe-<name>`, scripts `build`, `dev`, `serve`, `test`, `typecheck`, its own `modern.config.ts` exposing every module of the contract for that remote as a stub component, and a standalone host (`standalone/`) that mounts its routes (syn3-7); every exposed module `./<Module>` points at `mfes/<name>/src/exposed/<Module>.tsx`, and later rows replace the content and never move the file.
- [ ] Stub switch (syn3-7): env `FUNGLR_STUBS=1` makes the config alias each consumed foreign remote module to `standalone/stubs/<Module>.tsx` of that package; the placeholders are created here for: entry `UserPage`; compose `Dashboard`; posts `CommentThread`, `LikeButton`, `ReblogButton`, `NotesCount`; profiles `PostCard`; feed `ComposeBar`, `PostCard`, `UserPage`, `PeoplePage`; engage none. The stub file names `UserPage` and `PeoplePage` are standalone stand-ins for the contract modules `mfe_profiles/Profile` and `mfe_profiles/People` (`contracts/ui-names.md` route table); the config maps each contract module to its stub file by that pairing, not by identical names. Without the switch the real remotes are loaded. Rows fill those files only. UserPage (entry), Dashboard (compose), UserPage and PeoplePage (feed) are standalone-only route stand-ins mounted by that package's own standalone router; they have no remote-map entry, no alias and no real-remote mode; the alias and remote map cover only the consumptions listed in `contracts/mfe-interfaces.md:19`.
- [ ] Each package (shell, six MFEs, shared) has a `test` script and one real passing smoke test; no `--passWithNoTests`, no skipped test; root `lint` covers shell, `mfes/*`, `packages/*` and `e2e`; `.gitignore` also ignores `playwright-report/` and `test-results/`; `git status` is clean after `pnpm lint` and `pnpm build`.
- [ ] The federation tool used (proposed `@module-federation/modern-js`; alternative `@module-federation/enhanced`) is reported in your hand-back for the PR description; do not edit `contracts/` or `plans/`.
- [ ] `src/.eslintrc.js` carries no `eslint-disable` comment (delete the comment or rewrite the file without it; the root `.eslintrc.js` keeps its rules, none weakened); `grep -rnE 'eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error' --include=*.ts --include=*.tsx --include=*.js . --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git` prints nothing (the bar, syn3-5).

## 9. Verification Commands
```bash
# federation structure is checked at grep level only (root `singleton: true`, six remotes registered, each MFE config exposes and has a standalone host; runtime proof is the u3 probe in st1)
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U2-OK gate
```
Done token: `U2-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U2-OK gate` (exit 0, last stdout line equals the token).
Verifier coverage: `row.sh gate` runs the gate plus the mechanical scaffold checks (root scripts, packageManager, `.nvmrc`, workspace file, package names, `FUNGLR_PORT_BASE` use, stub placeholder files). The serve nested-path fallback and the stub aliasing are proven by `row.sh st1` (unit u3) and the e2e units of st3-st8.

## 10. Branch and Worktree
`<key>-scaffold-and-federation-spike` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u2.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
- the alternative federation tool also fails the spike: stop and report to the lead; no third tool
