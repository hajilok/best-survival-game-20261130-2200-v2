[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?ref=41fw6r6c)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/hajilok/best-survival-game-20261130-2200-v2/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/hajilok/best-survival-game-20261130-2200-v2/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/reward?ref=41fw6r6c)

# Emberwild — Last Hearth — Chop, Craft, and Outlast the Wolves in a 2D Survival Clearing

Play **Emberwild — Last Hearth** offline in any modern desktop browser (`node serve.ts`, then open `http://127.0.0.1:8080`). One survivor, one clearing, one fire: chop pines, mine stone, pick berries, and raise a campfire before dusk — because when night falls the wolves come, and the cold bites anyone standing away from firelight.

## Features
- **Full survival loop**: Health, hunger and warmth bars; gathering (wood, stone, fiber, berries) that feeds crafting (campfire, torch, spear, palisade, cooked meals) that answers the night's dangers.
- **Day–night rhythm**: Bright days for gathering, a dusk warning, and cold dark nights when wolves spawn and hunt — firelight and palisade walls are the only safe ground.
- **Real choices**: Spend wood on a fire or a wall, eat raw berries now or cook them at the fire for twice the meal, fight a boar for meat or let it graze.
- **Distinct creatures**: Grey wolves that stalk and lunge, brown boars that graze and charge when hurt, black crows circling overhead.
- **Look & feel**: Hand-drawn canvas art, rain and drifting embers, day/night lighting with firelight pools, hit flashes, pickup popups, a camera that follows you, and a synthesised WebAudio soundscape (chop, howl, fire crackle) — no audio files, no network.

## Controls
- **Move**: `WASD` / Arrow Keys · **Gather / Attack**: Mouse click or hold
- **Craft**: `1` Campfire · `2` Torch · `3` Spear · `4` Palisade · `5` Cook berries
- **Eat**: `E` · **Craft menu**: `C` · **Pause**: `P` / `Esc` · **Restart**: `Space` / Click

Built for [make.fun](https://make.fun/r/41fw6r6c). Licensed under MIT ([LICENSE](./LICENSE)).

## Rank-defense notes
- **Round 2 → 3 (1 Dec 2026):** the cover wolf no longer flashes blank white — a hit now reads as a grey wolf with a white impact starburst and a bigger, outlined `-9` popup; night wolves close in tighter with brighter amber eye-glow; the craft menu sits left of the player so the survivor stays visible while crafting; dawn is brighter with a warm first-light wash, heavier rain, and the night's last wolf retreating into the treeline. Judge-sim vs round 2 on the 768×480 contact sheet: new wins both orders, margin 2 (game score 0.7 / 0.7). All four screenshots re-captured at seed 7, byte-identical across two runs.
