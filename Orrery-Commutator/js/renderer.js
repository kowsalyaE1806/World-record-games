/**
 * Steampunk & Deep-Space 2D Canvas Renderer for Orrery Commutator.
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;

  class OrreryRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.logicalSize = 900;
      this.cx = 450;
      this.cy = 450;
      this.particles = [];
      this.floatingTexts = [];
      this.stars = this.createStars(150);
      this.bgGearAngle = 0;
    }

    createStars(count) {
      const stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * 900,
          y: Math.random() * 900,
          r: 0.6 + Math.random() * 1.7,
          alpha: 0.25 + Math.random() * 0.65,
          phase: Math.random() * TAU,
          speed: 0.8 + Math.random() * 1.8,
        });
      }
      return stars;
    }

    spawnParticles(x, y, color, count = 14, speed = 150) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * TAU;
        const spd = (0.3 + Math.random() * 0.9) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.75,
          r: 1.5 + Math.random() * 2.8,
          color,
        });
      }
    }

    spawnFloatingText(x, y, text, color = '#ffd166') {
      this.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 1.0,
        maxLife: 1.0,
      });
    }

    clearEffects() {
      this.particles = [];
      this.floatingTexts = [];
    }

    updateEffects(dt) {
      this.bgGearAngle += dt * 0.14;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 32 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    render(state, timeSec) {
      const ctx = this.ctx;
      const size = this.logicalSize;
      ctx.clearRect(0, 0, size, size);

      this.drawSpaceBackground(ctx, timeSec, state);

      ctx.save();
      ctx.translate(this.cx, this.cy);

      this.drawDecorativeClockwork(ctx, state);
      this.drawArenaOuterFrame(ctx, state);
      this.drawConduits(ctx, state, timeSec);
      this.drawBoosts(ctx, state, timeSec);
      this.drawTargetCore(ctx, state, timeSec);
      this.drawRings(ctx, state, timeSec);
      this.drawSwitches(ctx, state, timeSec);
      this.drawBumpers(ctx, state);
      this.drawGems(ctx, state, timeSec);
      this.drawObstacles(ctx, state, timeSec);
      this.drawLauncher(ctx, state, timeSec);
      this.drawBall(ctx, state, timeSec);
      this.drawParticles(ctx);
      this.drawFloatingTexts(ctx);

      ctx.restore();
    }

    drawSpaceBackground(ctx, timeSec, state) {
      const grad = ctx.createRadialGradient(this.cx, this.cy, 40, this.cx, this.cy, 460);
      grad.addColorStop(0, '#102447');
      grad.addColorStop(0.55, '#091328');
      grad.addColorStop(1, '#040711');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.logicalSize, this.logicalSize);

      // Subtle nebula wash
      const neb = ctx.createRadialGradient(this.cx - 120, this.cy - 90, 20, this.cx - 120, this.cy - 90, 260);
      neb.addColorStop(0, 'rgba(42, 168, 255, 0.09)');
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, this.logicalSize, this.logicalSize);

      const neb2 = ctx.createRadialGradient(this.cx + 140, this.cy + 120, 20, this.cx + 140, this.cy + 120, 250);
      neb2.addColorStop(0, 'rgba(218, 152, 48, 0.08)');
      neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, this.logicalSize, this.logicalSize);

      // Twinkling stars
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const a = s.alpha * (0.65 + 0.35 * Math.sin(timeSec * s.speed + s.phase));
        ctx.fillStyle = `rgba(210, 236, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }

      // Faint astrolabe degree grid behind arena
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.strokeStyle = 'rgba(212, 160, 57, 0.07)';
      ctx.lineWidth = 1;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 45, Math.sin(a) * 45);
        ctx.lineTo(Math.cos(a) * state.arenaRadius, Math.sin(a) * state.arenaRadius);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawDecorativeClockwork(ctx, state) {
      ctx.save();
      ctx.rotate(this.bgGearAngle);
      ctx.strokeStyle = 'rgba(180, 128, 48, 0.12)';
      ctx.lineWidth = 2;
      const r = 195;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
        ctx.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6));
        ctx.stroke();
      }
      ctx.restore();

      // Subtle guide tracks between rings
      state.rings.forEach((ring) => {
        ctx.strokeStyle = 'rgba(72, 216, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, ring.radius, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    drawArenaOuterFrame(ctx, state) {
      const r = state.arenaRadius;
      // Outer glowing rim
      ctx.strokeStyle = 'rgba(72, 216, 255, 0.18)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, TAU);
      ctx.stroke();

      // Heavy bronze ring casing
      const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
      rimGrad.addColorStop(0, '#f3ca6d');
      rimGrad.addColorStop(0.5, '#a87025');
      rimGrad.addColorStop(1, '#5e3b10');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, TAU);
      ctx.stroke();

      // Degree ticks on outer bezel
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * TAU;
        const inner = i % 6 === 0 ? r + 1 : r + 4;
        ctx.strokeStyle = i % 6 === 0 ? '#ffe59c' : 'rgba(255, 229, 156, 0.45)';
        ctx.lineWidth = i % 6 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * (r + 11), Math.sin(a) * (r + 11));
        ctx.stroke();
      }
    }

    drawConduits(ctx, state, timeSec) {
      // Draw glowing energy conduits connecting each switch to its gated ring gap
      state.switches.forEach((sw) => {
        const swPos = global.OrreryPhysics.getSwitchWorldPos(sw, state.rings);
        state.rings.forEach((ring) => {
          ring.gaps.forEach((gap) => {
            if (gap.gateId !== sw.gateId) return;
            const midLocal = (gap.start + gap.end) * 0.5;
            const worldMid = midLocal + ring.angle;
            const gx = Math.cos(worldMid) * ring.radius;
            const gy = Math.sin(worldMid) * ring.radius;
            const gate = state.gates[gap.gateId];
            const isOpen = gate && gate.open;

            ctx.save();
            ctx.strokeStyle = isOpen
              ? 'rgba(72, 240, 255, 0.45)'
              : 'rgba(255, 166, 48, 0.22)';
            ctx.lineWidth = isOpen ? 2.5 : 1.5;
            ctx.setLineDash([8, 8]);
            ctx.lineDashOffset = -timeSec * (isOpen ? 45 : 15);
            ctx.beginPath();
            ctx.moveTo(swPos.x, swPos.y);
            ctx.lineTo(gx, gy);
            ctx.stroke();
            ctx.restore();
          });
        });
      });
    }

    drawRings(ctx, state, timeSec) {
      const { rings, gates, selectedRingIndex } = state;

      rings.forEach((ring, idx) => {
        const isSelected = idx === selectedRingIndex;
        const wallHalf = ring.wallHalf || 7;
        const r = ring.radius;

        // Build solid arc segments by finding all currently-open gaps
        const openGaps = ring.gaps
          .filter((g) => global.OrreryPhysics.getGapState(g, gates))
          .map((g) => ({
            start: global.OrreryPhysics.normAngle(g.start + ring.angle),
            end: global.OrreryPhysics.normAngle(g.end + ring.angle),
          }));

        // Selection aura
        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = 'rgba(72, 216, 255, 0.25)';
          ctx.lineWidth = wallHalf * 2 + 12;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }

        // Compute solid arcs between open gaps (sample or analytic)
        const solidArcs = this.computeSolidArcs(openGaps);

        solidArcs.forEach((arc) => {
          // Dark bronze bevel
          ctx.strokeStyle = '#3c250a';
          ctx.lineWidth = wallHalf * 2 + 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, r, arc.start, arc.end);
          ctx.stroke();

          // Metallic brass body
          ctx.strokeStyle = isSelected ? '#ffd875' : ring.color || '#d49a3a';
          ctx.lineWidth = wallHalf * 2 - 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, r, arc.start, arc.end);
          ctx.stroke();

          // Specular highlight ridge
          ctx.strokeStyle = isSelected ? 'rgba(255, 252, 224, 0.85)' : 'rgba(255, 232, 168, 0.5)';
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, r - 2, arc.start, arc.end);
          ctx.stroke();
        });

        // Draw closed mechanical shutters & open gap indicators
        ring.gaps.forEach((gap) => {
          const s = gap.start + ring.angle;
          const e = gap.end + ring.angle;
          const isOpen = global.OrreryPhysics.getGapState(gap, gates);

          if (!isOpen && gap.gateId) {
            const gate = gates[gap.gateId];
            // Closed plasma-brass barrier shutter
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 110, 64, 0.85)';
            ctx.lineWidth = 6;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, r, s, e);
            ctx.stroke();
            ctx.restore();

            // Gate lock icon dot in middle
            const mid = (s + e) * 0.5;
            ctx.fillStyle = '#ff6b4a';
            ctx.beginPath();
            ctx.arc(Math.cos(mid) * r, Math.sin(mid) * r, 5.5, 0, TAU);
            ctx.fill();
            if (gate && gate.timed) {
              ctx.strokeStyle = '#ffd166';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          } else {
            // Glowing cyan portal frame at open gap edges
            [s, e].forEach((edgeAngle) => {
              const ex = Math.cos(edgeAngle) * r;
              const ey = Math.sin(edgeAngle) * r;
              ctx.fillStyle = isSelected ? '#7ce8ff' : '#ffd166';
              ctx.beginPath();
              ctx.arc(ex, ey, wallHalf - 0.5, 0, TAU);
              ctx.fill();
            });

            // Timed gate countdown arc indicator
            if (gap.gateId && gates[gap.gateId] && gates[gap.gateId].timed) {
              const gate = gates[gap.gateId];
              const ratio = Math.max(0, gate.remaining / gate.duration);
              const span = (e - s) * ratio;
              ctx.strokeStyle = ratio < 0.28 && Math.floor(timeSec * 8) % 2 === 0 ? '#ff6b4a' : '#48e8ff';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.arc(0, 0, r, s, s + span);
              ctx.stroke();
            }
          }
        });

        // Rivets along solid ring sections
        for (let t = 0; t < 16; t++) {
          const localA = (t / 16) * TAU;
          let insideOpen = false;
          for (let g = 0; g < ring.gaps.length; g++) {
            const gap = ring.gaps[g];
            if (global.OrreryPhysics.getGapState(gap, gates) &&
                global.OrreryPhysics.isAngleInArc(localA, gap.start, gap.end)) {
              insideOpen = true;
              break;
            }
          }
          if (insideOpen) continue;
          const wa = localA + ring.angle;
          ctx.fillStyle = '#472c0b';
          ctx.beginPath();
          ctx.arc(Math.cos(wa) * r, Math.sin(wa) * r, 2.2, 0, TAU);
          ctx.fill();
        }

        // Ring number badge at local angle 0
        const badgeAngle = ring.angle;
        const bx = Math.cos(badgeAngle) * r;
        const by = Math.sin(badgeAngle) * r;
        let badgeInOpen = false;
        for (let g = 0; g < ring.gaps.length; g++) {
          if (global.OrreryPhysics.getGapState(ring.gaps[g], gates) &&
              global.OrreryPhysics.isAngleInArc(0, ring.gaps[g].start, ring.gaps[g].end)) {
            badgeInOpen = true;
            break;
          }
        }
        if (!badgeInOpen) {
          ctx.fillStyle = isSelected ? '#19a7ff' : '#2c1d0a';
          ctx.strokeStyle = isSelected ? '#ffffff' : '#ffd166';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by, 10, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(ring.id), bx, by + 0.5);
        }
      });
    }

    computeSolidArcs(openGaps) {
      if (!openGaps.length) return [{ start: 0, end: TAU }];
      // Normalize gaps that wrap across 2*PI into [0, TAU] pieces
      const intervals = [];
      openGaps.forEach((g) => {
        if (g.start <= g.end) {
          intervals.push([g.start, g.end]);
        } else {
          intervals.push([g.start, TAU]);
          intervals.push([0, g.end]);
        }
      });
      intervals.sort((a, b) => a[0] - b[0]);

      const merged = [];
      intervals.forEach((iv) => {
        if (!merged.length || iv[0] > merged[merged.length - 1][1]) {
          merged.push([iv[0], iv[1]]);
        } else {
          merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
        }
      });

      const solid = [];
      let cursor = 0;
      merged.forEach(([gs, ge]) => {
        if (gs > cursor + 0.005) {
          solid.push({ start: cursor, end: gs });
        }
        cursor = Math.max(cursor, ge);
      });
      if (cursor < TAU - 0.005) {
        solid.push({ start: cursor, end: TAU });
      }
      return solid;
    }

    drawTargetCore(ctx, state, timeSec) {
      const { target } = state;
      const pulse = 1 + 0.08 * Math.sin(timeSec * 4.5);

      // Outer energy vortex (accented by arena tier)
      const glow = ctx.createRadialGradient(target.x, target.y, 4, target.x, target.y, target.r * 1.9);
      const midGlow = state.levelId === 3
        ? 'rgba(255, 209, 102, 0.36)'
        : state.levelId === 2
          ? 'rgba(72, 216, 255, 0.35)'
          : 'rgba(28, 175, 255, 0.35)';
      glow.addColorStop(0, 'rgba(130, 245, 255, 0.88)');
      glow.addColorStop(0.45, midGlow);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r * 1.9, 0, TAU);
      ctx.fill();

      // Rotating astrolabe target rings
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.rotate(timeSec * 0.9);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, target.r * pulse, 0, TAU);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.rotate(-timeSec * 1.4);
      ctx.strokeStyle = '#7ce8ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, target.r * 0.68, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Bright core orb
      const coreGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, target.r * 0.45);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.6, '#48e8ff');
      coreGrad.addColorStop(1, '#0b5ca8');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r * 0.45, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#ffe59c';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOAL', target.x, target.y + target.r + 14);
    }

    drawSwitches(ctx, state, timeSec) {
      state.switches.forEach((sw) => {
        const pos = global.OrreryPhysics.getSwitchWorldPos(sw, state.rings);
        const gate = state.gates[sw.gateId];
        const isActive = sw.active;

        ctx.save();
        ctx.translate(pos.x, pos.y);

        // Glow ring
        if (isActive || sw.flash > 0) {
          ctx.fillStyle = isActive ? 'rgba(72, 238, 255, 0.25)' : 'rgba(255, 209, 102, 0.35)';
          ctx.beginPath();
          ctx.arc(0, 0, sw.r + 9, 0, TAU);
          ctx.fill();
        }

        // Brass housing
        ctx.fillStyle = isActive ? '#0d3f5e' : '#3a2409';
        ctx.strokeStyle = isActive ? '#48e8ff' : '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, sw.r, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Timed progress ring
        if (sw.timed && gate && gate.open) {
          const ratio = Math.max(0, gate.remaining / gate.duration);
          ctx.strokeStyle = ratio < 0.28 ? '#ff6b4a' : '#7ce8ff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, sw.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * ratio);
          ctx.stroke();
        } else if (!isActive) {
          // Subtle pulse invitation
          const pr = sw.r + 3 + 2.5 * Math.sin(timeSec * 5);
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr, 0, TAU);
          ctx.stroke();
        }

        // Label
        ctx.fillStyle = isActive ? '#a6f6ff' : '#ffe59c';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sw.label, 0, 0);

        ctx.restore();
      });
    }

    drawBumpers(ctx, state) {
      state.bumpers.forEach((b) => {
        ctx.save();
        ctx.translate(b.x, b.y);
        const scale = 1 + (b.flash || 0) * 0.22;
        ctx.scale(scale, scale);

        const g = ctx.createRadialGradient(-3, -3, 2, 0, 0, b.r);
        g.addColorStop(0, '#fff2c2');
        g.addColorStop(0.55, '#e89c30');
        g.addColorStop(1, '#7a440d');
        ctx.fillStyle = g;
        ctx.strokeStyle = b.flash > 0.1 ? '#7ce8ff' : '#ffe29a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2d1904';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.38, 0, TAU);
        ctx.fill();
        ctx.restore();
      });
    }

    drawBoosts(ctx, state, timeSec) {
      state.boosts.forEach((pad) => {
        const x = Math.cos(pad.angle) * pad.radius;
        const y = Math.sin(pad.angle) * pad.radius;
        const dir = pad.angle + (pad.dirOffset != null ? pad.dirOffset : Math.PI / 2);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dir);

        const alpha = 0.55 + 0.35 * Math.sin(timeSec * 5) + (pad.flash || 0) * 0.3;
        ctx.strokeStyle = `rgba(72, 232, 255, ${Math.min(1, alpha)})`;
        ctx.lineWidth = 2.5;
        for (let i = -1; i <= 1; i++) {
          const ox = i * 7;
          ctx.beginPath();
          ctx.moveTo(ox - 5, -7);
          ctx.lineTo(ox + 4, 0);
          ctx.lineTo(ox - 5, 7);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    drawGems(ctx, state, timeSec) {
      state.gems.forEach((gem, idx) => {
        if (gem.collected) return;
        const pos = global.OrreryPhysics.getGemWorldPos(gem, state.rings);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(timeSec * 2 + idx);
        const s = 8 + Math.sin(timeSec * 4 + idx) * 1.2;

        ctx.fillStyle = '#48e8ff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.78, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.78, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    drawObstacles(ctx, state, timeSec) {
      state.obstacles.forEach((obs) => {
        const pos = global.OrreryPhysics.getObstacleWorldPos(obs);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(timeSec * (obs.hazard ? -2.8 : 1.4));

        // Gear teeth
        const teeth = obs.hazard ? 8 : 10;
        ctx.fillStyle = obs.hazard ? '#ff4646' : '#a86b24';
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * TAU;
          ctx.save();
          ctx.rotate(a);
          ctx.fillRect(-2.5, obs.r - 3, 5, 6);
          ctx.restore();
        }

        // Core circle
        const g = ctx.createRadialGradient(-3, -3, 2, 0, 0, obs.r);
        if (obs.hazard) {
          g.addColorStop(0, '#ffd4d4');
          g.addColorStop(0.5, '#ff3d3d');
          g.addColorStop(1, '#7a0d0d');
        } else {
          g.addColorStop(0, '#f3ca6d');
          g.addColorStop(0.6, '#8b591e');
          g.addColorStop(1, '#3b2208');
        }
        ctx.fillStyle = g;
        ctx.strokeStyle = obs.hazard ? '#ff9999' : '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, obs.r - 1, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      });
    }

    drawLauncher(ctx, state, timeSec) {
      const { launcher, ball } = state;
      const lx = Math.cos(launcher.angle) * launcher.radius;
      const ly = Math.sin(launcher.angle) * launcher.radius;

      ctx.save();
      ctx.translate(lx, ly);

      // Brass launcher mount
      ctx.fillStyle = '#3c250a';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // If waiting to launch, show animated trajectory arrow
      if (!ball.launched) {
        const dir = Math.atan2(launcher.vy, launcher.vx);
        ctx.rotate(dir);
        const pulse = 26 + Math.sin(timeSec * 6) * 5;
        ctx.strokeStyle = '#48e8ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(16 + pulse, 0);
        ctx.lineTo(10 + pulse, -6);
        ctx.moveTo(16 + pulse, 0);
        ctx.lineTo(10 + pulse, 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawBall(ctx, state, timeSec) {
      const { ball } = state;

      // Energy trail
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const ratio = (i + 1) / ball.trail.length;
        ctx.fillStyle = `rgba(72, 224, 255, ${(ratio * 0.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.r * ratio * 0.82, 0, TAU);
        ctx.fill();
      }

      // Invulnerability flicker
      if (ball.invuln > 0 && Math.floor(timeSec * 16) % 2 === 0) {
        ctx.save();
        ctx.globalAlpha = 0.45;
      } else {
        ctx.save();
      }

      // Outer plasma halo
      const halo = ctx.createRadialGradient(ball.x, ball.y, 2, ball.x, ball.y, ball.r * 2.1);
      halo.addColorStop(0, 'rgba(130, 245, 255, 0.75)');
      halo.addColorStop(1, 'rgba(20, 130, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r * 2.1, 0, TAU);
      ctx.fill();

      // Kinetic Pulse readiness indicator ring when charged
      if (ball.launched && state.pulseCooldown <= 0) {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.rotate(timeSec * 3.2);
        ctx.strokeStyle = 'rgba(124, 232, 255, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, ball.r + 5, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // Energy Ball sphere
      const grad = ctx.createRadialGradient(
        ball.x - ball.r * 0.35,
        ball.y - ball.r * 0.35,
        2,
        ball.x,
        ball.y,
        ball.r
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, '#7ce8ff');
      grad.addColorStop(0.85, '#1982e6');
      grad.addColorStop(1, '#0b3878');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const a = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * a + 0.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    drawFloatingTexts(ctx) {
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const a = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 14px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }
  }

  global.OrreryRenderer = OrreryRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
