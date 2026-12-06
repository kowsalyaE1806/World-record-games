# Monsoon Archimedes — Gameplay & Physics Guide

## Archimedes' Principle in Action

The amphibious rover **MK-IV** calculates buoyancy dynamically across 5 hull keel stations every physics sub-step (`dt / 2`):

- **Displaced Volume**: Each station measures submerged depth beneath the animated wave surface (`getWaterSample`).
- **Buoyant Lift**: Upward buoyant force scales with fluid density and submerged hull depth ($F_b = \rho \cdot g \cdot V_{\text{sub}}$).
- **Restoring Pitch Torque**: If the front of the hull dips deeper than the rear, stronger upward buoyancy at the bow creates a restoring counter-clockwise torque that helps stabilize the rover in waves.
- **Hydro Surge (`Space`)**: Inflates auxiliary side pontoons, increasing displaced volume by up to **85%** and lifting the hull higher over submerged rocks and strong opposing currents.

## Sector Breakdown

| Sector | Name | Distance | Par Time | Key Mechanics |
| --- | --- | --- | --- | --- |
| Level 1 | Rainy Roads | 500 m | 45 s | Road driving, shallow puddles, gentle slopes, cones & barriers |
| Level 2 | Flooded Village | 650 m | 65 s | Deep flooded streets, floating crates/logs/barrels, water drag, energy cells |
| Level 3 | Monsoon Survival | 800 m | 85 s | Strong opposing currents, floating pontoon platforms, moving hazards, submerged reef rocks |

## Collectibles

- **Energy Cells (Cyan)**: Restore `+38%` Hydro Surge energy and award `+100` points.
- **Repair Kits (Green)**: Restore `+28%` vehicle condition and award `+120` points.
- **Research Orbs (Gold)**: Award `+200` bonus points.
