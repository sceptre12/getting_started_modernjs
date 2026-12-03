# Incidents, interruptions and rework (UTC)

## 1. Orchestrator run interrupted (2026-12-03T05:01:24Z)
- What: the orchestrator heartbeat run ended with an adapter failure while the architect subagent was running in the background. The architect's plan was never written. The run's isolated folder, holding the first clone of `ab/team-b`, was replaced on retry.
- Kept: the federation spike in `/tmp/funglr-spike-b.PzZc` (shell + 2 remotes, prod static serve).
- Rework: re-clone (05:03Z); architect re-dispatched to finish from the spike.
- Change: clone moved to a folder that survives retries; long dispatches run to completion inside the run.

## 2. Orchestrator run interrupted (2026-12-03T05:04:52Z)
- What: run 7453e9c9 was cancelled by the operator ("Interrupted to send queued messages") while the re-dispatched architect was still working in the spike. No plan written. The spike folder and both worktrees survived.
- Rework: architect re-dispatched (run 07fc6a7e, 05:06Z), now writing the plan to `wt-plan/plan/` section by section so partial work survives.

## 3. Plan rework after review (2026-12-03T05:21Z)
- What: plan review found 1 Blocking (each unit's merge-gate e2e spec needs UI from later units) and 3 Medium (standalone data in README, concurrent verifier ports, Playwright browser install).
- Rework: architect revises the plan (Revision 1); a separate fix check follows before build starts.

## 4. Verifier ran a broad process kill (2026-12-03T~06:11Z)
- What: the U0a confirm-read agent (Sonnet) stopped its own server on 42040 with `pkill -f "scripts/serve.mjs"`, which matches any `serve.mjs` process of this user on the machine, possibly including processes outside Team B. It reported this itself. No Team B work was affected. Whether anything else was running at that moment is unknown.
- Change: every later brief says stop servers by the PID you started (or by your own port via `lsof -ti tcp:<port>`), never by name pattern.
