# Backlog: review findings deferred under the done bar (Mediums/Advisories from blind checks)

| From | Finding | Severity | Status |
|---|---|---|---|
| PR #2 blind check | `useLiveQuery` misses a synchronous throw from the query (react.tsx:63) | Advisory | open |
| PR #2 blind check | `onupgradeneeded` never adds indexes to existing stores; no `onblocked` (db.ts:15) | Advisory | open (only matters if DB_VERSION is bumped) |
| PR #2 blind check | `startSession`/`endSession` storage writes unguarded (session.ts:38) | Advisory | open |
| PR #2 blind check | Logout in another tab leaves this tab on a guarded route until navigation (useArrivalSession.ts:11) | Advisory | open (by design: guard fires on arrival, D-plan M2) |
| PR #2 blind check | serve.mjs returns index.html (200) for missing files with an extension (serve.mjs:101) | Advisory | open |
| PR #2 blind check | serve.mjs binds 127.0.0.1 while URLs use `localhost` (serve.mjs:117) | Advisory | open (verifiers pass on this host) |
| PR #2 blind check | `done` promise may log an unhandled rejection (db.ts:76) | Advisory | open |
| PR #2 blind check | root `lint` runs `--fix` | Advisory | won't fix: the brief's bar step 2 expects `modern lint` behaviour (ESLint `--fix`, tree clean after) |
| PR #2 blind check | per-package `serve` uses POSIX env prefix | Advisory | won't fix: the bar's environment is macOS |
| PR #2 pr-review | F7: `/mfe/<name>/` layout written in several places | Advisory | open |
| PR #3 review | check-e2e-names accepts numbers outside 1-35 (36, 00) | Advisory | fixed in U7 (PR #10) |
| PR #3 review | check-e2e-names prints a raw stack when a spec fails to compile | Advisory | fixed in U7 (PR #10), clean FAIL shown in the U7 report |
| PR #3 review | shell.spec `urlEndsWith` is a suffix match | Advisory | fixed in U7 (PR #10), exact pathname |
| PR #3 review | test 07 MFE-fetch count may be racy | Advisory | open (not flaky in any run so far) |
| PR #3 review | `getByLabel('Password')` not exact | Advisory | open (only one Password field exists) |
| PR #3 review | `/user/<id>` URL regex vs query/hash | Advisory | open |
| PR #3 review | padded WAV chunk sizes stale | Advisory | open (only oversize files padded) |
| PR #10 verifier | e2e 17/18 never empty Subject alone; 18 empties no required field | Advisory | open (test gap; product rule unit-tested) |
| PR #10 verifier | e2e 18 does not check an audio card shows its Body | Advisory | open |
| PR #10 verifier | e2e 21 checks subject/body/Like only on the text card, not image/audio | Advisory | open |
