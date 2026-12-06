(function (global) {
  'use strict';

  const RM = (global.RuinsMapping = global.RuinsMapping || {});

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = RM.VIEWPORT_WIDTH;
      this.height = RM.VIEWPORT_HEIGHT;
    }

    render(state) {
      const ctx = this.ctx;
      const T = RM.TILE_SIZE;
      const level = state.levelData;
      const theme = level.theme;

      ctx.save();
      ctx.fillStyle = '#0c0a0d';
      ctx.fillRect(0, 0, this.width, this.height);

      // Camera transform with screen shake
      const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeIntensity : 0;
      const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeIntensity : 0;
      const camX = Math.round(state.camera.x + shakeX);
      const camY = Math.round(state.camera.y + shakeY);

      ctx.translate(-camX, -camY);

      const minCol = Math.max(0, Math.floor(camX / T) - 1);
      const maxCol = Math.min(state.cols - 1, Math.ceil((camX + this.width) / T) + 1);
      const minRow = Math.max(0, Math.floor(camY / T) - 1);
      const maxRow = Math.min(state.rows - 1, Math.ceil((camY + this.height) / T) + 1);

      // 1. Render Terrain Tiles
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          this._drawTile(ctx, state, c, r, T, theme);
        }
      }

      // 2. Render Conduit Lines (Switches -> Doors / Bridges)
      this._drawConduits(ctx, state, T);

      // 3. Render Blade Track Grooves
      this._drawTrapTracks(ctx, state, T);

      // 4. Render Bridges over Chasms
      for (const br of state.bridges) {
        this._drawBridge(ctx, br, T, state.time);
      }

      // 5. Render Switches & Pressure Plates
      for (const sw of state.switches) {
        this._drawSwitch(ctx, sw, T, state.time, state.nearbySwitch && state.nearbySwitch.id === sw.id);
      }

      // 6. Render Floor Spikes
      for (const sp of state.spikes) {
        this._drawSpike(ctx, sp, T);
      }

      // 7. Render Exit Portal
      this._drawExit(ctx, state, T);

      // 8. Render Lore Tablets
      for (const tab of state.tablets) {
        this._drawTablet(ctx, tab, T, state.time);
      }

      // 9. Render Doors
      for (const door of state.doors) {
        this._drawDoor(ctx, door, T, state.switches, state.time);
      }

      // 10. Render Dart Gargoyles
      for (const dt of state.dartTraps) {
        this._drawDartTrap(ctx, dt, T);
      }

      // 11. Render Pushable Stone Blocks
      for (const blk of state.blocks) {
        this._drawBlock(ctx, blk, T, state.switches);
      }

      // 12. Render Map Fragments & Gems
      for (const frag of state.fragments) {
        if (!frag.collected) this._drawFragment(ctx, frag, T, state.time);
      }
      for (const gem of state.gems) {
        if (!gem.collected) this._drawGem(ctx, gem, T, state.time);
      }

      // 13. Render Wall Torches
      for (const torch of state.torches) {
        this._drawTorch(ctx, torch, T, state.time);
      }

      // 14. Render Darts / Projectiles
      for (const proj of state.projectiles) {
        this._drawProjectile(ctx, proj);
      }

      // 15. Render Moving Traps
      for (const trap of state.movingTraps) {
        this._drawMovingTrap(ctx, trap, state.time);
      }

      // 16. Render Explorer Player
      this._drawPlayer(ctx, state.player, state.time);

      // 17. Render Particles
      this._drawParticles(ctx, state.particles);

      // 18. Interact Prompt in World Space
      if (state.nearbySwitch) {
        this._drawInteractPrompt(ctx, state.nearbySwitch, T, state.time);
      }

      ctx.restore();

      // 19. Atmospheric Lighting Vignette & Lantern Glow (Screen Space)
      this._drawLighting(ctx, state, camX, camY, T);

      // 20. Damage Flash Vignette
      if (state.damageFlash > 0) {
        ctx.fillStyle = `rgba(210, 38, 38, ${Math.min(0.45, state.damageFlash * 0.55)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // 21. Exit Direction Indicator (if Exit unlocked and off-center)
      if (state.exitUnlocked) {
        this._drawExitPointer(ctx, state, camX, camY, T);
      }

      // 22. Live Parchment Minimap (Top-Right)
      this._drawMinimap(ctx, state);

      // 23. Floating Toasts
      this._drawToasts(ctx, state.toasts);
    }

    _drawTile(ctx, state, c, r, T, theme) {
      const tile = state.grid[r][c];
      const x = c * T;
      const y = r * T;
      const hash = (c * 73 + r * 37) % 11;

      if (tile === RM.TILES.CHASM) {
        // Deep Abyss
        ctx.fillStyle = '#09080c';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#14111a';
        ctx.fillRect(x, y, T, 6);
        ctx.strokeStyle = 'rgba(110, 95, 140, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
        return;
      }

      // Base Floor
      ctx.fillStyle = hash < 5 ? theme.floorA : theme.floorB;
      ctx.fillRect(x, y, T, T);

      // Subtle tile seams and stone texture
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);

      if (hash === 2 || hash === 8) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
        ctx.fillRect(x + 6, y + 8, 12, 8);
      }
      if (hash === 4) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 12);
        ctx.lineTo(x + 18, y + 20);
        ctx.lineTo(x + 26, y + 17);
        ctx.stroke();
      }
      if (hash === 1 || hash === 6) {
        // Tiny moss speck
        ctx.fillStyle = 'rgba(65, 130, 82, 0.25)';
        ctx.fillRect(x + 4, y + T - 9, 7, 5);
      }

      if (tile === RM.TILES.WALL) {
        this._drawWallTile(ctx, state, c, r, x, y, T, theme, hash);
      } else if (tile === RM.TILES.SECRET) {
        const key = `${c},${r}`;
        const revealed = state.revealedSecrets.has(key);
        if (!revealed) {
          this._drawWallTile(ctx, state, c, r, x, y, T, theme, hash);
          // Disguised vine & faint crack shimmer hint
          ctx.strokeStyle = 'rgba(92, 186, 118, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 4);
          ctx.quadraticCurveTo(x + 18, y + 18, x + 12, y + 36);
          ctx.moveTo(x + 28, y + 6);
          ctx.quadraticCurveTo(x + 22, y + 22, x + 31, y + 34);
          ctx.stroke();

          // Subtle crack lines
          ctx.strokeStyle = 'rgba(255, 224, 150, 0.24)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x + 16, y + 10);
          ctx.lineTo(x + 22, y + 20);
          ctx.lineTo(x + 15, y + 29);
          ctx.stroke();

          const pulse = 0.14 + 0.1 * Math.sin(state.time * 3 + c + r);
          ctx.fillStyle = `rgba(98, 224, 140, ${pulse})`;
          ctx.fillRect(x + 3, y + 3, T - 6, T - 6);
        } else {
          // Revealed passage: parted vines along borders
          ctx.fillStyle = 'rgba(42, 92, 56, 0.35)';
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = '#47945c';
          ctx.fillRect(x + 2, y + 2, 5, 10);
          ctx.fillRect(x + T - 7, y + T - 12, 5, 10);
        }
      }
    }

    _drawWallTile(ctx, state, c, r, x, y, T, theme, hash) {
      const belowWalkable =
        r + 1 < state.rows && state.grid[r + 1][c] !== RM.TILES.WALL;

      ctx.fillStyle = theme.wallTop;
      ctx.fillRect(x, y, T, T);

      // Brick lines
      ctx.strokeStyle = theme.wallStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.75, y + 0.75, T - 1.5, T - 1.5);

      ctx.beginPath();
      ctx.moveTo(x, y + T * 0.5);
      ctx.lineTo(x + T, y + T * 0.5);
      ctx.moveTo(x + T * 0.5, y);
      ctx.lineTo(x + T * 0.5, y + T * 0.5);
      ctx.stroke();

      // Highlight top bevel
      ctx.fillStyle = 'rgba(255, 240, 210, 0.1)';
      ctx.fillRect(x + 2, y + 2, T - 4, 4);

      if (belowWalkable) {
        ctx.fillStyle = theme.wallFace;
        ctx.fillRect(x, y + T - 11, T, 11);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(x, y + T - 3, T, 3);
      }

      if (hash % 4 === 0) {
        ctx.fillStyle = '#3d7d4d';
        ctx.fillRect(x + 4, y + 5, 9, 4);
      }
    }

    _drawConduits(ctx, state, T) {
      for (const door of state.doors) {
        const palette = RM.RUNE_COLORS[door.color] || RM.RUNE_COLORS.amber;
        const dx = door.col * T + T / 2;
        const dy = door.row * T + T / 2;
        for (const swId of door.requiredSwitches) {
          const sw = state.switches.find((s) => s.id === swId);
          if (!sw) continue;
          const sx = sw.col * T + T / 2;
          const sy = sw.row * T + T / 2;
          ctx.save();
          ctx.strokeStyle = sw.active ? palette.main : 'rgba(180, 165, 145, 0.16)';
          ctx.globalAlpha = sw.active ? 0.55 : 0.45;
          ctx.lineWidth = sw.active ? 2.5 : 1.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, dy);
          ctx.lineTo(dx, dy);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const br of state.bridges) {
        const palette = RM.RUNE_COLORS[br.color] || RM.RUNE_COLORS.amber;
        const bx = br.col * T + T / 2;
        const by = br.row * T + T / 2;
        for (const swId of br.requiredSwitches) {
          const sw = state.switches.find((s) => s.id === swId);
          if (!sw) continue;
          const sx = sw.col * T + T / 2;
          const sy = sw.row * T + T / 2;
          ctx.save();
          ctx.strokeStyle = sw.active ? palette.main : 'rgba(180, 165, 145, 0.16)';
          ctx.globalAlpha = sw.active ? 0.55 : 0.4;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(bx, sy);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    _drawTrapTracks(ctx, state, T) {
      for (const trap of state.movingTraps) {
        if (trap.type !== 'blade' || trap.path.length < 2) continue;
        ctx.save();
        ctx.strokeStyle = '#120f0d';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        trap.path.forEach((pt, idx) => {
          const px = pt.col * T + T / 2;
          const py = pt.row * T + T / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.strokeStyle = 'rgba(180, 130, 70, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawBridge(ctx, br, T, time) {
      const x = br.col * T;
      const y = br.row * T;
      const palette = RM.RUNE_COLORS[br.color] || RM.RUNE_COLORS.amber;

      if (br.anim > 0.05) {
        const w = (T - 4) * br.anim;
        const cx = x + T / 2;
        ctx.fillStyle = '#6f5c47';
        ctx.fillRect(cx - w / 2, y + 3, w, T - 6);
        ctx.strokeStyle = palette.main;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - w / 2, y + 3, w, T - 6);

        // Bridge planks
        ctx.strokeStyle = '#3d3023';
        ctx.beginPath();
        ctx.moveTo(cx, y + 5);
        ctx.lineTo(cx, y + T - 5);
        ctx.stroke();
      } else {
        // Inactive rune outline on chasm edge
        const pulse = 0.25 + 0.15 * Math.sin(time * 3);
        ctx.strokeStyle = `rgba(245, 176, 65, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x + 4, y + 4, T - 8, T - 8);
        ctx.setLineDash([]);
      }
    }

    _drawSwitch(ctx, sw, T, time, isHighlighted) {
      const x = sw.col * T;
      const y = sw.row * T;
      const cx = x + T / 2;
      const cy = y + T / 2;
      const palette = RM.RUNE_COLORS[sw.color] || RM.RUNE_COLORS.amber;

      if (sw.type === 'plate') {
        ctx.fillStyle = '#332b26';
        ctx.fillRect(x + 5, y + 5, T - 10, T - 10);
        ctx.fillStyle = sw.active ? palette.main : '#4c4138';
        const inset = sw.active ? 9 : 7;
        ctx.fillRect(x + inset, y + inset, T - inset * 2, T - inset * 2);
        ctx.strokeStyle = palette.main;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 6, y + 6, T - 12, T - 12);

        // Engraved weight icon
        ctx.fillStyle = sw.active ? '#1d1610' : palette.main;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Lever pedestal
        ctx.fillStyle = '#3c322b';
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isHighlighted ? '#ffffff' : palette.main;
        ctx.lineWidth = isHighlighted ? 2.5 : 1.6;
        ctx.stroke();

        // Lever arm
        const angle = sw.active ? 0.55 : -0.55;
        const tipX = cx + Math.sin(angle) * 14;
        const tipY = cy + 2 - Math.cos(angle) * 14;
        ctx.strokeStyle = '#d4c3aa';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy + 4);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = sw.active ? palette.main : '#b59d7e';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
        ctx.fill();

        if (sw.active) {
          const glow = 0.25 + 0.15 * Math.sin(time * 5);
          ctx.fillStyle = palette.glow;
          ctx.globalAlpha = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    _drawSpike(ctx, sp, T) {
      const x = sp.col * T;
      const y = sp.row * T;
      const phase = sp.phase;

      // Recessed metal plate
      ctx.fillStyle = '#181416';
      ctx.fillRect(x + 4, y + 4, T - 8, T - 8);
      ctx.strokeStyle = phase === 'warn' ? '#ff9f1c' : '#4a3d42';
      ctx.lineWidth = phase === 'warn' ? 2 : 1.2;
      ctx.strokeRect(x + 4, y + 4, T - 8, T - 8);

      const holes = [
        [12, 12],
        [28, 12],
        [12, 28],
        [28, 28],
      ];

      for (const [hx, hy] of holes) {
        ctx.fillStyle = '#090708';
        ctx.beginPath();
        ctx.arc(x + hx, y + hy, 3.6, 0, Math.PI * 2);
        ctx.fill();

        if (phase === 'warn') {
          ctx.fillStyle = '#ff9f1c';
          ctx.beginPath();
          ctx.arc(x + hx, y + hy, 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (phase === 'active') {
          // Metallic spike triangle
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(x + hx - 4, y + hy + 3);
          ctx.lineTo(x + hx, y + hy - 10);
          ctx.lineTo(x + hx + 4, y + hy + 3);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(x + hx, y + hy - 10);
          ctx.lineTo(x + hx + 4, y + hy + 3);
          ctx.lineTo(x + hx, y + hy + 3);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    _drawExit(ctx, state, T) {
      if (!state.exitPos) return;
      const x = state.exitPos.col * T;
      const y = state.exitPos.row * T;
      const cx = x + T / 2;
      const cy = y + T / 2;
      const unlocked = state.exitUnlocked;

      // Stone threshold archway
      ctx.fillStyle = '#3a2f26';
      ctx.fillRect(x + 2, y + 2, T - 4, T - 4);
      ctx.strokeStyle = unlocked ? '#ffd166' : '#6c5a4a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 3, y + 3, T - 6, T - 6);

      if (unlocked) {
        const pulse = Math.sin(state.time * 4) * 2.5;
        const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 17 + pulse);
        grad.addColorStop(0, '#fff7cc');
        grad.addColorStop(0.5, '#52e3a4');
        grad.addColorStop(1, 'rgba(22, 163, 74, 0.15)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 17 + pulse, 0, Math.PI * 2);
        ctx.fill();

        // Swirling compass ring
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(state.time * 1.8);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        // Sealed dark portal with lock ring
        ctx.fillStyle = '#171316';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8b6f4e';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Tiny lock dot
        ctx.fillStyle = '#c28b42';
        ctx.fillRect(cx - 4, cy - 2, 8, 7);
        ctx.beginPath();
        ctx.arc(cx, cy - 3, 3, Math.PI, 0);
        ctx.stroke();
      }
    }

    _drawTablet(ctx, tab, T, time) {
      const x = tab.col * T;
      const y = tab.row * T;
      const cx = x + T / 2;
      const cy = y + T / 2;

      ctx.fillStyle = '#5c524b';
      ctx.fillRect(x + 9, y + 6, T - 18, T - 12);
      ctx.strokeStyle = '#29221e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 9, y + 6, T - 18, T - 12);

      // Glowing carved glyph lines
      const alpha = 0.55 + 0.3 * Math.sin(time * 2.8 + tab.col);
      ctx.strokeStyle = `rgba(116, 224, 198, ${alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 5);
      ctx.lineTo(cx + 6, cy - 5);
      ctx.moveTo(cx - 5, cy);
      ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx - 6, cy + 5);
      ctx.lineTo(cx + 3, cy + 5);
      ctx.stroke();
    }

    _drawDoor(ctx, door, T, switches, time) {
      const x = door.col * T;
      const y = door.row * T;
      const palette = RM.RUNE_COLORS[door.color] || RM.RUNE_COLORS.amber;

      if (door.openAnim >= 0.98) {
        // Open floor threshold indicator
        ctx.strokeStyle = palette.glow;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 3, y + 3, T - 6, T - 6);
        return;
      }

      const slide = door.openAnim * (T * 0.48);
      ctx.save();
      ctx.fillStyle = '#332924';
      ctx.fillRect(x + 2, y + 2, (T - 4) / 2 - slide, T - 4);
      ctx.fillRect(x + T / 2 + slide, y + 2, (T - 4) / 2 - slide, T - 4);

      ctx.strokeStyle = palette.main;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, T - 4, T - 4);

      // Multi-seal indicators for Level 3 Tri-Seal gate or single rune diamond
      const reqCount = door.requiredSwitches.length;
      if (reqCount > 1) {
        door.requiredSwitches.forEach((swId, idx) => {
          const sw = switches.find((s) => s.id === swId);
          const swColor = sw ? (RM.RUNE_COLORS[sw.color] || palette).main : palette.main;
          const dotX = x + 10 + idx * 10;
          const dotY = y + T / 2;
          ctx.fillStyle = sw && sw.active ? swColor : '#1a1513';
          ctx.beginPath();
          ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = swColor;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        });
      } else {
        const pulse = 0.65 + 0.35 * Math.sin(time * 3);
        ctx.fillStyle = palette.main;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.moveTo(x + T / 2, y + 10);
        ctx.lineTo(x + T - 11, y + T / 2);
        ctx.lineTo(x + T / 2, y + T - 10);
        ctx.lineTo(x + 11, y + T / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawDartTrap(ctx, dt, T) {
      const cx = dt.col * T + T / 2;
      const cy = dt.row * T + T / 2;
      ctx.save();
      ctx.translate(cx, cy);
      let angle = 0;
      if (dt.dir === 'E') angle = 0;
      else if (dt.dir === 'S') angle = Math.PI / 2;
      else if (dt.dir === 'W') angle = Math.PI;
      else if (dt.dir === 'N') angle = -Math.PI / 2;
      ctx.rotate(angle);

      // Carved stone gargoyle nozzle
      ctx.fillStyle = '#4c3f37';
      ctx.fillRect(-12, -11, 24, 22);
      ctx.strokeStyle = '#1f1814';
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -11, 24, 22);

      // Glowing muzzle eye
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath();
      ctx.arc(7, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBlock(ctx, blk, T, switches) {
      const x = blk.x - T / 2 + 3;
      const y = blk.y - T / 2 + 3;
      const size = T - 6;

      const onPlate = switches.some(
        (sw) => sw.type === 'plate' && sw.col === blk.col && sw.row === blk.row
      );

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x + 3, y + 4, size, size);

      // Stone monolith body
      ctx.fillStyle = onPlate ? '#7a6949' : '#6b5c4d';
      ctx.fillRect(x, y, size, size);

      ctx.fillStyle = '#8b7965';
      ctx.fillRect(x + 2, y + 2, size - 4, 5);

      ctx.strokeStyle = onPlate ? '#ffd166' : '#2a221c';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, size, size);

      // Carved glyph cross
      ctx.strokeStyle = onPlate ? '#ffd166' : '#3a2f26';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, y + 8, size - 16, size - 16);
    }

    _drawFragment(ctx, frag, T, time) {
      const cx = frag.col * T + T / 2;
      const bob = Math.sin(time * 3.4 + frag.col) * 3.5;
      const cy = frag.row * T + T / 2 + bob;

      // Golden glow
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
      grad.addColorStop(0, 'rgba(255, 220, 110, 0.55)');
      grad.addColorStop(1, 'rgba(255, 190, 50, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();

      // Torn ancient map parchment piece
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(time * 2 + frag.row) * 0.1);
      ctx.fillStyle = '#f5dfa2';
      ctx.strokeStyle = '#8d5b1f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -9);
      ctx.lineTo(9, -11);
      ctx.lineTo(11, 2);
      ctx.lineTo(6, 10);
      ctx.lineTo(-9, 9);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Drawn map route X on fragment
      ctx.strokeStyle = '#a84422';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(2, 2);
      ctx.moveTo(1, -4);
      ctx.lineTo(6, 1);
      ctx.moveTo(6, -4);
      ctx.lineTo(1, 1);
      ctx.stroke();
      ctx.restore();
    }

    _drawGem(ctx, gem, T, time) {
      const cx = gem.col * T + T / 2;
      const bob = Math.sin(time * 4 + gem.row) * 2.5;
      const cy = gem.row * T + T / 2 + bob;

      ctx.fillStyle = 'rgba(72, 229, 155, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38e89e';
      ctx.strokeStyle = '#b4ffe0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    _drawTorch(ctx, torch, T, time) {
      const cx = torch.col * T + T / 2;
      const cy = torch.row * T + 10;
      const flicker = Math.sin(time * 13 + torch.col * 3) * 1.4;

      ctx.fillStyle = '#5a432e';
      ctx.fillRect(cx - 2, cy, 4, 9);

      ctx.fillStyle = '#ff922b';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 5 + flicker * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawProjectile(ctx, proj) {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(Math.atan2(proj.vy, proj.vx));

      ctx.fillStyle = '#ff595e';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -3.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6, 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-3, -1, 7, 2);
      ctx.restore();
    }

    _drawMovingTrap(ctx, trap, time) {
      ctx.save();
      ctx.translate(trap.x, trap.y);

      if (trap.type === 'blade') {
        ctx.rotate(time * 9);
        // Spinning saw-blade teeth
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        const teeth = 8;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const r = i % 2 === 0 ? 16 : 10;
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Cursed Stone Sentinel
        const hover = Math.sin(time * 5) * 2.5;
        ctx.translate(0, hover);

        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3b3340';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 14);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing sentinel eye
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, time) {
      if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        // Brief flash blink during i-frames
        ctx.save();
        ctx.globalAlpha = 0.42;
        this._drawExplorerSprite(ctx, p);
        ctx.restore();
        return;
      }
      this._drawExplorerSprite(ctx, p);
    }

    _drawExplorerSprite(ctx, p) {
      const bob = p.moving ? Math.sin(p.walkPhase * 12) * 2.2 : 0;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 11, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, bob);

      // Backpack / Bedroll
      ctx.fillStyle = '#6f4518';
      if (p.facing === 'left') ctx.fillRect(4, -5, 7, 12);
      else if (p.facing === 'right') ctx.fillRect(-11, -5, 7, 12);
      else ctx.fillRect(-7, -7, 14, 10);

      // Cloak / Tunic body
      ctx.fillStyle = '#1f9d78';
      ctx.strokeStyle = '#0e4736';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-9, -4, 18, 15, 5);
      ctx.fill();
      ctx.stroke();

      // Scarf / Collar accent
      ctx.fillStyle = '#f4c152';
      ctx.fillRect(-6, -3, 12, 3.5);

      // Head
      ctx.fillStyle = '#f2caa2';
      ctx.beginPath();
      ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Directional eyes
      ctx.fillStyle = '#1a1412';
      if (p.facing === 'down') {
        ctx.fillRect(-3.5, -5.5, 2, 2.5);
        ctx.fillRect(1.5, -5.5, 2, 2.5);
      } else if (p.facing === 'left') {
        ctx.fillRect(-5, -5.5, 2, 2.5);
      } else if (p.facing === 'right') {
        ctx.fillRect(3, -5.5, 2, 2.5);
      }

      // Explorer Wide-Brim Hat
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#3f260e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -10.5, 11.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a46c35';
      ctx.beginPath();
      ctx.roundRect(-6, -15.5, 12, 6, 3);
      ctx.fill();
      ctx.stroke();

      // Hat gold band
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-6, -11.5, 12, 2);

      // Lantern held in side hand
      const lx = p.facing === 'left' ? -11 : 11;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(lx, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (const pt of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawInteractPrompt(ctx, sw, T, time) {
      const cx = sw.col * T + T / 2;
      const cy = sw.row * T - 12 + Math.sin(time * 5) * 2;
      const label = `[E] ${sw.active ? 'Toggle' : 'Pull'} Lever`;

      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      const w = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(18, 14, 12, 0.9)';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - 13, w, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffeaa7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy - 2);
      ctx.restore();
    }

    _drawLighting(ctx, state, camX, camY, T) {
      // Soft radial torch & lantern illumination using destination-out offscreen-free dark vignette
      // Use additive light halos + clean edge vignette for zero performance hit
      const px = state.player.x - camX;
      const py = state.player.y - camY;

      const playerGlow = ctx.createRadialGradient(px, py, 16, px, py, 155);
      playerGlow.addColorStop(0, 'rgba(255, 210, 120, 0.14)');
      playerGlow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = playerGlow;
      ctx.fillRect(px - 155, py - 155, 310, 310);

      for (const torch of state.torches) {
        const tx = torch.col * T + T / 2 - camX;
        const ty = torch.row * T + 10 - camY;
        if (tx < -120 || tx > this.width + 120 || ty < -120 || ty > this.height + 120) continue;
        const flicker = Math.sin(state.time * 10 + torch.col) * 6;
        const tg = ctx.createRadialGradient(tx, ty, 4, tx, ty, 95 + flicker);
        tg.addColorStop(0, 'rgba(255, 165, 60, 0.16)');
        tg.addColorStop(1, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = tg;
        ctx.fillRect(tx - 105, ty - 105, 210, 210);
      }

      // Edge atmospheric vignette
      const vig = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.38,
        this.width / 2,
        this.height / 2,
        this.width * 0.72
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, `rgba(7, 5, 8, ${state.levelData.theme.ambientDarkness})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawExitPointer(ctx, state, camX, camY, T) {
      if (!state.exitPos) return;
      const ex = state.exitPos.col * T + T / 2 - camX;
      const ey = state.exitPos.row * T + T / 2 - camY;
      if (ex >= 30 && ex <= this.width - 30 && ey >= 30 && ey <= this.height - 30) return;

      const angle = Math.atan2(ey - this.height / 2, ex - this.width / 2);
      const radius = 230;
      const ix = Math.max(44, Math.min(this.width - 44, this.width / 2 + Math.cos(angle) * radius));
      const iy = Math.max(44, Math.min(this.height - 44, this.height / 2 + Math.sin(angle) * radius));

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#1b1511';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawMinimap(ctx, state) {
      const cell = 4;
      const pad = 8;
      const mapW = state.cols * cell;
      const mapH = state.rows * cell;
      const boxW = mapW + pad * 2;
      const boxH = mapH + pad * 2 + 16;
      const mx = this.width - boxW - 14;
      const my = 14;

      ctx.save();
      ctx.fillStyle = 'rgba(26, 20, 16, 0.86)';
      ctx.strokeStyle = '#b78b4a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mx, my, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#f0d290';
      ctx.textAlign = 'center';
      ctx.fillText('EXPEDITION MAP', mx + boxW / 2, my + 11);

      const ox = mx + pad;
      const oy = my + pad + 12;

      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          if (!state.explored[r][c]) {
            ctx.fillStyle = 'rgba(12, 10, 12, 0.92)';
            ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
            continue;
          }
          const t = state.grid[r][c];
          if (t === RM.TILES.WALL) {
            ctx.fillStyle = '#6f5c49';
          } else if (t === RM.TILES.SECRET && !state.revealedSecrets.has(`${c},${r}`)) {
            ctx.fillStyle = '#6f5c49';
          } else if (t === RM.TILES.CHASM) {
            const hasActiveBridge = state.bridges.some((b) => b.col === c && b.row === r && b.active);
            ctx.fillStyle = hasActiveBridge ? '#b88f53' : '#14111b';
          } else {
            ctx.fillStyle = '#d4b886';
          }
          ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
        }
      }

      // Uncollected explored fragments
      for (const frag of state.fragments) {
        if (!frag.collected && state.explored[frag.row] && state.explored[frag.row][frag.col]) {
          ctx.fillStyle = '#ffbe0b';
          ctx.fillRect(ox + frag.col * cell, oy + frag.row * cell, cell, cell);
        }
      }

      // Exit icon if explored or unlocked
      if (
        state.exitPos &&
        (state.exitUnlocked || state.explored[state.exitPos.row][state.exitPos.col])
      ) {
        ctx.fillStyle = state.exitUnlocked ? '#2ee59d' : '#f87171';
        ctx.fillRect(ox + state.exitPos.col * cell - 1, oy + state.exitPos.row * cell - 1, cell + 2, cell + 2);
      }

      // Explorer dot
      const pc = Math.floor(state.player.x / RM.TILE_SIZE);
      const pr = Math.floor(state.player.y / RM.TILE_SIZE);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(ox + pc * cell + cell / 2, oy + pr * cell + cell / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawToasts(ctx, toasts) {
      toasts.forEach((t, idx) => {
        const alpha = Math.min(1, t.life / 0.4, (t.maxLife - t.elapsed) / 0.4 + 1);
        const y = 24 + idx * 34;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, t.life < 0.45 ? t.life / 0.45 : 1));
        ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
        const w = ctx.measureText(t.text).width + 28;
        ctx.fillStyle = 'rgba(20, 16, 13, 0.9)';
        ctx.strokeStyle = t.color || '#f4c152';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(this.width / 2 - w / 2, y, w, 28, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fdf3d7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.text, this.width / 2, y + 14.5);
        ctx.restore();
      });
    }
  }

  RM.GameRenderer = GameRenderer;
})(window);
