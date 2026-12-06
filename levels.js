/* js/levels.js — Exactly 3 handcrafted levels for Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function sampleLinearOrSmooth(pts, x) {
    if (x <= pts[0].x) return pts[0].y;
    if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y;
    let lo = 0;
    let hi = pts.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].x <= x) lo = mid;
      else hi = mid;
    }
    const p0 = pts[lo];
    const p1 = pts[hi];
    const t = Math.max(0, Math.min(1, (x - p0.x) / (p1.x - p0.x || 1)));
    const s = t * t * (3 - 2 * t);
    return p0.y + (p1.y - p0.y) * s;
  }

  /**
   * Level definitions — strictly 3 levels as specified.
   */
  const LEVEL_CONFIGS = [
    {
      id: 1,
      code: 'LVL 1',
      name: 'RAINY ROADS',
      subtitle: 'Coastal Causeway',
      description:
        'Master driving controls, navigate shallow rainwater puddles, maintain vehicle balance across gentle slopes, and avoid road hazards.',
      parTimeSec: 45,
      finishX: 9000,
      rainIntensity: 0.75,
      lightning: false,
      palette: {
        skyTop: '#162836',
        skyBottom: '#355c6e',
        mountainFar: '#1e3a47',
        mountainNear: '#214b46',
        groundTop: '#2e6b56',
        groundFill: '#1c3430',
        roadTop: '#4c5f6b',
        waterSurface: 'rgba(72, 198, 224, 0.72)',
        waterDeep: 'rgba(14, 72, 98, 0.86)'
      },
      backdropTheme: 'coastal',
      terrain: [
        { x: 0, y: 440 },
        { x: 520, y: 440 },
        { x: 860, y: 468 },   // Puddle 1 dip
        { x: 1180, y: 468 },
        { x: 1460, y: 432 },
        { x: 1850, y: 388 },  // Gentle hill
        { x: 2220, y: 440 },
        { x: 2560, y: 478 },  // Puddle 2 dip
        { x: 2980, y: 478 },
        { x: 3260, y: 432 },
        { x: 3680, y: 374 },  // Balance ramp 1
        { x: 4040, y: 436 },
        { x: 4420, y: 442 },
        { x: 4780, y: 486 },  // Deeper puddle 3
        { x: 5260, y: 486 },
        { x: 5580, y: 432 },
        { x: 6020, y: 362 },  // Balance hill 2
        { x: 6420, y: 432 },
        { x: 6840, y: 482 },  // Puddle 4
        { x: 7340, y: 482 },
        { x: 7680, y: 435 },
        { x: 8150, y: 405 },
        { x: 8550, y: 436 },
        { x: 9300, y: 436 }
      ],
      waterZones: [
        { x1: 720, x2: 1320, baseY: 446, waveAmp: 2.2, waveFreq: 0.02, waveSpeed: 2.0, currentX: 0, density: 1.0 },
        { x1: 2420, x2: 3120, baseY: 446, waveAmp: 2.6, waveFreq: 0.022, waveSpeed: 2.2, currentX: 0, density: 1.0 },
        { x1: 4620, x2: 5420, baseY: 446, waveAmp: 3.2, waveFreq: 0.024, waveSpeed: 2.3, currentX: 0, density: 1.0 },
        { x1: 6680, x2: 7520, baseY: 446, waveAmp: 3.0, waveFreq: 0.022, waveSpeed: 2.2, currentX: 0, density: 1.0 }
      ],
      staticObstaclesDef: [
        { x: 1620, kind: 'cone', width: 28, height: 26 },
        { x: 3420, kind: 'branch', width: 42, height: 22 },
        { x: 4260, kind: 'barrier', width: 34, height: 28 },
        { x: 5820, kind: 'rock', width: 36, height: 24 },
        { x: 7860, kind: 'barrier', width: 34, height: 28 }
      ],
      floatingObstaclesDef: [],
      floatingPlatformsDef: [],
      collectiblesDef: [
        { x: 950, yOffset: -42, kind: 'orb', inWater: true },
        { x: 1850, yOffset: -52, kind: 'energy', inWater: false },
        { x: 2770, yOffset: -44, kind: 'orb', inWater: true },
        { x: 3680, yOffset: -54, kind: 'repair', inWater: false },
        { x: 5020, yOffset: -46, kind: 'energy', inWater: true },
        { x: 6020, yOffset: -54, kind: 'orb', inWater: false },
        { x: 7100, yOffset: -46, kind: 'orb', inWater: true },
        { x: 8150, yOffset: -52, kind: 'repair', inWater: false }
      ],
      tips: [
        { x: 120, text: 'Hold D or → to drive forward. Use W / S to balance on slopes!' },
        { x: 750, text: 'Shallow puddles splash and add slight drag. Keep steady throttle.' },
        { x: 3320, text: 'Watch out for fallen branches and barriers ahead — slow or hop cleanly!' },
        { x: 8300, text: 'Shelter archway ahead! Maintain balance to finish Level 1.' }
      ]
    },
    {
      id: 2,
      code: 'LVL 2',
      name: 'FLOODED VILLAGE',
      subtitle: 'Submerged River Town',
      description:
        'Cross deep flooded streets where Archimedes buoyancy takes over. Dodge floating crates and logs, manage water drag, and gather energy cells.',
      parTimeSec: 65,
      finishX: 11700,
      rainIntensity: 1.0,
      lightning: false,
      palette: {
        skyTop: '#10212e',
        skyBottom: '#294c5c',
        mountainFar: '#162f3b',
        mountainNear: '#1a423e',
        groundTop: '#296050',
        groundFill: '#172b28',
        roadTop: '#465864',
        waterSurface: 'rgba(56, 189, 224, 0.78)',
        waterDeep: 'rgba(10, 58, 84, 0.90)'
      },
      backdropTheme: 'village',
      terrain: [
        { x: 0, y: 430 },
        { x: 550, y: 430 },
        { x: 900, y: 545 },   // Flooded street 1
        { x: 2050, y: 555 },
        { x: 2450, y: 425 },  // Dry cobblestone island
        { x: 2950, y: 410 },
        { x: 3350, y: 565 },  // Deep village plaza
        { x: 4750, y: 575 },
        { x: 5150, y: 420 },  // Bridge embankment
        { x: 5650, y: 385 },
        { x: 6050, y: 565 },  // Flooded market basin
        { x: 7650, y: 585 },
        { x: 8050, y: 435 },  // Raised road
        { x: 8550, y: 410 },
        { x: 8950, y: 575 },  // Final floodway
        { x: 10550, y: 570 },
        { x: 10950, y: 426 },
        { x: 12000, y: 426 }
      ],
      waterZones: [
        { x1: 680, x2: 2420, baseY: 438, waveAmp: 4.8, waveFreq: 0.02, waveSpeed: 2.4, currentX: -20, density: 1.0 },
        { x1: 3060, x2: 5120, baseY: 436, waveAmp: 5.5, waveFreq: 0.022, waveSpeed: 2.5, currentX: -35, density: 1.02 },
        { x1: 5760, x2: 8040, baseY: 438, waveAmp: 6.0, waveFreq: 0.021, waveSpeed: 2.6, currentX: -40, density: 1.02 },
        { x1: 8660, x2: 10930, baseY: 436, waveAmp: 6.2, waveFreq: 0.023, waveSpeed: 2.6, currentX: -45, density: 1.02 }
      ],
      staticObstaclesDef: [
        { x: 2700, kind: 'barrier', width: 34, height: 28 },
        { x: 5400, kind: 'rock', width: 40, height: 28 },
        { x: 8300, kind: 'branch', width: 46, height: 24 }
      ],
      floatingObstaclesDef: [
        { x: 1280, kind: 'crate', width: 44, height: 34, mass: 0.45, density: 0.48 },
        { x: 1750, kind: 'log', width: 66, height: 26, mass: 0.55, density: 0.52 },
        { x: 3680, kind: 'barrel', width: 36, height: 38, mass: 0.42, density: 0.46 },
        { x: 4240, kind: 'crate', width: 48, height: 36, mass: 0.5, density: 0.5 },
        { x: 6420, kind: 'log', width: 70, height: 28, mass: 0.6, density: 0.54 },
        { x: 7020, kind: 'crate', width: 46, height: 36, mass: 0.48, density: 0.48 },
        { x: 9400, kind: 'barrel', width: 38, height: 38, mass: 0.45, density: 0.48 },
        { x: 10020, kind: 'log', width: 68, height: 28, mass: 0.58, density: 0.54 }
      ],
      floatingPlatformsDef: [],
      collectiblesDef: [
        { x: 1080, yOffset: -36, kind: 'energy', inWater: true },
        { x: 1520, yOffset: -42, kind: 'orb', inWater: true },
        { x: 2700, yOffset: -64, kind: 'repair', inWater: false },
        { x: 3500, yOffset: -38, kind: 'energy', inWater: true },
        { x: 4000, yOffset: -42, kind: 'orb', inWater: true },
        { x: 4550, yOffset: -38, kind: 'energy', inWater: true },
        { x: 5650, yOffset: -54, kind: 'repair', inWater: false },
        { x: 6720, yOffset: -42, kind: 'orb', inWater: true },
        { x: 7400, yOffset: -38, kind: 'energy', inWater: true },
        { x: 8550, yOffset: -52, kind: 'orb', inWater: false },
        { x: 9700, yOffset: -38, kind: 'energy', inWater: true },
        { x: 10300, yOffset: -44, kind: 'repair', inWater: true }
      ],
      tips: [
        { x: 720, text: 'Entering Flooded Village! Buoyancy lifts your hull — hold Space for Hydro Surge!' },
        { x: 3200, text: 'Floating crates and logs bob on the waves. Push through gently or ride over!' },
        { x: 5900, text: 'Water resistance slows you down. Grab cyan Energy Cells to power Hydro Surge.' }
      ]
    },
    {
      id: 3,
      code: 'LVL 3',
      name: 'MONSOON SURVIVAL',
      subtitle: 'Storm Surge Canyon',
      description:
        'Brave fierce monsoon currents, moving debris, deep flooded trenches, and buoyant pontoon platforms to reach the Sanctuary Lighthouse.',
      parTimeSec: 85,
      finishX: 14400,
      rainIntensity: 1.35,
      lightning: true,
      palette: {
        skyTop: '#0b1721',
        skyBottom: '#1f3e4d',
        mountainFar: '#112530',
        mountainNear: '#153435',
        groundTop: '#245247',
        groundFill: '#122220',
        roadTop: '#3c4c57',
        waterSurface: 'rgba(56, 189, 248, 0.80)',
        waterDeep: 'rgba(7, 44, 68, 0.93)'
      },
      backdropTheme: 'storm',
      terrain: [
        { x: 0, y: 430 },
        { x: 480, y: 430 },
        { x: 820, y: 585 },   // Storm trench 1 (strong head current)
        { x: 2550, y: 595 },
        { x: 2950, y: 408 },  // Steep muddy crest
        { x: 3420, y: 372 },
        { x: 3820, y: 595 },  // Pontoon bridge crossing
        { x: 5850, y: 605 },
        { x: 6250, y: 416 },  // Rocky ridge
        { x: 6820, y: 388 },
        { x: 7220, y: 605 },  // Deep rapid + submerged boulders
        { x: 9550, y: 610 },
        { x: 10050, y: 418 }, // Balance ridge
        { x: 10520, y: 374 },
        { x: 10950, y: 610 }, // Final monsoon surge
        { x: 13150, y: 600 },
        { x: 13650, y: 422 },
        { x: 14750, y: 422 }
      ],
      waterZones: [
        { x1: 490, x2: 2910, baseY: 434, waveAmp: 7.5, waveFreq: 0.022, waveSpeed: 2.9, currentX: -115, density: 1.04 },
        { x1: 3520, x2: 6220, baseY: 434, waveAmp: 8.0, waveFreq: 0.02, waveSpeed: 3.0, currentX: -95, density: 1.04 },
        { x1: 6940, x2: 10020, baseY: 432, waveAmp: 8.5, waveFreq: 0.023, waveSpeed: 3.1, currentX: -135, density: 1.05 },
        { x1: 10640, x2: 13625, baseY: 432, waveAmp: 9.0, waveFreq: 0.024, waveSpeed: 3.2, currentX: -140, density: 1.05 }
      ],
      staticObstaclesDef: [
        // Steep ridge rocks + submerged reef rocks you can float over with Hydro Surge!
        { x: 3200, kind: 'rock', width: 38, height: 26 },
        { x: 6550, kind: 'rock', width: 42, height: 28 },
        // Submerged canyon rocks (sitting on deep floor rising close to hull waterline)
        { x: 7850, kind: 'submergedRock', width: 58, height: 142, onFloor: true },
        { x: 8950, kind: 'submergedRock', width: 58, height: 145, onFloor: true },
        { x: 10300, kind: 'barrier', width: 34, height: 28 },
        { x: 12100, kind: 'submergedRock', width: 62, height: 142, onFloor: true }
      ],
      floatingObstaclesDef: [
        { x: 1350, kind: 'log', width: 72, height: 28, mass: 0.58, density: 0.52, patrolAmp: 110, patrolSpeed: 1.4, phase: 0 },
        { x: 2100, kind: 'barrel', width: 40, height: 40, mass: 0.45, density: 0.46, patrolAmp: 90, patrolSpeed: 1.6, phase: 1.2 },
        { x: 8420, kind: 'log', width: 72, height: 28, mass: 0.6, density: 0.54, patrolAmp: 120, patrolSpeed: 1.5, phase: 0.7 },
        { x: 11550, kind: 'crate', width: 48, height: 38, mass: 0.5, density: 0.48, patrolAmp: 110, patrolSpeed: 1.7, phase: 2.1 },
        { x: 12720, kind: 'barrel', width: 40, height: 40, mass: 0.46, density: 0.46, patrolAmp: 95, patrolSpeed: 1.8, phase: 0.4 }
      ],
      floatingPlatformsDef: [
        // Buoyant pontoon rafts that sink slightly under the rover's weight!
        { x: 4250, width: 210, height: 28, mass: 1.8 },
        { x: 4820, width: 200, height: 28, mass: 1.7, driftAmp: 45, driftSpeed: 1.1, phase: 0.5 },
        { x: 5400, width: 220, height: 28, mass: 1.9 },
        { x: 11220, width: 195, height: 28, mass: 1.75 }
      ],
      collectiblesDef: [
        { x: 1050, yOffset: -40, kind: 'energy', inWater: true },
        { x: 1750, yOffset: -46, kind: 'orb', inWater: true },
        { x: 2420, yOffset: -40, kind: 'energy', inWater: true },
        { x: 3420, yOffset: -54, kind: 'repair', inWater: false },
        { x: 4520, yOffset: -48, kind: 'orb', inWater: true },
        { x: 5100, yOffset: -44, kind: 'energy', inWater: true },
        { x: 6820, yOffset: -56, kind: 'repair', inWater: false },
        { x: 7850, yOffset: -64, kind: 'orb', inWater: true },
        { x: 8650, yOffset: -40, kind: 'energy', inWater: true },
        { x: 9350, yOffset: -44, kind: 'repair', inWater: true },
        { x: 10520, yOffset: -54, kind: 'energy', inWater: false },
        { x: 12100, yOffset: -66, kind: 'orb', inWater: true },
        { x: 12950, yOffset: -42, kind: 'energy', inWater: true }
      ],
      tips: [
        { x: 650, text: 'Strong Monsoon Currents! Hold Space (Hydro Surge) + D to power upstream.' },
        { x: 3950, text: 'Pontoon Platforms dip under your weight via Archimedes buoyancy. Balance carefully!' },
        { x: 7500, text: 'Submerged reef rocks ahead — trigger Hydro Surge to raise your hull above them!' },
        { x: 13500, text: 'Sanctuary Lighthouse in sight! Bring the MK-IV home!' }
      ]
    }
  ];

  function getLevelConfig(levelId) {
    return LEVEL_CONFIGS.find((l) => l.id === levelId) || LEVEL_CONFIGS[0];
  }

  function buildRuntimeLevel(levelId) {
    const cfg = getLevelConfig(levelId);
    const startX = 180;
    const startGroundY = sampleLinearOrSmooth(cfg.terrain, startX);

    const staticObstacles = cfg.staticObstaclesDef.map((o) => {
      const gy = sampleLinearOrSmooth(cfg.terrain, o.x);
      return {
        x: o.x,
        y: gy - o.height * 0.5 + 4,
        width: o.width,
        height: o.height,
        kind: o.kind,
        knocked: false,
        vx: 0,
        vy: 0,
        angle: 0,
        omega: 0
      };
    });

    const findWaterBaseY = (x) => {
      const z = cfg.waterZones.find((w) => x >= w.x1 && x <= w.x2);
      return z ? z.baseY : sampleLinearOrSmooth(cfg.terrain, x);
    };

    const floatingObstacles = cfg.floatingObstaclesDef.map((o) => ({
      x: o.x,
      homeX: o.x,
      y: findWaterBaseY(o.x) - 2,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      width: o.width,
      height: o.height,
      mass: o.mass,
      density: o.density,
      kind: o.kind,
      patrolAmp: o.patrolAmp || 0,
      patrolSpeed: o.patrolSpeed || 1.2,
      phase: o.phase || 0
    }));

    const floatingPlatforms = cfg.floatingPlatformsDef.map((p) => ({
      x: p.x,
      homeX: p.x,
      y: findWaterBaseY(p.x) - 4,
      vy: 0,
      angle: 0,
      omega: 0,
      width: p.width,
      height: p.height,
      mass: p.mass,
      driftAmp: p.driftAmp || 0,
      driftSpeed: p.driftSpeed || 1.0,
      phase: p.phase || 0
    }));

    const collectibles = cfg.collectiblesDef.map((c) => {
      const baseY = c.inWater ? findWaterBaseY(c.x) : sampleLinearOrSmooth(cfg.terrain, c.x);
      return {
        x: c.x,
        y: baseY + c.yOffset,
        baseY: baseY + c.yOffset,
        kind: c.kind,
        collected: false,
        phase: Math.random() * Math.PI * 2
      };
    });

    return {
      config: {
        ...cfg,
        staticObstacles
      },
      startX,
      startY: startGroundY - 40,
      staticObstacles,
      floatingObstacles,
      floatingPlatforms,
      collectibles,
      triggeredTips: new Set()
    };
  }

  MA.levels = {
    ALL: LEVEL_CONFIGS,
    getLevelConfig,
    buildRuntimeLevel
  };
})(window);
