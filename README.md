# Lantern Tide


[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Arkanjak/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Arkanjak/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
A dusk fishing game for the desktop browser. One wooden dock, two lit
lanterns, a giant low moon, and one evening — three minutes of dusk — to
find out what the day was worth.

Cast past the lantern light into deep moon water where the rare fish cruise.
Watch the bobber through the nibbles, strike the instant it plunges, then
work the line: hold to reel, ease off when the fish surges, and never let
the tension meter fill or the line snaps and the fish keeps your lure.
Every landed fish is counted in the day log with its weight and coin value;
coins buy tackle — a stronger braided line, a firefly lure that draws rarer
fish, a brighter lantern that widens the lit water — and each upgrade
genuinely changes the fishing. When the moon is high, the day is tallied
and graded.

## The water

Seven original species live under the surface, from the common Ember Minnow
and Reed Perch to the violet Dusk Bream, the glowing Glimmer Eel, the
Starbelly Trout, the cream-and-gold Moonglass Koi, and — on the luckiest
cast of the night — the Pale Leviathan. Where you cast matters: the near
reeds are quick and common, deep water is slow, rare and strong. Fish show
as silhouettes cruising below the surface, home in on the lure, nibble, then
commit; the bite is a plunge, a ding and a bouncing amber mark you cannot
miss.

## Controls

- **Mouse** — aim the cast
- **Hold SPACE or press-and-hold** — charge cast power (release to throw)
- **SPACE / click at the bite** — strike and hook the fish
- **Hold SPACE / click while reeling** — reel in; release to ease tension
  when the fish surges
- **B** — the day log and tackle shop (buy with keys **1 2 3** or click)
- **P** — pause · **R** — a new evening · **M** — mute

All sound is synthesized live with WebAudio — cast whoosh, splash, bite
ding, reel ratchet, catch chime — so the game ships no audio files.

## Run it

Open `game/index.html` in a desktop browser, or serve the `game/` folder
with any static file server. It plays fully offline: no network request, no
library, no build step. The source is split by job under `game/src/` —
`species.js` (the fish and the shop), `world.js` (sky, moon, water, dock),
`fish.js` (drawing and cruising behaviour), `angler.js` (the fisher, rod,
line and lure), `hud.js` (tally, meters, catch card, log and shop),
`audio.js` (synthesized sound) and `game.js` (rules and the main loop).

Hand the entry in with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes
the dossier beside them. Screenshot scenes of the game's richest moments
are built in at `game/index.html?shot=1` through `?shot=4` (the charging
cast, the surging fight, the landing, and the day's-worth ledger).
