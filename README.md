# Funglr (Team B: Modern.js 2.x + module federation)

A pnpm workspace: one shell (`packages/shell`), six micro-frontends
(`packages/mfe-welcome`, `mfe-compose`, `mfe-posts`, `mfe-comments`,
`mfe-people`, `mfe-feed`) and a shared data contract (`packages/contract`).
All data lives in browser storage (IndexedDB plus `localStorage`); there is
no backend. The design is in `plan/architecture.md`.

Requirements: macOS or Linux, Node 24 (`.nvmrc`), and pnpm 9.15.9 through
corepack. If `pnpm` is not on your PATH, write `corepack pnpm@9.15.9` instead
of `pnpm` in every command below.

## Install

```sh
corepack pnpm@9.15.9 install --frozen-lockfile
pnpm e2e:install        # downloads the Playwright chromium browser (once)
```

## Scripts

| Command | What it does |
|---|---|
| `pnpm lint` | ESLint with `--fix` over the whole workspace; leaves `git status` clean on committed code |
| `pnpm typecheck` | `tsc --noEmit` in every package and at the root |
| `pnpm build` | production build of the shell and all six MFEs |
| `pnpm test` | unit tests (vitest) in every package |
| `pnpm serve` | serves the composed production build (run `pnpm build` first) |
| `pnpm e2e` | Playwright end-to-end tests against the running app |
| `pnpm serve:mfe` | serves one MFE on its own, see "Standalone runs" |

## Run the composed app (port 42000)

```sh
pnpm build
pnpm serve              # http://localhost:42000 (set PORT to use another port)
```

In a second terminal, with the app running:

```sh
pnpm e2e                # targets http://localhost:42000
E2E_BASE_URL=http://localhost:42030 pnpm e2e   # target another port
```

The app answers 200 on `http://localhost:42000/home` a few seconds after
`pnpm serve` starts.

## Standalone runs (one MFE on its own)

Each MFE is a complete app. After `pnpm build`, serve one of them alone:

```sh
APP=mfe-posts pnpm serve:mfe      # http://localhost:42023/post/<id>
```

Standalone ports: welcome 42021, compose 42022, posts 42023, comments 42024,
people 42025, feed 42026.

A standalone run starts with its own empty database (browser storage is per
origin, and each port is its own origin). First get data, then use the MFE:

1. Click "Seed demo data" in the bar at the top of the page, then "Sign in as
   demo user".
2. Or serve the MFE on the composed port to share the composed app's data:
   stop `pnpm serve`, then `PORT=42000 APP=mfe-posts pnpm serve:mfe`.

## Development servers

`pnpm dev` inside a package starts its dev server: shell 42010, welcome 42011,
compose 42012, posts 42013, comments 42014, people 42015, feed 42016. Dev
builds write to `dist-dev/`, never to the `dist/` that `pnpm serve` serves.

## End-to-end tests

`e2e/*.spec.ts` run in chromium with real clicks and typing only. Every test
name starts with its behaviour number (`01 ...`, `21 ...`). Check the naming
with `node scripts/check-e2e-names.mjs` (add `--format-only` to skip the
rule that numbers 1-35 are all covered). Shared helpers are in
`e2e/support/`.
