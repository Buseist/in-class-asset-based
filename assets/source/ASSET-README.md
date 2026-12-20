# Interactive Media Applications lab. — assets

Downloaded from https://mertseven.com/ima/lab/assets.html on 2026-12-19.

Designed by Mert Seven, PhD, in collaboration with Claude and ChatGPT. Use these in your course work and credit "Interactive Media Applications lab., Mert Seven, PhD". Fonts keep their own open licences (in fonts/licenses); three.js is MIT.

## What is in this folder

- `characters/png/` — character pictures (300 × 450, white background).
- `characters/*.json` — character recipes: parts, colours as role names, motion. Edit a recipe, then build it with `createParts(THREE, renderer).build(recipe, colors)`.
- `places/*.json` — place recipes (shapes, patterns, characters placed inside). Build with `createStructures(THREE, parts).build(recipe, colors, makeChar)`.
- `islands/*.json` — island plans: coast, hills, zones, paths, places and items (houses, trees, lamps, boats, rocks, residents). Build with `createIslandKit(...).build(plan, palette)`.
- `fonts/` — the fonts you picked, a trimmed `fonts.css`, and their licences.

## Colours

Recipes never contain colour values. They use role names (`paper`, `ink`, `hot`, `cool`, `warm`, `green`, `pink`, `wood`, …) that the palette turns into colours. Change the palette and every recipe changes with it.

## Selected

- char:char.owl
- char:char.towner.c
- char:char.bear
- char:char.mushroom
- char:char.snowman
- char:char.frog
- place:02
- place:01
- place:05
- island:plan.pazarlik
- font:IM Fell English
