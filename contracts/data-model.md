owner: contracts/data-model.md
consumers: shared-data-layer, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed, host-shell, e2e-shell-auth, e2e-posts-comments-reactions, e2e-social-feed
version: 1

# Contract: Data model: entities, ids, invariants

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §3 "Entities" line and items 8-14, 19-22, 26, 28-31, 33; brief §9 item 3 (defaults in force). All field names and ids below are `proposed`.

## Entities (TypeScript names, one per storage store)

| entity | fields (name: type) | notes |
|---|---|---|
| User | id: string; firstName: string; lastName: string; email: string; passwordHash: string; createdAt: number | `email` stored lower-cased |
| Post | id; authorId; kind: 'text' or 'image' or 'audio'; title; subject; body?: string; file?: PostFile; createdAt | `PostFile` = { name: string; mimeType: string; size: number; data: Blob } |
| Comment | id; postId; authorId; body: string; createdAt | |
| Like | id; postId; userId; createdAt | id = `<postId>:<userId>` |
| Reblog | id; postId; userId; createdAt | id = `<postId>:<userId>` |
| Follow | id; followerId; followeeId; createdAt | id = `<followerId>:<followeeId>` |
| Session | userId: string | not an IndexedDB entity; see `storage.md` |
| FeedItem | { id, kind: 'post', postId, at } or { id, kind: 'reblog', postId, rebloggerId, at } | a list row; `at` = the post's or the reblog's `createdAt`; `id` = `post:<postId>` for a post row and `reblog:<postId>:<rebloggerId>` for a reblog row (decision: a derived id is the simplest tie key because DM-13 already breaks ties by `id`; it is unique per row and identical in feed and profile lists) |

## Rules

- DM-1 Ids are `crypto.randomUUID()` strings, except the composite ids in the table.
- DM-2 Time is epoch milliseconds (integer).
- DM-3 Email uniqueness is case-insensitive; the stored `email` is lower-cased.
- DM-4 A valid email matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`; a form is valid only when every required field is non-empty after trim and, for email, valid (brief §3.8, §3.11).
- DM-5 `passwordHash` is the lower-case hex SHA-256 of the password string, computed with Web Crypto (brief §3.14, DEFAULT); a plain password is never stored, logged or put in an event.
- DM-6 File limit: a file larger than 1048576 bytes is refused; exactly 1048576 bytes is accepted (decision of this plan on brief §3.19). Accepted image types `image/png`, `image/jpeg`, `image/gif`; accepted audio types `audio/mpeg`, `audio/wav`, `audio/x-wav`, `audio/ogg` (brief §3.17, §3.18).
- DM-7 Required fields per kind: text = title, subject, body; image = title, subject, file; audio = title, subject, file, body optional (brief §3.16-3.18).
- DM-8 Notes count = number of Like rows + number of Reblog rows of the post (brief §3.29, DEFAULT).
- DM-9 A user cannot reblog their own post; Like is allowed on any post (brief §3.28 DEFAULT; like on own post is a decision of this plan, the brief is silent).
- DM-10 A comment may be deleted by its author or by the author of its post (brief §3.26, DEFAULT).
- DM-11 Only the post's author may delete a post; deleting removes the post and every Comment, Like and Reblog of it in one transaction (brief §3.22).
- DM-12 A user cannot follow themselves (brief §3.31); follow and unfollow are idempotent set and clear of one Follow row.
- DM-13 List order: posts and FeedItems newest first by `at`, ties broken by `id` descending as a string compare (for a FeedItem the `id` of the table above); comments oldest first by `createdAt`, ties by `id` ascending (brief §3.25, §3.30, §3.33).
- DM-14 The feed of user U is: FeedItems for U's own posts, U's own reblogs, and the posts and reblogs of every user U follows (brief §3.33); the profile list of user V is V's own posts and V's reblogs (brief §3.30). A reblog FeedItem keeps the original author as the post's credited author (brief §3.28). Both lists are built only by `listFeed(userId)` and `listProfileItems(userId)` of `storage.md` (one implementation, owned by u3); no MFE merges or sorts posts and reblogs itself.
