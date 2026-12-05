# Task Spec: u4 host-shell: Host shell: layout, nav, footer, route table, guard, redirects, public pages, Log Out

> Branch: `LOCAL-79-ab2-team-a-host-shell-u4`   Worktree: `/Users/xavier/delivery/worktrees/run-1-20261205-st3-u4`
> Brief (informational copy; the binding `Brief:` line is the one in the work_item instruction, C1.2): skills/delivery-run/references/briefs-v2/implementer.md

## 1. Objective
Build the host: layout, nav, footer, route table, auth guard, redirects, the three public pages, session reading and Log Out.

## 2. Context Package
- Relevant contracts: `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479`, `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b`, `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98`, `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a`, `contracts/mfe-interface.md@9ecef2cea37f71ee4c5544bb62f3c4bbc96c2c68`, `contracts/ports.md@29e1cdffed7f53678a372f1c5ded3ece3579fb4a`
- Relevant architecture: `/Users/xavier/projects/agent-hq-workspace/plans/funglr-ab2-team-a/run-1-20261205/architecture.md` section 3 (host row), 4.1 cross-cutting items
- Dependencies: st1 and st2 landed: host skeleton, `@funglr/shared`.
- Sub-task: st3 (host-shell, ticket LOCAL-79); unit ticket LOCAL-79; budget 20 min (profile `durations.unit_median_min`); review rung 3; e2e none.
- Reading limits: the original funglr only at /Users/xavier/projects/funglr-original-e42106f/ (read-only, for look and behaviour); never read, fetch or diff any ab2/team-b branch, ab/team-* branch, another run's LOCAL-* branch, any other funglr repo or run folder, any earlier run or its analyses, or anything about Team B; no Hermes; no web fetch or search; public package docs only through the desk RESEARCH request.

