# Funglr (Team B: Modern.js 2.x + module federation)

A pnpm workspace: one shell (`packages/shell`), six micro-frontends (MFEs) and a
shared data contract (`packages/contract`). All data lives in browser storage
(IndexedDB plus `localStorage`); there is no backend. The design is in
`plan/architecture.md`; the final report is `AB-REPORT.md`; the run records are in
`records/`.

## Requirements

- macOS host, Node 24.18.0 (`.nvmrc` holds `24`; `nvm use` picks a Node 24), pnpm 9.15.9
  through corepack. Every command below spells `corepack pnpm@9.15.9` so no global pnpm is needed.
- A free port 42000 (the composed app), plus 42021-42026 for standalone runs.

## Steps 1-7: from a clean clone to the bar

```sh
git clone --single-branch --branch ab/team-b https://github.com/sceptre12/getting_started_modernjs
cd getting_started_modernjs
```

1. Install, then download the Playwright chromium browser (once; a no-op when cached):
   ```sh
   corepack pnpm@9.15.9 install --frozen-lockfile
   corepack pnpm@9.15.9 e2e:install
   ```
2. Lint (runs ESLint with `--fix`; `git status` stays clean on committed code):
   ```sh
   corepack pnpm@9.15.9 lint && test -z "$(git status --porcelain)"
   ```
3. Typecheck: `corepack pnpm@9.15.9 typecheck`
4. Build the shell and all six MFEs: `corepack pnpm@9.15.9 build`
5. Unit tests (at least one test file per MFE): `corepack pnpm@9.15.9 test`
6. Serve the composed production build. It needs step 4 (`build`) first, and serves
   `http://localhost:42000` (set `PORT` to use another port). It answers 200 on
   `http://localhost:42000/home` within a few seconds.
   ```sh
   corepack pnpm@9.15.9 serve
   ```
7. In a second terminal, with the app running, run the end-to-end tests (Playwright, real
   browser, real clicks and typing; 70 tests covering behaviours 1-35):
   ```sh
   corepack pnpm@9.15.9 e2e
   E2E_BASE_URL=http://localhost:42049 corepack pnpm@9.15.9 e2e   # another port, if you served with PORT=42049
   ```
   `pnpm e2e` targets `http://localhost:42000` by default.

Check the test names (each starts with its behaviour number; numbers 1-35 all covered):
`node scripts/check-e2e-names.mjs` (add `--format-only` to skip the 1-35 coverage rule).

## Step 8: each MFE standalone

Each MFE is a complete Modern.js app with its own build (`packages/mfe-<name>/dist`), its
own dev server and its own standalone production serve. Run `corepack pnpm@9.15.9 build` once (step 4)
first; the standalone serve of any MFE then works, and an MFE that mounts another MFE
(feed, people, posts) loads it at runtime from that MFE's build, as in the composed app.

**Data for every standalone run ("shared storage").** "Routes working against the shared
storage" is read as the shared storage contract (decision D4): every MFE uses the same
IndexedDB database, stores and keys through `@funglr/contract`. Browser storage is per
origin (scheme, host and port), so a standalone port starts with its own empty database of
that schema. Get data first, in one of two ways:

1. Default: click "Seed demo data" in the bar at the top of the page, then "Sign in as demo
   user".
2. Or use the composed app's data: stop `corepack pnpm@9.15.9 serve`, then serve the MFE on the composed
   port with `PORT=42000 APP=mfe-<name> corepack pnpm@9.15.9 serve:mfe`. It reads the same
   `http://localhost:42000` storage.

Run the MFE sections from the repo root (after `corepack pnpm@9.15.9 build`). `PORT=<n>` also works with
`serve:mfe` to pick another port (for example `PORT=42049 APP=mfe-posts corepack pnpm@9.15.9 serve:mfe`); the
standalone ports below are the defaults. Open each URL in a browser; no script is needed.
If you pass `PORT=<n>`, use that port instead of the default one in the "Open" URLs.

Where to seed: open the MFE's "Open" URL first. The "Seed demo data" and "Sign in as demo
user" bar is at the top of every standalone page. Click "Seed demo data", then "Sign in as
demo user", then reload or open the URL again.

Seeded demo data ("Seed demo data" creates it; password for all three users is
`funglr-demo`, and "Sign in as demo user" signs in as Ada):

| User id | Name | Posts (id: title) |
|---|---|---|
| `demo-ada` | Ada Lovelace | `demo-post-text`: "Notes on the Analytical Engine" |
| `demo-ben` | Ben Okafor | `demo-post-image`: "A very small picture"; `demo-post-text-2`: "Hello from Ben" |
| `demo-cleo` | Cleo Ruiz | `demo-post-audio`: "A short tone" |

Ada follows Ben and Cleo, Ben follows Ada, `demo-post-text` has one comment ("Lovely notes.")
from Ben. An id that is not in storage (for example `/post/x`) shows "Post not found".

### mfe-welcome (standalone port 42021)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: `/home`, `/about`, `/contact`, `/signup`, `/login` (exposes `LogOutButton`, used by the shell nav).
- Open `http://localhost:42021/login`: the login form. After "Sign in as demo user" the bar shows you signed in; `/home`, `/about` and `/contact` (same port) show the page content. To try the form itself, sign up at `/signup`, or log in with the email address `ada@demo.funglr` and password `funglr-demo`.
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-welcome build`
- Run alone: `APP=mfe-welcome corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42021`.
  (Also `cd packages/mfe-welcome && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-welcome && corepack pnpm@9.15.9 dev` on port 42011.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-welcome test`

