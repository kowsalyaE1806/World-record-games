# AMBER SPECTROSCOPE

An interactive 2D optical science logic puzzle game built with HTML5, CSS3, and vanilla JavaScript.

## Overview

In **Amber Spectroscope**, you step into a glowing optics laboratory to direct, split, bend, and focus coherent light beams using mirrors, dispersion prisms, and converging optical lenses to energize target crystals.

## Levels

1. **Level 1 – Light Basics**: Master specular reflection by rotating and placing mirrors to steer an amber beam around lab barriers into the target crystal.
2. **Level 2 – Prism Challenge**: Harness a triangular dispersion prism to split a full-spectrum white beam into Amber, Violet, and Cyan wavelengths, routing each to its matching crystal.
3. **Level 3 – Amber Experiment**: Combine prisms, mirrors, and biconvex optical lenses to refract beams onto diagonals, focus coherent amber energy, clear containment obstacles, and ignite the Final Amber Master Crystal.

## Controls

- **Select Component**: Click an optical component in the **Component Selection Panel** (Mirror, Prism, or Optical Lens), then click an empty cell on the optical bench to place it.
- **Rotate Component**: Click any placed rotatable component on the board to rotate it.
- **Move / Remove**: Use the **Remove Tool** or **Right-Click** a player-placed component to return it to your inventory.
- **Keyboard Shortcuts**: `R` to rotate selected/last component, `H` for Hint, `P` or `Space` to Pause/Resume, `Esc` to cancel tool selection.

## Project Structure

```
Amber-Spectroscope/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── audio.js
│   ├── optics.js
│   ├── levels.js
│   ├── ui.js
│   └── main.js
├── assets/
│   ├── images/
│   │   ├── logo.svg
│   │   └── lab-bg.svg
│   └── audio/
│       └── tone-manifest.json
├── docs/
│   └── HOW_TO_PLAY.md
└── README.md
```

## Deployment

This project requires no backend or build step and is ready for static hosting on **GitHub Pages**.
