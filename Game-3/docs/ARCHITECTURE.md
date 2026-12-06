# Monsoon Archimedes — Technical Architecture

## Module Overview

- **`js/levels.js` (`MA.levels`)**: Defines the 3 levels (`RAINY ROADS`, `FLOODED VILLAGE`, `MONSOON SURVIVAL`), terrain control nodes, animated water zones (with wave amplitude, frequency, density, and `currentX`), static obstacles, floating obstacles, floating pontoon platforms, and collectibles.
- **`js/physics.js` (`MA.physics`)**: Runs two fixed sub-steps per frame (`subDt = dt / 2`):
  - **Suspension**: Dual wheel ray/penetration spring-damper against terrain and dynamic floating platforms.
  - **Archimedes Buoyancy**: 5 hull keel stations compute submerged depth relative to the animated water wave surface, applying upward force and restoring torque.
  - **Floating Bodies**: Floating crates, logs, barrels, and pontoon rafts independently simulate Archimedes buoyancy, wave tilt, and bidirectional load transfer with the rover.
- **`js/renderer.js` (`MA.GameRenderer`)**: Renders parallax monsoon skies, storm lightning, backdrop village/coastal silhouettes, terrain layers, translucent wave overlays with current chevrons, the amphibious rover MK-IV (with inflating pontoons and spinning paddle-tread wheels), particles, and screen-space wind-driven rain.
- **`js/audio.js` (`MA.audio`)**: Synthesizes rain noise, pentatonic background music, pitch-modulated engine hum, water churn, splashes, pickups, collisions, and victory/game-over stingers via Web Audio API.
- **`js/ui.js` (`MA.UIManager`)**: Manages overlays (Main Menu, Level Select, Instructions, Pause, Level Complete, Game Over, Victory) and live HUD telemetry (Condition, Hydro Surge, Distance, Speed, Water Depth, Buoyancy %, Score, Timer).
- **`js/main.js` (`MA.app`)**: Coordinates input state, `localStorage` best-score persistence, camera tracking, win/loss conditions, and the `requestAnimationFrame` loop.
