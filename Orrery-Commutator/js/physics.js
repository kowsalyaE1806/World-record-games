/**
 * 2D Orbital Physics & Collision Engine for Orrery Commutator.
 * Supports sub-stepped ball dynamics, concentric rotating arc rings with gates,
 * rounded brass end-caps, orbiting gear barriers, switches, bumpers, boost pads, and target detection.
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;

  /**
   * Normalize an angle in radians into the canonical [0, 2π) range.
   * @param {number} a
   * @returns {number}
   */
  function normAngle(a) {
    let res = a % TAU;
    if (res < 0) res += TAU;
    return res;
  }

  /**
   * Check whether a given angle lies inside a possibly wrap-around circular arc [start, end].
   * @param {number} angle
   * @param {number} start
   * @param {number} end
   * @returns {boolean}
   */
  function isAngleInArc(angle, start, end) {
    const a = normAngle(angle);
    const s = normAngle(start);
    const e = normAngle(end);
    if (s <= e) {
      return a >= s && a <= e;
    }
    return a >= s || a <= e;
  }

  /**
   * Clamp a numeric value within [min, max].
   * @param {number} val
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function resolveCircleBounce(ball, cx, cy, cr, restitution = 0.84) {
    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.r + cr;
    if (dist >= minDist || dist === 0) return null;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
      return Math.abs(vn);
    }
    return 0;
  }

  function getGapState(gap, gates) {
    if (!gap.gateId) return true; // open by default
    const gate = gates[gap.gateId];
    return gate ? !!gate.open : false;
  }

  function getObstacleWorldPos(obs) {
    if (obs.kind === 'orbit') {
      return {
        x: Math.cos(obs.angle) * obs.orbitRadius,
        y: Math.sin(obs.angle) * obs.orbitRadius,
      };
    }
    if (obs.kind === 'oscillate') {
      const t = 0.5 + 0.5 * Math.sin(obs.phase);
      const a = obs.minAngle + (obs.maxAngle - obs.minAngle) * t;
      return {
        x: Math.cos(a) * obs.orbitRadius,
        y: Math.sin(a) * obs.orbitRadius,
      };
    }
    return { x: obs.x, y: obs.y };
  }

  function getSwitchWorldPos(sw, rings) {
    if (sw.ringId) {
      const ring = rings.find((r) => r.id === sw.ringId);
      const ang = (ring ? ring.angle : 0) + sw.localAngle;
      return {
        x: Math.cos(ang) * sw.radius,
        y: Math.sin(ang) * sw.radius,
      };
    }
    return {
      x: Math.cos(sw.angle) * sw.radius,
      y: Math.sin(sw.angle) * sw.radius,
    };
  }

  function getGemWorldPos(gem, rings) {
    if (gem.ringId) {
      const ring = rings.find((r) => r.id === gem.ringId);
      const ang = (ring ? ring.angle : 0) + gem.localAngle;
      return {
        x: Math.cos(ang) * gem.radius,
        y: Math.sin(ang) * gem.radius,
      };
    }
    return {
      x: Math.cos(gem.angle) * gem.radius,
      y: Math.sin(gem.angle) * gem.radius,
    };
  }

  function stepPhysics(state, dt, callbacks = {}) {
    const { ball, rings, gates, obstacles, switches, bumpers, boosts, gems, target } = state;

    // Update timed gates
    Object.keys(gates).forEach((gateId) => {
      const gate = gates[gateId];
      if (gate.timed && gate.open) {
        gate.remaining -= dt;
        if (gate.remaining <= 0) {
          gate.remaining = 0;
          gate.open = false;
          // Reset linked timed switches
          switches.forEach((sw) => {
            if (sw.gateId === gateId && sw.timed) {
              sw.active = false;
            }
          });
          if (callbacks.onGateClose) callbacks.onGateClose(gate);
        }
      }
    });

    // Update moving obstacles
    obstacles.forEach((obs) => {
      if (obs.kind === 'orbit') {
        obs.angle = normAngle(obs.angle + obs.speed * dt);
      } else if (obs.kind === 'oscillate') {
        obs.phase += obs.speed * dt;
      }
    });

    // Update invulnerability & cooldowns
    if (ball.invuln > 0) ball.invuln = Math.max(0, ball.invuln - dt);
    if (state.pulseCooldown > 0) state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
    if (state.boostCooldown > 0) state.boostCooldown = Math.max(0, state.boostCooldown - dt);

    // If ball has not been launched yet, lock it to launcher position on outer ring
    if (!ball.launched) {
      const launchAngle = state.launcher.angle;
      const launchR = state.launcher.radius;
      ball.x = Math.cos(launchAngle) * launchR;
      ball.y = Math.sin(launchAngle) * launchR;
      ball.vx = 0;
      ball.vy = 0;
      return;
    }

    // Sub-stepped integration for rock-solid circular wall collision
    const SUBSTEPS = 6;
    const subDt = dt / SUBSTEPS;

    for (let s = 0; s < SUBSTEPS; s++) {
      const dist = Math.hypot(ball.x, ball.y);
      if (dist > 1e-4) {
        // Gentle radial centripetal pull toward the Solar Core
        let grav = state.gravity || 175;
        const innerMostR = rings.length ? rings[rings.length - 1].radius - 10 : 120;
        if (dist < innerMostR) {
          // Inside the final core chamber: Solar Core tractor vortex pulls spiral inward
          grav += 170;
          const rx = ball.x / dist;
          const ry = ball.y / dist;
          const tx = -ry;
          const ty = rx;
          const vt = ball.vx * tx + ball.vy * ty;
          const spiralDamp = Math.pow(0.976, subDt * 60);
          ball.vx -= tx * vt * (1 - spiralDamp);
          ball.vy -= ty * vt * (1 - spiralDamp);
        }
        ball.vx += (-ball.x / dist) * grav * subDt;
        ball.vy += (-ball.y / dist) * grav * subDt;
      }

      // Mild space-aether damping so orbital speed settles smoothly into gravity well
      const damping = Math.pow(0.989, subDt * 60);
      ball.vx *= damping;
      ball.vy *= damping;

      // Clamp maximum speed to keep physics crisp
      const speed = Math.hypot(ball.vx, ball.vy);
      const maxSpeed = 460;
      if (speed > maxSpeed) {
        ball.vx = (ball.vx / speed) * maxSpeed;
        ball.vy = (ball.vy / speed) * maxSpeed;
      }

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Outer arena wall containment
      const curDist = Math.hypot(ball.x, ball.y);
      const maxArenaR = state.arenaRadius - ball.r;
      if (curDist > maxArenaR && curDist > 0) {
        const nx = ball.x / curDist;
        const ny = ball.y / curDist;
        ball.x = nx * maxArenaR;
        ball.y = ny * maxArenaR;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn > 0) {
          ball.vx -= 1.82 * vn * nx;
          ball.vy -= 1.82 * vn * ny;
          if (callbacks.onBounce && Math.abs(vn) > 30) {
            callbacks.onBounce(Math.abs(vn) / 300, ball.x, ball.y);
          }
        }
      }

      // Concentric rotating planetary ring walls
      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const rDist = Math.hypot(ball.x, ball.y);
        const wallHalf = ring.wallHalf || 7;
        if (rDist + ball.r <= ring.radius - wallHalf || rDist - ball.r >= ring.radius + wallHalf) {
          continue;
        }
        if (rDist < 1e-4) continue;

        const worldAngle = normAngle(Math.atan2(ball.y, ball.x));
        const localAngle = normAngle(worldAngle - ring.angle);

        let inOpenGap = false;
        for (let g = 0; g < ring.gaps.length; g++) {
          const gap = ring.gaps[g];
          if (getGapState(gap, gates) && isAngleInArc(localAngle, gap.start, gap.end)) {
            inOpenGap = true;
            break;
          }
        }

        if (!inOpenGap) {
          // Solid arc collision (outer or inner side of ring)
          const sign = rDist >= ring.radius ? 1 : -1;
          const nx = (ball.x / rDist) * sign;
          const ny = (ball.y / rDist) * sign;
          const targetR = ring.radius + sign * (wallHalf + ball.r);
          ball.x = (ball.x / rDist) * targetR;
          ball.y = (ball.y / rDist) * targetR;

          // Tangential velocity of ring surface at contact point
          const tx = -ball.y / rDist;
          const ty = ball.x / rDist;
          const ringTangentialV = (ring.angularVel || 0) * ring.radius;

          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            const impact = Math.abs(vn);
            ball.vx -= (1 + 0.78) * vn * nx;
            ball.vy -= (1 + 0.78) * vn * ny;
            // Transfer rotational momentum from rotating ring
            ball.vx += tx * ringTangentialV * 0.24;
            ball.vy += ty * ringTangentialV * 0.24;
            if (callbacks.onBounce && impact > 26) {
              callbacks.onBounce(impact / 320, ball.x, ball.y);
            }
          } else if (Math.abs(ringTangentialV) > 1) {
            // Rolling friction drag from ring rotation
            ball.vx += tx * ringTangentialV * 0.035;
            ball.vy += ty * ringTangentialV * 0.035;
          }

          // Anti-pinch safety: ensure the ball stays inside the outer containment wall
          const postDist = Math.hypot(ball.x, ball.y);
          if (postDist > maxArenaR && postDist > 0) {
            ball.x = (ball.x / postDist) * maxArenaR;
            ball.y = (ball.y / postDist) * maxArenaR;
          }
        } else {
          // Smooth rounded brass end-caps on open gap borders
          for (let g = 0; g < ring.gaps.length; g++) {
            const gap = ring.gaps[g];
            if (!getGapState(gap, gates)) continue;
            const edgeAngles = [gap.start + ring.angle, gap.end + ring.angle];
            for (let e = 0; e < edgeAngles.length; e++) {
              const ex = Math.cos(edgeAngles[e]) * ring.radius;
              const ey = Math.sin(edgeAngles[e]) * ring.radius;
              const hit = resolveCircleBounce(ball, ex, ey, wallHalf, 0.82);
              if (hit && hit > 30 && callbacks.onBounce) {
                callbacks.onBounce(hit / 320, ex, ey);
              }
            }
          }
        }
      }

      // Solid bumpers (pinball-style kinetic kickers)
      for (let b = 0; b < bumpers.length; b++) {
        const bmp = bumpers[b];
        const dx = ball.x - bmp.x;
        const dy = ball.y - bmp.y;
        const distB = Math.hypot(dx, dy);
        if (distB < ball.r + bmp.r && distB > 1e-4) {
          const nx = dx / distB;
          const ny = dy / distB;
          ball.x = bmp.x + nx * (ball.r + bmp.r + 0.5);
          ball.y = bmp.y + ny * (ball.r + bmp.r + 0.5);
          const kick = bmp.kick || 295;
          ball.vx = nx * kick;
          ball.vy = ny * kick;
          if (!bmp.cooldown || bmp.cooldown <= 0) {
            bmp.cooldown = 0.22;
            bmp.flash = 1.0;
            if (callbacks.onBumper) callbacks.onBumper(bmp);
          }
        }
      }

      // Obstacles (solid brass barriers or red plasma hazards)
      for (let o = 0; o < obstacles.length; o++) {
        const obs = obstacles[o];
        const pos = getObstacleWorldPos(obs);
        const hit = resolveCircleBounce(ball, pos.x, pos.y, obs.r, obs.hazard ? 0.95 : 0.86);
        if (hit !== null) {
          if (obs.hazard) {
            if (ball.invuln <= 0) {
              ball.invuln = 1.0;
              if (callbacks.onHazard) callbacks.onHazard(pos.x, pos.y);
            }
          } else if (hit > 28 && callbacks.onBounce) {
            callbacks.onBounce(hit / 300, pos.x, pos.y);
          }
        }
      }

      // Orbital Boost Pads (chevrons that accelerate the ball tangentially or radially)
      if (state.boostCooldown <= 0) {
        for (let p = 0; p < boosts.length; p++) {
          const pad = boosts[p];
          const px = Math.cos(pad.angle) * pad.radius;
          const py = Math.sin(pad.angle) * pad.radius;
          if (Math.hypot(ball.x - px, ball.y - py) < ball.r + (pad.r || 22)) {
            const dirAngle = pad.angle + (pad.dirOffset != null ? pad.dirOffset : Math.PI / 2);
            const boostSpeed = pad.power || 240;
            ball.vx += Math.cos(dirAngle) * boostSpeed * 0.72;
            ball.vy += Math.sin(dirAngle) * boostSpeed * 0.72;
            state.boostCooldown = 0.38;
            pad.flash = 1.0;
            if (callbacks.onBoost) callbacks.onBoost(px, py);
            break;
          }
        }
      }

      // Mechanical Switches
      for (let w = 0; w < switches.length; w++) {
        const sw = switches[w];
        const pos = getSwitchWorldPos(sw, rings);
        if (Math.hypot(ball.x - pos.x, ball.y - pos.y) < ball.r + (sw.r || 18)) {
          if (!sw.active) {
            sw.active = true;
            sw.flash = 1.0;
            if (callbacks.onSwitch) callbacks.onSwitch(sw, pos.x, pos.y);
          } else if (sw.timed && gates[sw.gateId] && gates[sw.gateId].remaining < sw.duration * 0.8) {
            // Refresh timed switch if re-triggered
            gates[sw.gateId].remaining = sw.duration;
            sw.flash = 1.0;
            if (callbacks.onSwitchRefresh) callbacks.onSwitchRefresh(sw, pos.x, pos.y);
          }
        }
      }

      // Collectible Energy Gems
      for (let k = 0; k < gems.length; k++) {
        const gem = gems[k];
        if (gem.collected) continue;
        const pos = getGemWorldPos(gem, rings);
        if (Math.hypot(ball.x - pos.x, ball.y - pos.y) < ball.r + 14) {
          gem.collected = true;
          if (callbacks.onGem) callbacks.onGem(gem, pos.x, pos.y);
        }
      }

      // Target Astrolabe Goal check
      const tDist = Math.hypot(ball.x - target.x, ball.y - target.y);
      if (tDist < target.r + ball.r * 0.35) {
        if (!target.locked) {
          if (callbacks.onTargetReached) callbacks.onTargetReached();
          return;
        }
      }
    }

    // Decay visual flashes & bumper cooldowns
    bumpers.forEach((b) => {
      if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3);
    });
    boosts.forEach((p) => {
      if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 2.5);
    });
    switches.forEach((sw) => {
      if (sw.flash > 0) sw.flash = Math.max(0, sw.flash - dt * 2.2);
    });
  }

  function applyKineticPulse(state) {
    const { ball } = state;
    if (!ball.launched || state.pulseCooldown > 0) return false;
    const dist = Math.hypot(ball.x, ball.y);
    if (dist < 1e-4) return false;
    // Give a tangential + slight outward-or-inward kick to help hop over bumps & align trajectories
    const rx = ball.x / dist;
    const ry = ball.y / dist;
    const tx = -ry;
    const ty = rx;
    // Preserve current angular spin direction if moving, else clockwise
    const curSpin = ball.vx * tx + ball.vy * ty;
    const spinDir = curSpin >= -10 ? 1 : -1;
    ball.vx += tx * spinDir * 145 - rx * 45;
    ball.vy += ty * spinDir * 145 - ry * 45;
    state.pulseCooldown = 1.25;
    return true;
  }

  global.OrreryPhysics = {
    TAU,
    normAngle,
    isAngleInArc,
    clamp,
    getObstacleWorldPos,
    getSwitchWorldPos,
    getGemWorldPos,
    getGapState,
    stepPhysics,
    applyKineticPulse,
  };
})(typeof window !== 'undefined' ? window : globalThis);
