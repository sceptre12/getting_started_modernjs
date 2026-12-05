# Task Spec: u3 shared-data-layer: The @funglr/shared package

> Branch: `LOCAL-87-ab2-team-a-shared-data-layer-u3`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st2-u3`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Implement the one shared package that defines the data contract in code: types, storage keys, events, IndexedDB repositories, session, live-query hook and validators. The package also owns the one implementation of `listFeed(userId)` and `listProfileItems(userId)` (ST-11), the session hook `useSession()` with `subscribeSession(listener)` (ST-10) and `seedDemoUser()` (ST-12); all lie inside the scope glob below.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed`, `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98`, `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (shared row), 4.2 D3, D4
- Dependencies: st1 landed: workspace, manifests, vitest setup (`vitest.setup.ts`), `fake-indexeddb`.
- Sub-task: st2 (shared-data-layer, ticket LOCAL-87); unit ticket LOCAL-87; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- packages/shared/**
**Out of scope:**
1. Any MFE or host code, dependency or lockfile changes, edits to `contracts/**`, workspace files.
**Do NOT create:**
1. A second unit-test setup: import `vitest.setup.ts` of the root (TC-5).
2. Event dispatch anywhere except this package (EV-3).
3. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
4. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
5. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
6. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed` | DM-1..DM-14 entities and invariants | contracts/data-model.md |
| `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98` | ST-1..ST-13 database, stores, session key, API table, session hook, lists, demo seed, return and error shapes | contracts/storage.md |
| `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a` | EV-1..EV-5 | contracts/events.md |
| `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68` | MF-3 prop types, MF-8 `remotes.d.ts` | contracts/mfe-interface.md |

## 5. Inherited Module API
From u1: `packages/shared/package.json` (scripts `test`, `typecheck`), `tsconfig.json`, an empty `src/index.ts` and a stub `src/remotes.d.ts` (this unit owns both after u1), the root `vitest.setup.ts` (jsdom helpers, `fake-indexeddb/auto`, jest-dom, reset of the `funglr` database and `localStorage` between tests).

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| `fake-indexeddb`, `vitest`, jsdom | u1 lockfile | use; add none |
| shared test setup | root `vitest.setup.ts` | import via the root vitest config; write none of your own |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| database | IndexedDB `funglr` version 1, stores `users posts comments likes reblogs follows` | other names or versions | contracts/storage.md ST-1, ST-2 |
| session key | `funglr.session` JSON `{"userId":"<id>"}` | other key | contracts/storage.md ST-4 |
| file limit | larger than 1048576 refused; exactly 1048576 accepted | 1000000 or `>=` | contracts/data-model.md DM-6 |
| notes | likes + reblogs | only likes | contracts/data-model.md DM-8 |
| event names | `funglr:data-changed`, `funglr:session-changed`; one per committed write | events before commit; hash or Blob in detail | contracts/events.md EV-1..EV-3 |
| list order | newest first by `at`, ties by id descending; comments oldest first, ties by id ascending | unordered ties | contracts/data-model.md DM-13 |

## 8. Acceptance Criteria
- [ ] Every function of the API table of contracts/storage.md is exported and tested; store names, index names, the session key and the limits exist in exactly one module each.
- [ ] DM-3 to DM-14 are enforced in the repositories; `deletePost` cascades in one transaction; a test races a write against `deletePost` and asserts no orphan; duplicate email is refused through the `email` index.
- [ ] `getSession()` returns null on malformed JSON or a non-string userId (one test); `useLiveQuery` applies only the latest result (slow-then-fast test).
- [ ] A capacity test stores 20 posts that each carry a 1 MB Blob and reads them all back.
- [ ] The component prop types of MF-3 and the validators are exported; `remotes.d.ts` declares the three federation remotes.
- [ ] Carried row S3-2 is discharged with a test.
- [ ] Session hook (F4, ST-10): `subscribeSession(listener)` and `useSession()` are exported; a test dispatches a session change through `setSession`/`clearSession` and asserts the listener and the hook see `Session | null` without a reload.
- [ ] Lists (F3, ST-11): `listFeed(userId)` and `listProfileItems(userId)` return `FeedItem[]` per DM-14, ordered by DM-13 with the FeedItem `id` as the tie key (`post:<postId>`, `reblog:<postId>:<rebloggerId>`); a test pins the same-`at` tie order in both lists and the credited author of a reblog; this is the only implementation (u9 and u10 call it).
- [ ] Demo seed (F5, ST-12): `seedDemoUser()` is exported, hashes per DM-5, is idempotent, sets the session and resolves with `Session`; a test covers a second call.
- [ ] Return and error shapes (F15, ST-13) are exported and tested: `Session`, `getSession(): Session | null`, `DuplicateEmailError` (`code: 'duplicate-email'`) from `createUser`, `ForbiddenActionError` (`code: 'forbidden'`) for DM-9..DM-12 violations, and `validateFile(file, kind)` returning `{ ok: true; mimeType } | { ok: false; reason: 'too-large' | 'bad-type' }`.

## 9. Verification Commands
```bash
# criterion 1: test
pnpm --filter @funglr/shared test
# criterion 2: typecheck
pnpm --filter @funglr/shared typecheck
# criterion 3: lint
pnpm lint && git diff --quiet
```
Done token: `U3-OK`; verifier: `pnpm --filter @funglr/shared test && pnpm --filter @funglr/shared typecheck && pnpm lint && git diff --quiet && echo U3-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-87-ab2-team-a-shared-data-layer-u3` from the sub-task branch `LOCAL-87-ab2-team-a-shared-data-layer` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st2`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u3.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Unit notes: fake-indexeddb differs from a real browser in Blob handling (untested here); the 20-posts e2e test of u13 is the real-browser check.

Carried review rows (stage 2 `review-architecture.md`, carried Mediums; owner R236):
- S3-2 | Medium | `validateFile` must not rely only on the browser-reported `File.type` (empty for .ogg/.wav in some browsers): validate the type by the DM-6 list and the kind, store `mimeType` from the list, define the empty-type result (the AN-4 message) and cover it with a test | carried u3 | /Users/xavier/delivery/run-1-20261205/review/architecture/fix-architecture-r2-20261205.md
