# Harbor Lights Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aldisahreva28-tech/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aldisahreva28-tech/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Five-a-side soccer under the floodlights at Port Meridian. Harbor Lights host
Ember Rovers for one 90-minute night: build the move, beat the press, and make
the harbour roar.

## Play it

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server 8000 --directory game
# open http://localhost:8000
```

No build step, no network requests. All art is drawn in code and all sound is
synthesized with WebAudio.

- **WASD / arrows** — move the ringed player
- **Space** — shoot (hold to charge a harder, higher shot)
- **X or click on the pitch** — pass toward that spot
- **Click a teammate** — switch to them
- **Shift** — sprint (drains stamina, shown as the ring around your player)
- **Tab / Q** — switch to the nearest teammate; **Z** — tackle
- **Enter** — kick off, **R** — play again after full time

## The match

A full match is 120 real seconds, shown on the clock as 90 soccer minutes.
Kick off, score, and the crowd rises when the ball crosses the line; a goal
resets to the other team's kickoff, and the whistle at 90:00 ends it with a
full-time result screen. Teammates hold their shape, make runs and offer
lanes; the nearest defender presses your carrier; both keepers track the ball
and rush a close shot. The ball has height, so a charged shot rises over a
defender and drops back to the grass, and a hard pass can be cut out.

## Files

- `game/index.html` — the page, a full-window canvas.
- `game/src/config.js` — canvas, pitch, teams, speeds and stamina.
- `game/src/state.js` — the match state: players, ball, clock, score, phases.
- `game/src/physics.js` — the ball, dribbling, passing, shooting, tackles,
  goals and restarts.
- `game/src/ai.js` — teammates, pressing, keepers and runs.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized kicks, whistles and crowd cheers.
- `game/src/render.js` — the stands, the crowd, the pitch, the players, the
  ball, the scoreboard and the screens.
- `game/src/shots.js` — the four staged screenshot scenes, played with the
  real rules.
- `game/src/main.js` — boot and the one loop (plus `?shot=` staging).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — four renders of the game's own code: kickoff, live play,
  a goal, and full time.
