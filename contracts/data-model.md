owner: contracts/data-model.md
consumers: st2 shared-data-layer; every mfe row (st3-st8); st9 shell; st10 final-bar
version: 1

# Data model and storage (single definition)

Package `@funglr/shared` (`packages/shared`) is the only code that reads or writes browser storage. MFEs call its repository functions; they never open IndexedDB themselves.

## Storage
- IndexedDB database `funglr`, version 1, object stores below. Files (image, audio) are stored as `Blob` inside the post record (IndexedDB holds binary data; localStorage is not used for posts, 20 posts of 1 MB exceed its quota).
- Session: `localStorage` key `funglr.session`, JSON `{"userId": "<uuid>"}`; absent = logged out. A fresh browser profile has no database content and no session.
- Ids are `crypto.randomUUID()` strings. Times are `Date.now()` numbers (ms).

| store | key path | indexes |
|---|---|---|
| `users` | `id` | `email` (unique) |
| `posts` | `id` | `authorId`, `createdAt` |
| `comments` | `id` | `postId`, `createdAt` |
| `likes` | `id` = `<postId>:<userId>` | `postId`, `userId` |
| `reblogs` | `id` = `<postId>:<userId>` | `postId`, `userId` |
| `follows` | `id` = `<followerId>:<followeeId>` | `followerId`, `followeeId` |

## Types (TypeScript, exported by `@funglr/shared`)
```ts
type User = { id: string; firstName: string; lastName: string; email: string; passwordHash: string; createdAt: number };
type PostKind = 'text' | 'image' | 'audio';
type Post = { id: string; kind: PostKind; authorId: string; title: string; subject: string; body: string; file?: { name: string; mime: string; size: number; blob: Blob }; createdAt: number };
type Comment = { id: string; postId: string; authorId: string; body: string; createdAt: number };
type Like = { id: string; postId: string; userId: string; createdAt: number };
type Reblog = { id: string; postId: string; userId: string; createdAt: number };
type Follow = { id: string; followerId: string; followeeId: string; createdAt: number };
type FeedItem = { post: Post; rebloggedBy?: string; at: number }; // rebloggedBy = user id; at = post.createdAt or reblog.createdAt
```
- `passwordHash` = lowercase hex of SHA-256 (Web Crypto `crypto.subtle.digest`) of the password UTF-8 bytes. Never the plain password.
- Limits: `MAX_FILE_BYTES = 1048576` (1 MB); image mime `image/png|image/jpeg|image/gif`; audio mime `audio/mpeg|audio/wav|audio/ogg`.

## Repository API (async; every write calls `emitChange`, see `contracts/events.md`)
- Users: `createUser(input) -> User | 'EMAIL_IN_USE'`, `verifyLogin(email, password) -> User | null`, `getUser(id)`, `listUsers()`.
- Session: `getSessionUserId() -> string | null`, `setSession(userId)`, `clearSession()`.
- Posts: `createPost(input) -> Post`, `getPost(id)`, `listPostsByAuthor(userId)`, `deletePost(id)` (also removes its comments, likes, reblogs).
- Comments: `addComment(postId, authorId, body)`, `listComments(postId)` (oldest first), `deleteComment(id)`.
- Reactions: `toggleLike(postId, userId) -> boolean`, `toggleReblog(postId, userId) -> boolean`, `isLiked`, `isReblogged`, `notesCount(postId)` = likes + reblogs.
- Follows: `follow(followerId, followeeId)`, `unfollow(...)`, `isFollowing(...)`, `countFollowers(id)`, `countFollowing(id)`; following yourself is refused by the function.
- Feeds: `listFeed(userId) -> FeedItem[]` (own posts, own reblogs, posts and reblogs of followed users, newest first by `at`), `listProfileItems(userId) -> FeedItem[]` (the user's posts and reblogs, newest first).
