# Task Spec: u4 shared-data-layer: Shared data layer: repositories, session, events, remote types

> Branch: `<key>-shared-data-layer` (`<key>` = the latest `tickets.tsv` key of slug `shared-data-layer`, read by the lead at launch; sub-task st2)   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261203-st2-u4`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Build `@funglr/shared` per the data-model and events contracts, complete `remotes.d.ts` for every exposed module, and test large posts, cascade, counts, ordering, cross-tab events and file validation.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md`, `contracts/events.md`, `contracts/mfe-interfaces.md`, `contracts/workspace-and-ports.md`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/architecture.md` section 5 and 7 (sub-task st2)
- Dependencies: none inside the sub-task
- Unit worktree and gate: run the verifier of section 9 from the worktree; node via `export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH`; pnpm via plain `pnpm` (the tier denies `corepack`; first `export PATH=/Users/xavier/delivery/run-1-20261203/tools/node_modules/.bin:$PATH`, pnpm 9.15.9 is installed there by the desk; wherever this file says `corepack pnpm@9.15.9` run `pnpm` instead, except text that the README must contain).

## 3. Scope
**In scope:**
- packages/shared/**
**Out of scope:**
1. any UI component or MFE package
2. root manifests, lockfile, root `modern.config.ts` (st1 only)
3. `contracts/**`, `plans/**` (st0 only)
4. `packages/shared/package.json` dependency lists (u2 owns it; a need is DEP-NEEDED to the lead)
**Do NOT create:**
1. no new dependency and no lockfile change (INSTALL goes through the desk)
2. no `.feature` files, no Gherkin, no `.only`, no `test.skip`, `test.fixme`, `.todo`, `xit`, `xdescribe`
3. no `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, and no weaker rule in `.eslintrc.js` or `tsconfig*.json`
4. no global hook or test-only export in any shipped bundle
5. no file outside section 3
6. no second copy of a contract table in code comments
7. no direct IndexedDB access outside this package's repositories

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/data-model.md` | types, repository API, limits | `contracts/data-model.md@e23134aed42b459421c501cdb27e7dabb68d71e9` |
| `contracts/events.md` | change events, session event, cross-tab rule | `contracts/events.md@c013aa0895e6ddc50e5e6e62ff28e85d21fa336f` |
| `contracts/mfe-interfaces.md` | remotes, exposed modules, props, composition rules | `contracts/mfe-interfaces.md@64d4ab3e0856650ba0cd8b1b941f8067e846cf0b` |
| `contracts/workspace-and-ports.md` | layout, scripts, ports, `FUNGLR_PORT_BASE` | `contracts/workspace-and-ports.md@37b19ed8c895730b2c91e1705c8fcf12ca809ad5` |

The pins above change when st0 merges (contract edits syn3-9, syn3-10 and the syn3-1 ui-names note); st0 refreshes them in this file. The contract text itself is the authority, never this table.

## 5. Inherited Module API
`@funglr/shared` exports per `contracts/data-model.md` (repositories, session) and `contracts/events.md` (`emitChange`, `onChange`, `onSession`, `useStore`).

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| vitest, jsdom, fake-indexeddb | desk INSTALL batch (st1) | use them |
| package skeleton and the one-remote `remotes.d.ts` | sub-task st1 | extend, never recreate |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| MAX_FILE_BYTES | 1048576 | 1000000 or 1024*1000 | `contracts/data-model.md` |
| mime lists | image `image/png\|image/jpeg\|image/gif`, audio `audio/mpeg\|audio/wav\|audio/ogg` | a wider list or a prefix match | `contracts/data-model.md` |
| session key | `localStorage` `funglr.session`, `{"userId": "<uuid>"}` | any other key or shape | `contracts/data-model.md` |
| cross-tab rule | a channel message is re-dispatched in this tab only, never forwarded again, per-tab origin id | a receiver calling the forwarding emit | `contracts/events.md` (after st0) |

## 8. Acceptance Criteria
- [ ] Repositories, session and change events are implemented per the data-model and events contracts (IndexedDB database `funglr` v1, stores as the contract table).
- [ ] Tests with these titles (unit, beside code, `*.test.ts`): "20 posts of 1 MB are stored and read back", "delete cascade removes comments likes and reblogs", "notes count equals likes plus reblogs", "feed ordering is newest first".
- [ ] Cross-tab (syn3-9): a test titled "cross-tab: one write in one instance emits exactly one event in the other and does not loop" runs two instances of the package against the same channel and shows exactly one event in the receiver and no echo, using the per-tab origin id.
- [ ] File validation (syn3-8): `createPost` rejects an off-list mime and a file larger than `MAX_FILE_BYTES`; tests titled "createPost rejects an off-list mime" and "createPost rejects an oversize file" (the words `off-list` and `oversize` appear in the titles).
- [ ] `packages/shared/src/remotes.d.ts` declares every module and prop type of `contracts/mfe-interfaces.md` (extends the st1 declaration); typecheck of a consumer resolves every module with no remote built.

## 9. Verification Commands
```bash
# every criterion above is checked by the verifier (it runs the gate: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build)
bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U4-OK st2
```
Done token: `U4-OK`; verifier: `bash /Users/xavier/projects/agent-hq-workspace/plans/funglr-ab-team-a/verify/row.sh U4-OK st2` (exit 0, last stdout line equals the token).

## 10. Branch and Worktree
`<key>-shared-data-layer` is the sub-task branch. Your unit worktree above is detached at the sub-task branch head (for a dependent unit, the head that already contains your blocker's integrated work): commit there and create or check out no branch (git refuses one branch checked out twice; the Integrator moves the commits onto the sub-task branch); never the main checkout. The branch exists only after the desk read back the key (3.0).

## 11. Decision Gate Reminder
On any of these, write `.decisions/u4.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3
