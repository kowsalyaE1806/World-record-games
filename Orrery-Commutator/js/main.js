/**
 * Main Game Controller, UI Navigation, Input Handling, and Animation Loop for Orrery Commutator.
 */
(function (global) {
  'use strict';

  const Audio = global.OrreryAudio;
  const Storage = global.OrreryStorage;
  const Levels = global.OrreryLevels;
  const Physics = global.OrreryPhysics;
  const RendererClass = global.OrreryRenderer;

  const screens = {
    menu: document.getElementById('screen-menu'),
    levels: document.getElementById('screen-levels'),
    instructions: document.getElementById('screen-instructions'),
    scoreboard: document.getElementById('screen-scoreboard'),
    game: document.getElementById('screen-game'),
  };

  const overlays = {
    pause: document.getElementById('overlay-pause'),
    complete: document.getElementById('overlay-level-complete'),
    championship: document.getElementById('overlay-championship'),
    gameover: document.getElementById('overlay-gameover'),
  };

  const canvas = document.getElementById('game-canvas');
  const renderer = new RendererClass(canvas);

  const appState = {
    mode: 'menu', // 'menu' | 'playing' | 'paused' | 'ended'
    currentLevelId: 1,
    levelState: null,
    campaignScores: { 1: 0, 2: 0, 3: 0 },
    keys: new Set(),
    holdRotateDir: 0, // -1 CCW, +1 CW from UI buttons
    drag: {
      active: false,
      ringIndex: -1,
      lastAngle: 0,
    },
    lastFrameTime: 0,
    rafId: null,
    lastTimerBeep: -1,
  };

  // UI Helpers
  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle('active', k === name);
    });
    if (name !== 'game') {
      hideAllOverlays();
      appState.mode = 'menu';
    }
    if (name === 'levels') renderLevelSelect();
    if (name === 'scoreboard') renderScoreboard();
  }

  function hideAllOverlays() {
    Object.keys(overlays).forEach((k) => overlays[k].classList.add('hidden'));
  }

  function updateMuteButtons() {
    const label = Audio.muted ? 'Audio: OFF' : 'Audio: ON';
    const hudLabel = Audio.muted ? 'Unmute' : 'Mute';
    document.getElementById('btn-menu-mute').textContent = label;
    document.getElementById('btn-hud-mute').textContent = hudLabel;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function renderLevelSelect() {
    const grid = document.getElementById('level-grid');
    const records = Storage.loadRecords();
    grid.innerHTML = '';

    Levels.LEVELS.forEach((lvl) => {
      const rec = records.levels[lvl.id] || {};
      const card = document.createElement('div');
      card.className = 'level-card';
      card.innerHTML = `
        <div>
          <div class="level-card-num">LEVEL ${lvl.id} • ${(lvl.difficulty || 'Arena').toUpperCase()}</div>
          <h3>${lvl.name}</h3>
          <p>${lvl.subtitle}</p>
        </div>
        <div class="level-meta">
          <div><span>Best Score</span><strong>${rec.bestScore || 0}</strong></div>
          <div><span>Medal</span><strong>${rec.medal || '—'}</strong></div>
          <div><span>Best Time</span><strong>${rec.bestTime != null ? rec.bestTime.toFixed(1) + 's' : '—'}</strong></div>
          <div><span>Time Limit</span><strong>${lvl.timeLimit}s</strong></div>
        </div>
        <button class="btn btn-primary" data-play-level="${lvl.id}">Play Level ${lvl.id}</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        Audio.playClick();
        startLevel(lvl.id);
      });
      grid.appendChild(card);
    });
  }

  function renderScoreboard() {
    const container = document.getElementById('scoreboard-content');
    const records = Storage.loadRecords();
    const totalBest = [1, 2, 3].reduce((acc, id) => acc + (records.levels[id]?.bestScore || 0), 0);

    let html = `<div class="scoreboard-summary">`;
    Levels.LEVELS.forEach((lvl) => {
      const rec = records.levels[lvl.id] || {};
      html += `
        <div class="summary-tile">
          <h4>Lv ${lvl.id}: ${lvl.name}</h4>
          <p>
            Best Score: <strong>${rec.bestScore || 0}</strong><br>
            Best Time: <strong>${rec.bestTime != null ? rec.bestTime.toFixed(1) + 's' : '—'}</strong><br>
            Medal: <strong>${rec.medal || 'Unclaimed'}</strong>
          </p>
        </div>
      `;
    });
    html += `</div>`;
    html += `<p style="margin-bottom:14px; color:#ffe29a;"><strong>Combined Best Championship Score:</strong> ${totalBest.toLocaleString()}</p>`;

    if (records.history.length > 0) {
      html += `
        <table class="history-table">
          <thead>
            <tr>
              <th>Arena</th>
              <th>Score</th>
              <th>Time</th>
              <th>Medal</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            ${records.history
              .map(
                (h) => `
              <tr>
                <td>Lv ${h.levelId}: ${h.levelName}</td>
                <td>${h.score.toLocaleString()}</td>
                <td>${h.time}s</td>
                <td>${h.medal}</td>
                <td>${h.date}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    } else {
      html += `<p style="color:#9eb4d4;">No completed runs recorded yet. Complete any arena to post your score!</p>`;
    }

    container.innerHTML = html;
  }

  // Gameplay Setup
  function startLevel(levelId) {
    Audio.init();
    Audio.startMusic();
    hideAllOverlays();
    showScreen('game');

    appState.currentLevelId = Number(levelId);
    appState.levelState = Levels.createLevelState(levelId);
    appState.mode = 'playing';
    appState.lastTimerBeep = -1;
    renderer.clearEffects();

    buildRingSelector();
    updateHUD();
    updateObjectives();
    updateTutorialBanner();

    if (!appState.rafId) {
      appState.lastFrameTime = performance.now();
      appState.rafId = requestAnimationFrame(gameLoop);
    }
  }

  function buildRingSelector() {
    const container = document.getElementById('ring-selector');
    container.innerHTML = '';
    const state = appState.levelState;
    state.rings.forEach((ring, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ring-btn' + (idx === state.selectedRingIndex ? ' active' : '');
      btn.textContent = `Ring ${ring.id}`;
      btn.title = ring.name;
      btn.addEventListener('click', () => {
        Audio.playClick();
        selectRing(idx);
      });
      container.appendChild(btn);
    });
  }

  function selectRing(idx) {
    const state = appState.levelState;
    if (!state || idx < 0 || idx >= state.rings.length) return;
    state.selectedRingIndex = idx;
    const buttons = document.querySelectorAll('#ring-selector .ring-btn');
    buttons.forEach((b, i) => b.classList.toggle('active', i === idx));
  }

  function updateHUD() {
    const state = appState.levelState;
    if (!state) return;

    document.getElementById('hud-level-badge').textContent = `LEVEL ${state.levelId}`;
    document.getElementById('hud-level-name').textContent = state.name;
    document.getElementById('hud-score').textContent = state.score.toLocaleString();
    document.getElementById('hud-combo').textContent = `x${state.multiplier}`;

    const timerEl = document.getElementById('hud-timer');
    timerEl.textContent = formatTime(state.timeRemaining);
    timerEl.classList.toggle('danger', state.timeRemaining <= 15);
    timerEl.classList.toggle('gold', state.timeRemaining > 15);

    const shieldsEl = document.getElementById('hud-shields');
    shieldsEl.textContent = `${state.shields} / ${state.maxShields}`;
    shieldsEl.classList.toggle('danger', state.shields === 1);

    const actionBtn = document.getElementById('btn-action-pulse');
    const pulseFill = document.getElementById('pulse-bar-fill');
    if (!state.ball.launched) {
      actionBtn.textContent = 'LAUNCH BALL (SPACE)';
      pulseFill.style.width = '100%';
    } else if (state.pulseCooldown > 0) {
      actionBtn.textContent = `RECHARGING (${state.pulseCooldown.toFixed(1)}s)`;
      const pct = Math.max(0, 1 - state.pulseCooldown / 1.25) * 100;
      pulseFill.style.width = `${pct}%`;
    } else {
      actionBtn.textContent = 'KINETIC PULSE (SPACE)';
      pulseFill.style.width = '100%';
    }
  }

  function updateObjectives() {
    const state = appState.levelState;
    const list = document.getElementById('objective-list');
    if (!state) return;

    let html = '';
    state.switches.forEach((sw) => {
      const gate = state.gates[sw.gateId];
      let status = 'LOCKED';
      if (sw.active) {
        status = gate && gate.timed ? `${gate.remaining.toFixed(1)}s OPEN` : 'OPEN';
      }
      html += `
        <div class="obj-item ${sw.active ? 'done' : ''}">
          <span>${sw.label} (${sw.timed ? 'Timed' : 'Relay'})</span>
          <strong>${status}</strong>
        </div>
      `;
    });

    html += `
      <div class="obj-item ${state.gemsCollected === state.totalGems ? 'done' : ''}">
        <span>Energy Gems</span>
        <strong>${state.gemsCollected} / ${state.totalGems}</strong>
      </div>
      <div class="obj-item">
        <span>Target Core</span>
        <strong>Reach Center</strong>
      </div>
    `;
    list.innerHTML = html;
  }

  function updateTutorialBanner() {
    const banner = document.getElementById('tutorial-banner');
    const state = appState.levelState;
    if (!state || state.levelId !== 1) {
      banner.classList.add('hidden');
      return;
    }

    banner.classList.remove('hidden');
    if (!state.ball.launched) {
      banner.textContent = 'Training 1/4: Press SPACE or click LAUNCH BALL to enter the outer orbit.';
    } else if (!state.switches[0].active) {
      const dist = Math.hypot(state.ball.x, state.ball.y);
      if (dist > 295) {
        banner.textContent = 'Training 2/4: Rotate Ring 1 (A/D or Drag) to align its open chute with the ball.';
      } else {
        banner.textContent = 'Training 3/4: Guide the ball onto Relay α (cyan pad) to unlock the Inner Core Gate!';
      }
    } else {
      banner.textContent = 'Training 4/4: Select Ring 2 (press 2 or Tab) and rotate its open gate into the Core!';
    }
  }

  function triggerPrimaryAction() {
    const state = appState.levelState;
    if (!state || appState.mode !== 'playing') return;

    if (!state.ball.launched) {
      state.ball.launched = true;
      state.ball.vx = state.launcher.vx;
      state.ball.vy = state.launcher.vy;
      Audio.playLaunch();
      renderer.spawnParticles(state.ball.x, state.ball.y, '#48e8ff', 22, 190);
      updateHUD();
      updateTutorialBanner();
    } else if (Physics.applyKineticPulse(state)) {
      Audio.playPulse();
      renderer.spawnParticles(state.ball.x, state.ball.y, '#7ce8ff', 18, 175);
      renderer.spawnFloatingText(state.ball.x, state.ball.y - 14, 'PULSE!', '#7ce8ff');
      updateHUD();
    }
  }

  function pauseGame() {
    if (appState.mode !== 'playing') return;
    appState.mode = 'paused';
    document.getElementById('pause-level-subtitle').textContent =
      `Level ${appState.levelState.levelId} — ${appState.levelState.name}`;
    overlays.pause.classList.remove('hidden');
  }

  function resumeGame() {
    if (appState.mode !== 'paused') return;
    appState.mode = 'playing';
    overlays.pause.classList.add('hidden');
    appState.lastFrameTime = performance.now();
  }

  function finishLevelVictory() {
    const state = appState.levelState;
    appState.mode = 'ended';

    const timeBonus = Math.round(state.timeRemaining * 12);
    const shieldBonus = state.shields * 150;
    const baseFinish = 1000;
    const finalScore = state.score + baseFinish + timeBonus + shieldBonus;
    state.score = finalScore;
    appState.campaignScores[state.levelId] = finalScore;

    const { medal } = Storage.recordLevelResult(
      state.levelId,
      state.name,
      finalScore,
      state.elapsedTime,
      state.parTime
    );

    renderer.spawnParticles(0, 0, '#ffd166', 45, 280);
    renderer.spawnParticles(0, 0, '#48e8ff', 35, 220);

    const breakdownHtml = `
      <div class="breakdown-row"><span>Arena Points &amp; Combos</span><span>${(finalScore - baseFinish - timeBonus - shieldBonus).toLocaleString()}</span></div>
      <div class="breakdown-row"><span>Core Completion Bonus</span><span>+${baseFinish.toLocaleString()}</span></div>
      <div class="breakdown-row"><span>Time Bonus (${state.timeRemaining.toFixed(1)}s left)</span><span>+${timeBonus.toLocaleString()}</span></div>
      <div class="breakdown-row"><span>Shield Integrity (${state.shields}/${state.maxShields})</span><span>+${shieldBonus.toLocaleString()}</span></div>
      <div class="breakdown-row total"><span>Final Score (${state.elapsedTime.toFixed(1)}s)</span><span>${finalScore.toLocaleString()}</span></div>
    `;

    if (state.levelId < 3) {
      Audio.playVictory(false);
      document.getElementById('complete-title').textContent = `Level ${state.levelId} Complete!`;
      document.getElementById('complete-medal').textContent = `${medal} MEDAL`;
      document.getElementById('complete-breakdown').innerHTML = breakdownHtml;
      overlays.complete.classList.remove('hidden');
    } else {
      Audio.playVictory(true);
      const totalChamp = [1, 2, 3].reduce((acc, id) => {
        if (appState.campaignScores[id] > 0) return acc + appState.campaignScores[id];
        return acc;
      }, 0);
      document.getElementById('champ-medal').textContent = `${medal} CHAMPION`;
      document.getElementById('champ-breakdown').innerHTML =
        breakdownHtml +
        `<div class="breakdown-row total"><span>Session Championship Total</span><span>${totalChamp.toLocaleString()}</span></div>`;
      overlays.championship.classList.remove('hidden');
    }
  }

  function triggerGameOver(reason) {
    const state = appState.levelState;
    appState.mode = 'ended';
    Audio.playGameOver();

    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('gameover-stats').innerHTML = `
      <div class="breakdown-row"><span>Arena</span><span>Level ${state.levelId}: ${state.name}</span></div>
      <div class="breakdown-row"><span>Score Reached</span><span>${state.score.toLocaleString()}</span></div>
      <div class="breakdown-row"><span>Gems Collected</span><span>${state.gemsCollected} / ${state.totalGems}</span></div>
      <div class="breakdown-row"><span>Elapsed Time</span><span>${state.elapsedTime.toFixed(1)}s</span></div>
    `;
    overlays.gameover.classList.remove('hidden');
  }

  // Main Animation Loop
  function gameLoop(now) {
    appState.rafId = requestAnimationFrame(gameLoop);
    const rawDt = (now - appState.lastFrameTime) / 1000;
    appState.lastFrameTime = now;
    const dt = Math.min(0.033, Math.max(0.001, rawDt));

    const state = appState.levelState;
    if (!state || !screens.game.classList.contains('active')) return;

    if (appState.mode === 'playing') {
      // Update timer
      if (state.ball.launched) {
        state.timeRemaining -= dt;
        state.elapsedTime += dt;
        if (state.timeRemaining <= 10 && state.timeRemaining > 0) {
          const secCeil = Math.ceil(state.timeRemaining);
          if (secCeil !== appState.lastTimerBeep) {
            appState.lastTimerBeep = secCeil;
            Audio.playTimerWarning();
          }
        }
        if (state.timeRemaining <= 0) {
          state.timeRemaining = 0;
          updateHUD();
          triggerGameOver('Chronometer expired! The orrery alignment window closed.');
          return;
        }
      }

      // Combo decay
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) {
          state.multiplier = 1;
        }
      }

      // Keyboard / UI button ring rotation
      let rotDir = appState.holdRotateDir;
      if (appState.keys.has('KeyA') || appState.keys.has('ArrowLeft') || appState.keys.has('KeyQ')) rotDir -= 1;
      if (appState.keys.has('KeyD') || appState.keys.has('ArrowRight') || appState.keys.has('KeyE')) rotDir += 1;
      rotDir = Physics.clamp(rotDir, -1, 1);

      state.rings.forEach((ring, idx) => {
        if (idx === state.selectedRingIndex && rotDir !== 0 && !appState.drag.active) {
          const vel = rotDir * (ring.rotSpeed || 1.8);
          ring.angle = Physics.normAngle(ring.angle + vel * dt);
          ring.angularVel = vel;
          Audio.playGearTick();
        } else if (!appState.drag.active) {
          ring.angularVel = 0;
        }
      });

      // Step physics
      Physics.stepPhysics(state, dt, {
        onBounce(intensity, x, y) {
          Audio.playBounce(intensity);
          if (intensity > 0.35) {
            renderer.spawnParticles(x, y, '#ffd166', 5, 85);
          }
        },
        onBumper(bmp) {
          Audio.playBumper();
          state.comboTimer = 4.0;
          state.multiplier = Math.min(5, state.multiplier + 1);
          const pts = bmp.points * state.multiplier;
          state.score += pts;
          renderer.spawnParticles(bmp.x, bmp.y, '#ffe29a', 14, 160);
          renderer.spawnFloatingText(bmp.x, bmp.y - 12, `+${pts}`, '#ffe29a');
        },
        onBoost(x, y) {
          Audio.playBoost();
          state.score += 25;
          renderer.spawnParticles(x, y, '#48e8ff', 10, 130);
        },
        onGem(_gem, x, y) {
          Audio.playCollectGem();
          state.gemsCollected += 1;
          state.comboTimer = 4.5;
          const pts = 100 * state.multiplier;
          state.score += pts;
          renderer.spawnParticles(x, y, '#7ce8ff', 16, 150);
          renderer.spawnFloatingText(x, y - 12, `+${pts}`, '#7ce8ff');
        },
        onSwitch(sw, x, y) {
          Audio.playSwitch(sw.timed);
          state.switchesTriggered += 1;
          const gate = state.gates[sw.gateId];
          if (gate) {
            gate.open = true;
            if (gate.timed) gate.remaining = sw.duration;
          }
          const pts = 250 * state.multiplier;
          state.score += pts;
          renderer.spawnParticles(x, y, '#48e8ff', 22, 185);
          renderer.spawnFloatingText(x, y - 15, `${sw.label} OPEN! +${pts}`, '#48e8ff');
        },
        onSwitchRefresh(sw, x, y) {
          Audio.playSwitch(true);
          renderer.spawnParticles(x, y, '#7ce8ff', 10, 120);
          renderer.spawnFloatingText(x, y - 14, `${sw.label} RESET`, '#7ce8ff');
        },
        onGateClose(gate) {
          renderer.spawnFloatingText(0, -45, `${gate.label} CLOSED!`, '#ff8866');
        },
        onHazard(x, y) {
          Audio.playHazard();
          state.shields = Math.max(0, state.shields - 1);
          state.multiplier = 1;
          renderer.spawnParticles(x, y, '#ff4646', 24, 210);
          renderer.spawnFloatingText(x, y - 14, 'SHIELD HIT!', '#ff6666');
          if (state.shields <= 0) {
            updateHUD();
            triggerGameOver('Energy Shields overloaded by plasma barriers!');
          }
        },
        onTargetReached() {
          finishLevelVictory();
        },
      });

      // Record ball trail
      if (state.ball.launched) {
        state.ball.trail.push({ x: state.ball.x, y: state.ball.y });
        if (state.ball.trail.length > 14) state.ball.trail.shift();
      } else {
        state.ball.trail = [];
      }

      renderer.updateEffects(dt);
      updateHUD();
      updateObjectives();
      updateTutorialBanner();
    }

    renderer.render(state, now / 1000);
  }

  // Pointer / Mouse Ring Dragging
  function getCanvasCenteredPos(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (evt.clientX - rect.left) * scaleX - renderer.cx;
    const cy = (evt.clientY - rect.top) * scaleY - renderer.cy;
    return { x: cx, y: cy };
  }

  canvas.addEventListener('pointerdown', (evt) => {
    const state = appState.levelState;
    if (!state || appState.mode !== 'playing') return;
    Audio.init();
    const pos = getCanvasCenteredPos(evt);
    const dist = Math.hypot(pos.x, pos.y);

    // Clicking the launcher / ball when not launched fires it
    if (!state.ball.launched && Math.hypot(pos.x - state.ball.x, pos.y - state.ball.y) < 34) {
      triggerPrimaryAction();
      return;
    }

    // Find closest ring within 44px
    let bestIdx = -1;
    let bestDiff = 44;
    state.rings.forEach((ring, idx) => {
      const diff = Math.abs(dist - ring.radius);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1) {
      selectRing(bestIdx);
      appState.drag.active = true;
      appState.drag.ringIndex = bestIdx;
      appState.drag.lastAngle = Math.atan2(pos.y, pos.x);
      canvas.setPointerCapture(evt.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (evt) => {
    if (!appState.drag.active || appState.mode !== 'playing') return;
    const state = appState.levelState;
    const ring = state.rings[appState.drag.ringIndex];
    if (!ring) return;

    const pos = getCanvasCenteredPos(evt);
    const curAngle = Math.atan2(pos.y, pos.x);
    let delta = curAngle - appState.drag.lastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    ring.angle = Physics.normAngle(ring.angle + delta);
    ring.angularVel = delta * 55;
    appState.drag.lastAngle = curAngle;
    if (Math.abs(delta) > 0.012) Audio.playGearTick();
  });

  function endDrag() {
    if (appState.drag.active && appState.levelState) {
      const ring = appState.levelState.rings[appState.drag.ringIndex];
      if (ring) ring.angularVel = 0;
    }
    appState.drag.active = false;
    appState.drag.ringIndex = -1;
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Keyboard Controls
  window.addEventListener('keydown', (evt) => {
    if (['ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(evt.code) && screens.game.classList.contains('active')) {
      evt.preventDefault();
    }
    appState.keys.add(evt.code);

    if (evt.code === 'KeyM') {
      Audio.init();
      Audio.toggleMute();
      updateMuteButtons();
      return;
    }

    if (!screens.game.classList.contains('active')) return;

    if (evt.code === 'Space') {
      triggerPrimaryAction();
    } else if (evt.code === 'KeyP' || evt.code === 'Escape') {
      if (appState.mode === 'playing') pauseGame();
      else if (appState.mode === 'paused') resumeGame();
    } else if (evt.code === 'KeyR') {
      if (appState.mode === 'playing' || appState.mode === 'paused') {
        startLevel(appState.currentLevelId);
      }
    } else if (evt.code === 'Digit1') {
      selectRing(0);
    } else if (evt.code === 'Digit2') {
      selectRing(1);
    } else if (evt.code === 'Digit3') {
      selectRing(2);
    } else if (evt.code === 'Digit4') {
      selectRing(3);
    } else if (evt.code === 'Tab' || evt.code === 'KeyS') {
      const len = appState.levelState.rings.length;
      selectRing((appState.levelState.selectedRingIndex + 1) % len);
    } else if (evt.code === 'KeyW') {
      const len = appState.levelState.rings.length;
      selectRing((appState.levelState.selectedRingIndex - 1 + len) % len);
    }
  });

  window.addEventListener('keyup', (evt) => {
    appState.keys.delete(evt.code);
  });

  // Hold-button rotation
  function bindHoldButton(btnId, dir) {
    const btn = document.getElementById(btnId);
    const startHold = () => {
      Audio.init();
      appState.holdRotateDir = dir;
    };
    const stopHold = () => {
      if (appState.holdRotateDir === dir) appState.holdRotateDir = 0;
    };
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointerleave', stopHold);
    btn.addEventListener('pointercancel', stopHold);
  }

  bindHoldButton('btn-rot-ccw', -1);
  bindHoldButton('btn-rot-cw', 1);

  // Wire UI Buttons
  document.getElementById('btn-start-game').addEventListener('click', () => {
    Audio.playClick();
    appState.campaignScores = { 1: 0, 2: 0, 3: 0 };
    startLevel(1);
  });
  document.getElementById('btn-level-select').addEventListener('click', () => {
    Audio.playClick();
    showScreen('levels');
  });
  document.getElementById('btn-instructions').addEventListener('click', () => {
    Audio.playClick();
    showScreen('instructions');
  });
  document.getElementById('btn-scoreboard').addEventListener('click', () => {
    Audio.playClick();
    showScreen('scoreboard');
  });
  document.getElementById('btn-menu-mute').addEventListener('click', () => {
    Audio.init();
    Audio.toggleMute();
    updateMuteButtons();
  });

  document.getElementById('btn-levels-back').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });
  document.getElementById('btn-instructions-back').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });
  document.getElementById('btn-scoreboard-back').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });
  document.getElementById('btn-clear-records').addEventListener('click', () => {
    Audio.playClick();
    Storage.clearRecords();
    renderScoreboard();
  });

  document.getElementById('btn-hud-mute').addEventListener('click', () => {
    Audio.init();
    Audio.toggleMute();
    updateMuteButtons();
  });
  document.getElementById('btn-hud-restart').addEventListener('click', () => {
    Audio.playClick();
    startLevel(appState.currentLevelId);
  });
  document.getElementById('btn-hud-pause').addEventListener('click', () => {
    Audio.playClick();
    if (appState.mode === 'playing') pauseGame();
    else if (appState.mode === 'paused') resumeGame();
  });
  document.getElementById('btn-action-pulse').addEventListener('click', () => {
    triggerPrimaryAction();
  });
  document.getElementById('btn-console-menu').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });

  // Pause overlay buttons
  document.getElementById('btn-resume').addEventListener('click', () => {
    Audio.playClick();
    resumeGame();
  });
  document.getElementById('btn-pause-restart').addEventListener('click', () => {
    Audio.playClick();
    startLevel(appState.currentLevelId);
  });
  document.getElementById('btn-pause-levels').addEventListener('click', () => {
    Audio.playClick();
    showScreen('levels');
  });
  document.getElementById('btn-pause-menu').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });

  // Complete overlay buttons
  document.getElementById('btn-next-level').addEventListener('click', () => {
    Audio.playClick();
    startLevel(Math.min(3, appState.currentLevelId + 1));
  });
  document.getElementById('btn-replay-level').addEventListener('click', () => {
    Audio.playClick();
    startLevel(appState.currentLevelId);
  });
  document.getElementById('btn-complete-levels').addEventListener('click', () => {
    Audio.playClick();
    showScreen('levels');
  });

  // Championship overlay buttons
  document.getElementById('btn-champ-play-again').addEventListener('click', () => {
    Audio.playClick();
    appState.campaignScores = { 1: 0, 2: 0, 3: 0 };
    startLevel(1);
  });
  document.getElementById('btn-champ-scoreboard').addEventListener('click', () => {
    Audio.playClick();
    showScreen('scoreboard');
  });
  document.getElementById('btn-champ-menu').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });

  // Game Over overlay buttons
  document.getElementById('btn-retry-level').addEventListener('click', () => {
    Audio.playClick();
    startLevel(appState.currentLevelId);
  });
  document.getElementById('btn-gameover-levels').addEventListener('click', () => {
    Audio.playClick();
    showScreen('levels');
  });
  document.getElementById('btn-gameover-menu').addEventListener('click', () => {
    Audio.playClick();
    showScreen('menu');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && appState.mode === 'playing') {
      pauseGame();
    }
  });

  updateMuteButtons();
})(window);
