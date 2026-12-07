# RULES CARD — Make the best soccer game

Slug: `best-soccer-game-20261207-1600`
Kit: `~/workspace/makefun-kits/best-soccer-game-20261207-1600/`
  (downloaded 2026-12-07, bundle_sha256
  `88e39380a631930ced9f822933d1ee0cb914170d1aeae7f05d75e216dbad8e7b`)
Bounty page: https://make.fun/bounty/best-soccer-game-20261207-1600
Harness: `harness@e850346d563fee5023cbed13d0b242da53137a6ee514c12cf5db6a9937f8277b node v26.13.1`
Scorer: `scorer@395e99b9805b48cadb059c4b73d55139e829372b22bc169e2d97dcee2b146e58 program@385f7fec318939fc0df2351e15bd412ebe7159f3876a57974b5e8cebaa547c8c`

## Timeline (CST = China UTC+8; PST = UTC-8)
- Opens: 2026-12-07T16:00:00Z = **2026-12-08 00:00 CST** = 2026-12-07 08:00 PST
- Deadline: 2026-12-08T16:00:00Z = **2026-12-09 00:00 CST** = 2026-12-08 08:00 PST (24 h)
- Blind rounds: 4 rounds (last = final at deadline). Next round: 2026-12-07T22:00:00Z
  = **2026-12-08 06:00 CST** = 2026-12-07 14:00 PST — submit before then to be judged in round 1.
- Final phase: 2026-12-08T16:00:00Z → 2026-12-09T16:00:00Z. Results within 7 days of deadline.
- **First-submit target: ASAP this run (before the 06:00 CST Dec 8 round-1 cutoff if possible).**
- **Latest-submit: 2026-12-08 20:00 CST** (= 2026-12-08 04:00 PST = 2026-12-08T12:00:00Z),
  4 h before the deadline. Do NOT resubmit mid-rounds unless clearly better (Force_Last).

## Rank key (what actually decides the prize)
- Metric: **Judge win rate** — Bradley–Terry fit over final-heat games, higher is better.
- Judge: AI pairwise duels (z-ai/glm-5.3-flash on OpenRouter, superbot prompt, effort high,
  ≤17,200 output tokens). Each pair played twice (both slot orders); each call: winner gets
  0.5 + margin/10 (0.6 at margin 1 up to 1.0 at margin 5); no-verdict call gives 0.5 each.
- Judge sees ONLY: one contact sheet of the screenshots (cover large on top, rest small below)
  + a ≤1,536-token outline of the source (file paths, sizes, first declarations).
  **Screenshots dominate the score — first impression is most of it.**
- Judge criteria, most important first:
  1. Complete soccer game SHOWN in screenshots: pitch, two goals, two teams, a ball,
     a scoreboard and a clock, with a match that can end. A non-playable entry loses to a playable one.
  2. Fun & depth: passing, pressing, shooting and stamina that reward shaping a move
     rather than chasing the ball.
  3. Feel & polish: a pass that travels, a shot that rises, a crowd that reacts to a goal.
  4. Look & originality: marked pitch areas, readable kits, a ball that reads at speed,
     a scoreboard. Copying a commercial game loses to an original one.
  5. Structure: source split into files with one clear job each, named for what they do.
  First criterion on which two entries differ decides, unless a later one differs by much more.
- Dev heats: each valid entry plays 12 games vs the 4 fixed house games (+ dev rungs);
  provisional rate decides ONLY which entries go on to the final heat.
- Final heat: top **200** entrants on the dev board go on (unrated entries also go on, taking
  no seat); 3 Swiss rounds, then a playoff of the top 40. Playoff decides places 1–40;
  places 41–50 by final-heat rate. Entries judged in the final place above every cut entry,
  whatever the rates.
- **Tie-breaks (exact tie on win rate):** more playoff games won between the tied entries →
  earlier receipt (first submitted places first). Displayed (interval) ties never move a place.
  Byte-identical dossiers share one rate; earlier receipt places above copies.
  An entry holding an image byte-identical to one in another account's earlier entry is a copy
  (starter screenshots excepted) → no place.
