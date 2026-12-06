# Monsoon Archimedes

An interactive 2D amphibious vehicle adventure game built with HTML5 Canvas, CSS3, and vanilla JavaScript, inspired by **Archimedes' principle** and buoyancy physics.

## Gameplay & Features

- **Archimedes Buoyancy Simulation**: 5-station hull displacement model calculates upward buoyant force ($F_b = \rho \cdot V_{\text{sub}} \cdot g$), restoring pitch torque, and waterline submergence in real time.
- **Hydrodynamic Resistance & Currents**: Submerged travel introduces velocity-squared water drag, wake splashes, and directional monsoon currents.
- **Hydro Surge (`Space`)**: Inflates auxiliary pontoons to increase displaced volume and lift the rover higher above submerged obstacles and strong currents.
- **Exactly 3 Handcrafted Levels**:
  1. **Level 1 — Rainy Roads**: Basic driving, shallow puddles, gentle slopes, and road hazards.
  2. **Level 2 — Flooded Village**: Deep flooded streets, floating crates/logs/barrels, water resistance, and energy pickups.
  3. **Level 3 — Monsoon Survival**: Fierce storm currents, floating pontoon platforms that dip under vehicle weight, moving obstacles, submerged reef rocks, and the Sanctuary Lighthouse finale.
- **Procedural Monsoon Audio**: Real-time Web Audio API rain ambience, pentatonic monsoon soundtrack, dynamic engine hum, water churn, splashes, and pickup/impact SFX.
- **Zero Dependencies & Backend-Free**: Runs directly in any modern desktop browser or via GitHub Pages.

## Controls

| Key | Action |
| --- | --- |
| `D` / `→` | Accelerate forward (wheels on road, hydro-jet in water) |
| `A` / `←` | Brake / Reverse |
| `W` / `↑` | Pitch nose up (lean back) |
| `S` / `↓` | Pitch nose down (lean forward) |
| `Space` | Activate Hydro Surge (auxiliary buoyancy pontoons) |
| `P` / `Esc` | Pause / Resume |
| `R` | Quick Restart current level |
| `M` | Mute / Unmute audio |

## Project Structure

```text
Monsoon-Archimedes/
├── index.html
├── manifest.webmanifest
├── package.json
├── CHANGELOG.md
├── LICENSE
├── README.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── assets/
│   ├── audio/
│   │   └── README.md
│   └── images/
│       ├── favicon.svg
│       └── logo.svg
├── css/
│   ├── hud.css
│   └── style.css
├── docs/
│   ├── ARCHITECTURE.md
│   └── GAMEPLAY_GUIDE.md
├── js/
│   ├── audio.js
│   ├── levels.js
│   ├── main.js
│   ├── physics.js
│   ├── renderer.js
│   └── ui.js
└── tests/
    ├── physics.test.js
    └── ui.test.js
```

## Running Locally, Testing, & Deployment

- **Play Online (GitHub Pages)**: <https://jchiran010.github.io/MONSOON-ARCHIMEDES/>
- **Run Locally**: Open `index.html` in any modern desktop browser (zero build step or backend required).
- **Run Automated Verification**:
  ```bash
  npm test
  ```
  Runs [tests/physics.test.js](tests/physics.test.js) (syntax check, full 3-level playthrough simulation, buoyancy, and reverse controls) and [tests/ui.test.js](tests/ui.test.js) (asset integrity, DOM references, and screen/state transitions).
