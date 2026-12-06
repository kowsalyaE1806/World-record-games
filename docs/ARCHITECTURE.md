# Ruins Mapping — Architecture & Design Guide

## Core Architecture

The codebase uses classic ordered `<script defer>` files under a single `window.RuinsMapping` namespace so the entire application runs identically over `file://` (double-clicking `index.html`), local static HTTP servers, and GitHub Pages HTTPS with zero CORS or bundler overhead.

### Module Breakdown
- `js/constants.js`: Shared tile vocabulary (`#` wall, `.` floor, `~` chasm, `S` secret passage, `P` spawn, `E` exit), rune palettes, physics tunables, and scoring constants.
- `js/audio.js`: Procedural Web Audio API synthesizer generating pentatonic ambient ruins music and low-latency sound effects (unlocked cleanly on first user interaction).
- `js/levels.js`: Declarative data definitions for the 3 levels (grid layout, fragments, bonus gems, carved tablets, levers/plates, doors, bridges, pushable blocks, timed spikes, dart traps, moving saw-blades/sentinels, and wall torches).
- `js/renderer.js`: 60fps Canvas 2D renderer handling tile rendering, conduit lines linking switches to doors/bridges, smooth door/bridge transitions, explorer animations, radial lantern & torch illumination, particle bursts, and the live fog-of-war **Expedition Minimap**.
- `js/engine.js`: `requestAnimationFrame` delta-time loop, X/Y separated collision with corner-nudge doorway assist, block-pushing physics, trap cycles, projectile interception, fog discovery, `localStorage` best-score/star persistence, and level transitions.
- `js/ui.js`: Manages the Title screen, 3-card Level Selection screen, Instructions modal, live HUD, Pause/Level-Complete/Game-Over/Victory overlays, and optional touch controls.
