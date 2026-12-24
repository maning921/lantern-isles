[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/maning921/lantern-isles/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/maning921/lantern-isles/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

# Lantern Isles — Island Courier

An original open world game for [make.fun's best open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000). You are Mara, the courier of Lantern Isles: walk the dirt roads or ride your horse across a whole island — sea, beach, pine forest and mountain ridge — and deliver three letters to the lighthouse keeper, the miller and the ruin scholar.

## How to play

- **WASD / arrow keys** — walk. **Shift** — run (uses stamina).
- **E** — mount or dismount the horse, pick up a letter, deliver a letter.
- **Click the map** — walk there.
- Follow the golden beacon and the minimap route to your next stop. Deliver all three letters to finish.

## The island

- **Landmarks:** North Lighthouse (with a sweeping beam), West Windmill (turning blades), Old Ruins, Lantern Village, South Harbor, Horse Stable.
- **Systems:** stamina for running, a faster horse, a live minimap with a route line, an objective arrow, and an in-game clock.

## Run it locally

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests: everything the game loads is a file under `game/`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged).

## Screenshots

Real renders of the game in a browser: `01-cover.jpg` (the ride north to the lighthouse), `02-ride.jpg` (horseback on the east road to the ruins), `03-deliver.jpg` (delivering at the lighthouse), `04-done.jpg` (all letters delivered).

## License

MIT. See [LICENSE](LICENSE).
