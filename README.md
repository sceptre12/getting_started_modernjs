# funglr (Modern.js micro-frontends)

A host shell plus six micro-frontends (MFEs), composed at runtime with Module Federation. The shell is the Modern.js app at the repository root; each MFE is a package under `mfes/`; shared code is `packages/shared` (`@funglr/shared`); Playwright specs are in `e2e/`.

## Prerequisites

- Node 24.18.0 (the version in `.nvmrc`; with nvm run `nvm use`).
- pnpm 9.15.9, pinned by `packageManager` in `package.json`. Every command below is written as `corepack pnpm@9.15.9 ...`, which needs no global `pnpm` for the command itself. The root scripts `build`, `typecheck` and `test` call plain `pnpm` internally, and `dev` does too through `scripts/run-composed.mjs`, so pnpm 9.15.9 must also resolve as `pnpm` on the `PATH` (for example after `corepack enable`).
- The composed app uses port 41000 for the shell (see Ports).

## Run the bar

Run these from the repository root, in this order, from a clean clone. The second line installs the Chromium that the end-to-end tests use. `serve` keeps running: start it in the background (or a second terminal), wait until port 41000 answers, then run `e2e`.

```bash
corepack pnpm@9.15.9 install --frozen-lockfile
corepack pnpm@9.15.9 exec playwright install chromium
corepack pnpm@9.15.9 lint
corepack pnpm@9.15.9 typecheck
corepack pnpm@9.15.9 build
corepack pnpm@9.15.9 test
corepack pnpm@9.15.9 serve
corepack pnpm@9.15.9 e2e
```

What each script does (root `package.json`):

- `lint`: ESLint over `src`, `mfes`, `packages`, `e2e`, `scripts` and the root configs.
- `typecheck`: `tsc --noEmit` in every MFE and package, then in the shell.
- `build`: builds every MFE, then the shell, then checks the remote entries (`scripts/check-remote-entries.mjs`).
- `test`: the unit tests of every MFE and package, then the root `vitest run`.
- `serve`: serves the composed production build (shell plus the six remote builds; `scripts/run-composed.mjs serve`). Run `build` first.
- `e2e`: Playwright against the running `serve`.

## Ports

| service | port |
|---|---|
| shell (composed app, `serve`) | 41000 |
| `mfe_entry` | 41001 |
| `mfe_compose` | 41002 |
| `mfe_posts` | 41003 |
| `mfe_engage` | 41004 |
| `mfe_profiles` | 41005 |
| `mfe_feed` | 41006 |

The shell listens on 41000 by default. Set `FUNGLR_PORT_BASE` to move the whole block: the shell uses the base, and the remotes `mfe_entry` to `mfe_feed` use base+1 to base+6. Remote entry URLs of a composed serve are resolved at runtime from `FUNGLR_PORT_BASE`, and Playwright reads the same variable for its base URL. Example: `FUNGLR_PORT_BASE=41010 corepack pnpm@9.15.9 serve`, then `FUNGLR_PORT_BASE=41010 corepack pnpm@9.15.9 e2e`.

## Standalone MFE runs

Each MFE also runs on its own (its own dev server or production serve), on the port of its remote name. Use `dev` for a dev server, or `serve` for the production build of that MFE (run its `build` first). The commands are `corepack pnpm@9.15.9 --filter @funglr/mfe-<name> dev` and `corepack pnpm@9.15.9 --filter @funglr/mfe-<name> serve`, with `<name>` one of:

| `<name>` | package | remote | port |
|---|---|---|---|
| `entry` | `@funglr/mfe-entry` | `mfe_entry` | base+1 (41001) |
| `compose` | `@funglr/mfe-compose` | `mfe_compose` | base+2 (41002) |
| `posts` | `@funglr/mfe-posts` | `mfe_posts` | base+3 (41003) |
| `engage` | `@funglr/mfe-engage` | `mfe_engage` | base+4 (41004) |
| `profiles` | `@funglr/mfe-profiles` | `mfe_profiles` | base+5 (41005) |
| `feed` | `@funglr/mfe-feed` | `mfe_feed` | base+6 (41006) |

For example, `corepack pnpm@9.15.9 --filter @funglr/mfe-feed dev` starts the feed MFE on 41006. A standalone MFE mounts its own routes; for modules it consumes from other MFEs the real remotes are registered by default and their entry URLs resolve at runtime from `FUNGLR_PORT_BASE`, so those remotes must be running. Building with `FUNGLR_STUBS=1` instead aliases each consumed foreign remote module to its stub in the MFE's `standalone/stubs/`.

## Module Federation

The federation tool in use is `@module-federation/enhanced` (the rspack plugin, wired in `scripts/federation.ts`; the runtime plugin in `scripts/mf-runtime-plugin.ts` resolves remote entry URLs from `FUNGLR_PORT_BASE`). `react`, `react-dom`, the router and `@funglr/shared` are shared singletons. The remote names and exposed modules are listed in `contracts/mfe-interfaces.md`.

## Other scripts

`dev` runs the composed dev setup (`scripts/run-composed.mjs dev`), `dev:shell` and `build:shell` run only the shell, and `serve:shell` serves only the shell build.
