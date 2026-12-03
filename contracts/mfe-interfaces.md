owner: contracts/mfe-interfaces.md
consumers: st1 scaffold; st2 shared-data-layer; st3-st8 mfe rows; st9 shell; st10 final-bar
version: 1

# Remotes and exposed modules (single definition)

Federation tool: `@module-federation/modern-js` on the Modern.js 2.x rspack bundler (proposed; `st1` proves it and records the chosen tool in its PR; this contract is not edited by st1). Each MFE is a package under `mfes/<name>` with its own build output and its own remote entry. The shell loads remote entries at runtime. `react`, `react-dom`, the router and `@funglr/shared` are shared singletons.

| remote name | package | port | exposes (module -> component, props) |
|---|---|---|---|
| `mfe_entry` | `@funglr/mfe-entry` (`mfes/entry`) | see `contracts/workspace-and-ports.md` | `./Home`, `./About`, `./Contact`, `./Signup`, `./Login` -> page components, no props |
| `mfe_compose` | `@funglr/mfe-compose` | same | `./ComposeText`, `./ComposeImage`, `./ComposeAudio` -> page components; `./ComposeBar` -> compose bar with buttons Text, Image, Audio (no props) |
| `mfe_posts` | `@funglr/mfe-posts` | same | `./PostCard` -> `{ postId: string; rebloggedBy?: string }` (`rebloggedBy` is a user id; PostCard resolves the name with getUser); `./PostPage` -> page for `/post/:postId` |
| `mfe_engage` | `@funglr/mfe-engage` | same | `./CommentThread` -> `{ postId: string; expanded: boolean }`; `./LikeButton` and `./ReblogButton` -> `{ postId: string }`; `./NotesCount` -> `{ postId: string }` |
| `mfe_profiles` | `@funglr/mfe-profiles` | same | `./Profile`, `./People` -> page components; `./FollowButton` -> `{ userId: string }` |
| `mfe_feed` | `@funglr/mfe-feed` | same | `./Dashboard` -> page component |

Composition rules:
- `mfe_posts` (PostCard, and PostPage which renders the same card with `CommentThread expanded=true`) mounts `mfe_engage/CommentThread`, `LikeButton`, `ReblogButton`, `NotesCount`. `mfe_feed/Dashboard` mounts `mfe_compose/ComposeBar` and `mfe_posts/PostCard`. `mfe_profiles/Profile` mounts `mfe_posts/PostCard`. No other cross-MFE use; no MFE imports a path inside another package.
- The type declarations of the exposed modules above live once in `@funglr/shared` (`packages/shared/src/remotes.d.ts`) so a consumer builds before its remote exists.
- Every MFE also has a standalone host (own dev server and own production serve) that mounts its own routes and, for modules it consumes, loads the real remotes when running, else a stub; routes work against the shared IndexedDB in both modes.
