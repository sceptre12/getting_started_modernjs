# Team B architecture: funglr on Modern.js 2.x with module federation

FRAME: asked "Funglr A/B rebuild on ab/team-b" | taken to mean: Team B's architecture for the rebuild in the brief (team-b-message.md sections 3-5) | examining: the brief, the federation spike, the ab/team-b-plan worktree at a7235eb, the funglr snapshot e42106f (look only).

Status: complete draft for verification (architect, 2026-12-03).

## 1. Spike result (evidence)

Spike: `/private/tmp/funglr-spike-b.PzZc` (throwaway pnpm workspace: `packages/shell`, `packages/remote-a`, `packages/remote-b`, `scripts/serve.mjs`, `e2e/*.spec.ts`). Run on this host with Node v24.18.0 and `corepack pnpm@9.15.9` (both checked with `node -v` and `corepack pnpm@9.15.9 -v` on 2026-12-03).

Versions actually installed and run in the spike (read from `node_modules/.pnpm`):
- `@modern-js/app-tools` and `@modern-js/runtime` 2.58.2, bundler `experimental-rspack` (`@rspack/core` 1.0.0-beta.5), React 18.2.0.
- `@module-federation/modern-js` 0.6.16 (pulls `@module-federation/enhanced` 0.6.16). It also pulls `@modern-js/utils` 2.60.3 as its own dependency; that did not break the 2.58.2 build.
- `@modern-js/runtime/router` resolves to `@modern-js/runtime-utils/router`, which re-exports `react-router-dom` 6.22.0 (`react-router` 6.22.0, `@remix-run/router` 1.15.0).
- `@playwright/test` 1.65.2 (chromium headless shell).

What was proven (all on the production build, served by `scripts/serve.mjs` on 127.0.0.1:42090, one origin; remote builds served under `/remotes/<name>/`):

| Spike test | What it shows | Result 2026-12-03 |
|---|---|---|
| 01 deep link | direct load of `/foo/bar` returns 200 (SPA fallback to the shell `index.html`), the shell renders remote-a, which itself loads remote-b (remote inside remote); `window.__hostReact === React` inside both remotes (one React); every request went to `localhost:42090` only | pass |
| 02 client nav + reload | shell `<Link>` to `/foo/bar` renders the remote, `page.reload()` renders it again | pass |
| 03 props probe | a router-agnostic remote gets `pathname` and `navigate` as props and navigates the host | pass |
| 04 standalone prod | remote-a's own production build served alone (`PORT=42094 APP=remote-a node scripts/serve.mjs`) renders its own route and still loads remote-b | pass |
| 05 IndexedDB capacity | 20 records of 1 MB `ArrayBuffer` stored and read back in IndexedDB (count 20, last 1 048 576 bytes, quota about 10 GB); `localStorage` refuses 6 MB with `QuotaExceededError` | pass |
| 06/07 dev mode | shell dev server (42091) loads remote-a dev (42092) which loads remote-b dev (42093); remote-a standalone dev | pass (re-run 2026-12-03 with the router singleton: `playwright test e2e/dev.spec.ts`, 2 passed; dev servers stopped after) |
| 08 remote uses host router directly | a remote component calls `useLocation`, `useNavigate` and renders `<Link>` from `@modern-js/runtime/router` with no props | **failed first, then passed after the fix below** |

### The router question (settled)
Question: can a remote's page component use the host's router (hooks and `<Link>`) directly, so that the shell owns the one route table and the remotes just render pages?