### mfe-compose (standalone port 42022)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: `/compose/text`, `/compose/image`, `/compose/audio`.
- Open `http://localhost:42022/compose/image` (also `/compose/text`, `/compose/audio`): the compose form for that kind. It needs the signed-in demo user; a new post is saved as Ada.
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-compose build`
- Run alone: `APP=mfe-compose corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42022`.
  (Also `cd packages/mfe-compose && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-compose && corepack pnpm@9.15.9 dev` on port 42012.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-compose test`

### mfe-posts (standalone port 42023)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: `/post/:postId`.
- Open `http://localhost:42023/post/demo-post-text`: the post page for "Notes on the Analytical Engine" by Ada Lovelace. Also try `/post/demo-post-image` (Ben, with its picture) and `/post/demo-post-audio` (Cleo, with an audio player). `/post/x` shows "Post not found" (no such id).
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-posts build`
- Run alone: `APP=mfe-posts corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42023`.
  (Also `cd packages/mfe-posts && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-posts && corepack pnpm@9.15.9 dev` on port 42013.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-posts test`

### mfe-comments (standalone port 42024)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: none in the composed app (it exposes `CommentThread`, mounted inside post cards); standalone it serves `/`, a list of posts from storage, each with its comment thread.
- Open `http://localhost:42024/`: a list of the 4 seeded posts (title and author name), each with its comment thread. "Notes on the Analytical Engine" has Ben's comment "Lovely notes."; the others have none.
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-comments build`
- Run alone: `APP=mfe-comments corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42024`.
  (Also `cd packages/mfe-comments && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-comments && corepack pnpm@9.15.9 dev` on port 42014.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-comments test`

### mfe-people (standalone port 42025)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: `/user/:userId`, `/people`.
- Open `http://localhost:42025/people`: the people list, which shows every other user (signed in as Ada, you see Ben and Cleo). Open `http://localhost:42025/user/demo-ben`: Ben's profile with his posts and follower counts (Ada follows Ben; as Ada you see a Follow/Unfollow button). `/user/demo-ada` is your own profile, with no Follow button.
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-people build`
- Run alone: `APP=mfe-people corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42025`.
  (Also `cd packages/mfe-people && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-people && corepack pnpm@9.15.9 dev` on port 42015.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-people test`

### mfe-feed (standalone port 42026)

Data first: click "Seed demo data", then "Sign in as demo user" (or serve it with
`PORT=42000` to use the composed app's data; "shared storage" is read as the shared
storage contract, D4).

- Owned routes: `/dashboard`.
- Open `http://localhost:42026/dashboard`: the compose bar and the feed of Ada's own posts and the posts of the people she follows, newest first: all 4 seeded posts ("Notes on the Analytical Engine", "A very small picture", "A short tone", "Hello from Ben").
- Build alone: `corepack pnpm@9.15.9 --filter ./packages/mfe-feed build`
- Run alone: `APP=mfe-feed corepack pnpm@9.15.9 serve:mfe` serves `http://localhost:42026`.
  (Also `cd packages/mfe-feed && corepack pnpm@9.15.9 serve`.)
- Dev server: `cd packages/mfe-feed && corepack pnpm@9.15.9 dev` on port 42016.
- Unit tests: `corepack pnpm@9.15.9 --filter ./packages/mfe-feed test`

## Step 9: this README

This file is step 9: it takes a new reader from a clean clone to steps 1-8.

## Development servers and ports

`corepack pnpm@9.15.9 dev` inside a package starts its dev server: shell 42010, welcome 42011, compose
42012, posts 42013, comments 42014, people 42015, feed 42016. Dev builds write to
`dist-dev/`, never to the `dist/` that `serve` serves (decision D25). Port map: composed
app 42000, dev 42010-42016, standalone 42021-42026 (`scripts/ports.mjs`).

## How MFEs are counted

The MFEs are the 6 files `packages/mfe-*/dist/remoteEntry.js`:

```sh
ls packages/mfe-*/dist/remoteEntry.js | wc -l     # 6
```

The shell is the host: it exposes nothing, so it emits no `remoteEntry.js`, and its
federation config sets `manifest: false`, so it emits no `mf-manifest.json` either. Each
MFE's `dist/` holds both `remoteEntry.js` and `mf-manifest.json`.

## Workspace layout

```text
package.json, pnpm-workspace.yaml, pnpm-lock.yaml   workspace root (scripts, one lockfile)
packages/contract/     shared types, storage keys, db, session, events, exposed prop types (not an MFE)
packages/shell/        host: layout, nav, footer, route table, auth guard, redirects (behaviours 1-4, 6, 7)
packages/mfe-welcome/  home, about, contact, signup, login, log out (5, 8-14)
packages/mfe-compose/  compose bar and text, image, audio forms (15-20)
packages/mfe-posts/    post card, post list, post page (21, 22, 27-29, 34)
packages/mfe-comments/ comment thread (23-26)
packages/mfe-people/   profile and people pages, follow (30-32)
packages/mfe-feed/     dashboard (33, 35)
e2e/                   Playwright specs and support helpers
scripts/               serve.mjs (composed and standalone serve), ports.mjs, check-e2e-names.mjs
plan/                  architecture, dispatch plan, open questions
records/               timeline, PRs, usage, incidents, decisions, backlog
AB-REPORT.md           final report
```
