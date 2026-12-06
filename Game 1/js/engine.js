(function (global) {
  'use strict';

  const RM = (global.RuinsMapping = global.RuinsMapping || {});

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.renderer = new RM.GameRenderer(canvas);
      this.callbacks = callbacks || {};
      this.keys = new Set();
      this.virtualInput = { up: false, down: false, left: false, right: false };

      this.gameState = RM.GAME_STATES.MENU;
      this.currentLevelIndex = 0;
      this.totalRunScore = 0;
      this.totalRunTime = 0;
      this.totalSecretsFound = 0;
      this.state = null;

      this.rafId = null;
      this.lastTimestamp = 0;

      this.progress = this._loadProgress();
      this._bindInput();
    }

    _loadProgress() {
      const fallback = {
        levels: {},
      };
      try {
        const raw = global.localStorage.getItem(RM.STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed && parsed.levels ? parsed : fallback;
      } catch (e) {
        return fallback;
      }
    }

    _saveProgress() {
      try {
        global.localStorage.setItem(RM.STORAGE_KEY, JSON.stringify(this.progress));
      } catch (e) {
        // Ignore storage restrictions
      }
    }

    getProgress() {
      return this.progress;
    }

    _bindInput() {
      this._onKeyDown = (e) => {
        if (RM.audio) RM.audio.unlock();

        const code = e.code;
        if (
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) &&
          this.gameState === RM.GAME_STATES.PLAYING
        ) {
          e.preventDefault();
        }

        if (code === 'Escape' || code === 'KeyP') {
          if (code === 'Escape' && this.callbacks.isModalOpen && this.callbacks.isModalOpen()) {
            if (this.callbacks.onCloseModal) this.callbacks.onCloseModal();
            return;
          }
          if (this.gameState === RM.GAME_STATES.PLAYING) {
            this.pause();
            return;
          } else if (this.gameState === RM.GAME_STATES.PAUSED) {
            this.resume();
            return;
          }
        }

        if (code === 'KeyR' && this.gameState === RM.GAME_STATES.PLAYING) {
          this.restartLevel();
          return;
        }

        if (code === 'KeyM') {
          if (this.callbacks.onToggleMute) this.callbacks.onToggleMute();
          return;
        }

        if (
          (code === 'KeyE' || code === 'Space') &&
          this.gameState === RM.GAME_STATES.PLAYING &&
          !e.repeat
        ) {
          this._handleInteract();
        }

        this.keys.add(code);
      };

      this._onKeyUp = (e) => {
        this.keys.delete(e.code);
      };

      this._onBlur = () => {
        this.keys.clear();
        this.clearVirtualInput();
      };

      global.addEventListener('keydown', this._onKeyDown);
      global.addEventListener('keyup', this._onKeyUp);
      global.addEventListener('blur', this._onBlur);
    }

    setVirtualInput(dir, pressed) {
      if (dir in this.virtualInput) {
        this.virtualInput[dir] = pressed;
      }
    }

    clearVirtualInput() {
      this.virtualInput.up = false;
      this.virtualInput.down = false;
      this.virtualInput.left = false;
      this.virtualInput.right = false;
    }

    interactAction() {
      if (this.gameState === RM.GAME_STATES.PLAYING) {
        this._handleInteract();
      }
    }

    startCampaign() {
      this.totalRunScore = 0;
      this.totalRunTime = 0;
      this.totalSecretsFound = 0;
      this.startLevel(0);
    }

    startLevel(levelIndex) {
      const clamped = Math.max(0, Math.min(RM.LEVELS.length - 1, levelIndex));
      this.currentLevelIndex = clamped;
      this.loadLevel(clamped);
      this.gameState = RM.GAME_STATES.PLAYING;
      if (RM.audio) {
        RM.audio.unlock();
        RM.audio.setMusicMode(clamped === 2 ? 'intense' : 'explore');
      }
      this._startLoop();
      this._emitHud();
    }

    restartLevel() {
      this.keys.clear();
      this.clearVirtualInput();
      this.startLevel(this.currentLevelIndex);
    }

    pause() {
      if (this.gameState !== RM.GAME_STATES.PLAYING) return;
      this.gameState = RM.GAME_STATES.PAUSED;
      this.keys.clear();
      this.clearVirtualInput();
      if (RM.audio) RM.audio.setMusicMode('paused');
      if (this.callbacks.onStateChange) this.callbacks.onStateChange(this.gameState);
    }

    resume() {
      if (this.gameState !== RM.GAME_STATES.PAUSED) return;
      this.gameState = RM.GAME_STATES.PLAYING;
      this.lastTimestamp = performance.now();
      if (RM.audio) {
        RM.audio.setMusicMode(this.currentLevelIndex === 2 ? 'intense' : 'explore');
      }
      if (this.callbacks.onStateChange) this.callbacks.onStateChange(this.gameState);
    }

    returnToMenu() {
      this.gameState = RM.GAME_STATES.MENU;
      this.keys.clear();
      this.clearVirtualInput();
      if (RM.audio) RM.audio.setMusicMode('menu');
      this._stopLoop();
      if (this.callbacks.onStateChange) this.callbacks.onStateChange(this.gameState);
    }

    loadLevel(index) {
      const levelData = RM.LEVELS[index];
      const T = RM.TILE_SIZE;
      const rows = levelData.map.length;
      const cols = levelData.map[0].length;
      const grid = [];
      let startPos = { col: 2, row: 2 };
      let exitPos = null;

      for (let r = 0; r < rows; r++) {
        const rowArr = [];
        for (let c = 0; c < cols; c++) {
          const ch = levelData.map[r][c];
          if (ch === RM.TILES.START) {
            startPos = { col: c, row: r };
            rowArr.push(RM.TILES.FLOOR);
          } else if (ch === RM.TILES.EXIT) {
            exitPos = { col: c, row: r };
            rowArr.push(RM.TILES.EXIT);
          } else {
            rowArr.push(ch);
          }
        }
        grid.push(rowArr);
      }

      const explored = Array.from({ length: rows }, () => Array(cols).fill(false));

      const px = startPos.col * T + T / 2;
      const py = startPos.row * T + T / 2;

      this.state = {
        levelData,
        rows,
        cols,
        grid,
        explored,
        revealedSecrets: new Set(),
        exitPos,
        exitUnlocked: false,
        time: 0,
        elapsed: 0,
        score: 0,
        damagedThisLevel: false,
        secretsDiscovered: 0,
        openedMechanisms: new Set(),
        damageFlash: 0,
        shakeTimer: 0,
        shakeIntensity: 0,
        nearbySwitch: null,
        activeTablet: null,
        toasts: [],
        particles: [],
        projectiles: [],
        player: {
          x: px,
          y: py,
          lastSafeX: px,
          lastSafeY: py,
          radius: RM.PLAYER_CONFIG.RADIUS,
          facing: 'down',
          moving: false,
          walkPhase: 0,
          health: RM.PLAYER_CONFIG.MAX_HEALTH,
          maxHealth: RM.PLAYER_CONFIG.MAX_HEALTH,
          invulnTimer: 0,
          pushTarget: null,
          pushDir: null,
          pushHold: 0,
        },
        camera: {
          x: Math.max(0, Math.min(cols * T - RM.VIEWPORT_WIDTH, px - RM.VIEWPORT_WIDTH / 2)),
          y: Math.max(0, Math.min(rows * T - RM.VIEWPORT_HEIGHT, py - RM.VIEWPORT_HEIGHT / 2)),
        },
        fragments: levelData.fragments.map((f) => ({ ...f, collected: false })),
        gems: levelData.gems.map((g) => ({ ...g, collected: false })),
        tablets: levelData.tablets.map((t) => ({ ...t })),
        switches: levelData.switches.map((s) => ({ ...s, active: false })),
        doors: levelData.doors.map((d) => ({ ...d, open: false, openAnim: 0 })),
        bridges: levelData.bridges.map((b) => ({ ...b, active: false, anim: 0 })),
        blocks: levelData.blocks.map((blk) => ({
          ...blk,
          x: blk.col * T + T / 2,
          y: blk.row * T + T / 2,
          startX: blk.col * T + T / 2,
          startY: blk.row * T + T / 2,
          targetX: blk.col * T + T / 2,
          targetY: blk.row * T + T / 2,
          sliding: false,
          slideT: 0,
        })),
        spikes: levelData.spikes.map((sp) => ({ ...sp, phase: 'safe' })),
        dartTraps: levelData.dartTraps.map((dt) => ({
          ...dt,
          timer: dt.interval - (dt.offset || 0),
        })),
        movingTraps: levelData.movingTraps.map((mt) => {
          const idx = mt.startIndex || 0;
          const p0 = mt.path[idx];
          const dirSign = !mt.loop && idx >= mt.path.length - 1 ? -1 : 1;
          const targetIdx = mt.loop ? (idx + 1) % mt.path.length : idx + dirSign;
          return {
            ...mt,
            x: p0.col * T + T / 2,
            y: p0.row * T + T / 2,
            dirSign,
            targetIdx,
          };
        }),
        torches: levelData.torches.map((t) => ({ ...t })),
      };

      this._revealFogAroundPlayer();
      this._addToast(`Level ${levelData.id}: ${levelData.name}`, '#ffd166', 2.8);
      this.renderer.render(this.state);
    }

    _startLoop() {
      this._stopLoop();
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
        this.lastTimestamp = now;

        if (this.gameState === RM.GAME_STATES.PLAYING && this.state) {
          this._update(dt);
          this.renderer.render(this.state);
        } else if (this.state) {
          this.renderer.render(this.state);
        }

        if (
          this.gameState === RM.GAME_STATES.PLAYING ||
          this.gameState === RM.GAME_STATES.PAUSED
        ) {
          this.rafId = global.requestAnimationFrame(tick);
        }
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    _stopLoop() {
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _update(dt) {
      const s = this.state;
      s.time += dt;
      s.elapsed += dt;

      if (s.damageFlash > 0) s.damageFlash = Math.max(0, s.damageFlash - dt * 1.8);
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      if (s.player.invulnTimer > 0) s.player.invulnTimer = Math.max(0, s.player.invulnTimer - dt);

      this._updatePlayer(dt);
      this._updateBlocks(dt);
      this._evaluateMechanisms(dt);
      this._updateSpikes();
      this._updateDartTraps(dt);
      this._updateProjectiles(dt);
      this._updateMovingTraps(dt);
      this._checkPickups();
      this._updateLoreAndPrompts();
      this._updateParticles(dt);
      this._updateToasts(dt);
      this._updateCamera(dt);
      this._checkExit();

      this._emitHud();
    }

    _updatePlayer(dt) {
      const s = this.state;
      const p = s.player;
      const T = RM.TILE_SIZE;

      let ix = 0;
      let iy = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right) ix += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.up) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.down) iy += 1;

      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        p.moving = true;
        p.walkPhase += dt;

        if (Math.abs(ix) > Math.abs(iy)) {
          p.facing = ix > 0 ? 'right' : 'left';
        } else {
          p.facing = iy > 0 ? 'down' : 'up';
        }

        if (RM.audio) RM.audio.playSfx('step');
      } else {
        p.moving = false;
      }

      const speed = RM.PLAYER_CONFIG.SPEED;
      const dx = ix * speed * dt;
      const dy = iy * speed * dt;

      let pushedBlock = null;
      let pushAxis = null;

      if (dx !== 0) {
        const hitX = this._moveAxis(dx, 0);
        if (hitX && Math.abs(ix) >= Math.abs(iy) * 0.7) {
          pushedBlock = hitX;
          pushAxis = { dx: Math.sign(dx), dy: 0 };
        }
      }

      if (dy !== 0) {
        const hitY = this._moveAxis(0, dy);
        if (hitY && (!pushedBlock || Math.abs(iy) > Math.abs(ix))) {
          pushedBlock = hitY;
          pushAxis = { dx: 0, dy: Math.sign(dy) };
        }
      }

      // Block pushing logic
      if (pushedBlock && pushAxis && !pushedBlock.sliding) {
        if (
          p.pushTarget === pushedBlock.id &&
          p.pushDir &&
          p.pushDir.dx === pushAxis.dx &&
          p.pushDir.dy === pushAxis.dy
        ) {
          p.pushHold += dt;
          if (p.pushHold >= RM.PLAYER_CONFIG.PUSH_HOLD_TIME) {
            this._tryPushBlock(pushedBlock, pushAxis.dx, pushAxis.dy);
            p.pushHold = 0;
          }
        } else {
          p.pushTarget = pushedBlock.id;
          p.pushDir = pushAxis;
          p.pushHold = dt;
        }
      } else {
        p.pushTarget = null;
        p.pushDir = null;
        p.pushHold = 0;
      }

      // Check Secret Discovery & Safe Spot Recording
      const pc = Math.floor(p.x / T);
      const pr = Math.floor(p.y / T);
      if (pr >= 0 && pr < s.rows && pc >= 0 && pc < s.cols) {
        if (s.grid[pr][pc] === RM.TILES.SECRET) {
          this._revealSecret(pc, pr);
        }
        // Check adjacent secrets if touching edge
        const neighbors = [
          [pc + 1, pr],
          [pc - 1, pr],
          [pc, pr + 1],
          [pc, pr - 1],
        ];
        for (const [nc, nr] of neighbors) {
          if (nr >= 0 && nr < s.rows && nc >= 0 && nc < s.cols && s.grid[nr][nc] === RM.TILES.SECRET) {
            const dist = Math.hypot(p.x - (nc * T + T / 2), p.y - (nr * T + T / 2));
            if (dist < T * 0.72) {
              this._revealSecret(nc, nr);
            }
          }
        }

        const onSpike = s.spikes.some((sp) => sp.col === pc && sp.row === pr);
        const onFloor = s.grid[pr][pc] === RM.TILES.FLOOR || s.grid[pr][pc] === RM.TILES.MOSS;
        if (onFloor && !onSpike) {
          p.lastSafeX = pc * T + T / 2;
          p.lastSafeY = pr * T + T / 2;
        }
      }

      this._revealFogAroundPlayer();
    }

    _moveAxis(dx, dy) {
      const s = this.state;
      const p = s.player;
      const nextX = p.x + dx;
      const nextY = p.y + dy;

      const blocker = this._findBlocker(nextX, nextY, p.radius);
      if (!blocker) {
        p.x = nextX;
        p.y = nextY;
        return null;
      }

      // Gentle corner-nudge assist for smooth 1-tile doorway entry
      if (blocker.type === 'tile') {
        const nudge = 2.0;
        if (dx !== 0) {
          if (!this._findBlocker(nextX, p.y - nudge, p.radius)) {
            p.y -= nudge;
            return null;
          }
          if (!this._findBlocker(nextX, p.y + nudge, p.radius)) {
            p.y += nudge;
            return null;
          }
        } else if (dy !== 0) {
          if (!this._findBlocker(p.x - nudge, nextY, p.radius)) {
            p.x -= nudge;
            return null;
          }
          if (!this._findBlocker(p.x + nudge, nextY, p.radius)) {
            p.x += nudge;
            return null;
          }
        }
      }

      return blocker.type === 'block' ? blocker.block : null;
    }

    _findBlocker(cx, cy, radius) {
      const s = this.state;
      const T = RM.TILE_SIZE;

      const minC = Math.floor((cx - radius) / T);
      const maxC = Math.floor((cx + radius) / T);
      const minR = Math.floor((cy - radius) / T);
      const maxR = Math.floor((cy + radius) / T);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (r < 0 || r >= s.rows || c < 0 || c >= s.cols) {
            return { type: 'tile' };
          }
          const tile = s.grid[r][c];
          if (tile === RM.TILES.WALL) {
            return { type: 'tile' };
          }
          if (tile === RM.TILES.CHASM) {
            const bridged = s.bridges.some((b) => b.col === c && b.row === r && b.active);
            if (!bridged) return { type: 'tile' };
          }
          const closedDoor = s.doors.some((d) => d.col === c && d.row === r && !d.open);
          if (closedDoor) return { type: 'tile' };
        }
      }

      // Check pushable stone blocks
      for (const blk of s.blocks) {
        const half = T / 2 - 3;
        const nearestX = Math.max(blk.x - half, Math.min(cx, blk.x + half));
        const nearestY = Math.max(blk.y - half, Math.min(cy, blk.y + half));
        const dist = Math.hypot(cx - nearestX, cy - nearestY);
        if (dist < radius) {
          return { type: 'block', block: blk };
        }
      }

      return null;
    }

    _tryPushBlock(blk, dirX, dirY) {
      const s = this.state;
      const T = RM.TILE_SIZE;
      const targetCol = blk.col + dirX;
      const targetRow = blk.row + dirY;

      if (targetRow < 0 || targetRow >= s.rows || targetCol < 0 || targetCol >= s.cols) return false;
      const tile = s.grid[targetRow][targetCol];
      if (tile === RM.TILES.WALL || tile === RM.TILES.CHASM || tile === RM.TILES.SECRET || tile === RM.TILES.EXIT) {
        return false;
      }
      if (s.doors.some((d) => d.col === targetCol && d.row === targetRow)) return false;
      if (s.blocks.some((b) => b.id !== blk.id && b.col === targetCol && b.row === targetRow)) return false;
      if (s.switches.some((sw) => sw.type === 'lever' && sw.col === targetCol && sw.row === targetRow)) return false;

      blk.col = targetCol;
      blk.row = targetRow;
      blk.startX = blk.x;
      blk.startY = blk.y;
      blk.targetX = targetCol * T + T / 2;
      blk.targetY = targetRow * T + T / 2;
      blk.sliding = true;
      blk.slideT = 0;

      if (RM.audio) RM.audio.playSfx('push');
      this._spawnBurst(blk.x, blk.y, '#c2a67d', 7);
      return true;
    }

    _updateBlocks(dt) {
      for (const blk of this.state.blocks) {
        if (!blk.sliding) continue;
        blk.slideT += dt / RM.PLAYER_CONFIG.PUSH_SLIDE_TIME;
        if (blk.slideT >= 1) {
          blk.slideT = 1;
          blk.x = blk.targetX;
          blk.y = blk.targetY;
          blk.sliding = false;
        } else {
          const ease = 1 - Math.pow(1 - blk.slideT, 2);
          blk.x = blk.startX + (blk.targetX - blk.startX) * ease;
          blk.y = blk.startY + (blk.targetY - blk.startY) * ease;
        }
      }
    }

    _handleInteract() {
      const s = this.state;
      if (!s.nearbySwitch) return;
      const sw = s.nearbySwitch;
      if (sw.type === 'lever') {
        sw.active = !sw.active;
        if (RM.audio) RM.audio.playSfx('switch');
        const palette = RM.RUNE_COLORS[sw.color] || RM.RUNE_COLORS.amber;
        this._spawnBurst(
          sw.col * RM.TILE_SIZE + RM.TILE_SIZE / 2,
          sw.row * RM.TILE_SIZE + RM.TILE_SIZE / 2,
          palette.main,
          12
        );
        this._addToast(
          sw.active ? `${sw.label} Activated!` : `${sw.label} Deactivated`,
          palette.main,
          2.0
        );
      }
    }

    _evaluateMechanisms(dt) {
      const s = this.state;
      const T = RM.TILE_SIZE;
      const pc = Math.floor(s.player.x / T);
      const pr = Math.floor(s.player.y / T);

      for (const sw of s.switches) {
        if (sw.type === 'plate') {
          const hasBlock = s.blocks.some((b) => b.col === sw.col && b.row === sw.row);
          const hasPlayer = pc === sw.col && pr === sw.row;
          const nextActive = hasBlock || hasPlayer;
          if (nextActive && !sw.active) {
            if (RM.audio) RM.audio.playSfx('switch');
            const palette = RM.RUNE_COLORS[sw.color] || RM.RUNE_COLORS.amber;
            this._spawnBurst(sw.col * T + T / 2, sw.row * T + T / 2, palette.main, 12);
            if (hasBlock) {
              this._addToast(`${sw.label} Locked Down!`, palette.main, 2.0);
            }
          }
          sw.active = nextActive;
        }
      }

      for (const door of s.doors) {
        const shouldOpen = door.requiredSwitches.every((id) => {
          const sw = s.switches.find((x) => x.id === id);
          return sw && sw.active;
        });
        if (shouldOpen && !door.open) {
          door.open = true;
          if (RM.audio) RM.audio.playSfx('door');
          this._triggerShake(0.18, 4);
          const palette = RM.RUNE_COLORS[door.color] || RM.RUNE_COLORS.amber;
          this._spawnBurst(door.col * T + T / 2, door.row * T + T / 2, palette.main, 16);
          if (!s.openedMechanisms.has(door.id)) {
            s.openedMechanisms.add(door.id);
            s.score += RM.SCORE_CONFIG.PUZZLE;
            this._addToast(`${door.label} Unsealed! +${RM.SCORE_CONFIG.PUZZLE}`, palette.main, 2.4);
          } else {
            this._addToast(`${door.label} Unsealed!`, palette.main, 2.0);
          }
        } else if (!shouldOpen && door.open) {
          door.open = false;
        }
        const target = door.open ? 1 : 0;
        door.openAnim += (target - door.openAnim) * Math.min(1, dt * 10);
      }

      let newlyBridged = false;
      for (const br of s.bridges) {
        const shouldBridge = br.requiredSwitches.every((id) => {
          const sw = s.switches.find((x) => x.id === id);
          return sw && sw.active;
        });
        if (shouldBridge && !br.active) {
          br.active = true;
          newlyBridged = true;
          const groupKey = br.group || br.id;
          if (!s.openedMechanisms.has(groupKey)) {
            s.openedMechanisms.add(groupKey);
            s.score += RM.SCORE_CONFIG.PUZZLE;
          }
        } else if (!shouldBridge && br.active) {
          br.active = false;
        }
        const target = br.active ? 1 : 0;
        br.anim += (target - br.anim) * Math.min(1, dt * 8);
      }

      if (newlyBridged) {
        if (RM.audio) RM.audio.playSfx('door');
        this._addToast('Chasm Bridge Extended!', '#f5b041', 2.4);
      }
    }

    _updateSpikes() {
      const s = this.state;
      const T = RM.TILE_SIZE;

      for (const sp of s.spikes) {
        const total = sp.safe + sp.warn + sp.active;
        const cycle = (s.time + sp.offset) % total;
        if (cycle < sp.safe) sp.phase = 'safe';
        else if (cycle < sp.safe + sp.warn) sp.phase = 'warn';
        else sp.phase = 'active';

        if (sp.phase === 'active') {
          const sx = sp.col * T + T / 2;
          const sy = sp.row * T + T / 2;
          const dist = Math.hypot(s.player.x - sx, s.player.y - sy);
          if (dist < 15) {
            this._damagePlayer(sx, sy);
          }
        }
      }
    }

    _updateDartTraps(dt) {
      const s = this.state;
      const T = RM.TILE_SIZE;

      for (const trap of s.dartTraps) {
        trap.timer += dt;
        if (trap.timer >= trap.interval) {
          trap.timer -= trap.interval;
          let vx = 0;
          let vy = 0;
          if (trap.dir === 'E') vx = trap.speed;
          else if (trap.dir === 'W') vx = -trap.speed;
          else if (trap.dir === 'S') vy = trap.speed;
          else if (trap.dir === 'N') vy = -trap.speed;

          s.projectiles.push({
            x: trap.col * T + T / 2 + Math.sign(vx) * 20,
            y: trap.row * T + T / 2 + Math.sign(vy) * 20,
            vx,
            vy,
          });
          if (RM.audio) RM.audio.playSfx('dart');
        }
      }
    }

    _updateProjectiles(dt) {
      const s = this.state;
      const T = RM.TILE_SIZE;
      const kept = [];

      for (const proj of s.projectiles) {
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;

        const c = Math.floor(proj.x / T);
        const r = Math.floor(proj.y / T);

        if (r < 0 || r >= s.rows || c < 0 || c >= s.cols) continue;
        const tile = s.grid[r][c];
        if (tile === RM.TILES.WALL || (tile === RM.TILES.SECRET && !s.revealedSecrets.has(`${c},${r}`))) {
          this._spawnBurst(proj.x, proj.y, '#ff9f1c', 4);
          continue;
        }
        if (s.doors.some((d) => d.col === c && d.row === r && !d.open)) {
          this._spawnBurst(proj.x, proj.y, '#ff9f1c', 4);
          continue;
        }
        const hitBlock = s.blocks.some((blk) => Math.hypot(proj.x - blk.x, proj.y - blk.y) < 17);
        if (hitBlock) {
          this._spawnBurst(proj.x, proj.y, '#d4b886', 5);
          continue;
        }

        if (Math.hypot(proj.x - s.player.x, proj.y - s.player.y) < 15) {
          this._damagePlayer(proj.x, proj.y);
          continue;
        }

        kept.push(proj);
      }

      s.projectiles = kept;
    }

    _updateMovingTraps(dt) {
      const s = this.state;
      const T = RM.TILE_SIZE;

      for (const trap of s.movingTraps) {
        if (trap.path.length < 2) continue;

        const targetPt = trap.path[trap.targetIdx];
        if (!targetPt) continue;

        const tx = targetPt.col * T + T / 2;
        const ty = targetPt.row * T + T / 2;
        const dx = tx - trap.x;
        const dy = ty - trap.y;
        const dist = Math.hypot(dx, dy);
        const step = trap.speed * dt;

        if (dist <= step) {
          trap.x = tx;
          trap.y = ty;
          if (trap.loop) {
            trap.targetIdx = (trap.targetIdx + 1) % trap.path.length;
          } else {
            if (trap.targetIdx >= trap.path.length - 1) {
              trap.dirSign = -1;
            } else if (trap.targetIdx <= 0) {
              trap.dirSign = 1;
            }
            trap.targetIdx += trap.dirSign;
          }
        } else {
          trap.x += (dx / dist) * step;
          trap.y += (dy / dist) * step;
        }

        if (Math.hypot(trap.x - s.player.x, trap.y - s.player.y) < 19) {
          this._damagePlayer(trap.x, trap.y);
        }
      }
    }

    _damagePlayer(sourceX, sourceY) {
      const s = this.state;
      const p = s.player;
      if (p.invulnTimer > 0 || this.gameState !== RM.GAME_STATES.PLAYING) return;

      p.health -= 1;
      p.invulnTimer = RM.PLAYER_CONFIG.INVULN_DURATION;
      s.damagedThisLevel = true;
      s.damageFlash = 1.0;
      this._triggerShake(0.24, 7);
      this._spawnBurst(p.x, p.y, '#ef4444', 14);

      if (RM.audio) RM.audio.playSfx('hit');

      // Gentle knockback away from hazard or restore to last safe tile if trapped
      const dx = p.x - sourceX;
      const dy = p.y - sourceY;
      const len = Math.hypot(dx, dy) || 1;
      const knockX = (dx / len) * 16;
      const knockY = (dy / len) * 16;
      if (!this._findBlocker(p.x + knockX, p.y + knockY, p.radius)) {
        p.x += knockX;
        p.y += knockY;
      } else {
        p.x = p.lastSafeX;
        p.y = p.lastSafeY;
      }

      if (p.health <= 0) {
        p.health = 0;
        this.gameState = RM.GAME_STATES.GAME_OVER;
        this.keys.clear();
        this.clearVirtualInput();
        if (RM.audio) {
          RM.audio.setMusicMode('paused');
          RM.audio.playSfx('gameOver');
        }
        this._emitHud();
        if (this.callbacks.onGameOver) {
          this.callbacks.onGameOver({
            level: s.levelData,
            score: s.score,
            elapsed: s.elapsed,
          });
        }
      }
    }

    _revealSecret(col, row) {
      const s = this.state;
      const key = `${col},${row}`;
      if (s.revealedSecrets.has(key)) return;
      s.revealedSecrets.add(key);
      s.secretsDiscovered += 1;
      s.score += RM.SCORE_CONFIG.SECRET;
      if (RM.audio) RM.audio.playSfx('secret');
      this._spawnBurst(
        col * RM.TILE_SIZE + RM.TILE_SIZE / 2,
        row * RM.TILE_SIZE + RM.TILE_SIZE / 2,
        '#52d681',
        18
      );
      this._addToast(`Secret Passage Discovered! +${RM.SCORE_CONFIG.SECRET}`, '#52d681', 2.5);
    }

    _checkPickups() {
      const s = this.state;
      const T = RM.TILE_SIZE;

      for (const frag of s.fragments) {
        if (frag.collected) continue;
        const fx = frag.col * T + T / 2;
        const fy = frag.row * T + T / 2;
        if (Math.hypot(s.player.x - fx, s.player.y - fy) < 24) {
          frag.collected = true;
          s.score += RM.SCORE_CONFIG.FRAGMENT;
          if (RM.audio) RM.audio.playSfx('fragment');
          this._spawnBurst(fx, fy, '#ffd166', 20);

          const remaining = s.fragments.filter((f) => !f.collected).length;
          if (remaining === 0) {
            s.exitUnlocked = true;
            if (RM.audio) RM.audio.playSfx('exitOpen');
            this._triggerShake(0.2, 5);
            this._addToast('All Map Fragments Collected! Exit Portal Open!', '#2ee59d', 3.4);
          } else {
            this._addToast(
              `Map Fragment: ${frag.title} (+${RM.SCORE_CONFIG.FRAGMENT})`,
              '#ffd166',
              2.3
            );
          }
        }
      }

      for (const gem of s.gems) {
        if (gem.collected) continue;
        const gx = gem.col * T + T / 2;
        const gy = gem.row * T + T / 2;
        if (Math.hypot(s.player.x - gx, s.player.y - gy) < 22) {
          gem.collected = true;
          s.score += RM.SCORE_CONFIG.GEM;
          if (RM.audio) RM.audio.playSfx('gem');
          this._spawnBurst(gx, gy, '#38e89e', 14);
          this._addToast(`Ancient Emerald Found! +${RM.SCORE_CONFIG.GEM}`, '#38e89e', 2.0);
        }
      }
    }

    _updateLoreAndPrompts() {
      const s = this.state;
      const T = RM.TILE_SIZE;

      let bestSw = null;
      let bestDist = RM.PLAYER_CONFIG.INTERACT_RANGE;
      for (const sw of s.switches) {
        if (sw.type !== 'lever') continue;
        const sx = sw.col * T + T / 2;
        const sy = sw.row * T + T / 2;
        const dist = Math.hypot(s.player.x - sx, s.player.y - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestSw = sw;
        }
      }
      s.nearbySwitch = bestSw;

      let nearTab = null;
      let tabDist = 56;
      for (const tab of s.tablets) {
        const tx = tab.col * T + T / 2;
        const ty = tab.row * T + T / 2;
        const d = Math.hypot(s.player.x - tx, s.player.y - ty);
        if (d < tabDist) {
          tabDist = d;
          nearTab = tab;
        }
      }
      if (nearTab !== s.activeTablet) {
        s.activeTablet = nearTab;
        if (this.callbacks.onTabletChange) {
          this.callbacks.onTabletChange(nearTab);
        }
      }
    }

    _checkExit() {
      const s = this.state;
      if (!s.exitUnlocked || !s.exitPos) return;
      const T = RM.TILE_SIZE;
      const ex = s.exitPos.col * T + T / 2;
      const ey = s.exitPos.row * T + T / 2;

      if (Math.hypot(s.player.x - ex, s.player.y - ey) < 21) {
        this._completeLevel();
      }
    }

    _completeLevel() {
      const s = this.state;
      this.keys.clear();
      this.clearVirtualInput();

      const timeBonus = Math.max(
        0,
        Math.round(
          RM.SCORE_CONFIG.TIME_BONUS_MAX * Math.max(0, 1 - s.elapsed / (s.levelData.parTime * 1.8))
        )
      );
      const noDamageBonus = s.damagedThisLevel ? 0 : RM.SCORE_CONFIG.NO_DAMAGE_BONUS;
      const finalLevelScore = s.score + timeBonus + noDamageBonus;

      let stars = 1;
      if (s.player.health >= 2 && s.elapsed <= s.levelData.parTime * 1.4) stars = 2;
      if (!s.damagedThisLevel && s.elapsed <= s.levelData.parTime) stars = 3;
      else if (s.player.health === 3 && s.elapsed <= s.levelData.parTime * 1.2) stars = 3;

      const prev = this.progress.levels[s.levelData.id] || {};
      this.progress.levels[s.levelData.id] = {
        completed: true,
        bestScore: Math.max(prev.bestScore || 0, finalLevelScore),
        bestTime: prev.bestTime ? Math.min(prev.bestTime, s.elapsed) : s.elapsed,
        stars: Math.max(prev.stars || 0, stars),
      };
      this._saveProgress();

      this.totalRunScore += finalLevelScore;
      this.totalRunTime += s.elapsed;
      this.totalSecretsFound += s.secretsDiscovered;

      const isFinalLevel = this.currentLevelIndex === RM.LEVELS.length - 1;
      this.gameState = isFinalLevel ? RM.GAME_STATES.VICTORY : RM.GAME_STATES.LEVEL_COMPLETE;

      if (RM.audio) {
        RM.audio.setMusicMode('paused');
        RM.audio.playSfx(isFinalLevel ? 'gameWin' : 'levelWin');
      }

      const summary = {
        level: s.levelData,
        baseScore: s.score,
        timeBonus,
        noDamageBonus,
        finalScore: finalLevelScore,
        elapsed: s.elapsed,
        stars,
        secrets: s.secretsDiscovered,
        gemsCollected: s.gems.filter((g) => g.collected).length,
        gemsTotal: s.gems.length,
        totalRunScore: this.totalRunScore,
        totalRunTime: this.totalRunTime,
        totalSecretsFound: this.totalSecretsFound,
      };

      this._emitHud();
      if (isFinalLevel && this.callbacks.onGameVictory) {
        this.callbacks.onGameVictory(summary);
      } else if (this.callbacks.onLevelComplete) {
        this.callbacks.onLevelComplete(summary);
      }
    }

    _revealFogAroundPlayer() {
      const s = this.state;
      const T = RM.TILE_SIZE;
      const pc = Math.floor(s.player.x / T);
      const pr = Math.floor(s.player.y / T);
      const radius = 4;

      for (let r = Math.max(0, pr - radius); r <= Math.min(s.rows - 1, pr + radius); r++) {
        for (let c = Math.max(0, pc - radius); c <= Math.min(s.cols - 1, pc + radius); c++) {
          if (Math.hypot(c - pc, r - pr) <= radius + 0.5) {
            s.explored[r][c] = true;
          }
        }
      }
    }

    _updateCamera(dt) {
      const s = this.state;
      const T = RM.TILE_SIZE;
      const worldW = s.cols * T;
      const worldH = s.rows * T;

      const targetX = Math.max(
        0,
        Math.min(worldW - RM.VIEWPORT_WIDTH, s.player.x - RM.VIEWPORT_WIDTH / 2)
      );
      const targetY = Math.max(
        0,
        Math.min(worldH - RM.VIEWPORT_HEIGHT, s.player.y - RM.VIEWPORT_HEIGHT / 2)
      );

      const lerp = Math.min(1, dt * 8.5);
      s.camera.x += (targetX - s.camera.x) * lerp;
      s.camera.y += (targetY - s.camera.y) * lerp;
    }

    _spawnBurst(x, y, color, count) {
      const s = this.state;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 35 + Math.random() * 85;
        const life = 0.35 + Math.random() * 0.35;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          size: 2 + Math.random() * 2.5,
          life,
          maxLife: life,
        });
      }
    }

    _updateParticles(dt) {
      const s = this.state;
      s.particles = s.particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        return pt.life > 0;
      });
    }

    _addToast(text, color, duration) {
      const s = this.state;
      s.toasts.push({
        text,
        color,
        life: duration || 2.2,
        maxLife: duration || 2.2,
        elapsed: 0,
      });
      if (s.toasts.length > 3) {
        s.toasts.shift();
      }
    }

    _updateToasts(dt) {
      const s = this.state;
      s.toasts = s.toasts.filter((t) => {
        t.life -= dt;
        t.elapsed += dt;
        return t.life > 0;
      });
    }

    _triggerShake(duration, intensity) {
      this.state.shakeTimer = duration;
      this.state.shakeIntensity = intensity;
    }

    _emitHud() {
      if (!this.callbacks.onHudUpdate || !this.state) return;
      const s = this.state;
      const collected = s.fragments.filter((f) => f.collected).length;
      this.callbacks.onHudUpdate({
        levelId: s.levelData.id,
        levelName: s.levelData.name,
        fragmentsCollected: collected,
        fragmentsTotal: s.fragments.length,
        health: s.player.health,
        maxHealth: s.player.maxHealth,
        score: s.score,
        elapsed: s.elapsed,
        exitUnlocked: s.exitUnlocked,
      });
    }
  }

  RM.GameEngine = GameEngine;
})(window);
