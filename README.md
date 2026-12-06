# Ruins Mapping

**Ruins Mapping** is a polished, zero-dependency HTML5 / CSS3 / JavaScript 2D ancient ruins exploration adventure game. Explore forgotten temples, discover hidden vine passages, solve rune switch and push-block puzzles, evade traps and sentinels, collect missing map fragments, and chart the complete Ancient Atlas.

## Levels (3 Handcrafted Temple Sectors)

1. **Level 1 – Ancient Entrance**: Introduces movement, carved stone lore tablets, spike traps, an amber gate lever, a hidden moss corridor, and 3 map fragments.
2. **Level 2 – Hidden Chambers**: Introduces pushable stone monoliths, heavy pressure plates, extendable chasm bridges, gargoyle dart traps, multi-gate rune locks, a secret underground vault, and 4 map fragments.
3. **Level 3 – Lost Ruins**: Combines sweeping bronze saw-blades, patrolling cursed sentinels, twin secret catacomb passages, a dart-shielding block puzzle, and the **Tri-Seal Relic Sanctum** (Sun, Moon, and Star seals) guarding the final map piece and Grand Exit.

## Controls

| Action | Keys |
| :--- | :--- |
| Move Explorer / Push Stone Blocks | `W` `A` `S` `D` or `Arrow Keys` |
| Pull Levers / Interact | `E` or `Space` |
| Pause / Resume | `P` or `Esc` |
| Restart Current Level | `R` |
| Mute / Unmute Audio | `M` |

## Running Locally

No backend, package manager, or build step is required.
Simply open `index.html` directly in any modern desktop browser (`Chrome`, `Edge`, `Firefox`, `Opera`, `Safari`), or serve the folder via any static web server.

## Project Structure

```text
Ruins-Mapping/
├── index.html               # Semantic HTML5 game shell, HUD, and overlays
├── .nojekyll                # Disables Jekyll processing for GitHub Pages
├── README.md                # Project documentation and controls
├── css/
│   └── styles.css           # Responsive sandstone & brass UI styling
├── js/
│   ├── constants.js         # Tile IDs, palette, scoring, and config
│   ├── audio.js             # Web Audio API music & SFX synthesizer
│   ├── levels.js            # Exact 3 temple levels and puzzle definitions
│   ├── renderer.js          # 2D Canvas renderer, lighting, particles & minimap
│   ├── engine.js            # 60fps loop, physics, collision, puzzles & traps
│   └── ui.js                # Screen routing, HUD bindings, progress storage
├── assets/
│   ├── images/              # Vector emblem, favicon, and completed atlas SVG
│   └── audio/               # PCM WAV sound cues & audio documentation
└── docs/
    └── ARCHITECTURE.md      # Technical architecture & level puzzle guide
```

## Deploying to GitHub Pages

1. Push the `Ruins-Mapping` repository to GitHub.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment**, set Source to **Deploy from a branch**, select **`main`** (and **`/ (root)`**), and click **Save**.
4. Your live site will publish at `https://<username>.github.io/Ruins-Mapping/`.
