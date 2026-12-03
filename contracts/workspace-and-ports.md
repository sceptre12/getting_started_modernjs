owner: contracts/workspace-and-ports.md
consumers: st1 scaffold; st3-st10; README
version: 1

# Workspace layout, ports and scripts (single definition)

Layout: root = the host shell (Modern.js app, replaces the 4 demo entries in `src/`); `mfes/entry`, `mfes/compose`, `mfes/posts`, `mfes/engage`, `mfes/profiles`, `mfes/feed`; `packages/shared` (`@funglr/shared`); `e2e/` (Playwright specs); `pnpm-workspace.yaml` lists `mfes/*` and `packages/*`. Root `package.json` gets `"packageManager": "pnpm@9.15.9"`; `.nvmrc` becomes Node 24.

Fixed ports (Team A range 41000-41099; only these are fixed, claimed by the dispatch plan before launch):
| service | port |
|---|---|
| shell (composed app, `pnpm serve`) | 41000 |
| `mfe_entry` | 41001 |
| `mfe_compose` | 41002 |
| `mfe_posts` | 41003 |
| `mfe_engage` | 41004 |
| `mfe_profiles` | 41005 |
| `mfe_feed` | 41006 |
Dev servers use the same port as the matching serve. Lane block k (k = 1..8) is base `41000+10k`, ports base..base+6 (41010-41016 ... 41080-41086), claimed as a whole block by the dispatch plan; env `FUNGLR_PORT_BASE` (default 41000) maps shell = base, remotes `mfe_entry`..`mfe_feed` = base+1..base+6; remote entry URLs of a composed serve resolve at runtime from `FUNGLR_PORT_BASE`. The fixed ports 41000-41006 are used only by st1, st9, st10 and the clean-clone bar, serially, with no parallel row alive. Every number stays inside 41000-41099.

Root scripts (all exit 0 on success): `lint`, `typecheck`, `test`, `build` (shell and every MFE), `serve` (serves the composed production build: shell on 41000 and the six remote builds on their ports), `e2e` (Playwright against the running `pnpm serve`), `dev`. Each package has `build`, `dev`, `serve`, `test`, `typecheck`; standalone run: `pnpm --filter <package name> dev|serve`.
