/* js/physics.js — Vehicle suspension, Archimedes buoyancy, hydrodynamics & collisions */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const CONSTANTS = {
    GRAVITY: 760,           // px/s^2
    PX_PER_METER: 18,       // horizontal distance scale
    WATER_PX_PER_METER: 40, // vertical water depth display scale
    WHEEL_RADIUS: 15,
    WHEEL_BASE_HALF: 37,
    WHEEL_OFFSET_Y: 20,
    HULL_HALF_LEN: 54,
    MAX_SUB_DRAFT: 38,
    BUOYANCY_FORCE_SCALE: 2050, // Fb = rho * g * displaced_volume
    SPRING_K: 115,
    SPRING_DAMP: 14,
    INERTIA: 1400,
    VEHICLE_MASS: 1.0
  };

  MA.CONSTANTS = CONSTANTS;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function createVehicle(startX, startY) {
    return {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      wheelRotation: 0,
      rearCompression: 0,
      frontCompression: 0,
      grounded: false,
      inWater: false,
      submergedRatio: 0,
      buoyancyPct: 0,
      waterDepthMeters: 0,
      currentForceX: 0,
      condition: 100,
      energy: 100,
      surgeActive: false,
      invulnTimer: 0,
      capsizeTimer: 0,
      splashCooldown: 0,
      wheelContacts: [false, false],
      pontoonInflation: 0
    };
  }

  /**
   * Samples interpolated terrain height from level terrain nodes.
   */
  function getTerrainY(level, x) {
    const pts = level.terrain;
    if (!pts || pts.length === 0) return 440;
    if (x <= pts[0].x) return pts[0].y;
    const last = pts[pts.length - 1];
    if (x >= last.x) return last.y;

    // Binary search for segment
    let lo = 0;
    let hi = pts.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].x <= x) lo = mid;
      else hi = mid;
    }
    const p0 = pts[lo];
    const p1 = pts[hi];
    const span = p1.x - p0.x || 1;
    const t = clamp((x - p0.x) / span, 0, 1);
    // Smoothstep blend for organic roads & basins
    const s = t * t * (3 - 2 * t);
    return p0.y + (p1.y - p0.y) * s;
  }

  function getTerrainNormal(level, x) {
    const dx = 6;
    const y1 = getTerrainY(level, x - dx);
    const y2 = getTerrainY(level, x + dx);
    const tx = dx * 2;
    const ty = y2 - y1;
    const len = Math.hypot(tx, ty) || 1;
    // Normal pointing upward (negative y in canvas)
    return {
      nx: ty / len,
      ny: -tx / len,
      tx: tx / len,
      ty: ty / len
    };
  }

  /**
   * Returns active water zone & animated wave surface Y at world X, or null if dry.
   */
  function getWaterSample(level, x, time) {
    for (let i = 0; i < level.waterZones.length; i++) {
      const z = level.waterZones[i];
      if (x >= z.x1 && x <= z.x2) {
        const amp = z.waveAmp || 4;
        const freq = z.waveFreq || 0.022;
        const speed = z.waveSpeed || 2.2;
        // Edge taper so water enters puddles smoothly
        const edgeDist = Math.min(x - z.x1, z.x2 - x);
        const edgeFactor = clamp(edgeDist / 40, 0.15, 1);
        const wave =
          (Math.sin(x * freq + time * speed) * 0.68 +
            Math.sin(x * freq * 1.9 - time * speed * 1.35) * 0.32) *
          amp *
          edgeFactor;

        return {
          zone: z,
          surfaceY: z.baseY + wave,
          currentX: z.currentX || 0,
          density: z.density || 1.0
        };
      }
    }
    return null;
  }

  /**
   * Finds highest supporting surface at world X: terrain or floating pontoon platforms.
   */
  function getSupportingSurface(level, state, x, wheelY) {
    const groundY = getTerrainY(level, x);
    const norm = getTerrainNormal(level, x);
    let best = {
      y: groundY,
      nx: norm.nx,
      ny: norm.ny,
      tx: norm.tx,
      ty: norm.ty,
      platform: null
    };

    const platforms = state.floatingPlatforms;
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      const halfW = p.width * 0.5;
      if (x >= p.x - halfW && x <= p.x + halfW) {
        const localX = x - p.x;
        const topY = p.y - p.height * 0.5 + localX * Math.sin(p.angle);
        // Only support if wheel is near or above platform top (prevents snapping from far below)
        if (topY < best.y && wheelY <= topY + 26) {
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          best = {
            y: topY,
            nx: sin,
            ny: -cos,
            tx: cos,
            ty: sin,
            platform: p
          };
        }
      }
    }

    return best;
  }

  function applyDamage(vehicle, amount, particles) {
    if (vehicle.invulnTimer > 0 || amount <= 0) return;
    vehicle.condition = clamp(vehicle.condition - amount, 0, 100);
    vehicle.invulnTimer = 0.35;
    if (MA.audio) MA.audio.playImpact(clamp(amount / 18, 0.2, 1));
    if (particles) {
      for (let i = 0; i < 10; i++) {
        particles.push({
          kind: 'spark',
          x: vehicle.x + (Math.random() - 0.5) * 40,
          y: vehicle.y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 220,
          vy: -60 - Math.random() * 140,
          life: 0.45,
          maxLife: 0.45,
          size: 3 + Math.random() * 2
        });
      }
    }
  }

  function spawnSplash(particles, x, y, count, intensity) {
    if (!particles) return;
    const n = Math.min(count, 16);
    for (let i = 0; i < n; i++) {
      particles.push({
        kind: 'splash',
        x: x + (Math.random() - 0.5) * 28,
        y: y,
        vx: (Math.random() - 0.5) * 140 * intensity,
        vy: (-70 - Math.random() * 150) * intensity,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        size: 2.5 + Math.random() * 3
      });
    }
  }

  /**
   * Updates floating platforms & floating obstacles using Archimedes buoyancy.
   */
  function stepFloatingBodies(level, state, dt) {
    const t = state.time;

    // Floating pontoon platforms (Level 3, etc.)
    for (let i = 0; i < state.floatingPlatforms.length; i++) {
      const p = state.floatingPlatforms[i];
      const water = getWaterSample(level, p.x, t);
      if (water) {
        const bottomY = p.y + p.height * 0.5;
        const submerged = clamp(bottomY - water.surfaceY, 0, p.height);
        const displacedRatio = submerged / p.height;
        // Buoyancy vs weight (platform density ~ 0.42 so it floats high and dips under rover)
        const weight = p.mass * CONSTANTS.GRAVITY;
        const buoyantForce = (weight / 0.42) * displacedRatio * water.density;
        const netFy = weight - buoyantForce - p.vy * 4.8 * p.mass;
        p.vy += (netFy / p.mass) * dt;
        p.y += p.vy * dt;

        // Wave slope gentle pitch + spring back to level
        const leftW = getWaterSample(level, p.x - p.width * 0.35, t);
        const rightW = getWaterSample(level, p.x + p.width * 0.35, t);
        let waveSlope = 0;
        if (leftW && rightW) {
          waveSlope = Math.atan2(rightW.surfaceY - leftW.surfaceY, p.width * 0.7);
        }
        p.omega += ((waveSlope - p.angle) * 14 - p.omega * 5.2) * dt;
        p.angle = clamp(p.angle + p.omega * dt, -0.32, 0.32);

        // Optional horizontal tether oscillation
        if (p.driftAmp) {
          p.x = p.homeX + Math.sin(t * (p.driftSpeed || 1.1) + (p.phase || 0)) * p.driftAmp;
        }
      }
    }

    // Floating obstacles (crates, barrels, drifting logs, moving buoys)
    for (let i = 0; i < state.floatingObstacles.length; i++) {
      const o = state.floatingObstacles[i];
      const water = getWaterSample(level, o.x, t);
      if (water) {
        const bottomY = o.y + o.height * 0.5;
        const submerged = clamp(bottomY - water.surfaceY, 0, o.height);
        const displacedRatio = submerged / o.height;
        const density = o.density || 0.52;
        const weight = o.mass * CONSTANTS.GRAVITY;
        const buoyantForce = (weight / density) * displacedRatio * water.density;
        const netFy = weight - buoyantForce - o.vy * 4.5 * o.mass;
        o.vy += (netFy / o.mass) * dt;
        o.y += o.vy * dt;

        if (o.patrolAmp) {
          o.x = o.homeX + Math.sin(t * (o.patrolSpeed || 1.3) + (o.phase || 0)) * o.patrolAmp;
          o.vx = Math.cos(t * (o.patrolSpeed || 1.3) + (o.phase || 0)) * o.patrolAmp * (o.patrolSpeed || 1.3);
        } else {
          // Gentle water bobbing near homeX, clamped inside its water zone
          const restoreFx = (o.homeX - o.x) * 1.4;
          o.vx += (restoreFx - o.vx * 2.6) * dt;
          o.x = clamp(o.x + o.vx * dt, water.zone.x1 + o.width * 0.5, water.zone.x2 - o.width * 0.5);
        }

        const waveTilt = Math.sin(o.x * 0.03 + t * 2.4) * 0.14;
        o.omega += ((waveTilt - o.angle) * 8 - o.omega * 4) * dt;
        o.angle = clamp(o.angle + o.omega * dt, -0.5, 0.5);
      }
    }
  }

  /**
   * Main physics sub-step for the Archimedes MK-IV rover.
   */
  function stepVehicle(level, state, input, dt) {
    const v = state.vehicle;
    const c = CONSTANTS;

    if (v.invulnTimer > 0) v.invulnTimer = Math.max(0, v.invulnTimer - dt);
    if (v.splashCooldown > 0) v.splashCooldown = Math.max(0, v.splashCooldown - dt);

    // Buoyancy Surge state
    const wantsSurge = Boolean(input.surge) && v.energy > 1;
    v.surgeActive = wantsSurge;
    if (wantsSurge) {
      v.energy = Math.max(0, v.energy - 24 * dt);
      v.pontoonInflation = Math.min(1, v.pontoonInflation + 6 * dt);
    } else {
      // Slow passive trickle regeneration so player never gets permanently soft-locked
      v.energy = Math.min(100, v.energy + 3.2 * dt);
      v.pontoonInflation = Math.max(0, v.pontoonInflation - 4 * dt);
    }

    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);

    let fx = 0;
    let fy = c.VEHICLE_MASS * c.GRAVITY;
    let torque = 0;

    // 1. Suspension & Wheel-Ground Forces (2 wheels)
    const wheelOffsets = [-c.WHEEL_BASE_HALF, c.WHEEL_BASE_HALF];
    const compressions = [0, 0];
    let anyWheelGrounded = false;
    let avgSlopeTx = cos;
    let avgSlopeTy = sin;

    for (let i = 0; i < 2; i++) {
      const lx = wheelOffsets[i];
      const ly = c.WHEEL_OFFSET_Y;
      const wx = v.x + lx * cos - ly * sin;
      const wy = v.y + lx * sin + ly * cos;

      const surf = getSupportingSurface(level, state, wx, wy);
      const wheelBottom = wy + c.WHEEL_RADIUS;
      const penetration = wheelBottom - surf.y;

      if (penetration > 0) {
        anyWheelGrounded = true;
        v.wheelContacts[i] = true;
        compressions[i] = clamp(penetration, 0, 16);

        // Velocity at wheel contact point
        const rx = wx - v.x;
        const ry = wy - v.y;
        const pvx = v.vx - v.omega * ry;
        const pvy = v.vy + v.omega * rx;
        const vn = pvx * surf.nx + pvy * surf.ny;

        const normalMag = clamp(
          c.SPRING_K * Math.min(penetration, 18) - c.SPRING_DAMP * vn,
          0,
          1050
        );
        const fnx = surf.nx * normalMag;
        const fny = surf.ny * normalMag;

        fx += fnx;
        fy += fny;
        torque += (rx * fny - ry * fnx) * 0.55;

        // Transfer downward load onto floating pontoon platform if resting on one
        if (surf.platform) {
          surf.platform.vy += (normalMag * 0.42 / surf.platform.mass) * dt;
        }

        // Tangential traction & rolling resistance
        const vt = pvx * surf.tx + pvy * surf.ty;
        const waterHere = getWaterSample(level, wx, state.time);
        const tractionMul = waterHere ? 0.65 : 1.0;

        let driveAccel = 0;
        if (input.right) driveAccel += 640 * tractionMul;
        if (input.left) driveAccel -= 520 * tractionMul;

        // Rolling damping + brake when holding opposite direction
        const rollDamp = -vt * (input.left || input.right ? 1.15 : 2.3);
        const fTan = driveAccel + rollDamp;
        fx += surf.tx * fTan;
        fy += surf.ty * fTan;

        avgSlopeTx = surf.tx;
        avgSlopeTy = surf.ty;

        // Hard bottom-out impact damage
        if (penetration > 22 && vn < -260) {
          applyDamage(v, clamp((-vn - 240) * 0.04, 3, 18), state.particles);
        }
      } else {
        v.wheelContacts[i] = false;
      }
    }

    v.rearCompression = compressions[0];
    v.frontCompression = compressions[1];
    v.grounded = anyWheelGrounded;

    // 2. Archimedes Buoyancy & Hydrodynamic Drag across 5 Hull Stations
    const stationOffsets = [-46, -23, 0, 23, 46];
    let totalSubmerged = 0;
    let maxDepthPx = 0;
    let avgCurrentX = 0;
    let waterSamples = 0;
    let totalBuoyantForce = 0;

    const surgeMultiplier = 1 + 0.85 * v.pontoonInflation;

    for (let i = 0; i < stationOffsets.length; i++) {
      const lx = stationOffsets[i];
      const ly = 10; // hull waterline keel offset
      const sx = v.x + lx * cos - ly * sin;
      const sy = v.y + lx * sin + ly * cos;

      const water = getWaterSample(level, sx, state.time);
      if (water) {
        waterSamples++;
        avgCurrentX += water.currentX;
        const groundAtStation = getTerrainY(level, sx);
        const depthAtStation = Math.max(0, groundAtStation - water.surfaceY);
        if (depthAtStation > maxDepthPx) maxDepthPx = depthAtStation;

        const subPx = clamp(sy - water.surfaceY, 0, c.MAX_SUB_DRAFT);
        if (subPx > 0) {
          const subFrac = subPx / c.MAX_SUB_DRAFT;
          totalSubmerged += subFrac;

          // Archimedes principle: upward Fb = rho * g * displaced_volume
          const fb =
            (c.BUOYANCY_FORCE_SCALE / stationOffsets.length) *
            subFrac *
            water.density *
            surgeMultiplier;

          totalBuoyantForce += fb;
          fy -= fb;

          const rx = sx - v.x;
          // Buoyancy acts vertically upward (0, -fb) at rx -> torque = rx * (-fb)
          torque += rx * -fb * 1.15;
        }
      }
    }

    const prevInWater = v.inWater;
    v.submergedRatio = clamp(totalSubmerged / stationOffsets.length, 0, 1);
    v.inWater = v.submergedRatio > 0.04;
    v.waterDepthMeters = maxDepthPx / c.WATER_PX_PER_METER;
    v.buoyancyPct = Math.round(
      clamp((totalBuoyantForce / (c.VEHICLE_MASS * c.GRAVITY)) * 100, 0, 160)
    );
    v.currentForceX = waterSamples > 0 ? avgCurrentX / waterSamples : 0;

    // Splash sound & particles on water entry
    if (!prevInWater && v.inWater && v.splashCooldown <= 0 && (v.vy > 70 || Math.abs(v.vx) > 90)) {
      spawnSplash(state.particles, v.x, v.y + 12, 12, clamp(Math.abs(v.vy) / 220 + 0.5, 0.5, 1.4));
      if (MA.audio) MA.audio.playSplash(clamp(Math.abs(v.vy) / 300, 0.3, 1));
      v.splashCooldown = 0.25;
    }

    // Hydrodynamic drag & amphibious propeller propulsion
    if (v.submergedRatio > 0.02) {
      const relVx = v.vx - v.currentForceX;
      // Water resistance increases strongly with submerged hull area
      const dragX = -(relVx * 2.6 + relVx * Math.abs(relVx) * 0.0045) * v.submergedRatio;
      const dragY = -(v.vy * 4.8) * v.submergedRatio;
      fx += dragX;
      fy += dragY;

      // Angular water damping stabilizes bobbing
      torque -= v.omega * 2900 * v.submergedRatio;

      // Hydro-jet propulsion when submerged (slower than road, boosted by Surge)
      const jetPower = (380 + 180 * v.pontoonInflation) * Math.min(1, v.submergedRatio * 2.5);
      if (input.right) fx += jetPower;
      if (input.left) fx -= jetPower * 0.78;

      // Continuous wake splashes while moving fast in water
      if (Math.abs(relVx) > 85 && Math.random() < 0.35) {
        spawnSplash(state.particles, v.x - Math.sign(v.vx) * 42, v.y + 8, 2, 0.55);
      }
    }

    // 3. Player Pitch / Balance Control + Gentle Gyro Stabilizer
    const pitchInput = (input.tiltDown ? 1 : 0) - (input.tiltUp ? 1 : 0);
    const pitchPower = anyWheelGrounded ? 2200 : 3400;
    torque += pitchInput * pitchPower;

    // Stabilizing spring keeps amphibious rover balanced while leaving skill-based pitch control
    const targetAngle = anyWheelGrounded ? Math.atan2(avgSlopeTy, avgSlopeTx) : 0;
    const angleErr = clamp(targetAngle - v.angle, -1.2, 1.2);
    if (pitchInput === 0) {
      torque += angleErr * (v.inWater ? 2400 : 1500);
    } else if (Math.abs(v.angle) > 0.75) {
      torque += angleErr * 1600;
    }

    // Air / general angular damping
    torque -= v.omega * (anyWheelGrounded ? 2200 : 1450);

    // 4. Integrate Velocities & Position
    v.vx = clamp(v.vx + (fx / c.VEHICLE_MASS) * dt, -560, 560);
    v.vy = clamp(v.vy + (fy / c.VEHICLE_MASS) * dt, -560, 560);
    v.omega = clamp(v.omega + (torque / c.INERTIA) * dt, -4.5, 4.5);

    v.x += v.vx * dt;
    v.y += v.vy * dt;
    v.angle += v.omega * dt;

    // Normalize angle to [-PI, PI]
    while (v.angle > Math.PI) v.angle -= Math.PI * 2;
    while (v.angle < -Math.PI) v.angle += Math.PI * 2;

    // Clamp world horizontal boundaries
    if (v.x < 80) {
      v.x = 80;
      v.vx = Math.max(0, v.vx);
    }

    // Wheel rotation animation
    const speedAlongHeading = v.vx * cos + v.vy * sin;
    v.wheelRotation += (speedAlongHeading / c.WHEEL_RADIUS) * dt;

    // 5. Hull / Roof Collision Check against terrain (prevents clipping on hills or capsizing)
    const hullCheckPoints = [
      { lx: -48, ly: -16, isRoof: true },
      { lx: 0, ly: -22, isRoof: true },
      { lx: 48, ly: -16, isRoof: true },
      { lx: -48, ly: 14, isRoof: false },
      { lx: 48, ly: 14, isRoof: false }
    ];
    for (let i = 0; i < hullCheckPoints.length; i++) {
      const pt = hullCheckPoints[i];
      const px = v.x + pt.lx * cos - pt.ly * sin;
      const py = v.y + pt.lx * sin + pt.ly * cos;
      const gy = getTerrainY(level, px);
      if (py > gy) {
        const pen = py - gy;
        v.y -= pen * 0.85;
        if (v.vy > 0) v.vy *= -0.25;
        if (pt.isRoof && Math.abs(v.angle) > 1.75) {
          applyDamage(v, 14 * dt * 2.2, state.particles);
        }
      }
    }

    // Capsize timer (if upside down for too long)
    if (Math.abs(v.angle) > 2.15) {
      v.capsizeTimer += dt;
      applyDamage(v, (v.inWater ? 14 : 9) * dt, null);
    } else {
      v.capsizeTimer = Math.max(0, v.capsizeTimer - dt * 2);
    }

    // 6. Collisions with Floating Obstacles (Archimedes displacement & ride-over)
    for (let i = 0; i < state.floatingObstacles.length; i++) {
      const o = state.floatingObstacles[i];
      if (o.hitCooldown > 0) o.hitCooldown = Math.max(0, o.hitCooldown - dt);

      const dx = v.x - o.x;
      const dy = v.y - o.y;
      const hitW = 48 + o.width * 0.42;
      const hitH = 22 + o.height * 0.42;
      if (Math.abs(dx) < hitW && Math.abs(dy) < hitH) {
        const overlapY = hitH - Math.abs(dy);
        const relVx = Math.abs(v.vx - o.vx);

        // Rover's weight pushes the floating crate/log deeper into the water while riding over it
        o.vy = Math.min(110, o.vy + 180 * dt);
        o.y += 0.45;
        v.y -= Math.min(overlapY * 0.2, 3);
        v.vy = Math.min(v.vy, 15);
        v.vx *= 0.992;

        // Subtle pitch wave nudge on contact
        const nudge = (dx < 0 ? -1 : 1) * 1.2 * dt;
        v.omega = clamp(v.omega + nudge, -1.5, 1.5);

        if (relVx > 115 && (!o.hitCooldown || o.hitCooldown <= 0)) {
          o.hitCooldown = 0.75;
          v.vx *= 0.78;
          applyDamage(v, clamp((relVx - 95) * 0.045, 4, 11), state.particles);
        }
      }
    }

    // 7. Collisions with Static Obstacles (cones, branches, barriers, rocks, submerged reefs)
    for (let i = 0; i < state.staticObstacles.length; i++) {
      const s = state.staticObstacles[i];
      if (s.knocked) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += c.GRAVITY * dt;
        s.angle += s.omega * dt;
        continue;
      }

      const vLeft = v.x - 46;
      const vRight = v.x + 46;
      const vTop = v.y - 22;
      const vBottom = v.y + 28;

      const sLeft = s.x - s.width * 0.45;
      const sRight = s.x + s.width * 0.45;
      const sTop = s.y - s.height * 0.5;
      const sBottom = s.y + s.height * 0.5;

      if (vRight > sLeft && vLeft < sRight && vBottom > sTop && vTop < sBottom) {
        const impactSpeed = Math.hypot(v.vx, v.vy);

        if (s.kind === 'cone' || s.kind === 'branch' || s.kind === 'barrier') {
          // Knockable road hazard: slows vehicle, applies moderate damage, tumbles away
          s.knocked = true;
          s.vx = Math.max(140, Math.abs(v.vx) * 0.85) * (v.vx >= 0 ? 1 : -1);
          s.vy = -210;
          s.omega = (v.vx >= 0 ? 1 : -1) * 7;
          s.angle = 0;
          v.vx *= 0.62;
          v.vy = Math.min(v.vy, -45);
          if (impactSpeed > 75) {
            applyDamage(v, clamp(impactSpeed * 0.038, 4, 12), state.particles);
          }
        } else {
          // Solid rock or submerged reef
          const overlapX = Math.min(vRight - sLeft, sRight - vLeft);
          const overlapY = vBottom - sTop;
          const climbLimit = s.kind === 'submergedRock' ? 22 : 40;

          if (overlapY <= climbLimit || overlapY < overlapX) {
            // Ride up over top of rock / reef
            v.y -= Math.min(overlapY, 14);
            v.vy = Math.min(v.vy, -85);
            v.vx *= 0.90;
            if (impactSpeed > 140) {
              applyDamage(v, 5, state.particles);
            }
          } else {
            const dir = v.x < s.x ? -1 : 1;
            v.x += dir * overlapX;
            v.vx = -v.vx * 0.28 + dir * 35;
            v.vy = Math.min(v.vy, -110);
            v.omega += dir * 0.65;
            if (impactSpeed > 85) {
              applyDamage(v, clamp((impactSpeed - 65) * 0.055, 5, 16), state.particles);
            }
          }
        }
      }
    }

    // 8. Collectibles pickup
    for (let i = 0; i < state.collectibles.length; i++) {
      const item = state.collectibles[i];
      if (item.collected) continue;
      const dist = Math.hypot(v.x - item.x, v.y - item.y);
      if (dist < 56) {
        item.collected = true;
        if (item.kind === 'energy') {
          v.energy = Math.min(100, v.energy + 38);
          state.score += 100;
          state.collectedCount++;
        } else if (item.kind === 'repair') {
          v.condition = Math.min(100, v.condition + 28);
          state.score += 120;
          state.collectedCount++;
        } else {
          // Archimedes Research Orb
          state.score += 200;
          state.collectedCount++;
        }

        if (MA.audio) MA.audio.playCollect(item.kind);
        for (let k = 0; k < 10; k++) {
          state.particles.push({
            kind: item.kind,
            x: item.x,
            y: item.y,
            vx: (Math.random() - 0.5) * 180,
            vy: -40 - Math.random() * 140,
            life: 0.55,
            maxLife: 0.55,
            size: 3.5
          });
        }
      }
    }
  }

  MA.physics = {
    createVehicle,
    getTerrainY,
    getTerrainNormal,
    getWaterSample,
    stepFloatingBodies,
    stepVehicle
  };
})(window);
