owner: contracts/ports.md
consumers: federation-foundation, host-shell, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed, e2e-harness, e2e-shell-auth, e2e-posts-comments-reactions, e2e-social-feed, readme-docs, final-bar-report, spike-mf
version: 1

# Contract: Ports and port environment variables

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: the owner's port range 41000-41099 (brief §5 "Ports"; run profile `ports.lane_base` 41001 and `lane_profile.lanes_max` 4, pinned profile). All allocations are `proposed`. This file only names ports; nothing is claimed here (the dispatch plan claims them).

## Layout of the range

- 41001-41079: four lane blocks of 20 ports for unit work, the blocks starting at 41001, 41021, 41041 and 41061 (lane k uses 41001 + 20k, k = 0..3); only offsets 0-6 of each base are used (the last used lane port is 41077), and 41080 is never a lane port (it is the host dev default below); a unit running the whole stack in a lane sets the two base variables below inside its own block (PT-1 gives the values).
- 41080-41089: dev servers (7 used, `FUNGLR_DEV_PORT_BASE` default 41080).
- 41090-41099: composed production serve (7 used, `FUNGLR_SERVE_PORT_BASE` default 41090).

## Fixed ports (anchor = the port number)

The seven-server layout below is `proposed, unmeasured`: the Spike measured one static server (facts.md:53). The fallback is the single-server layout of `toolchain.md` TC-11.

| anchor | service | port | bind and reason |
|---|---|---|---|
| 41080 | host-dev | 41080 | host dev server (`apps/host`), offset 0 of the dev base |
| 41081 | mfe-auth-dev | 41081 | auth MFE dev server, offset 1 |
| 41082 | mfe-compose-dev | 41082 | compose MFE dev server, offset 2 |
| 41083 | mfe-post-dev | 41083 | post MFE dev server, offset 3 |
| 41084 | mfe-comments-dev | 41084 | comments MFE dev server, offset 4 |
| 41085 | mfe-profile-dev | 41085 | profile MFE dev server, offset 5 |
| 41086 | mfe-feed-dev | 41086 | feed MFE dev server, offset 6 |
| 41090 | host-serve | 41090 | composed app URL printed in the README, `pnpm serve`, target of `pnpm e2e` (brief §5.6, §5.7) |
| 41091 | mfe-auth-serve | 41091 | static server of `mfes/auth/dist` (remote entry and standalone run) |
| 41092 | mfe-compose-serve | 41092 | static server of `mfes/compose/dist` |
| 41093 | mfe-post-serve | 41093 | static server of `mfes/post/dist` |
| 41094 | mfe-comments-serve | 41094 | static server of `mfes/comments/dist` |
| 41095 | mfe-profile-serve | 41095 | static server of `mfes/profile/dist` |
| 41096 | mfe-feed-serve | 41096 | static server of `mfes/feed/dist` |

All servers bind both loopback families (`127.0.0.1` and `::1`) and are addressed as `http://localhost:<port>` (`proposed`; the foundation unit measures that `localhost` answers).

## Rules

- PT-1 Environment variables: `FUNGLR_DEV_PORT_BASE` (default 41080) and `FUNGLR_SERVE_PORT_BASE` (default 41090); a service's port is base + its offset (host 0, auth 1, compose 2, post 3, comments 4, profile 5, feed 6). The remote URLs the host and sibling MFEs use are derived from the serve base (`toolchain.md` TC-11), so a lane can run a private copy of the whole stack without touching the defaults. Lane anchors are `ports.lane_base` (41001, an override because 41000 is occupied by a leftover process) + 20*k, so the anchors are 41001, 41021, 41041, 41061 (k = 0..3); lane k sets `FUNGLR_DEV_PORT_BASE` = its anchor (41001+20k) and `FUNGLR_SERVE_PORT_BASE` = its anchor + 10 (41011+20k); offsets 0-6 of each base fit in the 20-port block and never use 41000. Retry rule: a refused anchor is not retried at +10 when the retry block collides; dev base = candidate; serve base = candidate+10 only if that stays outside the fixed blocks 41080-41086 and 41090-41096; the real retry blocks are lane a dev 41011-41017 / serve 41021-41027 (lane b's dev block), lane b 41031-41037 / 41041-41047 (lane c's dev block), lane c 41051-41057 / 41061-41067 (lane d's dev block), lane d 41071-41077 / 41081-41087 (41081-41086 are fixed dev ports; 41087 is unused dev range), so every retry collides and a lane anchor refused once is `lane-unavailable`. The fixed ports p1-p14 (41080-41096) are for the grader's `pnpm serve` and the final bar only; a unit in a lane never binds them, and claims its lane block.
- PT-2 `pnpm serve` serves the host and the six remotes in one command from their own `dist` folders; it never serves a source tree and never rebuilds.
- PT-3 The static server of a remote sends `Access-Control-Allow-Origin: *`; the host server answers every non-file path with the host `index.html` and status 200 (`routes.md` RT-5).
- PT-4 `pnpm e2e` reads the app URL from `FUNGLR_BASE_URL` (default `http://localhost:41090`) and starts no server. The one server on 41090 has one owner at a time: the process that started it stops it (`bar-serve` stops its server after the GET; the desk e2e or browser-mount line starts its own on 41090 and stops it at its end, one such run at a time, `architecture.md` OD-1).
- PT-5 No port outside 41000-41099 is used by any unit; the demo `dev.port` 3001 of the base repo is removed (facts.md:25).
