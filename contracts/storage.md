owner: contracts/storage.md
consumers: shared-data-layer, host-shell, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed
version: 1

# Contract: Storage: database, stores, session key, repository API

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §3 "Data" paragraph (no backend, all data in browser storage, at least 20 posts with 1 MB files, fresh profile empty); brief §9 item 1. Everything below is `proposed`.

## Database

- ST-1 One IndexedDB database named `funglr`, version 1, opened only by `@funglr/shared`.
- ST-2 Stores (all `keyPath: 'id'`): `users` (unique index `email`), `posts` (indexes `authorId`, `createdAt`), `comments` (index `postId`), `likes` (indexes `postId`, `userId`), `reblogs` (indexes `postId`, `userId`), `follows` (indexes `followerId`, `followeeId`). Entity shapes: `data-model.md`.
- ST-3 Files live inside the Post record as a Blob (`PostFile.data`); IndexedDB is chosen because a Blob of 1 MB times 20 posts does not fit the usual localStorage quota (reasoning, untested here).
- ST-4 The session is one localStorage key `funglr.session` holding JSON `{"userId":"<id>"}`; absent key = logged out. Only `@funglr/shared` reads or writes it.
- ST-5 Storage is per browser origin. Composed, every remote runs inside the host page, so all units share the host origin's storage; a standalone MFE run has its own origin and its own empty storage (consequence of the web platform, untested here).

## Repository API (exported by `@funglr/shared`; names fixed here, bodies are the shared-data-layer unit's)

| group | functions |
|---|---|
| session | `getSession()`, `setSession(userId)`, `clearSession()`, `subscribeSession(listener)`, `useSession()` |
| demo seed | `seedDemoUser()` |
| users | `createUser(input)`, `findUserByEmail(email)`, `getUser(id)`, `listUsers()` |
| posts | `createPost(input)`, `getPost(id)`, `deletePost(id, actingUserId)`, `listPosts()`, `listPostsByAuthor(userId)` |
| comments | `addComment(postId, authorId, body)`, `listComments(postId)`, `deleteComment(id, actingUserId)` |
| likes and reblogs | `setLike(postId, userId, on)`, `setReblog(postId, userId, on)`, `listLikes(postId)`, `listReblogs(postId)`, `listReblogsByUser(userId)`, `getNotes(postId)` |
| follows | `setFollow(followerId, followeeId, on)`, `listFollowing(userId)`, `listFollowers(userId)` |
| lists | `listFeed(userId)`, `listProfileItems(userId)` |
| reactivity | `subscribe(stores, listener)`, `useLiveQuery(stores, query)`; semantics: `events.md` |
| helpers | `isValidEmail(value)`, `validateFile(file, kind)`, `newId()` |

- ST-6 Every write function enforces the `data-model.md` rules DM-9 to DM-12 itself and rejects with a typed error; the UI also hides the action but the repository is the guard.
- ST-7 `deletePost` removes the post and its comments, likes and reblogs in one IndexedDB transaction.
- ST-8 Every write function (`createUser`, `createPost`, `deletePost`, `addComment`, `deleteComment`, `setLike`, `setReblog`, `setFollow`) is one `readwrite` transaction that covers the existence and rule check and the put or delete over every store it touches, so a racing cascade cannot leave an orphan row; unique email is enforced by the `email` index of ST-2 (a `ConstraintError` is mapped to the typed duplicate-email error), not by a read-then-put. A unit test runs a write racing a `deletePost` and asserts no orphan.
- ST-9 `getSession()` returns `null` for malformed JSON or a `userId` that is not a string. A `userId` that is not in `users` counts as logged out: the host guard treats it so and calls `clearSession()` (`routes.md` RT-3).
- ST-10 Session hook (decision, reason: the host guard `routes.md` RT-3 must re-evaluate on a session change and `subscribe`/`useLiveQuery` take only the data stores, not the session): `subscribeSession(listener)` registers `listener` on the `funglr:session-changed` event (`events.md` EV-1, EV-2), calls it with `Session | null` after each change, and returns an unsubscribe function; `useSession()` is a React hook returning `Session | null`, read through `getSession()` at mount and re-read on every `funglr:session-changed`. A unit never adds its own window listener for the session.
- ST-11 Lists (decision, reason: one implementation avoids two merge-and-sort copies with different tie order): `listFeed(userId)` returns `FeedItem[]` per `data-model.md` DM-14 (feed) and `listProfileItems(userId)` returns `FeedItem[]` per DM-14 (profile list), both ordered by DM-13; shared-data-layer (u3) owns the only implementation; read through `useLiveQuery` over the stores `posts`, `reblogs` and `follows` (profile: `posts`, `reblogs`).
- ST-12 Demo seed (decision, reason: DM-5 needs one password-hash helper): `seedDemoUser()` is async, creates the one demo user (`firstName` `Demo`, `lastName` `User`, email `demo@funglr.test`, a fixed password string hashed as in DM-5) or reuses it when that email exists, calls `setSession(<its id>)` and resolves with `Session`; u3 owns it; the MFE `Start demo session` button (`mfe-interface.md` MF-5) calls it.
- ST-13 Return and error shapes (`proposed`): `type Session = { userId: string }`; `getSession(): Session | null`; typed errors exported from `@funglr/shared`: `DuplicateEmailError` (`code: 'duplicate-email'`, thrown by `createUser`; UI text `a11y-names.md` AN-4 `That email is already in use`) and `ForbiddenActionError` (`code: 'forbidden'`, thrown for any DM-9 to DM-12 violation); `validateFile(file, kind): { ok: true; mimeType: string } | { ok: false; reason: 'too-large' | 'bad-type' }` (`too-large` = AN-4 `File is larger than 1 MB`; `bad-type`, including an empty browser-reported type that the extension does not map, = AN-4 `File type is not accepted`; `mimeType` comes from the DM-6 list).
