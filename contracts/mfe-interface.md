owner: contracts/mfe-interface.md
consumers: federation-foundation, shared-data-layer, host-shell, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed, e2e-harness, readme-docs
version: 1

# Contract: MFE interface: remotes, exposed modules, props, import rule

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §4 (exactly 6 MFEs + 1 host shell; own package, own build output, own remote entry; no cross-MFE internals; each MFE runs standalone). The federation tool is `@module-federation/enhanced/rspack` 2.9.7 appended through `tools.rspack` (measured by Spike spike-mf, facts.md:52; `@module-federation/modern-js` crashes on Modern.js 2.58.2, facts.md:51); its required remote settings are in `toolchain.md` TC-10. The browser mount of a remote is untested (facts.md:57).

## Remotes

| package | folder | remote name | exposed modules | serves paths of |
|---|---|---|---|---|
| `@funglr/mfe-auth` | `mfes/auth` | `mfe_auth` | `./App` | `/signup`, `/login` |
| `@funglr/mfe-compose` | `mfes/compose` | `mfe_compose` | `./App`, `./ComposeBar` | `/compose/*` |
| `@funglr/mfe-post` | `mfes/post` | `mfe_post` | `./App`, `./PostCard` | `/post/:postId` |
| `@funglr/mfe-comments` | `mfes/comments` | `mfe_comments` | `./App`, `./Comments` | none (see MF-5) |
| `@funglr/mfe-profile` | `mfes/profile` | `mfe_profile` | `./App` | `/user/:userId`, `/people` |
| `@funglr/mfe-feed` | `mfes/feed` | `mfe_feed` | `./App` | `/dashboard` |

The host is `@funglr/host` in `apps/host`; it is not an MFE.

## Rules

- MF-1 Remote entry: each build writes `dist/static/remoteEntry.js` (measured, facts.md:52); the grader counts MFEs from these files, so there are exactly six besides the host.
- MF-2 `./App` is a default-exported React component without props; it assumes a React Router context above it (the host provides it; the standalone entry provides its own). Remotes must NOT nest `<Routes>`: they read `useParams` and `useLocation`, and the host keeps exact-path mounts, so the unknown-path redirects (RT-2) stay intact.
- MF-3 Component props: `ComposeBar` takes none; `PostCard` takes `{ postId: string; rebloggedByUserId?: string; expanded?: boolean }` (`expanded` = all comments open, used by `/post/:postId`); `Comments` takes `{ postId: string; expanded?: boolean }`. The prop types are exported from `@funglr/shared` (`storage.md` is the API owner; these shapes live only here and in that export).
- MF-4 Import rule: an MFE imports only `@funglr/shared`, its own files, third-party packages and other MFEs' exposed modules through the federation remote names above (`mfe_post/PostCard`, `mfe_comments/Comments`, `mfe_compose/ComposeBar`). Importing `@funglr/mfe-*` packages, `mfes/*/src` paths or any non-exposed file of another MFE is forbidden and is blocked by an ESLint `no-restricted-imports` rule (rule text in the federation-foundation unit).
- MF-5 Standalone (brief §5.8): every MFE package has its own `dev` (dev server on its dev port), `build`, `serve` (its own `dist` on its serve port) and a standalone entry that wraps `./App` in a router and offers a small index page at `/` linking to the MFE's paths (the `comments` MFE has no route of its own: its standalone index page shows one demo post with its comment section). Sibling remotes an MFE consumes resolve to the sibling serve ports of `ports.md`; a standalone run therefore needs the whole transitive closure of MF-6 built and served (README lists the commands) unless the MFE consumes none, and `scripts/standalone-check.mjs` serves that closure, not only the direct remotes (decision: a nested remote load, such as `mfe_post` loading `mfe_comments`, fails if the closure is not served; reason: the closure is the smallest set that makes every remote load resolve). No-session behaviour (`proposed`; a standalone origin has empty storage, `storage.md` ST-5): the index page at `/` offers a dev-seed action (button name `Start demo session`) that calls the one helper `seedDemoUser()` of `@funglr/shared` (`storage.md` API table; owned and implemented by u3 only; it creates or reuses the one demo user and sets the session, so no MFE hashes a password itself). Ownership split (decision, reason: u1 hands over an empty `packages/shared/src/index.ts`, so it cannot call the helper): u1 renders the button as a stub with a no-op click handler; the unit that owns each MFE (u5-u10) wires the handler to `seedDemoUser()` once u3 has landed; and a standalone route that needs a session and finds none shows the text `Start a demo session from the index page` (a text local to the standalone entry, not part of the composed app) instead of a blank page or a crash.
- MF-6 Consumption map: `mfe_feed` consumes `ComposeBar` and `PostCard`; `mfe_profile` consumes `PostCard`; `mfe_post` consumes `Comments`; `mfe_auth`, `mfe_compose`, `mfe_comments` consume no other remote. The host consumes the six `./App` modules. Transitive closure (what a standalone run must serve, decision with its reason in MF-5): feed needs compose, post, comments; profile needs post, comments; post needs comments; auth, compose and comments need none.
- MF-7 Shared singletons: `react` and `react-dom` (measured, facts.md:52); the router package is `proposed, unmeasured` (duplicate router copies would break remotes; the foundation Scenario 4 proves routing inside a remote); `@funglr/shared` is consumed as a workspace package and its code is present in both host and remote chunks (measured, facts.md:54); it is not declared a singleton (`proposed`; `events.md` EV-5 covers two loaded copies).
- MF-8 Ambient declarations (`proposed`): with `dts: false` (`toolchain.md` TC-10) the `declare module` lines for `mfe_post/PostCard`, `mfe_comments/Comments` and `mfe_compose/ComposeBar` live only in `packages/shared/src/remotes.d.ts`, typed from MF-3 (`federation-foundation` creates the stub, `shared-data-layer` owns the file after it); a consumer MFE references that file and declares none of its own.
