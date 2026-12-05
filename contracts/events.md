owner: contracts/events.md
consumers: shared-data-layer, mfe-auth, mfe-compose, mfe-post, mfe-comments, mfe-profile, mfe-feed, host-shell, e2e-social-feed
version: 1

# Contract: Events and reactivity

Labels: `brief §N.M` = section N item M of the owner's message `/Users/xavier/delivery/intents/funglr-ab2-team-a-message.md` (it wins on any difference). `proposed` = a design choice of this plan, not a measured fact. Rule ids in this file are cited by id from other documents and never restated there.

Source: brief §3 item 35 (changes show at once without a reload and after a reload); brief §4 ("types, storage keys, events defined once"). Everything below is `proposed`.

- EV-1 Event names (DOM `CustomEvent` dispatched on `window`): `funglr:data-changed` and `funglr:session-changed`.
- EV-2 `funglr:data-changed` detail: `{ store: 'users'|'posts'|'comments'|'likes'|'reblogs'|'follows', op: 'put'|'delete', id: string }`. `funglr:session-changed` detail: `{ userId: string | null }`. Details never carry a password, a hash or a Blob.
- EV-3 Only `@funglr/shared` dispatches these events: once per committed write (after the IndexedDB transaction completes), once per session change. A cascade delete dispatches one event per removed row. No MFE dispatches them.
- EV-4 Every list, count and toggle state a unit renders is read through `useLiveQuery` (or `subscribe`) over the stores it depends on, so a write by any unit re-renders every unit that shows the data, with no reload (brief §3.35). A unit keeps no private copy of shared data. `useLiveQuery` subscribes before its first read; each run carries a sequence number and only the result of the latest run is applied, so overlapping async reads on a burst of events (one per cascaded row, EV-3) cannot resolve out of order. A unit test runs a slow query followed by a fast one and asserts the latest wins.
- EV-5 Because storage and the event target are browser globals, two loaded copies of `@funglr/shared` still agree (design reason, untested in a browser; Spike spike-mf measured that host and remote each carry the package, facts.md:54).
- EV-6 Cross-tab sync is not required (brief §3.35 speaks of one page); it is not planned.
