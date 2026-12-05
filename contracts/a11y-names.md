owner: contracts/a11y-names.md
consumers: host-shell, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed, e2e-shell-auth, e2e-posts-comments-reactions, e2e-social-feed
version: 1

# Contract: Accessible names, visible texts, messages

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §3 "Accessible names" (DEFAULT; the grader selects by role and name) and items 1-5, 21, 25, 28. Texts marked `proposed` are not in the brief and are fixed here so that unit tests and e2e tests agree.

## Names from the brief (exact)

| kind | names |
|---|---|
| form labels | First Name, Last Name, Email address, Password, Title, Subject, Body, Image file, Audio file, Write a reply... |
| buttons | Submit, Cancel, Log Out, Text, Image, Audio, Like, Reblog, Delete post, Delete comment, More comments, Follow, Unfollow |
| toggles | Like and Reblog are `<button>` with `aria-pressed` |
| post card | an `article` whose heading is the post title |
| nav items | brand Funglr (link to `/home`); logged out: Home, About, Contact, SignUp, Login; logged in: Profile page, User Dashboard, People, Log Out (brief §3.1-3.3) |
| texts | footer `© Copyright 2058, Funglr Corporation` (logged out only); `LOGIN FAILED` on a failed login; `Source <first last>`; `<N> notes`; `Reblogged by <name>` |

## Texts fixed by this plan (proposed)

- AN-1 The primary nav is a `nav` landmark; Profile page is a link to `/user/<own id>`, User Dashboard a link to `/dashboard`, People a link to `/people`; Log Out is a `button`; the logged-out nav items are links.
- AN-2 Page headings (level 1): `Home`, `About`, `Contact` on those pages; the profile page heading is the user's full name; a post card heading is level 2.
- AN-3 Compose bar: three `button`s Text, Image, Audio inside a region named `Compose`; each navigates to its `/compose/...` path.
- AN-4 Signup duplicate email error text: `That email is already in use`. File too large: `File is larger than 1 MB`. File of a wrong type: `File type is not accepted`. Empty feed: `Nothing here yet. Follow someone or write a post.`
- AN-5 Remote load failure text (routes.md RT-6): `This section failed to load`.
- AN-6 Follower and following counts render as `<N> followers` and `<N> following`; People list items are links named with the user's full name.
- AN-7 Every Submit and Cancel button is scoped by its form or its post card, so a name is never ambiguous on one page (brief §3 note on scoping). The repeated names `Delete comment` and `Follow`/`Unfollow` are scoped the same way: each comment is a `listitem` named by its commenter and each People row is a `listitem` holding the link and the button; unit and e2e tests locate those buttons inside that container, and the names stay exactly as the brief fixes them (no suffix).
- AN-8 `/user/:userId` with an unknown id shows the text `User not found` with `role="alert"` (`routes.md` RT-7).
- AN-9 `/post/:postId` with an unknown id shows the text `Post not found` with `role="alert"` (`routes.md` RT-7).
- AN-10 `/people` with no other user shows the text `No other people yet` (`routes.md` RT-7).
