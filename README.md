# funglr (Modern.js micro-frontends)

A social app built as one host shell plus six micro-frontends (MFEs) on Modern.js 2.x with Module Federation. This README takes you from a clean clone to every step of the bar. Commands come from `contracts/toolchain.md` (TC-*) and `contracts/ports.md` (PT-*); the scripts named here exist in the root `package.json` on this branch.

## Layout

- `apps/host`: the host shell (`@funglr/host`).
- `mfes/auth`, `mfes/compose`, `mfes/post`, `mfes/comments`, `mfes/profile`, `mfes/feed`: the six MFEs (`@funglr/mfe-<name>`).
- `packages/shared`: `@funglr/shared`.
- `scripts/`: serve and helper scripts. `e2e/`: Playwright specs and support. `contracts/`: the contract documents.

## Prerequisites

- Node 24.18.0 (pinned in `.nvmrc`).
- pnpm 9.15.9 through corepack (pinned as `packageManager` in `package.json`). Every command below is written with `pnpm` for short; run it as `corepack pnpm@9.15.9 <command>` if `pnpm` is not on your PATH at that version.

## Install

From a clean clone:

```bash
corepack pnpm@9.15.9 install --frozen-lockfile
```

Success: exits 0 with the lockfile unchanged (unverified; the install was not run by this README's author). This runs the `prepare` script, so husky may set `core.hooksPath`; that is tolerated (TC-1). Restores in CI-like worktrees use the same line with `--ignore-scripts` appended.

## Lint

```bash
pnpm lint
```

ESLint over the whole workspace with `--fix`; it must leave `git status` clean.

## Typecheck

```bash
pnpm typecheck
```

Runs `tsc --noEmit` for the root, every `@funglr/*` package and `e2e/tsconfig.json`. Success: exits 0 (the desk gate on this branch's head ran it with exit 0).

## Test

```bash
pnpm test
```

Vitest unit tests (jsdom, Testing Library, fake-indexeddb) for all packages, per `contracts/toolchain.md` TC-5 (proposed; not run by this README's author). Success: exits 0 (the desk gate on this branch's head ran it with exit 0). Tests that need `dist/` output or live servers are not part of `pnpm test`; they run through `pnpm check:build` after `pnpm build`.

## Build

```bash
pnpm build
```

Builds the host and all six MFEs. Remote URLs and asset prefixes are resolved at build time from `FUNGLR_SERVE_PORT_BASE` (default block 41090, TC-11), so build with the same variable you serve with (per TC-11, proposed and unmeasured; not run by this README's author). Success: exits 0 (the desk gate on this branch's head ran it with exit 0).

## Serve

```bash
pnpm serve
```

Serves the composed production build from the existing `dist` folders in one command (PT-2; proposed, not run by this README's author). It does not rebuild, so run `pnpm build` first. Open the app at:

- http://localhost:41090 (port 41090)

Ports (per `contracts/ports.md` PT-1, proposed and unmeasured; not run by this README's author; the base is `FUNGLR_SERVE_PORT_BASE`, default 41090):

| Service | Port |
|---|---|
| host | 41090 |
| auth | 41091 |
| compose | 41092 |
| post | 41093 |
| comments | 41094 |
| profile | 41095 |
| feed | 41096 |

## End-to-end tests

`pnpm e2e` is Playwright on Chromium. It starts no server and reads the app URL from `FUNGLR_BASE_URL` (default `http://localhost:41090`, PT-4). So, in order:

1. Install the browser once (sources: the run profile's desk command `playwright-browsers`, plan P10 C3 (i)):

   ```bash
   corepack pnpm@9.15.9 exec playwright install chromium
   ```

   This downloads a browser. If your environment cannot download, it must be run by whoever has network access; this README does not verify that step on this branch (unverified).
2. Build, then keep `pnpm serve` running on 41090 in a separate terminal (PT-4; one server on 41090 at a time, the process that started it stops it).
3. Run:

   ```bash
   pnpm e2e
   ```

   Success: the Playwright run exits 0 (unverified; `contracts/toolchain.md` does not state it and the e2e run was not performed by this README's author).

## Run one MFE standalone

Every MFE package has `dev`, `build`, `serve`, `test` and `typecheck` (TC-4), invoked as `pnpm --filter @funglr/mfe-<name> <script>`. Its `dev` server uses the dev ports of `contracts/ports.md` (41081-41086, `FUNGLR_DEV_PORT_BASE` default 41080); `serve` serves its own `dist` on its serve port below. Standalone, the MFE has an index page at `/` linking to its paths (the comments MFE shows one demo post with its comment section).

Build and serve one MFE, for example auth:

```bash
pnpm --filter @funglr/mfe-auth build
pnpm --filter @funglr/mfe-auth serve
```

Success: each command exits 0 and `serve` stays running on its port (unverified; not run by this README's author).

| MFE | Package | Serve port | Needs served alongside it (transitive closure, MF-5, MF-6) |
|---|---|---|---|
| auth | `@funglr/mfe-auth` | 41091 | none |
| compose | `@funglr/mfe-compose` | 41092 | none |
| post | `@funglr/mfe-post` | 41093 | comments (41094) |
| comments | `@funglr/mfe-comments` | 41094 | none |
| profile | `@funglr/mfe-profile` | 41095 | post (41093) and comments (41094) |
| feed | `@funglr/mfe-feed` | 41096 | compose (41092), post (41093) and comments (41094) |

Sibling remotes resolve to the sibling serve ports above, so for post, profile and feed build and serve the whole closure listed (a nested remote load fails otherwise). Run each `serve` in its own terminal. `scripts/standalone-check.mjs` exists in this branch for checking this; its exact invocation is not stated in the contracts, so it is not documented here (unverified).

## Not verified here

This README was written from the contracts and the files on this branch without running any command (the writer's environment cannot run pnpm). Resolved test-tool versions can be read from `package.json` (for example `vitest` 2.1.9, `@playwright/test` 1.49.1).