- Failure as found: `test-results/router-08-.../error-context.md` showed "Unexpected Application Error!" thrown from `remotes/remote-a/static/js/async/lib-router.*.js` called by `__federation_expose_RouterHooks`. The remote had bundled and used its **own copy** of react-router, whose context is empty (the "useLocation() may be used only in the context of a <Router>" invariant). The MF config shared only `react` and `react-dom`.
- Fix: add `'@modern-js/runtime/router': { singleton: true }` to `shared` in the shell and in every remote (`module-federation.config.ts`). After `corepack pnpm@9.15.9 build`, the remote-a manifest lists shared `['@modern-js/runtime/router', 'react-dom', 'react']`.
- Evidence: `./node_modules/.bin/playwright test e2e/router.spec.ts e2e/spike.spec.ts e2e/probe.spec.ts e2e/standalone.spec.ts` in the spike folder: **6 passed (2.4s)**, test 08 included (remote's `useLocation` shows `path=/probe2`, the remote's `<Link>` moves the shell to `/foo/bar`, the remote's `navigate('/')` lands on the shell home), no page errors.
- Answer: **yes.** Remotes import router hooks and `Link` from `@modern-js/runtime/router`; that module is a federation singleton provided by the shell, so there is exactly one router. The shell keeps the one route table (file routes in `packages/shell/src/routes/`) and each route file lazy-loads the owning MFE's exposed page component. When a remote runs standalone, the singleton falls back to its own copy and its own standalone routes.
- Rule carried into the build: every package's `shared` must contain `react`, `react-dom` and `@modern-js/runtime/router`, all `singleton: true`. The foundation unit adds an e2e check that fails if a remote ever ships its own router again (a remote `Link` must move the shell).

## 2. Federation design

### Tool and versions (pinned exactly, no carets)
- `@modern-js/app-tools` 2.58.2, `@modern-js/runtime` 2.58.2, bundler `experimental-rspack` (as on the base commit).
- `@module-federation/modern-js` **0.6.16** (`moduleFederationPlugin()` in `modern.config.ts`, `createModuleFederationConfig()` in `module-federation.config.ts`). Chosen because it is the version proven in the spike with app-tools 2.58.2 / rspack 1.0.0-beta.5 on Node 24.18.0. Newer 0.x lines track newer Modern.js and rspack releases; an upgrade is not needed for anything in the brief and would reopen the spike, so it is out of scope.
- `dts: false` in every federation config. Remote modules are typed by **one** hand-written file, `packages/contract/remotes.d.ts`, which declares every `funglr_<mfe>/<Exposed>` module with prop types from `@funglr/contract` (section 4); each package's `tsconfig.json` includes it. So builds never depend on another package's build output or on a type-download server, and there is exactly one declaration per remote module (per-package copies would collide as duplicate default exports when the root `tsconfig.json` sees all packages at once (inferred from TypeScript's ambient-module merge rules; not run)).

### Shared singletons
Every package (shell and all 6 MFEs) declares the same `shared` block:
`react`, `react-dom`, `@modern-js/runtime/router`, each `{ singleton: true }`.
- React: the spike's `sameReact=true` check (test 01) shows one React instance across shell, remote and nested remote.
- Router: section 1. Without the router singleton a remote's `Link`/`useLocation` crash; with it they drive the shell's router.
- `@funglr/contract` is **not** a federation singleton: each MFE bundles its own copy (a few KB). Nothing in the contract relies on module identity: the change bus is a `window` DOM event and the database is IndexedDB, so separate copies interoperate. This keeps every MFE buildable and runnable with no host. (Decision D3 in open-questions.md.)
- The foundation adds a shared-config reference so the block is not copied wrong: `packages/contract/federation-shared.ts` exports the `shared` object. A `module-federation.config.ts` cannot import it (the config loader leaves the workspace package external and Node cannot load its `.ts`; D26), so each of the 7 configs inlines the same literal block and the contract test `federation-shared.test.ts` keeps all 7 equal to the reference (the R2 fallback, as built by U0a).

### Routes: the shell owns the one route table
- The shell uses Modern.js file routes (`packages/shell/src/routes/`). Each route file is 5-10 lines: `React.lazy(() => import('funglr_<mfe>/<Page>'))` inside the contract's `RemoteBoundary` (Suspense plus an error boundary that shows "This part of Funglr failed to load").
- Remotes expose page components and widgets, never routers. They read params and navigate with `useParams`, `useNavigate`, `Link` from `@modern-js/runtime/router` (proven by spike test 08 after the fix).
- `/` redirects to `/home` (`routes/page.tsx` renders `<Navigate to="/home" replace />`). Unknown paths redirect to `/home` through the catch-all `routes/$.tsx` (Modern.js 2.x splat file route; checked in the spike, section 2.1).
- Auth guard and redirects live in `routes/layout.tsx` (behaviour 6): the guard matches the exact route patterns of the table, with `matchPath`, not prefixes: logged-in-only `/dashboard`, `/compose/text`, `/compose/image`, `/compose/audio`, `/user/:userId`, `/people`, `/post/:postId`; logged-out-only `/login`, `/signup`. A path that matches no route (for example `/compose/xyz`) is unknown and goes to `/home` through `$.tsx` for everyone, logged in or not.
- Session-change rule (no redirect race): the guard's two redirects are evaluated **on navigation arrival** (keyed on `location.key`), not on a session change alone. Signup and login, after their IndexedDB work, call `startSession(id)` and `navigate('/user/' + id, { replace: true })` in the same synchronous tick, so they land on `/user/<id>` (9, 12) and never bounce to `/dashboard`. Log Out calls `navigate('/home')` first and `endSession()` in the same tick, so it lands on `/home` (13), never `/login`. The guard's "logged-in user on `/login` or `/signup` -> `/dashboard`" therefore fires only when a signed-in user *arrives* there (direct load, link, back button). U0a implements and unit-tests this in the shell; U1's verifier checks it end to end. The guard reads the session synchronously from `localStorage` through the contract (`getSession()`), so there is no flash of the wrong page.

### Serving the composed production build: one origin, port 42000
- `pnpm serve` runs `node scripts/serve.mjs` (from the spike, generalised): listens on **127.0.0.1:42000** (the README port), serves `packages/shell/dist` at `/`, each MFE's `dist` under `/mfe/<name>/`, and answers every other path with the shell's `html/main/index.html` (SPA fallback, status 200). That fallback is what makes deep links and refresh work on every route (behaviour 7; spike tests 01-02).
- Each MFE's production build sets `output.assetPrefix: '/mfe/<name>/'`; the shell's production `remotes` are `funglr_<name>@/mfe/<name>/mf-manifest.json` (origin-relative). Dev builds point at each MFE's dev port instead (section 7).
- Why one origin and not one port per remote: (1) one port to state in the README and for the grader; (2) IndexedDB and `localStorage` are per origin, and every MFE must see the same data, so all code that touches storage must run on the app's origin anyway (it does: remote code executes in the shell's page); (3) no CORS setup; (4) "the app makes no requests except to its own static host and its MFE builds" is trivially true and the spike checked it (test 01: only `localhost:42090` contacted). The MFEs are still separate builds with their own `remoteEntry.js` and `mf-manifest.json` in `packages/mfe-*/dist/`, loaded at runtime, which is what the grader counts.
- `serve.mjs` sets `content-type` per extension (adds `.mp3`/`.wav`/`.ogg`/`.woff2`/`.map`), `cache-control: no-cache`, rejects path traversal (kept from the spike), and logs `serving on http://localhost:<port>`. It takes `PORT` and `APP` from the environment (`APP=mfe-posts` serves that MFE's standalone HTML as the fallback instead of the shell's).

### 2.1 Extra spike checks run for this plan (2026-12-03)
- Catch-all: added `packages/shell/src/routes/$.tsx` rendering `<Navigate to="/foo/bar" replace />`; `./node_modules/.bin/playwright test e2e/catchall.spec.ts`: **1 passed** (`/no/such/path` answers 200, lands on `/foo/bar`, reload renders the remote).
- Unit tests: `vitest` 3.2.7 + `jsdom` 26 + `@testing-library/react` 16 + `fake-indexeddb` 6 installed into `packages/remote-b`; `corepack pnpm@9.15.9 test` (root script `node $npm_execpath -r --filter "./packages/*" test`): **3 passed** - a component click test, an IndexedDB open via `fake-indexeddb/auto`, SHA-256 of "abc" via `crypto.subtle` equal to the known digest, and a component using `useLocation`/`Link` from `@modern-js/runtime/router` inside `MemoryRouter`.
- Lint and types on a workspace: root `pnpm lint` = `eslint . --ext .js,.jsx,.ts,.tsx,.mjs,.cjs --fix` with the base `@modern-js` config exits 0 and leaves no unstaged change; `pnpm typecheck` (`tsc --noEmit` in each package) exits 0. Three findings the build must respect:
  1. The `@modern-js` ESLint config type-checks with `parserOptions.project` = the **root** `tsconfig.json`; any linted TS file outside its `include` is a parse error. Root `tsconfig.json` must include `packages/*/src`, `packages/*/tests`, `packages/*/*.ts`, `e2e`, `playwright.config.ts`.
  2. `eslint-plugin-node` reads `engines` from the nearest `package.json`; without it, browser globals like `TextEncoder` fail `node/no-unsupported-features`. Every package declares `"engines": { "node": ">=24" }`.
  3. `node/prefer-global/text-encoder` rejects a bare `TextEncoder`; `new window.TextEncoder()` passes and works in the browser and in vitest-jsdom. Also `promise/param-names` requires `new Promise((resolve, reject) => ...)`. These are code conventions, not rule changes.
- `pnpm` is not on PATH in the agents' shells (`which pnpm`: not found); only `corepack pnpm@9.15.9` is. Root scripts therefore call the running pnpm as `node $npm_execpath ...` (spike pattern), so nested calls use 9.15.9 whatever `pnpm` the caller has. `@types/node` must move from 16 to 24 (vitest 3.2.7 / vite 7 peer warning seen in the install).

## 3. The 6 MFEs + shell, and the 1-35 ownership table

Reading of the brief used here (section 4 of the brief): the shell owns layout, nav, footer, route table, auth guard and redirects; **every other** behaviour belongs to exactly one MFE. So the shell owns behaviours 1, 2, 3, 4, 6, 7. Behaviour 5 (the content of the Home, About and Contact pages) is page content, not layout, so it goes to an MFE. (Decision D1 in open-questions.md; this differs from the "items 1-7" shorthand in the dispatch brief because the kickoff text wins.)

### The packages
| Package (folder) | Federation name | Routes it owns (mounted by the shell) | Exposed modules | Behaviours |
|---|---|---|---|---|
| `packages/shell` (host) | `shell` | route table for all paths, `/` and unknown -> `/home` | none | 1, 2, 3, 4, 6, 7 |
| `packages/mfe-welcome` | `funglr_welcome` | `/home`, `/about`, `/contact`, `/signup`, `/login` | `./HomePage`, `./AboutPage`, `./ContactPage`, `./SignupPage`, `./LoginPage`, `./LogOutButton` | 5, 8-14 |
| `packages/mfe-compose` | `funglr_compose` | `/compose/text`, `/compose/image`, `/compose/audio` | `./ComposeBar`, `./ComposePage` (prop `kind`) | 15-20 |
| `packages/mfe-posts` | `funglr_posts` | `/post/:postId` | `./PostCard`, `./PostList`, `./PostPage` | 21, 22, 27, 28, 29, 34 |
| `packages/mfe-comments` | `funglr_comments` | none | `./CommentThread` (props `postId`, `postAuthorId`, `expanded`) | 23, 24, 25, 26 |
| `packages/mfe-people` | `funglr_people` | `/user/:userId`, `/people` | `./ProfilePage`, `./PeoplePage` | 30, 31, 32 |
| `packages/mfe-feed` | `funglr_feed` | `/dashboard` | `./DashboardPage` | 33, 35 |
| `packages/contract` (library, not an MFE, not federated) | - | - | npm workspace package `@funglr/contract` | none (mechanism for 14, 35 lives here; behaviours are owned above) |

Exactly 6 MFEs: welcome, compose, posts, comments, people, feed. Each has its own `dist/` with its own `remoteEntry.js` and `mf-manifest.json`. Counting rule for the README and AB-REPORT: the MFEs are the 6 files `packages/mfe-*/dist/remoteEntry.js` (each with its `mf-manifest.json`). The shell exposes nothing, so it has no `remoteEntry.js`, and its federation config sets `manifest: false`, so it has no `mf-manifest.json` either; counting either file in the build output gives 6. Measured in the spike 2026-12-03: with `manifest: false` on the host only, the shell `dist/` held no `mf-manifest.json`/`mf-stats.json` and `playwright test e2e/router.spec.ts e2e/spike.spec.ts e2e/catchall.spec.ts` gave 4 passed (remotes still load from their manifests; the spike config was restored after). U0a re-checks; if it ever fails, drop `manifest: false` and keep only the `remoteEntry.js` rule in the README.

### Cross-MFE use (only through exposed modules)
- shell -> every MFE's page modules (route files); shell nav -> `funglr_welcome/LogOutButton` (behaviour 3 shows the button, behaviour 13 is what it does).
- `funglr_feed/DashboardPage` -> `funglr_compose/ComposeBar` (15) and `funglr_posts/PostList` (cards).
- `funglr_people/ProfilePage` -> `funglr_posts/PostList` (the user's posts and reblogs).
- `funglr_posts/PostCard` -> `funglr_comments/CommentThread` (the reply box and comments on every card).
- `FollowButton` is an internal mfe-people component used on both `/people` and `/user/:userId`; it is not exposed because no other MFE needs it.
- Prop types of every exposed module are declared once in `@funglr/contract` (`exposed.ts`), and `packages/contract/remotes.d.ts` declares each exposed module with them. Changing an exposed prop type is a contract change (orchestrator-owned, serial; dispatch plan).
- Each post card's heading is a link to `/post/:postId` (how a user reaches behaviour 34 by clicking).
- Post cards are shared by **exposure, not import**: only `mfe-posts` contains card code. Dashboard and profile pass a list of `TimelineItem`s (contract type: `{ post, rebloggedBy?: User, at: number }`) to `funglr_posts/PostList`; the post page uses its own card directly. No MFE imports another MFE's files, and lint enforces it: the root ESLint config adds `no-restricted-imports` patterns forbidding `**/mfe-*/**` and `@funglr/mfe-*` from any package (a rule we add, not one we disable).

### Ownership of all 35 behaviours
| # | Behaviour (short) | Owner |
|---|---|---|
| 1 | Brand "Funglr" links to `/home` | shell |
| 2 | Logged-out nav items | shell |
| 3 | Logged-in nav items (Log Out button module from welcome) | shell |
| 4 | Footer only when logged out | shell |
| 5 | Home, About, Contact headings and text | mfe-welcome |
| 6 | Auth guard and logged-in redirect from `/login`, `/signup` | shell |
| 7 | Deep links and refresh on every route | shell |
| 8 | Signup form fields, Submit disabled until valid | mfe-welcome |
| 9 | Signup creates user, logs in, lands on profile | mfe-welcome |
| 10 | Duplicate email error, nothing created | mfe-welcome |
| 11 | Login form, Submit disabled until valid | mfe-welcome |
| 12 | "LOGIN FAILED" / success lands on own profile | mfe-welcome |
| 13 | Session survives reload; Log Out ends it, goes to `/home` | mfe-welcome |
| 14 | Passwords stored as SHA-256 only | mfe-welcome |
| 15 | Compose bar with Text, Image, Audio | mfe-compose |
| 16 | Text post fields | mfe-compose |
| 17 | Image post fields and types | mfe-compose |
| 18 | Audio post fields and types | mfe-compose |
| 19 | Submit disabled until valid; files over 1 MB refused | mfe-compose |
| 20 | Submit saves and returns to dashboard; Cancel saves nothing | mfe-compose |
| 21 | Post card content | mfe-posts |
| 22 | Delete post (author only), cascades | mfe-posts |
| 23 | Reply box and Submit; empty reply blocked | mfe-comments |
| 24 | New comment shows with commenter name | mfe-comments |
| 25 | Oldest comment shown, rest behind "More comments" | mfe-comments |
| 26 | Delete comment rights and effect | mfe-comments |
| 27 | Like toggle persists | mfe-posts |
| 28 | Reblog toggle, "Reblogged by", other users' posts only | mfe-posts |
| 29 | Notes = likes + reblogs, updates at once | mfe-posts |
| 30 | Profile: name, counts, posts and reblogs newest first | mfe-people |
| 31 | Follow/Unfollow on profile, counts, no self-follow | mfe-people |
| 32 | `/people` list with links and Follow/Unfollow | mfe-people |
| 33 | Dashboard feed contents, order, unfollow effect, empty message | mfe-feed |
| 34 | `/post/:postId` full view, all comments open | mfe-posts |
| 35 | Changes show at once and after reload | mfe-feed |

Count check: shell 6 (1,2,3,4,6,7) + welcome 8 + compose 6 + posts 6 + comments 4 + people 3 + feed 2 = 35, each number once.

### Why this grouping
- **One bounded context per MFE, aligned with the entities.** welcome = users and session (plus the public pages a logged-out visitor sees); compose = creating posts and their files; posts = a post and the reactions stored on it (likes, reblogs, notes, delete); comments = the conversation under a post; people = users seen by other users and the follow graph; feed = the dashboard's aggregation of follows, posts and reblogs.
- **A user journey per MFE.** welcome is the whole logged-out journey (look around, sign up, log in) plus its counterpart, logging out. compose is the "write something" journey and never renders a card. feed is the logged-in landing page.
- **Few, one-way runtime edges.** feed -> compose, feed -> posts, people -> posts, posts -> comments, shell -> all. No cycles, so any MFE can be built, tested and released without the ones that depend on it.
- **Why comments are separate from posts.** Comments have their own entity, their own permission rule (26: comment author or post author) and their own UI state (collapsed "More comments"). Keeping them out of posts keeps posts at 6 behaviours instead of 10, gives a balanced split (largest MFE 8 behaviours, smallest 2), and shows a remote mounted inside a remote, which the spike proved (test 01).
- **Why public pages sit with auth.** Home/About/Contact are three static pages; alone they would make a near-empty MFE. They are the logged-out journey together with signup and login, change for the same reasons (marketing and onboarding), and share the logged-out layout.
- **Behaviour 35: test owner vs mechanism.** mfe-feed owns behaviour 35 and its end-to-end test (`e2e/feed.spec.ts`, tests named `35 ...`); the mechanism (change bus, `useLiveQuery`) lives in `@funglr/contract` and is unit-tested there by U0a.
- **Why 35 belongs to feed.** The change bus is contract code; the behaviour "a change made anywhere shows at once without reload" is most visible on the dashboard, which shows the results of compose, posts, comments and people actions. feed owns the end-to-end test that creates, likes, comments, follows and deletes and checks the dashboard updates live and after a reload. Every other MFE uses the same bus for its own live counts, tested under its own behaviour numbers (24, 29, 31).
- **Why the Log Out button is welcome's.** The shell owns the nav (3) and decides where the button sits; what the button does (end the session, go to `/home`) is the session behaviour 13.

## 4. Shared data contract

Package `packages/contract`, name `@funglr/contract`, version `0.0.0`, consumed as `"@funglr/contract": "workspace:*"` by the shell and all 6 MFEs. Source-only TypeScript (no build step; each consumer's bundler compiles it). It holds types, storage names, the data-access primitives, the change bus, the session, the hash helper, small React hooks, and the prop types of every exposed module. It holds **no per-MFE business rules; shared helpers only** (no "duplicate email", no "who may delete", no feed selection; those live in the owning MFE).

### Modules
| File | Exports |
|---|---|
| `src/types.ts` | `User`, `Session`, `Post` (`kind: 'text' \| 'image' \| 'audio'`), `StoredFile`, `Comment`, `Like`, `Reblog`, `Follow`, `TimelineItem`, `StoreName` |
| `src/keys.ts` | `DB_NAME = 'funglr'`, `DB_VERSION = 1`, store names, index names, `SESSION_KEY = 'funglr.session.v1'`, `CHANGE_EVENT = 'funglr:change'`, `CHANNEL = 'funglr'`, `MAX_FILE_BYTES = 1048576` |
| `src/db.ts` | `openDb()` (creates stores and indexes in `onupgradeneeded`), `tx(stores, mode, fn)` (one transaction, resolves on `complete`, then emits one change event for the written stores), `get`, `getAll`, `getAllByIndex`, `put`, `del`, `count`, `countByIndex` |
| `src/events.ts` | `emitChange(stores)`, `onChange(stores, cb) => unsubscribe` |
| `src/session.ts` | `getSession()`, `startSession(userId)`, `endSession()`, `useSession()` |
| `src/hash.ts` | `newSalt()`, `hashPassword(salt, password)` (SHA-256 via `crypto.subtle`, hex) |
| `src/ids.ts` | `newId()` (`crypto.randomUUID()`), `stamp()` (`performance.timeOrigin + performance.now()`, strictly increasing within a page, so "newest first" never ties) |
| `src/react.tsx` | `useLiveQuery(stores, query, deps)` (runs `query`, re-runs on any change to `stores`), `RemoteBoundary`, `useObjectUrl(fileId)` (reads a file, makes an object URL, revokes it on unmount) |
| `src/exposed.ts` | prop types for every exposed module (`ComposePageProps { kind }`, `PostListProps { items: TimelineItem[]; emptyText?: string }`, `PostCardProps { item: TimelineItem; expanded?: boolean }`, `CommentThreadProps { postId; postAuthorId; expanded?: boolean }`, page modules take no props) |
| `src/timeline.ts` | `buildTimeline({ posts, reblogs, users })`: a pure function that turns the posts and reblogs a caller already selected into `TimelineItem`s (`post` item at the post's time, `reblog` item at the reblog's time with `rebloggedBy`), sorted newest first (D10, D11). Used by mfe-feed (33) and mfe-people (30), so the ordering rule exists once. *Which* posts and reblogs to select stays in each MFE: feed selects self + followees, people selects one user. Unit-tested in the contract. |
| `src/seed.ts` | `seedDemo()` for standalone runs only: 3 users (password `funglr-demo`), a few posts of each kind with small files, follows, likes, a comment. Never called by the composed app. |
| `src/standalone.tsx` | `StandaloneBar`: shown only in an MFE's standalone layout: current session, "Seed demo data", "Sign in as demo user" (uses `seedDemo` and `startSession`) |
| `federation-shared.ts` | the `shared` object of section 2 |
| `remotes.d.ts` | `declare module 'funglr_<mfe>/<Exposed>'` for every exposed module of section 3 (the only remote typings) |

### Entities and storage (IndexedDB database `funglr`, version 1)
| Store | keyPath | Indexes | Record |
|---|---|---|---|
| `users` | `id` | `email` (unique) | `{ id, firstName, lastName, email (lower-cased), salt, passwordHash, createdAt }` |
| `posts` | `id` | `authorId`, `createdAt` | `{ id, authorId, kind, title, subject, body?, fileId?, createdAt }` |
| `files` | `id` | - | `{ id, postId, name, mime, size, data: ArrayBuffer }` |
| `comments` | `id` | `postId` | `{ id, postId, authorId, body, createdAt }` |
| `likes` | `id` = `postId + ':' + userId` | `postId`, `userId` | `{ id, postId, userId, createdAt }` |
| `reblogs` | `id` = `postId + ':' + userId` | `postId`, `userId` | `{ id, postId, userId, createdAt }` |
| `follows` | `id` = `followerId + '>' + followeeId` | `followerId`, `followeeId` | `{ id, followerId, followeeId, createdAt }` |

Session: `localStorage['funglr.session.v1'] = { userId, startedAt }`. The session is the only thing outside IndexedDB, because the shell guard must read it synchronously on first render (no redirect flicker) and it is tiny.

Why IndexedDB: the spike stored and read back 20 records of 1 MB `ArrayBuffer` (quota about 10 GB on this host) while `localStorage` refused 6 MB (`QuotaExceededError`), so `localStorage` cannot meet "at least 20 posts that include 1 MB files". IndexedDB stores binary natively (no base64 inflation), is asynchronous, and is available in every target browser. Files are a separate store so lists and counts never load file bytes. Files are kept as `ArrayBuffer` + `mime` rather than `Blob`, because the spike proved `ArrayBuffer` round-trips and `fake-indexeddb` under Node clones `ArrayBuffer` reliably (inferred for `Blob`: not tested, so not used). Composite keys for likes, reblogs and follows make each toggle idempotent (a double click cannot create two likes). No library (no Dexie, no idb) - the primitives are small (estimate: under 200 lines) and avoid a dependency every MFE would pull.

Derived values are computed, never stored: notes = `count(likes by postId) + count(reblogs by postId)` (29); follower/following counts = counts by index (30, 31). So nothing can drift out of sync.

Delete post (22) is one `tx(['posts','files','comments','likes','reblogs'], 'readwrite', ...)` written in mfe-posts; it emits one change event for all five stores.

### Change events (35: "all changes show at once without a reload")
- After a write transaction completes, `tx` calls `emitChange(stores)`, which does `window.dispatchEvent(new CustomEvent('funglr:change', { detail: { stores } }))` and posts the same `{ stores }` on `BroadcastChannel('funglr')`.
- `onChange(stores, cb)` listens to both and calls `cb` when the event names a store in `stores`. `useLiveQuery` builds on it. Session start/end emit `stores: ['session']`, and `useSession` listens to that plus the `storage` event.
- Why a DOM event and not a JS emitter: each MFE bundles its own copy of the contract (section 2), so a module-level emitter would exist once per MFE; `window` is one object for all of them. `BroadcastChannel` makes a second tab update too (not required, cheap).
- Persistence after reload is a given: every change is written to IndexedDB before the event fires.

### Passwords (14)
`passwordHash = hex(SHA-256(salt + ':' + password))` via `crypto.subtle.digest`, `salt` = 16 random bytes (hex) per user. The plain password is never written to IndexedDB, `localStorage` or the session. The salt is an addition to the brief's DEFAULT (still SHA-256 via Web Crypto); see D5. mfe-welcome owns the behaviour and its tests (unit: the stored user record has no field equal to the password; e2e 14 reads IndexedDB in the page and checks the same).

### The no-internals rule, enforced
- Allowed imports for any MFE: its own folder, `@funglr/contract`, `react`, `react-dom`, `@modern-js/runtime/*`, and `funglr_<other>/<ExposedModule>` remote specifiers.
- Root `.eslintrc.js` adds `no-restricted-imports` with patterns `@funglr/mfe-*`, `**/mfe-*/**`, `**/shell/**` (an added rule; nothing is turned off). MFE `package.json`s never list another MFE as a dependency.

## 5. Standalone build, test and run per MFE

Every MFE package is a complete Modern.js app (own `modern.config.ts`, own `module-federation.config.ts`, own file routes, own `dist/` for the production build and own `dist-dev/` for `modern dev` output, so a dev server never overwrites the production build; D25). Per package scripts:

| Script | Command | Notes |
|---|---|---|
| `dev` | `modern dev` | own dev port (section 7); exposes its modules from the dev server so the shell's dev build can load it; writes `dist-dev/`, never `dist/` (D25) |
| `build` | `modern build` | `NODE_ENV=production`: `assetPrefix` `/mfe/<name>/`, own `remoteEntry.js` + `mf-manifest.json` |
| `serve` | `node ../../scripts/serve.mjs` with `APP=<pkg> PORT=<standalone port>` | the MFE's standalone production run (spike test 04 pattern) |
| `test` | `vitest run` | jsdom + `fake-indexeddb/auto` + Testing Library; at least one test file in `tests/` |
| `typecheck` | `tsc --noEmit` | own `tsconfig.json` |

Standalone routes: each MFE's own `src/routes/` mirrors the composed paths it owns, so a standalone run answers the same URLs (`/login` on 42021, `/compose/image` on 42022, `/post/<id>` on 42023, `/user/<id>` and `/people` on 42025, `/dashboard` on 42026). Its `routes/layout.tsx` is a plain frame with `StandaloneBar` (contract) instead of the shell nav. mfe-comments owns no composed route, so its standalone app has `/` listing posts in storage as a minimal summary it renders itself from contract data (title and author name only, no card, no import or remote load of mfe-posts), each with its `CommentThread`. So comments never depends on posts at runtime and there is no posts <-> comments cycle. The shell's guard does not run standalone; an MFE page that needs a user shows "Sign in required" plus the bar's "Sign in as demo user".

Standalone dependencies: an MFE that mounts another MFE's module (feed, people, posts) loads it at runtime from that MFE's build, exactly as in the composed app (the standalone server serves every `packages/mfe-*/dist` under `/mfe/<name>/`). If a dependency's build is missing, `RemoteBoundary` shows its fallback and the rest of the page still works. So `pnpm build` once, then any MFE serves alone.

Storage in standalone runs. Interpretation (recorded as D4): we read "routes working against the shared storage" as "the MFE's standalone build uses the same storage contract (same IndexedDB database, stores and keys, through `@funglr/contract`) as the composed app". IndexedDB and `localStorage` are per origin (scheme + host + port), so a standalone run on its own port starts with its own **empty** database of that schema. The README's step-8 instructions for every MFE therefore always include one of the two ways to get data, so a reader never sees an empty app:
1. (default in the README) after starting the standalone serve, click `StandaloneBar` -> "Seed demo data", then "Sign in as demo user"; this fills the standalone origin with demo users and posts (and "Sign in as demo user").
2. To work against the composed app's data, run the standalone MFE on the composed port: stop `pnpm serve`, then `PORT=42000 APP=mfe-<name> pnpm serve:mfe`; it reads the same `http://localhost:42000` origin storage. (Decision D4.)

## 6. Tooling for the bar

### Root files (owned by the foundation unit)
- `package.json`: `"private": true`, `"packageManager": "pnpm@9.15.9"`, `"engines": { "node": ">=24" }`, devDependencies kept from the base (ESLint stack via `@modern-js/eslint-config` / `@modern-js-app/eslint-config` 2.58.2, `prettier` ~2.8, `husky` ~8, `lint-staged` ~13, `typescript` ~5.0.4) plus `@playwright/test` 1.65.2 and `@types/node` ~24. Measured in the spike 2026-12-03: `@types/node` 24.19.4 with TypeScript 5.0.4 gave exit 0 for root `tsc --noEmit -p tsconfig.json` and for every package `tsc --noEmit` (`@modern-js/tsconfig/base` sets `skipLibCheck: true`). U0a measures again first and falls back to `@types/node` ~16.11.7 (the base commit's) if typecheck fails, recording the result in its hand-back. `@modern-js/app-tools` moves to each package.
- `pnpm-workspace.yaml`: `packages: ['packages/*']`. `pnpm-lock.yaml` committed (lockfile v9). `.npmrc` keeps `strict-peer-dependencies=false`.
- `.nvmrc`: `24`. `.gitignore` adds `@mf-types/`, `test-results/`, `playwright-report/`.
- Root `tsconfig.json` (`noEmit`, includes every TS file: see 2.1 finding 1); each package has its own `tsconfig.json` extending `@modern-js/tsconfig/base`.
- `playwright.config.ts`: `testDir: 'e2e'`, `baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:42000'`, chromium only, `retries: 0`, `forbidOnly: true`, `workers: 1` (tests share one browser storage origin per context; each test makes its own context, so serial is about speed predictability, not isolation), `reporter: 'list'`.
- `scripts/serve.mjs`, `scripts/ports.mjs` (the product ports as data: composed 42000, dev 42010-42016, standalone 42021-42026; the serve script, playwright config and `modern.config.ts` files read it), `scripts/ports.d.mts` (its typings).
- ESLint ignore list (root `package.json` `eslintIgnore`, as on the base commit): `node_modules/`, `dist/`, `dist-dev/` (D25), `@mf-types/`, `test-results/`, `playwright-report/`. `.gitignore` also lists `dist-dev/`.
- Output folders: every package's `modern.config.ts` sets `output.distPath.root` to `dist` for `modern build` (`NODE_ENV=production`) and `dist-dev` otherwise, so `modern dev` never writes to the `dist/` that `scripts/serve.mjs` serves (D25).
- Removed: `src/` (4 demo entries) and the root `modern.config.ts` (the brief allows it; the shell package replaces them).

### Root scripts
| Script | Command | Bar step |
|---|---|---|
| `lint` | `eslint . --ext .js,.jsx,.ts,.tsx,.mjs,.cjs --fix` | 2 (exit 0, `git status --porcelain` empty afterwards) |
| `typecheck` | `node $npm_execpath -r --filter "./packages/*" typecheck && tsc --noEmit -p tsconfig.json` | 3 |
| `build` | `node $npm_execpath -r --filter "./packages/*" build` | 4 (shell + 6 MFEs; contract has no build) |
| `test` | `node $npm_execpath -r --filter "./packages/*" test` | 5 (contract, shell and each MFE run `vitest run`; the one form used everywhere in this plan) |
| `serve` | `node scripts/serve.mjs` | 6 (port 42000 unless `PORT` is set; answers 200 in a few seconds, no build inside) |
| `e2e:install` | `playwright install chromium` | optional on its own (README step after install) |
| `e2e` | `playwright install chromium && playwright test` | 7 (the install is a no-op when the browser is cached, so `pnpm e2e` works as the brief writes it; extra arguments go to `playwright test`) |
| `serve:mfe` | `node scripts/serve.mjs` with `APP` | 8 (README shows `APP=mfe-posts pnpm serve:mfe`, port from the map) |
| `prepare` | `husky install` | keeps the hook installed on `pnpm install` |

`pnpm lint` modifies files only if committed code is not already lint-clean; the husky hook (below) and every unit's done condition (`pnpm lint && test -z "$(git status --porcelain)"`) keep it clean.

### Unit tests
vitest 3.2.7, jsdom 26, `@testing-library/react` 16, `@testing-library/dom` 10, `fake-indexeddb` 6, as devDependencies of each package (proven in 2.1). Every MFE has at least one `tests/*.test.ts(x)`; contract and shell have their own. No `.only`, no `.skip` (a root grep in the final unit's done condition).

### E2E
Playwright 1.65.2, chromium. Files are split by owner so parallel units never edit the same file: `e2e/shell.spec.ts` (logged-out parts of 1, 2, 4, 6, 7; written by the foundation), `e2e/shell-session.spec.ts` (logged-in parts of 3, 4, 6, 7; written by the welcome unit because they need a real signup), `e2e/welcome.spec.ts` (5, 8-14), `e2e/compose.spec.ts` (15-20), `e2e/posts.spec.ts` (21, 22, 27-29, 34), `e2e/comments.spec.ts` (23-26), `e2e/people.spec.ts` (30-32), `e2e/feed.spec.ts` (33, 35), and `e2e/support/` (helpers: `signUp(page, user)`, `logIn`, `logOut`, `openOwnProfile`, `card(page, title)` returning the `article` whose heading is the title; owned by U0b, frozen afterwards). A spec file may also hold "completed by" tests for another owner's behaviour when that unit's MFE is what makes the full assertion visible (schedule in `dispatch-plan.md`). Each test's name starts with its behaviour number (`'21 post card shows ...'`); a behaviour may have several tests. Real interaction only: `getByRole`/`getByLabel` + `click`/`fill`/`setInputFiles`/`press`; no `dispatchEvent`, no `force: true`, no `page.evaluate` that clicks. `page.evaluate` is used only to read storage (14). Each test uses fresh users with unique emails (`u-<testInfo.testId>-<n>@test.funglr`) in a fresh browser context, so tests do not depend on each other or on order. Uploads use Playwright's in-memory form `setInputFiles({ name, mimeType, buffer })` with buffers built in `e2e/support/files.ts` (a tiny valid png/jpg/gif, short mp3/wav/ogg byte headers, and a 1 MB + 1 byte buffer for the refusal case), so no binaries are committed and the user's real file-picker path is still exercised.

Assertion schedule: because e2e tests create data by real clicks through other MFEs' screens, a test can only assert what the MFEs merged so far can show. `dispatch-plan.md` section "E2E assertion schedule" says, for every behaviour, what is asserted at its owner's merge gate against stubs (for example URL only) and which later unit adds the full assertion, so that by U7 every behaviour 1-35 is fully asserted.

Coverage guard: `e2e/coverage.spec.ts` is not used (it would be a test about tests). Instead U7's done condition runs `pnpm exec playwright test --list` and checks with a script that numbers 1-35 each appear at the start of at least one test name.

### Husky pre-commit in the workspace
Husky 8 stays at the repo root: `.husky/pre-commit` runs `npx --no-install lint-staged`; `lint-staged` (root `package.json`) runs the root ESLint (`node ./node_modules/eslint/bin/eslint.js --fix ...`) on staged files from any package, using the root config and root `tsconfig.json`. `prepare: husky install` sets `core.hooksPath` to `.husky` when `pnpm install` runs at the root (it also does so in a linked worktree, since git config is shared). Nothing passes `--no-verify` or overrides `core.hooksPath`.

## 7. Port map (42000-42099 only; `scripts/ports.mjs` holds the product ports only: 42000, 42010-42016 and 42021-42026; the unit, verifier and spike ports below are assigned in this table and the dispatch plan)
| Port | Use |
|---|---|
| 42000 | composed production app (`pnpm serve`); README port; default e2e target |
| 42010 | shell dev server |
| 42011-42016 | MFE dev servers: welcome 42011, compose 42012, posts 42013, comments 42014, people 42015, feed 42016 |
| 42021-42026 | MFE standalone production serves, same order as above |
| 42030 | foundation units' (U0a, then U0b) private composed serve |
| 42031-42036 | MFE work units' private composed serves (welcome 42031 ... feed 42036) |
| 42037 | U7 (e2e completion and bar run) private serve |
| 42040-42049 | independent verifiers' private serves, one per unit: U0a 42040, U0b 42041, U1 42042, U2 42043, U3 42044, U4 42045, U5 42046, U6 42047, U7 42048, U8 42049 |
| 42090-42094 | federation spike (retired; spike servers stopped at the end of planning) |

Every unit runs its e2e against its own port with `PORT=<p> pnpm serve` and `E2E_BASE_URL=http://localhost:<p> pnpm e2e`, so parallel units never share a server or a browser origin.

## 8. Risks and how the build order de-risks them
| # | Risk | Mitigation and where in the order |
|---|---|---|
| R1 | Federation wiring breaks when moved from the spike to 7 packages (paths, `assetPrefix`, manifests) | Foundation unit U0a (Opus) builds the shell plus **all 6 MFEs as stubs** exposing every module with its final name and prop type, served composed on its private port; its done condition loads every route through the shell (scratch Playwright check) and U0b's committed `07 every route loads its MFE without the failure fallback` test keeps checking it, stub-agnostically. Feature units start only after U0a and U0b are merged. |
| R2 | A remote bundles its own router or React again (config drift) | Shared block comes from one file (`federation-shared.ts`; importing it from a `module-federation.config.ts` is inferred to work, not run in the spike; if it does not, U0a inlines the literal block in each config and adds a contract unit test that reads all 7 configs and checks they are equal; it did not, so the fallback is what was built: D26); U0a's done condition runs a scratch Playwright check (not committed, so it cannot break when stubs are replaced) that a stub's `Link` moves the shell (spike test 08) and that a stub sees the shell's React (spike test 01's `sameReact` check); after that, behaviour 13 (Log Out navigates from a remote) and 34 (card heading `Link`) keep proving the router singleton in the committed e2e suite. |
| R3 | Parallel units collide on the lockfile, root `package.json`, shell route table, contract or e2e helpers | Foundation pre-creates all of them complete (every dependency each MFE will need, every route file, every remote typing); feature units may edit only their own `packages/mfe-*` folder and their own `e2e/<mfe>.spec.ts`. A unit that needs anything else stops and reports (dispatch plan). |
| R4 | Dev mode (needed for "own dev server") differs from prod | Spike tests 06/07 passed in dev on 2026-12-03; foundation's done condition includes starting one MFE dev server and the shell dev server and loading one route (curl 200 + a Playwright check). |
| R5 | IndexedDB timing: a test reads before a write commits; live updates miss an event | `tx` resolves only on `complete` and emits after; `useLiveQuery` re-queries on every relevant event. Behaviour 35 test is owned by feed and runs last in the plan, across all MFEs. |
| R6 | Lint leaves the tree dirty or rejects code late | Lint conventions from 2.1 written into every brief; each unit's done condition includes lint with a clean `git status`; husky runs on every commit. |
| R7 | Bar step 1 (`--frozen-lockfile`) fails because a unit changed dependencies | Only the foundation may change `pnpm-lock.yaml` (U8 only to fix a defect U7 found); every unit's done condition starts with `corepack pnpm@9.15.9 install --frozen-lockfile`. |
| R8 | Ambiguous "Submit" or "Like" selectors because a post appears twice (own post and a followed user's reblog of it) | Cards scope by `article` + heading; helpers in `e2e/support` take the card first. Feed items get distinct React keys (`post:<id>` / `reblog:<id>`). |
| R9 | `@module-federation/modern-js` 0.6.16 pulls `@modern-js/utils` 2.60.3 alongside 2.58.2 | Worked in the spike for build, dev and prod serve; pinned exact so it cannot drift. If it ever breaks, stop (it is the BLOCKER path in the brief). |
| R10 | Grader runs from a clean clone where `dist/` is absent | `pnpm serve` needs `pnpm build` first (bar step 4 precedes step 6); README says so; the serve script exits with a clear message if `packages/shell/dist` is missing. |

## Appendix A. Exact UI strings (verbatim from brief section 3)
Every literal below is used exactly (case, punctuation, spacing). `<...>` is filled at runtime. Each unit owns the strings of its column and its verifier checks that subset against the built UI; nobody else renders them.

| String or accessible name | Kind | Owner |
|---|---|---|
| `Funglr` (links to `/home`) | nav brand | shell |
| `Home`, `About`, `Contact`, `SignUp`, `Login` | nav links (logged out) | shell |
| `Profile page`, `User Dashboard`, `People` | nav links (logged in) | shell |
| `Log Out` | button (in the nav, module from welcome) | mfe-welcome |
| `© Copyright 2058, Funglr Corporation` | footer text (logged out only) | shell |
| `Home`, `About`, `Contact` | page headings (with some text) | mfe-welcome |
| `First Name`, `Last Name`, `Email address`, `Password` | form labels (signup; login uses the last two) | mfe-welcome |
| `Submit` | button (signup, login) | mfe-welcome |
| `LOGIN FAILED` | error text | mfe-welcome |
| `Text`, `Image`, `Audio` | buttons (compose bar) | mfe-compose |
| `Title`, `Subject`, `Body`, `Image file`, `Audio file` | form labels | mfe-compose |
| `Submit`, `Cancel` | buttons (compose forms) | mfe-compose |
| `Source <first last>` | card author line | mfe-posts |
| `<N> notes` | card notes count (D12: always "notes") | mfe-posts |
| `Like`, `Reblog` | toggle buttons with `aria-pressed` | mfe-posts |
| `Delete post` | button (author only) | mfe-posts |
| `Reblogged by <name>` | card marker on reblog items | mfe-posts |
| `article` with a heading (heading = post title, a link to `/post/:postId`) | card structure | mfe-posts |
| `Write a reply...` | comment box label | mfe-comments |
| `Submit` | button (comment, inside the card) | mfe-comments |
| `More comments` | button | mfe-comments |
| `Delete comment` | button | mfe-comments |
| `Follow`, `Unfollow` | buttons (profile, people list) | mfe-people |

Strings the brief leaves open and the team fixed (open-questions.md): empty feed "Your feed is empty. Follow people or write a post." (D19, mfe-feed); "File is larger than 1 MB." (D14, mfe-compose); "Post not found" / "User not found" (D17, mfe-posts / mfe-people).
