/* js/renderer.js — Atmospheric Canvas 2D renderer for Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;
      this.rainDrops = [];
      this.lightningFlash = 0;
      this.nextLightningAt = 6;
      this._initRain();
    }

    _initRain() {
      this.rainDrops = [];
      for (let i = 0; i < 190; i++) {
        this.rainDrops.push({
          x: Math.random(),
          y: Math.random(),
          len: 14 + Math.random() * 22,
          speed: 0.85 + Math.random() * 0.65,
          layer: i % 3
        });
      }
    }

    resize() {
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = global.innerWidth || 1280;
      this.height = global.innerHeight || 720;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(level, state, dt) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const pal = level.palette;
      const t = state.time;

      // Update storm lightning flash for Level 3
      if (level.lightning) {
        if (t > this.nextLightningAt) {
          this.lightningFlash = 0.42;
          this.nextLightningAt = t + 5 + Math.random() * 7;
        }
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 1.8);
      } else {
        this.lightningFlash = 0;
      }

      // 1. Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(1, pal.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      if (this.lightningFlash > 0.01) {
        ctx.fillStyle = `rgba(186, 230, 253, ${this.lightningFlash * 0.35})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Parallax Mountains & Monsoon Clouds
      const camX = state.camera.x;
      const camY = state.camera.y;
      this._drawClouds(ctx, w, h, camX, t);
      this._drawMountainLayer(ctx, w, h, camX * 0.14, h * 0.56, 85, 0.0032, pal.mountainFar);
      this._drawMountainLayer(ctx, w, h, camX * 0.32, h * 0.65, 65, 0.0052, pal.mountainNear);

      // Theme-specific distant silhouettes (village huts, coastal trees, storm cliffs)
      this._drawBackdropProps(ctx, level, w, h, camX);

      // World transform
      ctx.save();
      ctx.translate(-camX, -camY);

      // 3. Draw Water Back-Fill (behind vehicle/obstacles? Wait: draw deep water behind, surface sheen in front!)
      this._drawWaterZones(ctx, level, camX, w, t, false);

      // 4. Draw Terrain & Road Surface
      this._drawTerrain(ctx, level, camX, w, h);

      // 5. Draw Destination Shelter / Lighthouse Archway
      this._drawFinishArch(ctx, level, t);

      // 6. Draw Static Obstacles
      this._drawStaticObstacles(ctx, state.staticObstacles || level.staticObstacles, camX, w);

      // 7. Draw Floating Pontoon Platforms & Floating Obstacles
      this._drawFloatingPlatforms(ctx, state, camX, w);
      this._drawFloatingObstacles(ctx, state, camX, w);

      // 8. Draw Collectibles
      this._drawCollectibles(ctx, state, camX, w, t);

      // 9. Draw Amphibious Rover MK-IV
      this._drawVehicle(ctx, state.vehicle, t);

      // 10. Draw Water Surface Translucent Wave & Current Chevrons over submerged hull
      this._drawWaterZones(ctx, level, camX, w, t, true);

      // 11. Draw Particles (splashes, sparks, pickup bursts)
      this._drawParticles(ctx, state.particles);

      ctx.restore();

      // 12. Screen-space Rain Streaks
      this._drawRain(ctx, w, h, level.rainIntensity, dt, state.paused);
    }

    _drawClouds(ctx, w, h, camX, t) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 179, 198, 0.10)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 340 - camX * 0.06 - t * 14) % (w + 420) + (w + 420)) % (w + 420) - 210;
        const cy = 65 + (i % 3) * 44;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 140, 34, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 60, cy - 12, 95, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMountainLayer(ctx, w, h, offset, baseH, amp, freq, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w + 40; sx += 40) {
        const wx = sx + offset;
        const y =
          baseH -
          Math.abs(Math.sin(wx * freq) * amp) -
          Math.cos(wx * freq * 2.1) * (amp * 0.32);
        ctx.lineTo(sx, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    _drawBackdropProps(ctx, level, w, h, camX) {
      ctx.save();
      const parallax = camX * 0.48;
      const step = 280;
      const startIdx = Math.floor(parallax / step) - 1;
      const endIdx = startIdx + Math.ceil(w / step) + 3;

      for (let i = startIdx; i <= endIdx; i++) {
        const sx = i * step - parallax;
        const baseY = h * 0.72;
        if (level.backdropTheme === 'village') {
          // Half-submerged stilt village huts
          ctx.fillStyle = 'rgba(16, 36, 46, 0.72)';
          ctx.fillRect(sx + 20, baseY - 52, 74, 52);
          ctx.beginPath();
          ctx.moveTo(sx + 10, baseY - 50);
          ctx.lineTo(sx + 57, baseY - 84);
          ctx.lineTo(sx + 104, baseY - 50);
          ctx.closePath();
          ctx.fill();
          // Warm lantern window
          ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.fillRect(sx + 48, baseY - 36, 16, 14);
        } else if (level.backdropTheme === 'coastal') {
          // Monsoon palms / roadside trees
          ctx.fillStyle = 'rgba(18, 52, 46, 0.65)';
          ctx.fillRect(sx + 54, baseY - 66, 8, 66);
          ctx.beginPath();
          ctx.arc(sx + 58, baseY - 72, 26, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Storm jagged crags & poles
          ctx.fillStyle = 'rgba(13, 30, 40, 0.75)';
          ctx.beginPath();
          ctx.moveTo(sx, baseY + 20);
          ctx.lineTo(sx + 42, baseY - 78);
          ctx.lineTo(sx + 92, baseY + 20);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawTerrain(ctx, level, camX, w, h) {
      const startX = Math.max(0, camX - 60);
      const endX = camX + w + 80;
      const step = 16;

      // Deep earth fill
      ctx.beginPath();
      ctx.moveTo(startX, 1800);
      for (let x = startX; x <= endX; x += step) {
        ctx.lineTo(x, MA.physics.getTerrainY(level, x));
      }
      ctx.lineTo(endX, 1800);
      ctx.closePath();
      ctx.fillStyle = level.palette.groundFill;
      ctx.fill();

      // Grass / wet moss rim
      ctx.beginPath();
      for (let x = startX; x <= endX; x += step) {
        const y = MA.physics.getTerrainY(level, x);
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 14;
      ctx.strokeStyle = level.palette.groundTop;
      ctx.stroke();

      // Asphalt / Cobblestone road strip along top
      ctx.beginPath();
      for (let x = startX; x <= endX; x += step) {
        const y = MA.physics.getTerrainY(level, x) + 2;
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 7;
      ctx.strokeStyle = level.palette.roadTop;
      ctx.stroke();
    }

    _drawWaterZones(ctx, level, camX, w, t, isOverlay) {
      const zones = level.waterZones;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (z.x2 < camX - 80 || z.x1 > camX + w + 80) continue;

        const drawX1 = Math.max(z.x1, camX - 40);
        const drawX2 = Math.min(z.x2, camX + w + 40);
        if (drawX2 <= drawX1) continue;

        ctx.save();
        ctx.beginPath();
        for (let x = drawX1; x <= drawX2; x += 14) {
          const sample = MA.physics.getWaterSample(level, x, t);
          const wy = sample ? sample.surfaceY : z.baseY;
          if (x === drawX1) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }

        const bottomY = z.baseY + 260;
        ctx.lineTo(drawX2, bottomY);
        ctx.lineTo(drawX1, bottomY);
        ctx.closePath();

        if (!isOverlay) {
          const grad = ctx.createLinearGradient(0, z.baseY, 0, bottomY);
          grad.addColorStop(0, level.palette.waterSurface);
          grad.addColorStop(1, level.palette.waterDeep);
          ctx.fillStyle = grad;
          ctx.fill();
        } else {
          // Semi-transparent front water glaze + foam line
          ctx.fillStyle = 'rgba(34, 166, 206, 0.24)';
          ctx.fill();

          // Crest foam line
          ctx.beginPath();
          for (let x = drawX1; x <= drawX2; x += 14) {
            const sample = MA.physics.getWaterSample(level, x, t);
            const wy = sample ? sample.surfaceY : z.baseY;
            if (x === drawX1) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Current chevrons if strong current exists
          if (Math.abs(z.currentX) > 25) {
            const dir = Math.sign(z.currentX);
            const flowShift = ((t * z.currentX * 0.9) % 120 + 120) % 120;
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
            ctx.lineWidth = 2.2;
            for (let cx = drawX1 - 60 + flowShift; cx < drawX2; cx += 120) {
              if (cx < z.x1 + 25 || cx > z.x2 - 25) continue;
              const cy = z.baseY + 34;
              ctx.beginPath();
              ctx.moveTo(cx - dir * 8, cy - 7);
              ctx.lineTo(cx + dir * 6, cy);
              ctx.lineTo(cx - dir * 8, cy + 7);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
    }

    _drawFinishArch(ctx, level, t) {
      const fx = level.finishX;
      const fy = MA.physics.getTerrainY(level, fx);
      ctx.save();
      ctx.translate(fx, fy);

      // Shelter / Lighthouse Beacon
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, -135, 16, 135);
      ctx.fillRect(62, -135, 16, 135);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(-16, -155, 100, 26);

      // Beacon light pulse
      const pulse = 0.65 + 0.35 * Math.sin(t * 5);
      ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
      ctx.beginPath();
      ctx.arc(34, -172, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ecfeff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(level.id === 3 ? 'SANCTUARY' : 'SHELTER', 34, -138);

      ctx.restore();
    }

    _drawStaticObstacles(ctx, list, camX, w) {
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o.x < camX - 120 || o.x > camX + w + 120 || o.y > 1400) continue;

        ctx.save();
        ctx.translate(o.x, o.y);
        if (o.angle) ctx.rotate(o.angle);

        if (o.kind === 'cone') {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-o.width * 0.45, o.height * 0.5);
          ctx.lineTo(0, -o.height * 0.5);
          ctx.lineTo(o.width * 0.45, o.height * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-6, -2, 12, 5);
        } else if (o.kind === 'barrier') {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-o.width * 0.5, -o.height * 0.5, o.width, o.height * 0.58);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-o.width * 0.32, -o.height * 0.42, 8, o.height * 0.42);
          ctx.fillRect(o.width * 0.08, -o.height * 0.42, 8, o.height * 0.42);
          ctx.fillStyle = '#475569';
          ctx.fillRect(-o.width * 0.4, 2, 6, o.height * 0.48);
          ctx.fillRect(o.width * 0.4 - 6, 2, 6, o.height * 0.48);
        } else if (o.kind === 'branch') {
          ctx.fillStyle = '#5c4033';
          ctx.beginPath();
          ctx.roundRect(-o.width * 0.5, -o.height * 0.4, o.width, o.height * 0.8, 6);
          ctx.fill();
          ctx.fillStyle = '#2e6b56';
          ctx.beginPath();
          ctx.arc(o.width * 0.28, -o.height * 0.35, 9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Rock / Submerged Reef Rock
          ctx.fillStyle = o.kind === 'submergedRock' ? '#334155' : '#475569';
          ctx.beginPath();
          ctx.moveTo(-o.width * 0.5, o.height * 0.5);
          ctx.lineTo(-o.width * 0.35, -o.height * 0.38);
          ctx.lineTo(o.width * 0.08, -o.height * 0.5);
          ctx.lineTo(o.width * 0.48, -o.height * 0.15);
          ctx.lineTo(o.width * 0.5, o.height * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawFloatingPlatforms(ctx, state, camX, w) {
      for (let i = 0; i < state.floatingPlatforms.length; i++) {
        const p = state.floatingPlatforms[i];
        if (p.x < camX - 240 || p.x > camX + w + 240) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        // Pontoon barrels underneath
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.roundRect(-p.width * 0.45, 0, 38, p.height * 0.5, 6);
        ctx.roundRect(-19, 0, 38, p.height * 0.5, 6);
        ctx.roundRect(p.width * 0.45 - 38, 0, 38, p.height * 0.5, 6);
        ctx.fill();

        // Wooden/steel deck
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-p.width * 0.5, -p.height * 0.5, p.width, p.height * 0.55);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-p.width * 0.5, -p.height * 0.5, p.width, p.height * 0.55);

        ctx.restore();
      }
    }

    _drawFloatingObstacles(ctx, state, camX, w) {
      for (let i = 0; i < state.floatingObstacles.length; i++) {
        const o = state.floatingObstacles[i];
        if (o.x < camX - 120 || o.x > camX + w + 120) continue;

        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.angle);

        if (o.kind === 'log') {
          ctx.fillStyle = '#6b4423';
          ctx.beginPath();
          ctx.roundRect(-o.width * 0.5, -o.height * 0.5, o.width, o.height, 10);
          ctx.fill();
          ctx.strokeStyle = '#3f2713';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (o.kind === 'barrel') {
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.roundRect(-o.width * 0.5, -o.height * 0.5, o.width, o.height, 6);
          ctx.fill();
          ctx.fillStyle = '#fed7aa';
          ctx.fillRect(-o.width * 0.5, -4, o.width, 8);
        } else {
          // Crate
          ctx.fillStyle = '#a16207';
          ctx.fillRect(-o.width * 0.5, -o.height * 0.5, o.width, o.height);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-o.width * 0.5, -o.height * 0.5, o.width, o.height);
          ctx.beginPath();
          ctx.moveTo(-o.width * 0.5, -o.height * 0.5);
          ctx.lineTo(o.width * 0.5, o.height * 0.5);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    _drawCollectibles(ctx, state, camX, w, t) {
      for (let i = 0; i < state.collectibles.length; i++) {
        const c = state.collectibles[i];
        if (c.collected || c.x < camX - 80 || c.x > camX + w + 80) continue;

        const bob = Math.sin(t * 3.5 + c.phase) * 5;
        ctx.save();
        ctx.translate(c.x, c.baseY + bob);

        // Glow halo
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        if (c.kind === 'energy') {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
          ctx.fill();
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(2, -11);
          ctx.lineTo(-7, 2);
          ctx.lineTo(0, 2);
          ctx.lineTo(-3, 12);
          ctx.lineTo(8, -1);
          ctx.lineTo(1, -1);
          ctx.closePath();
          ctx.fill();
        } else if (c.kind === 'repair') {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.25)';
          ctx.fill();
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.roundRect(-11, -11, 22, 22, 5);
          ctx.fill();
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(-7, -2.5, 14, 5);
          ctx.fillRect(-2.5, -7, 5, 14);
        } else {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawVehicle(ctx, v, t) {
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);

      // Flash tint if recently damaged
      if (v.invulnTimer > 0 && Math.floor(v.invulnTimer * 18) % 2 === 0) {
        ctx.globalAlpha = 0.72;
      }

      // Inflatable Archimedes Auxiliary Pontoons (expand on Hydro Surge)
      if (v.pontoonInflation > 0.04) {
        const inf = v.pontoonInflation;
        ctx.save();
        ctx.fillStyle = `rgba(34, 211, 238, ${0.22 * inf})`;
        ctx.beginPath();
        ctx.ellipse(0, 14, 62 + inf * 10, 14 + inf * 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-56, 4, 112, 11 + inf * 9, 8);
        ctx.fill();
        ctx.stroke();
      }

      // Subtle Archimedes waterline ripple when buoyant in water
      if (v.inWater) {
        const rippleW = 54 + Math.sin(t * 7) * 4;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-rippleW, 16);
        ctx.lineTo(rippleW, 16);
        ctx.stroke();
      }

      // Hydro-hull Lower Pontoon Boat Shape
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = '#99f6e4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-54, 0);
      ctx.lineTo(54, 0);
      ctx.lineTo(44, 17);
      ctx.lineTo(-46, 17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main Amphibious Cabin Body
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-46, 1);
      ctx.lineTo(-36, -24);
      ctx.lineTo(14, -24);
      ctx.lineTo(36, -7);
      ctx.lineTo(54, -4);
      ctx.lineTo(54, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Cabin Windshield & Side Window
      ctx.fillStyle = '#0f2936';
      ctx.beginPath();
      ctx.moveTo(-26, -20);
      ctx.lineTo(11, -20);
      ctx.lineTo(29, -7);
      ctx.lineTo(-26, -7);
      ctx.closePath();
      ctx.fill();

      // Roof Beacon & Archimedes Crest
      ctx.fillStyle = v.surgeActive ? '#22d3ee' : '#2dd4bf';
      ctx.fillRect(-16, -29, 18, 5);
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(-42, -5, 42, 4);

      // Headlight beam in rainy weather
      const beamGrad = ctx.createLinearGradient(54, -4, 210, -4);
      beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(54, -4);
      ctx.lineTo(210, -34);
      ctx.lineTo(210, 26);
      ctx.closePath();
      ctx.fill();

      // Rear Hydro-Propeller spin when in water
      if (v.inWater) {
        ctx.save();
        ctx.translate(-56, 10);
        const blade = Math.sin(t * 28) * 8;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -blade);
        ctx.lineTo(0, blade);
        ctx.stroke();
        ctx.restore();
      }

      // Suspension Struts & Wheels
      const wheelOffsets = [
        { x: -MA.CONSTANTS.WHEEL_BASE_HALF, comp: v.rearCompression },
        { x: MA.CONSTANTS.WHEEL_BASE_HALF, comp: v.frontCompression }
      ];
      for (let i = 0; i < 2; i++) {
        const wPos = wheelOffsets[i];
        const wy = MA.CONSTANTS.WHEEL_OFFSET_Y - wPos.comp * 0.45;
        // Strut
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(wPos.x, 6);
        ctx.lineTo(wPos.x, wy);
        ctx.stroke();

        // Tire + Paddle Tread Spokes
        ctx.save();
        ctx.translate(wPos.x, wy);
        ctx.rotate(v.wheelRotation);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, MA.CONSTANTS.WHEEL_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Spokes
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        for (let s = 0; s < 3; s++) {
          const a = (s * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -10, Math.sin(a) * -10);
          ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.kind === 'splash') ctx.fillStyle = '#bae6fd';
        else if (p.kind === 'spark') ctx.fillStyle = '#fb923c';
        else if (p.kind === 'repair') ctx.fillStyle = '#34d399';
        else if (p.kind === 'orb') ctx.fillStyle = '#facc15';
        else ctx.fillStyle = '#22d3ee';

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawRain(ctx, w, h, intensity, dt, paused) {
      ctx.save();
      const count = Math.floor(this.rainDrops.length * Math.min(1, intensity / 1.35));
      const windDx = -140 * intensity;
      const fallDy = 740 * (0.85 + intensity * 0.25);

      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const d = this.rainDrops[i];
        if (!paused) {
          d.x += (windDx * d.speed * dt) / w;
          d.y += (fallDy * d.speed * dt) / h;
          if (d.y > 1.05) {
            d.y = -0.05;
            d.x = Math.random() * 1.15;
          }
          if (d.x < -0.1) d.x += 1.15;
        }
        const px = d.x * w;
        const py = d.y * h;
        ctx.strokeStyle =
          d.layer === 0 ? 'rgba(186, 230, 253, 0.34)' : 'rgba(125, 211, 252, 0.20)';
        ctx.lineWidth = d.layer === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 4 * intensity, py + d.len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  MA.GameRenderer = GameRenderer;
})(window);
