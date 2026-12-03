owner: contracts/ui-names.md
consumers: st3-st9 (every UI row); st10 final-bar (e2e)
version: 1

# Accessible names and route table (from brief section 3, used exactly)

Form labels: "First Name", "Last Name", "Email address", "Password", "Title", "Subject", "Body", "Image file", "Audio file", "Write a reply...".
Buttons: "Submit", "Cancel", "Log Out", "Text", "Image", "Audio", "Like", "Reblog", "Delete post", "Delete comment", "More comments", "Follow", "Unfollow". Like and Reblog are toggles exposing `aria-pressed`. Each post card is an `article` with a heading.
Text: brand "Funglr" linking to `/home`; logged-out nav: Home, About, Contact, SignUp, Login; logged-in nav: Profile page, User Dashboard, People, Log Out; logged-out footer "© Copyright 2058, Funglr Corporation"; login failure message "LOGIN FAILED"; byline "Source <first last>"; "N notes"; "Reblogged by <name>".

Route table (owned by the shell, `st9`):
| path | access | remote module (see `contracts/mfe-interfaces.md`) |
|---|---|---|
| `/` | all | redirect to `/home` |
| `/home`, `/about`, `/contact` | all | `mfe_entry/Home`, `mfe_entry/About`, `mfe_entry/Contact` |
| `/signup`, `/login` | logged out (logged in is redirected to `/dashboard`) | `mfe_entry/Signup`, `mfe_entry/Login` |
| `/dashboard` | logged in | `mfe_feed/Dashboard` |
| `/compose/text`, `/compose/image`, `/compose/audio` | logged in | `mfe_compose/ComposeText`, `mfe_compose/ComposeImage`, `mfe_compose/ComposeAudio` |
| `/user/:userId` | logged in | `mfe_profiles/Profile` |
| `/people` | logged in | `mfe_profiles/People` |
| `/post/:postId` | logged in | `mfe_posts/PostPage` |
| any other path | all | redirect to `/home`; logged-out visit to a logged-in route redirects to `/login` |

Note (syn3-1): the signed-in redirect of `/login` and `/signup` to `/dashboard` applies on route entry (direct load, link click) only; a successful signup or login navigates to `/user/<id>` with router `replace` in the same step as `setSession`.
