[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/canbejo/tide-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/canbejo/tide-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Built for [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200).

# TIDE LEDGER — Cast the Scent, Ride the Tide, Hook the Rare Ones

A nautical hydrographic-chart browser fishing game built with vanilla ES modules, 2D Canvas procedural art, and synthesized WebAudio — 100% static and offline with zero external dependencies.

## Core Causal Mechanic

1. **Bait + Depth Lane Releases a Scent Plume** — Pick one of **8 scented baits** and aim into one of **5 depth lanes** (`Surface`, `Shallows`, `Midwater`, `Deep`, `Abyss`).
2. **Tide Current Carries the Plume Across Lanes** — Every 3 casts the tide shifts through **Flood** (rising up-lane), **High Slack** (concentrated steady drift), **Ebb** (pulling down-lane), and **Rip Surge** (sweeping two lanes deeper). The visible dotted scent plume bends with the brass tide arrow and fires a callout banner when it crosses a rare or legendary lane.
3. **Matching Species Follow the Plume into the Strike Zone** — Species matching both the crossed lane and bait scent pivot and swim along the dotted scent trail toward your hook. Nail the **Strike Timing Bar**, then fight the hooked fish by holding/releasing reel to keep tension inside the **Emerald Green Zone** without overheating the line in the **Coral Red Zone**.

## Catalog & Feature Counts

- **24 Original Canvas-Rendered Species**: 10 Common, 6 Uncommon, 5 Rare, and **3 Legendaries** — each with a bespoke procedural body silhouette, fin profile, markings, weight range, fight strength, and surge pattern (`dart`, `steady`, `dive`, `thrash`).
- **3 Legendary Tide Hunts**:
  - **Golden Koi** — Estuary Mouth, `Shallows` lane, `Honey Paste (SWEET)` plume, **Flood Tide**.
  - **Sovereign Sunfish** — Charted Reef, `Midwater` lane, `Pilchard Oil (OILY)` plume, **Ebb Tide**.
  - **Abyssal Oarfish** — Abyssal Trench, `Abyss` lane, `Lumen Jelly (GLOWING)` plume, **Rip Surge**.
- **6 Hydrographic Spots**: Brass Harbor, Silt Mangrove, Estuary Mouth, Charted Reef, Gilded Kelp, and Abyssal Trench — each with its own depth ceiling, tide flow speed, coastal horizon, and species table.
- **8 Scented Baits**: Honey Paste (`SWEET`), Pilchard Oil (`OILY`), Chum Blood (`BLOODY`), Lumen Jelly (`GLOWING`), Mussel Mash (`BRINY`), Kelp Bolus (`HERBAL`), Prawn Brine (`CRUSTY`), and Cuttle Ink (`INK`).
- **3×3 Tackle Upgrades**: Rod, Line, and Lure/Diffuser (3 tiers each), funded by selling catches (or keep trophies for bonus score).
- **24-Species Specimen Atlas Journal**: Tracks peak weight, catch count, rarity stamps, and scent/tide hints for undiscovered silhouettes; saves session progress and best score in `localStorage`.
- **Synthesized WebAudio**: Cast whoosh, water splash, plume callout chime, bite ping, reel clicks, tension creak, catch fanfare, and line snap (toggleable with `M`).
- **Deterministic Seeded RNG & Presets**: `?shot=play|cast|journal|start&seed=7`.

## Controls

| Input | Action |
| --- | --- |
| `W` / `S` or `↑` / `↓` (or click Depth Ruler / Water) | Choose target Depth Lane |
| `A` / `D` or `←` / `→` (or hover Water) | Adjust Cast Distance |
| `1` – `8` (or click Bait Dock) | Select Scented Bait (in Catch card: `1` Sell / `2` Keep) |
| `Tab` / `Shift+Tab` (or click Spot Tabs) | Switch Fishing Spot |
| `Space` / `Enter` / Click | Cast Line / Hit Strike Zone / Hold to Reel (Release to cool tension) |
| `J` | Open / Close 24-Species Specimen Atlas Journal |
| `H` | Toggle How to Play & Legendary Tide Guide |
| `M` | Toggle WebAudio Mute |
| `Esc` | Retrieve line early or close overlay |

## Running Locally & Packaging

```bash
# Play locally on http://localhost:8080
node serve.ts

# Build submission directory & deterministic dossier.json
MAKEFUN_OUTPUT_DIR=/tmp/out-fish node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