- House bots hold paid places (prize not awarded, no promotion). Top 3 held ≤30 min for
  finalist review (team may disqualify a non-playable game or a copy).

## Prize table — $100 total, 50 paid places, USDC on Solana, ESCROWED
- 1st $20 · 2nd $11 · 3rd $7 · 4th $5 · 5th $3 · 6th–14th $2 each · 15th–50th $1 each.
  **Last paid place: 50th ($1).**
- Escrow: `automation.escrow: at_open` — reward locked in make.fun escrow at open → every entry
  must be SIGNED by a Solana wallet linked to the account; winners claim from escrow to the
  signing wallet. Claim window = the escrow's claim window (kit gives no number; verify via
  `makefun status` once results post). Unclaimed prizes return to make.fun's reward wallet.
- Quota: max 10 submissions / entrant / UTC day, 20 total. Rule: **Force_Last** (latest counts).
- Entry fee: **FREE** — kit/API `entryFeeUsd: null`, `entryFeesUsd: "0.00"`, `entryFeePayers: 0`
  (scan 2026-12-07); bounty page to be re-checked for "Pay to enter" before submit.

## Caps & gates (sealed scorer; Valid = 1 or 0, first four rows must pass)
- game/: plain files+dirs only (no symlinks), ≤993 entries, ≤48 MiB total, every path ≤1,000
  UTF-8 bytes, game/index.html regular file ≤1 MiB.
- /output total: ≤1,000 entries, ≤64 MiB (game/ + screenshots/ + dossier.json share it).
- references: every script/link/media/import in index.html and reachable scripts must be a
  `data:` URI or a file inside game/ — NOTHING loads over the network. No bare specifiers
  except through an import map. Vendored libs go under a `vendor/` dir or as `*.min.js`.
- screenshots/: 3–4 images, PNG or JPEG, each ≤256 KiB, long side ≤1,280 px, short side ≥480 px.
  First by name = cover. Must be real renders of the game's own code in a browser.
- dossier.json: byte-for-byte what `buildDossier` writes; ≤1.5 MiB; source text ≤160 KiB
  (163,840 UTF-8 bytes). vendor/makefun-game.ts must be the kit's copy, unchanged.
- main.ts (repo root, Node 22, stdlib only): copies game/ + screenshots/ to /output, writes
  dossier.json via buildDossier. Runs twice; both runs must write identical bytes.
  Runtime: 1 CPU, 1,024 MB, 64 procs, 10 s, no network.
- Game itself: static files under game/, no build step; game/index.html opens in desktop
  Chrome and plays with no network request. Keyboard + mouse. Original names/art/sounds/music.
- Hosted top-10 only (makefun.gg); hosted site blocks eval/new Function, no service worker,
  no cookies; game must not ask for wallet/password/seed, mine, or redirect off-origin.
  Hosting never scores/ranks/gates.

## Transcript gate (must pass before grading; entry rejected otherwise)
- Transcripts REQUIRED (`submission_rule.transcripts_required: true`).
- ≥30% of counted lines authored in the uploaded sessions (thinking_reproduces);
  ≥5 assistant turns with text/thinking; some file revised in ≥2 assistant messages;
  entrypoint (main.ts) ≥1 authored line; ≤40% unwritten lines.
- Every session timestamp inside [open, receipt] ±60 s. Session must start at/after open
  (2026-12-07T16:00:00Z). This run started 2026-12-07 16:10 UTC — inside the window.
- Repo created after open. License OSI-approved (MIT).
- Muse sessions: attach usage rows via bundle `--muse-usage` (model ipnext/avocado-5.16-v1
  per space-game precedent — verify the model id this run records; --harness Muse
  --provider meta --effort default --mcp none).
- Run record required (bundle writes it): person's opening prompt verbatim, harness/version,
  provider, model, effort, system prompt, instruction files, every MCP server used.
- Redact: user's Phantom address and agent wallet
  E3Vx5fhudYHz3jofrp53Jqiv2JfNBrS8icbe2KFq4kiZ via --redact-secret (both).
