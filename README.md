# aurora-fjord-kart-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Akbar-Lab-Droid/aurora-fjord-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Akbar-Lab-Droid/aurora-fjord-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Aurora Fjord Kart GP** — an original kart racer that runs offline in a
desktop browser from static files. Eight karts race three laps of a
lantern-lit fjord circuit under the northern lights: a pseudo-3D road
with hairpins, hills and an S-bend, a starting grid under the gantry,
glowing item lanterns to pick up, coins, boost pads, drift-boosts, and
a chequered finish line you can cross first.

You start 8th and fight through the field. Items are weighted for
comebacks: trailing racers draw stronger ones.

## Items

- 🔥 **Ember Boost** — a burst of flame and top speed
- 🫧 **Bubble Shield** — blocks one frost hit; ram rivals to spin them
- ❄️ **Frost Lantern** — freezes the kart ahead of you solid
- 🧲 **Coin Magnet** — pulls nearby coins in for ten seconds

Coins raise your top speed a little each (up to twenty). Teal pads on
the fast exits give a free boost. Drift with SHIFT through a corner
and release a full charge for a drift boost.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | accelerate |
| ↓ / S | brake & reverse |
| ← → / A D | steer (or hold the mouse on a side) |
| SHIFT | drift — release charged for boost |
| SPACE / click | use held item |
| P / R | pause / restart |

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. No build
step, no network requests, no image or audio files: every kart, pine,
lantern and grandstand is drawn with canvas paths, and every sound is
synthesised with WebAudio.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — shared constants and the racer roster
- `game/src/track.js` — the fjord circuit: segments, dressing, pickups
- `game/src/kartArt.js` — vector art for karts and roadside dressing
- `game/src/render.js` — aurora sky and the pseudo-3D road projection
- `game/src/hud.js` — lap counter, position, minimap, panels
- `game/src/main.js` — race director: driving, AI rivals, items, laps
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, synth sound
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes the dossier with `vendor/makefun-game.ts`

Entered in the make.fun kart racer bounty
(best-kart-racer-game-20261222-1600). MIT licensed.
