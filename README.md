[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/rongt9161-oss/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/rongt9161-oss/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbor Lights Cup — a 5 v 5 soccer game

A complete arcade soccer game for the make.fun bounty
**[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)**.
Harbor Lights (amber) take on Dockside Rovers (teal) in a two-minute match —
ninety match minutes, one cup, no throw-ins, the ball always in play.

## The game

- **Move with purpose:** WASD or arrows to run, Shift to sprint — sprinting drains
  stamina, and low stamina means slower feet and weaker shots.
- **Pass to shape a move:** click (or X) passes toward your mouse; a gold lane and
  ring mark the teammate the pass will find, and the pass leads their run.
- **Shoot with lift:** hold Space to charge, release to shoot toward your mouse.
  A charged shot rises off the ground with a trail — aim for the corners, the
  keeper reads the middle.
- **Press and tackle:** the nearest teammate hunts the ball carrier; glue yourself
  to an opponent for a moment and you steal it.
- **A match that ends:** the clock runs to 90:00, goals bring a GOAL banner,
  confetti and a crowd on its feet, then a kickoff; full time shows the final
  score and offers a rematch with R.

## Controls

| Input | Action |
| --- | --- |
| W / ↑, A / ←, S / ↓, D / → | Move |
| Mouse | Aim (pass target and shot direction) |
| Click or X | Pass to the marked teammate |
| Hold Space, release | Charge and shoot |
| Shift (hold) | Sprint (drains stamina) |
| Q | Switch to the teammate nearest the ball |
| P | Pause |
| R | Restart the match |
| M | Mute |
| Enter / click | Kick off from the title screen |

## Play it

No build step, no network: open `game/index.html` in desktop Chrome, or serve it:

```bash
node serve.ts   # http://localhost:8080
```

`?seed=N` fixes the match; `?shot=cover|play|goal|end&seed=N` stages the screenshot
scenes (they step the real rules forward from a fresh kickoff and freeze the frame).

## Layout

- `game/` — the game itself, static files only: `index.html` plus one-job ES modules
  under `game/src/` (`config`, `random`, `pitch`, `teams`, `ball`, `input`, `physics`,
  `ai`, `match`, `render`, `audio`, `shots`, `main`). No libraries, no assets, no
  network requests; all sound is synthesised with WebAudio.
- `screenshots/` — four renders of the game's own code: the cover (an attack
  developing across the full pitch), a rising shot, a goal celebration, full time.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.

## Hand in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