## 3. Scope
**In scope:**
- apps/host/**
**Out of scope:**
1. Any MFE feature, the data layer, dependencies, workspace files, e2e specs.
**Do NOT create:**
1. Feature logic that belongs to an MFE (brief section 4).
2. Any manifest, lockfile or dependency change outside u1: a missing dependency stops the unit and is reported to the lead, who sends one serial desk INSTALL (architecture item 7); never edit `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` here.
3. Edits to `contracts/**`: a needed contract change is raised to the architect through the lead, never made in a unit.
4. Anything under `.husky/`, lint or type rule exceptions (TC-9), `.only` or skipped tests, `--no-verify`.
5. A state-management library, a CSS framework, a second test runner or any file the contracts do not name.

## 4. Contracts
| Contract | Field / Value | Authority |
|---|---|---|
| `contracts/routes.md@c0280d5f58c3276c95be52efaac1475cc4024479` | RT-1..RT-7 route table, guard, redirects | contracts/routes.md |
| `contracts/a11y-names.md@abba42d2b44d2a579b9e3e4267eeabdec2b53c1b` | names, nav items, footer, AN-2 headings, AN-5 | contracts/a11y-names.md |
| `contracts/storage.md@e0aab23990a4e5877451e9892c5ba3cdb06e4f98` | ST-9 session, `getSession` `clearSession` | contracts/storage.md |
| `contracts/events.md@981f195fea4ad404240f8ff2614c15ef7850905a` | `funglr:session-changed` | contracts/events.md |

## 5. Inherited Module API
From st1 u1: host skeleton with the stub remote route; from u3: `useSession()` and `subscribeSession(listener)` (contracts/storage.md ST-10, reactive to `funglr:session-changed`; the guard re-evaluates through them and adds no window listener of its own), `getSession()`, `clearSession`; remote `./App` modules of the six MFEs are mocked at the module boundary in unit tests.

## 6. What You Inherit
| Thing | Source | Notes |
|---|---|---|
| `@funglr/shared` | st2 | import; never read storage directly |
| host skeleton and federation config | st1 u1 | extend; keep the remote settings of TC-10 |

## 7. Known Risky Values
| Value | Correct | Wrong | Source |
|---|---|---|---|
| footer text | `© Copyright 2058, Funglr Corporation` logged out only | shown when logged in | contracts/a11y-names.md |
| remote failure text | `This section failed to load` in place | blank page | contracts/a11y-names.md AN-5; contracts/routes.md RT-6 |
| redirects | `/` and unknown to `/home`; logged out protected to `/login`; logged in `/login` `/signup` to `/dashboard` | redirect loop | contracts/routes.md RT-2 |
| lane ports (lane/a) | `FUNGLR_DEV_PORT_BASE=41001`, `FUNGLR_SERVE_PORT_BASE=41011`; dev ports base..base+6, serve ports base..base+6; no use of 41000 or of 41080-41096 | the pre-override anchors 41000+20k / 41010+20k (PT-1 lane anchors are ports.lane_base 41001 + 20*k; 41000 is occupied by a leftover process, run-1-20261205 conductor report) | plan P8 port table (ports.lane_base override 41001) against contracts/ports.md PT-1 |

## 8. Acceptance Criteria
- [ ] Nav (logged out and logged in), footer, three public pages, route table, guard, redirects RT-2..RT-5, lazy remote loading and the RT-6 failure text exist and are unit tested with the remotes mocked.
- [ ] A session whose userId is not in `users` counts as logged out: the guard calls `clearSession()` and redirects (one test).
- [ ] The route-table test iterates every path of contracts/routes.md and names a missing path in its failure message; a remote load failure is logged with the remote name.
- [ ] Log Out clears the session and navigates to `/home`.

## 9. Verification Commands
```bash
# criterion 1: test
pnpm --filter @funglr/host test
# criterion 2: typecheck
pnpm --filter @funglr/host typecheck
# criterion 3: build (lane/a row env: remote URLs are baked at build time, TC-11)
FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm --filter @funglr/host build
# criterion 4: lint
pnpm lint && git diff --quiet
```
Done token: `U4-OK`; verifier: `pnpm --filter @funglr/host test && pnpm --filter @funglr/host typecheck && FUNGLR_DEV_PORT_BASE=41001 FUNGLR_SERVE_PORT_BASE=41011 pnpm --filter @funglr/host build && pnpm lint && git diff --quiet && echo U4-OK` (exit 0, last stdout line equals the token).
Run every pnpm command in the worktree after the lead's desk restore (`corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts`); node and corepack come from the profile `node.prefix_cmd`. A command your sandbox denies is a desk named run (`test`, `build`) or a stop-and-report, never a workaround.

## 10. Branch and Worktree
`LOCAL-79-ab2-team-a-host-shell-u4` from the sub-task branch `LOCAL-79-ab2-team-a-host-shell` in the unit worktree above; never the main checkout. The sub-task worktree is `/Users/xavier/delivery/worktrees/run-1-20261205-st3`.

## 11. Decision Gate Reminder
On any of these, write `.decisions/u4.md` (template: `skills/delivery-run/references/templates/decisions-fork.md`) and stop; do not guess:
- a value that differs between two contracts
- a dependency that does not exist yet
- an unclear scope boundary
- criteria that cannot be verified with the commands given
- anything that needs a file outside section 3

Reminder (owner, verbatim): "Additionally ensure the ticket also has reminders to everyone to not increase scope and to focus on their assigned goals". Stay inside section 3; anything else is proposed to the lead as a question, never done.

Carried review rows (plan review r2, pointer only):
- PLAN-B2-1 | Medium | DISCHARGED (round 3, option V, text only), pointer only, owner row u2 section 12: the section 9 build runs with the lane env on the build: remote URLs are baked at build time (contracts/toolchain.md TC-11), so the lead exports the lane bases of section 7 (`FUNGLR_DEV_PORT_BASE` and `FUNGLR_SERVE_PORT_BASE`) on `pnpm --filter @funglr/host build` as well as on any check that serves its output | pointer only, rule stated once in u1 section 5 | /Users/xavier/delivery/run-1-20261205/review/plan/blind-read-plan-r2-20261205.md
