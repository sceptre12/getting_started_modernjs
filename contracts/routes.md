owner: contracts/routes.md
consumers: host-shell, mfe-auth, mfe-compose, mfe-post, mfe-profile, mfe-feed, e2e-shell-auth, e2e-posts-comments-reactions, e2e-social-feed
version: 1

# Contract: Routes, guards, redirects, route-to-remote map

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §3 route table (DEFAULT, the grader tests these exact paths) and items 5, 6, 7, 13.

| path | who | served by |
|---|---|---|
| `/` | all | host: redirect to `/home` |
| `/home`, `/about`, `/contact` | all | host pages |
| `/signup`, `/login` | logged out | remote `mfe_auth` module `./App` |
| `/dashboard` | logged in | remote `mfe_feed` module `./App` |
| `/compose/text`, `/compose/image`, `/compose/audio` | logged in | remote `mfe_compose` module `./App` |
| `/user/:userId`, `/people` | logged in | remote `mfe_profile` module `./App` |
| `/post/:postId` | logged in | remote `mfe_post` module `./App` |
| any other path | all | host: redirect to `/home` |

- RT-1 The host owns this table and all guards; a remote `./App` renders only its own paths of the table and assumes the guard already ran. A remote is loaded lazily the first time one of its paths is opened.
- RT-2 Logged out and a logged-in path requested: redirect to `/login`. Logged in and `/login` or `/signup` requested: redirect to `/dashboard` (brief §3.6).
- RT-3 The host decides "logged in" only from `getSession()` of `storage.md` (a malformed session or a `userId` absent from `users` is logged out, `storage.md` ST-9) and re-evaluates on `funglr:session-changed` (`events.md` EV-1), so a login or logout takes effect without a reload.
- RT-4 After signup or login succeeds, the auth remote navigates to `/user/<own id>` (brief §3.9, §3.12). After Log Out, the host clears the session and navigates to `/home` (brief §3.13).
- RT-5 Deep links and refresh (brief §3.7): the static server of the composed host answers every path that is not a file with the host `index.html` and status 200 (`ports.md` PT-3).
- RT-6 A remote that fails to load shows an in-place error message instead of a blank page; the rest of the shell keeps working (text fixed in `a11y-names.md`).
- RT-7 Unknown ids on a known path: `/user/:userId` with an unknown id shows `User not found`, `/post/:postId` with an unknown id shows `Post not found`, and `/people` with no other user shows `No other people yet` (texts fixed in `a11y-names.md` AN-8 to AN-10); each is shown in place, the param is never echoed as markup, nothing throws, and the host shell keeps working.
