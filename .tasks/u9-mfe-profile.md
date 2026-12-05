# Task Spec: u9 mfe-profile: Profile MFE: profile, people, follow

> Branch: `LOCAL-85-ab2-team-a-mfe-profile-u9`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st8-u9`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Build the profile MFE: /user/:userId, /people, follow and unfollow, and its standalone run.

## 2. Context Package
- Relevant contracts: `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed`, `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98`, `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a`, `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`, `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (profile row), 4.1
- Dependencies: st1 and st2 landed: this MFE's skeleton and `@funglr/shared`. 
- Sub-task: st8 (mfe-profile, ticket LOCAL-85); unit ticket LOCAL-85; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- mfes/profile/**
**Out of scope:**
1. Any other MFE or the host, repository code (shared), dependency or lockfile changes, edits to `contracts/**`.
**Do NOT create:**
1. Imports of `@funglr/mfe-*` packages or `mfes/*/src` paths of another MFE (MF-4): use the federation remote names only.
2. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
3. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
4. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
5. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/data-model.md@bbee7432db0cf660267a6cc4c6351837864f7fed` | see section 2 | contracts/data-model.md |
| `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98` | see section 2 | contracts/storage.md |
| `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a` | see section 2 | contracts/events.md |
| `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479` | see section 2 | contracts/routes.md |
| `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b` | see section 2 | contracts/a11y-names.md |
| `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68` | see section 2 | contracts/mfe-interface.md |

## 5. Inherited Module API
From st1 u1: the standalone entry, index page and stub exposed modules of this MFE; from u3: `@funglr/shared` (repositories, events, `useLiveQuery`, validators, prop types, `remotes.d.ts`). It consumes `PostCard` of `mfe_post` (MF-6) through the remote name only; unit tests mock it at the boundary. A standalone run needs the transitive closure of MF-6 served: the post MFE and the comments MFE that `mfe_post` loads (standalone-check serves both; contracts/mfe-interface.md MF-5, MF-6). The profile list comes from `listProfileItems(userId)` (contracts/storage.md ST-11), not from a local merge.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| `@funglr/shared` | st2 | import; never touch IndexedDB or the session key directly |
| MFE skeleton | st1 u1 | replace the stubs; keep the remote settings of TC-10 and the exposed names of MF-3 |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| counts | `<N> followers`, `<N> following` | other wording | contracts/a11y-names.md AN-6 |
| profile list | own posts and own reblogs, newest first, reblog marked | excluding reblogs | contracts/data-model.md DM-14 |
| self follow | no Follow button on the own profile; repository rejects a direct self-follow | button shown | contracts/data-model.md DM-12 |
| unknown user | `User not found` with `role="alert"`; `/people` empty `No other people yet` | throws | contracts/routes.md RT-7; contracts/a11y-names.md AN-8, AN-10 |
| lane ports (lane/b) | `FUNGLR_DEV_PORT_BASE=41021`, `FUNGLR_SERVE_PORT_BASE=41031`; dev ports base..base+6, serve ports base..base+6; no use of 41000 or of 41080-41096 | the pre-override anchors 41000+20k / 41010+20k (PT-1 lane anchors are ports.lane_base 41001 + 20*k; 41000 is occupied by a leftover process, run-1-20261205 conductor report) | plan P8 port table (ports.lane_base override 41001) against contracts/ports.md PT-1 |

## 8. Acceptance Criteria
- [ ] `/user/:userId` shows the full name heading, follower and following counts and the user's posts and reblogs newest first as `PostCard` instances with `rebloggedByUserId` for reblogs.
- [ ] Follow and Unfollow on another user's profile only, toggling through `setFollow`, counts updating at once; none on the own profile.
- [ ] `/people` lists every other user as a `listitem` with a profile link and the Follow or Unfollow button; with none it shows `No other people yet`; a new user row appears with no reload.
- [ ] Unit tests with `PostCard` mocked, ties pinned; the carried assertions of u7's row hold for the cards shown; standalone dev, build and serve per MF-5.

## 9. Verification Commands
```bash
# criterion 1: test
pnpm --filter @funglr/mfe-profile test
# criterion 2: typecheck
pnpm --filter @funglr/mfe-profile typecheck
# criterion 3: build (lane row env: remote URLs are baked at build time, TC-11)
FUNGLR_DEV_PORT_BASE=41021 FUNGLR_SERVE_PORT_BASE=41031 pnpm --filter @funglr/mfe-profile build
# criterion 4: standalone
FUNGLR_DEV_PORT_BASE=41021 FUNGLR_SERVE_PORT_BASE=41031 node scripts/standalone-check.mjs profile   # lane row env
# criterion 5: lint
pnpm lint && git diff --quiet
```
Done token: `U9-OK`; verifier: `pnpm --filter @funglr/mfe-profile test && pnpm --filter @funglr/mfe-profile typecheck && FUNGLR_DEV_PORT_BASE=41021 FUNGLR_SERVE_PORT_BASE=41031 pnpm --filter @funglr/mfe-profile build && FUNGLR_DEV_PORT_BASE=41021 FUNGLR_SERVE_PORT_BASE=41031 node scripts/standalone-check.mjs profile && pnpm lint && git diff --quiet && echo U9-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-85-ab2-team-a-mfe-profile-u9` from the sub-task branch `LOCAL-85-ab2-team-a-mfe-profile` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st8`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u9.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Carried review rows (plan review r2, pointer only):
- PLAN-B2-1 | Medium | DISCHARGED (round 3, option V, text only), pointer only, owner row u2 section 12: the section 9 build runs with the lane env on the build: remote URLs are baked at build time (contracts/toolchain.md TC-11, rule stated once in u1 section 5), so the lead exports the lane bases of section 7 on `pnpm --filter @funglr/mfe-profile build` as well as on the standalone check | pointer only | /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
- F3 | Medium | the profile list comes from `listProfileItems(userId)` of `@funglr/shared` (contracts/storage.md ST-11, u3 owns the one implementation); this MFE does not merge or sort posts and reblogs itself | carried u9, pointer only | /Users/xavier/delivery/run-1-20261205/review/st0/pr-review-5e53a770/synth-r1.md
- F5 | Medium | the `Start demo session` button on the index page is a stub from u1; wire its click to `seedDemoUser()` of `@funglr/shared` (contracts/storage.md ST-12) | carried u9, pointer only | /Users/xavier/delivery/run-1-20261205/review/st0/pr-review-5e53a770/synth-r1.md
