# Decisions made by the team in the owner's absence (UTC)

Owner, 2026-12-03T05:04:48Z: "I'm heading off to sleep answer all questions to move thigns forward as long as they align with the architecture". Each row is a question the team would otherwise have asked, the answer taken, and why.

| UTC | Question | Decision | Reason |
|---|---|---|---|
| 2026-12-03T05:18Z | D1-D21 (architect) | See `plan/open-questions.md` | Taken under the owner's 05:04:48Z instruction; each aligns with the plan |
| 2026-12-03T05:28Z | D22-D24 (architect, Revision 1) | See `plan/open-questions.md` | Same basis as D1-D21 |
| 2026-12-03T05:54Z | `modern dev` overwrites the production `dist/` (U0a finding). Separate dev output folder, or a rule to always rebuild before serve? | D25: separate dev output folder (`dist-dev/`) set in each `modern.config.ts` | Removes a trap for verifiers and the grader (bar step 8 runs dev and prod per MFE); stays within U0a-owned files; no design change to federation |
| 2026-12-03T06:05Z | Which review rung for feature units U1-U6? The plan recommends pr-review; U0a's panel cost ~0.9M tokens | U1-U6: single-agent `code-review` skill (medium) on the diff, plus the plan's independent verifier and the Phase B e2e gate. pr-review stays for U0a only | The plan leaves the rung to the orchestrator (Rule 12, lowest rung that covers the risk). Feature units are confined to one MFE folder, against a settled contract, and each gets a verifier plus an e2e gate, so a 6-seat panel per unit (~5M tokens in total) buys little extra. Cost is one of the A/B measures |
| 2026-12-03T07:09Z | Should the brief's Data paragraph (20 posts with 1 MB files; no requests outside its own host; fresh profile empty) get e2e tests, given it is not one of behaviours 1-35? | D27: yes, numbered under the nearest behaviour (19 for 1 MB files, 35 for requests, 33 for a fresh profile) | The grader writes its flow from all of section 3, Data paragraph included; test names must match `^\d{1,2}`, so the tests carry the nearest behaviour number |