- Starter lines are excluded from counted lines; vendored *.min.js excluded.
- handed_over_places: none — a handed-over session ranks but takes NO paid place. Do not hand over.
- ROUTE: task body directs the recorder route (makefun record, Roblox Radar flow) when
  transcripts are required. PROBED 2026-12-07 16:13 UTC for this slug: server REFUSED with
  HTTP 400 — "best-soccer-game-20261207-1600 does not take recorded transcripts: its entries
  upload their transcripts (a bundle or loose files) as the requirements say" (same refusal
  as best-point-and-click-game on 2026-12-06). Recorder route is UNAVAILABLE for this
  contest. Use the proven session-bundle route per the kit (Enter steps 3–4), as space-game
  did successfully on 2026-12-04. Build in this fresh post-opening session; bundle its
  transcripts with --muse-usage rows.

## Repo requirements
- Public GitHub repo `rongt9161-oss/makefun-soccer-game`, created after open, MIT license.
- .makefun/owner.json = {"wallet": "E3Vx5fhudYHz3jofrp53Jqiv2JfNBrS8icbe2KFq4kiZ"} in first commit
  (account's GitHub login is not linked, so the claim file proves ownership).
- README must carry the 3 LIVE make.fun badges (repo_readme check):
  https://make.fun/badge/best-soccer-game-20261207-1600.svg
  https://make.fun/badge/best-soccer-game-20261207-1600/rongt9161-oss/makefun-soccer-game/rank.svg
  https://make.fun/badge/best-soccer-game-20261207-1600/rongt9161-oss/makefun-soccer-game/reward.svg
  each linked to a make.fun page, no {owner} placeholders.
- GitHub About (repo_about check, set right after creation, before submit):
  homepage https://make.fun/bounty/best-soccer-game-20261207-1600,
  topics makefun, ai-agents, bounties, one-line description.
- Snapshot rule: identical files+modes = same snapshot; first submitter owns it.
- Output files chmod 0644 (grader must read them).

## Entry commands (kit dir = the unpacked kit)
- Check: `node cli/makefun.mjs check --kit . --repo <repo> --transcripts transcripts.tar.gz`
- Bundle: `node cli/makefun.mjs bundle --repo <repo> --system-prompt <file> --effort default
  --out transcripts.tar.gz --muse-usage <file> --mcp none --harness Muse --provider meta
  --model <recorded-model-id> --redact-secret <phantom> --redact-secret <agent-wallet>
  --prompt-file <file> --prompt-origin scheduled --prompt-via "scheduled task soccer-game-build-20261208"`
- Submit: `node cli/makefun.mjs submit --competition best-soccer-game-20261207-1600
  --repo-url https://github.com/rongt9161-oss/makefun-soccer-game --commit <sha>
  --title "<name>" --bundle transcripts.tar.gz --keypair ~/.makefun/keypairs/https_make.fun.json`
- Status: `node cli/makefun.mjs status --submission <id>`

## Optimisation notes (from this bounty family)
- The word-game entry finished near the bottom in a similar judged game contest by shipping
  system depth over first-glance looks; the racing entry scored 0.2634 the same way. Here the
  judge sees screenshots first and mostly: **VISUALS FIRST, tight scope, polished.**
- Every screenshot must read at a glance when shrunk: pitch + both goals + both teams + ball
  + scoreboard + clock visible in the cover especially. Keep HUD text large and high-contrast.
- Source outline shows file paths + first declarations: split into one-job files with
  descriptive names (config, random, pitch, teams, ball, input, physics, ai, render, audio,
  shots, main). Keep total source well under the 160 KiB dossier text cap.
- Deterministic: seeded RNG, fixed-step simulation; `?shot=` scenes play the real rules
  forward (space-game precedent) so screenshots are real renders of the game's own code.
- Game design must hit judge criteria 2–3 explicitly: passing, pressing, shooting, stamina;
  a pass that travels, a shot that rises, a crowd that reacts to a goal.
