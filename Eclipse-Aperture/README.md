# Eclipse Aperture (G1070)

**Eclipse Aperture** is a 2D HTML5 Canvas cosmic strategy puzzle game built with pure HTML5, CSS3, and Vanilla JavaScript. Position celestial bodies along their orbital paths, steer sunlight past cosmic obstacles through ancient Target Apertures, and align exact solar and lunar eclipse shadow patterns.

---

## Features

- **Real-Time 2D Optics & Shadows:** Dynamic traced starlight rays, glowing Aperture energy beams, and analytical **Umbra** & **Penumbra** shadow cones.
- **3 Progressive Puzzle Sectors:**
  1. **Level 1 – Solar Alignment** (*Solar Eclipse*, Introductory, Par 3 moves): Learn orbital alignment by channeling sunlight through the Target Aperture and placing the Moon between the Aperture and Earth.
  2. **Level 2 – Lunar Shadow Challenge** (*Lunar Eclipse*, Intermediate, 10-move limit, Par 3 moves): Navigate around asteroid obstacles and adjust Earth's position (which carries the Moon's orbital ring) to cast Earth's shadow onto the Moon.
  3. **Level 3 – Eclipse Master** (*Reflected Solar Eclipse*, Master, 6-move limit, Par 4 moves): Bounce sunlight off the **Solar Reflector Satellite** around an Obsidian Barrier through a narrow 36° Target Aperture and align a Solar Eclipse within limited moves.
- **Desktop & Mobile Touch Controls:** Works with both mouse and touch via unified pointer events—click/tap to select and place on an alignment node, or drag and snap directly along orbital tracks.
- **Space-Themed Interface & Audio:** Deep-space animated starfield, glowing celestial bodies, synthesized Web Audio API sound effects with mute toggle, smart contextual hints, live alignment telemetry, Pause/Resume overlay, and Victory summary screen.
- **Persistent Progress:** Saves unlocked levels, best scores, star ratings (`0–3` stars per sector), and audio preference in `localStorage` (`eclipse_aperture_progress_v1`), with level locking enforced.

---

## Project Structure

```text
Eclipse-Aperture/
├── index.html          # Game screens, HUD, telemetry bar, and modals
├── style.css           # Responsive cosmic theme for desktop and mobile
├── script.js           # Ray-optics solver, levels, rendering, audio, and state
├── README.md           # Project documentation
└── assets/
    ├── favicon.svg
    ├── logo-emblem.svg
    ├── solar-icon.svg
    ├── lunar-icon.svg
    └── master-icon.svg
```

---

## How to Play

1. **Open the Game:** Open `index.html` directly in any modern web browser (no build step, Node.js, or backend server required), or serve the `Eclipse-Aperture/` folder with any static HTTP server.
2. **Move Celestial Bodies:**
   - **Click / Tap:** Select the **Sun**, **Earth**, **Moon**, or **Solar Reflector**, then click/tap any glowing orbital node on its track.
   - **Drag & Snap:** Drag any movable object directly toward an orbital alignment point and release to snap.
3. **Solve the Alignment:**
   - Direct unobstructed sunlight cleanly through the **Target Aperture** (`Aperture Lit ✓`).
   - Align the required eclipse shadow (**Moon shadows Earth** for Solar Eclipses in Levels 1 & 3; **Earth shadows Moon** for the Lunar Eclipse in Level 2).
4. **Watch Your Moves:** Levels 2 and 3 enforce move limits. Faster solutions near Par earn higher efficiency bonuses and up to **3 Stars** per level.

---

## Controls & Shortcuts

| Input | Action |
| :--- | :--- |
| **Click / Tap Object + Node** | Move celestial body to alignment node |
| **Drag & Drop** | Glide celestial body and snap to nearest node |
| **`Esc` or `P`** | Pause / Resume game (or close How to Play modal) |
| **`R`** | Restart current level |

---

## Technologies Used

- **HTML5** & **HTML5 2D Canvas**
- **CSS3** (responsive layout, glassmorphism UI, keyframe animations)
- **Vanilla JavaScript (ES6+)** (2D ray-circle / ray-segment optics, shadow geometry, `requestAnimationFrame` loop)
- **Web Audio API** (procedural cosmic sound effects)
- **Web Storage API (`localStorage`)** (client-side campaign progress persistence)
