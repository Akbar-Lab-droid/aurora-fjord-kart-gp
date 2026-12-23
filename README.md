# aurora-fjord-kart-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Akbar-Lab-Droid/aurora-fjord-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Akbar-Lab-Droid/aurora-fjord-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Aurora Fjord Kart GP** — an original kart racer that runs offline in a
desktop browser from static files. Eight karts race three laps of a
lantern-lit fjord circuit under living aurora curtains: a pseudo-3D road
with hairpins, hills and an S-bend, glowing aurora edge strips, a
starting grid under a truss gantry with start lights, grandstands full
of bouncing fans, lit fjord cabins, bunting arches, glowing item
lanterns, coins, boost pads, and a chequered finish line you can cross
first — under celebration fireworks.

You start 8th and fight through the field. Items are weighted for
comebacks: trailing racers draw stronger ones, and the item slot spins
through a roulette before your item settles. Tail a rival closely to
charge a slipstream boost, and drift with SHIFT — the sparks turn from
blue to gold to orange as the charge builds. A broadcast standings
tower tracks every racer's gap to the leader, alongside the lap
counter with lap-progress bar, minimap and speedometer.

## Items

- 🔥 **Ember Boost** — a burst of flame and top speed
- 🫧 **Bubble Shield** — blocks one frost hit; ram rivals to spin them
- ❄️ **Frost Lantern** — freezes the kart ahead of you solid
- 🧲 **Coin Magnet** — pulls nearby coins in for ten seconds

Coins raise your top speed a little each (up to twenty). Teal pads on
the fast exits give a free boost. Every kart is drawn in detail —
shaded bodywork, rear wing with endplates, hubbed wheels, twin
exhausts with layered boost flames, a fluttering scarf and a number
roundel — and the fjord reflects the aurora and moonlight while
shooting stars cross the sky.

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
- `game/src/render.js` — aurora curtains, fjord water, fireworks and
  the pseudo-3D road projection
- `game/src/hud.js` — lap counter, standings tower, item roulette,
  slipstream/drift meters, minimap, panels
- `game/src/main.js` — race director: driving, AI rivals, items, laps
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, synth sound
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes the dossier with `vendor/makefun-game.ts`

Entered in the make.fun kart racer bounty
(best-kart-racer-game-20261222-1600). MIT licensed.
