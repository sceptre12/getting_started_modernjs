owner: contracts/events.md
consumers: st2 shared-data-layer; st3-st8 mfe rows; st9 shell
version: 1

# Change events (single definition)

Changes reach every mounted MFE at once without reload through browser events on `window`; no MFE imports another MFE.

| event name | `detail` | fired when |
|---|---|---|
| `funglr:changed` | `{ store: 'users'\|'posts'\|'comments'\|'likes'\|'reblogs'\|'follows'; op: 'put'\|'delete'; id: string }` | any repository write in `@funglr/shared` (`emitChange`) |
| `funglr:session` | `{ userId: string \| null }` | `setSession` or `clearSession` |

- `@funglr/shared` exports `emitChange`, `onChange(store[], cb) -> unsubscribe`, `onSession(cb) -> unsubscribe`, and a hook `useStore(store[], loader)` that reloads when a listed store changes.
- Cross-tab: `@funglr/shared` also forwards changes through `BroadcastChannel('funglr')` so a second tab re-renders; the event names above are the same. A message received on `BroadcastChannel('funglr')` is re-dispatched as the same window event in this tab only and is never forwarded again; every message carries a per-tab origin id.
