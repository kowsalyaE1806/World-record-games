/* js/main.js — Application controller, input handling, and 60fps game loop */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const STORAGE_KEY = 'monsoon_archimedes_progress_v1';

  class MonsoonGameApp {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new MA.GameRenderer(this.canvas);
      this.ui = new MA.UIManager();

      this.mode = 'menu'; // menu | playing | paused | complete | gameover | victory
      this.returnScreenFromManual = 'mainMenu';
      this.currentLevelId = 1;
      this.runtimeLevel = null;
      this.state = null;
      this.lastFrameTs = 0;

      this.progress = this._loadProgress();
      this.input = {
        left: false,
        right: false,
        tiltUp: false,
        tiltDown: false,
        surge: false
      };

      this._bindEvents();
      this._initAttractScene();
      this.ui.updateAudioButtons(MA.audio.enabled);
      this.ui.showScreen('mainMenu');
      this.ui.setGameplayVisible(false);

      this.renderer.resize();
      global.requestAnimationFrame((ts) => this._loop(ts));
    }

    _loadProgress() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    }

    _saveProgress() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
      } catch (e) {
        // Ignore storage quota errors
      }
    }

    _initAttractScene() {
      // Load Level 1 in background so the menu sits over an atmospheric rainy world
      this._prepareLevel(1);
      this.mode = 'menu';
    }

    _prepareLevel(levelId) {
      this.currentLevelId = levelId;
      this.runtimeLevel = MA.levels.buildRuntimeLevel(levelId);
      const vehicle = MA.physics.createVehicle(
        this.runtimeLevel.startX,
        this.runtimeLevel.startY
      );

      this.state = {
        time: 0,
        elapsed: 0,
        paused: false,
        startX: this.runtimeLevel.startX,
        vehicle,
        staticObstacles: this.runtimeLevel.staticObstacles,
        floatingObstacles: this.runtimeLevel.floatingObstacles,
        floatingPlatforms: this.runtimeLevel.floatingPlatforms,
        collectibles: this.runtimeLevel.collectibles,
        particles: [],
        score: 0,
        collectedCount: 0,
        camera: {
          x: 0,
          y: 0
        }
      };

      this._updateCamera(1);
    }

    startLevel(levelId) {
      MA.audio.init();
      this._clearInputs();
      this._prepareLevel(levelId);
      this.mode = 'playing';
      this.ui.hideAllScreens();
      this.ui.setGameplayVisible(true);
      this.ui.updateHUD(this.runtimeLevel.config, this.state);
      MA.audio.setGameplayState(true, this.runtimeLevel.config.rainIntensity);
    }

    pauseGame() {
      if (this.mode !== 'playing') return;
      this.mode = 'paused';
      this.state.paused = true;
      this._clearInputs();
      MA.audio.setGameplayState(false, this.runtimeLevel.config.rainIntensity);
      this.ui.showPause(this.runtimeLevel.config);
    }

    resumeGame() {
      if (this.mode !== 'paused') return;
      this.mode = 'playing';
      this.state.paused = false;
      this.ui.hideAllScreens();
      MA.audio.setGameplayState(true, this.runtimeLevel.config.rainIntensity);
    }

    restartLevel() {
      this.startLevel(this.currentLevelId);
    }

    returnToMenu() {
      this._clearInputs();
      this.mode = 'menu';
      this.ui.setGameplayVisible(false);
      this.ui.showScreen('mainMenu');
      MA.audio.setGameplayState(false, 0.75);
    }

    openLevelSelect() {
      this.ui.renderLevelCards(this.progress, (levelId) => this.startLevel(levelId));
      this.ui.showScreen('levelSelect');
    }

    openInstructions(fromScreen) {
      this.returnScreenFromManual = fromScreen || 'mainMenu';
      this.ui.showScreen('instructions');
    }

    _clearInputs() {
      this.input.left = false;
      this.input.right = false;
      this.input.tiltUp = false;
      this.input.tiltDown = false;
      this.input.surge = false;
    }

    _bindEvents() {
      global.addEventListener('resize', () => this.renderer.resize());
      global.addEventListener('blur', () => this._clearInputs());
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            this._clearInputs();
            if (this.mode === 'playing') {
              this.pauseGame();
            }
          }
        });
      }

      // Keyboard input
      global.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          if (this.mode === 'playing') e.preventDefault();
        }
        switch (e.code) {
          case 'ArrowRight':
          case 'KeyD':
            this.input.right = true;
            break;
          case 'ArrowLeft':
          case 'KeyA':
            this.input.left = true;
            break;
          case 'ArrowUp':
          case 'KeyW':
            this.input.tiltUp = true;
            break;
          case 'ArrowDown':
          case 'KeyS':
            this.input.tiltDown = true;
            break;
          case 'Space':
            this.input.surge = true;
            break;
          case 'KeyP':
          case 'Escape':
            if (this.mode === 'playing') this.pauseGame();
            else if (this.mode === 'paused') this.resumeGame();
            break;
          case 'KeyR':
            if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'gameover') {
              this.restartLevel();
            }
            break;
          case 'KeyM':
            this._toggleAudio();
            break;
        }
      });

      global.addEventListener('keyup', (e) => {
        switch (e.code) {
          case 'ArrowRight':
          case 'KeyD':
            this.input.right = false;
            break;
          case 'ArrowLeft':
          case 'KeyA':
            this.input.left = false;
            break;
          case 'ArrowUp':
          case 'KeyW':
            this.input.tiltUp = false;
            break;
          case 'ArrowDown':
          case 'KeyS':
            this.input.tiltDown = false;
            break;
          case 'Space':
            this.input.surge = false;
            break;
        }
      });

      // Menu & Overlay Buttons
      document.getElementById('btnStartGame').addEventListener('click', () => this.startLevel(1));
      document.getElementById('btnLevelSelect').addEventListener('click', () => this.openLevelSelect());
      document.getElementById('btnInstructions').addEventListener('click', () => this.openInstructions('mainMenu'));
      document.getElementById('btnAudioMenu').addEventListener('click', () => this._toggleAudio());

      document.getElementById('btnBackFromLevels').addEventListener('click', () => {
        this.ui.showScreen('mainMenu');
      });
      document.getElementById('btnBackFromInstructions').addEventListener('click', () => {
        this.ui.showScreen(this.returnScreenFromManual);
      });

      // HUD Buttons
      document.getElementById('btnAudioHud').addEventListener('click', () => this._toggleAudio());
      document.getElementById('btnRestartHud').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnPauseHud').addEventListener('click', () => this.pauseGame());

      // Pause Menu Buttons
      document.getElementById('btnResumeGame').addEventListener('click', () => this.resumeGame());
      document.getElementById('btnRestartFromPause').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnInstructionsFromPause').addEventListener('click', () =>
        this.openInstructions('pause')
      );
      document.getElementById('btnMenuFromPause').addEventListener('click', () => this.returnToMenu());

      // Level Complete Buttons
      document.getElementById('btnNextLevel').addEventListener('click', () => {
        const nextId = Math.min(3, this.currentLevelId + 1);
        this.startLevel(nextId);
      });
      document.getElementById('btnReplayLevel').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnMenuFromComplete').addEventListener('click', () => this.returnToMenu());

      // Game Over Buttons
      document.getElementById('btnRetryLevel').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnLevelSelectFromOver').addEventListener('click', () => {
        this.ui.setGameplayVisible(false);
        this.openLevelSelect();
      });
      document.getElementById('btnMenuFromOver').addEventListener('click', () => this.returnToMenu());

      // Final Victory Buttons
      document.getElementById('btnPlayAgainCampaign').addEventListener('click', () => this.startLevel(1));
      document.getElementById('btnLevelSelectFromVictory').addEventListener('click', () => {
        this.ui.setGameplayVisible(false);
        this.openLevelSelect();
      });
      document.getElementById('btnMenuFromVictory').addEventListener('click', () => this.returnToMenu());

      // On-Screen Touch/Pointer Controls
      this._bindHoldButton('btnCtrlLeft', 'left');
      this._bindHoldButton('btnCtrlRight', 'right');
      this._bindHoldButton('btnCtrlTiltBack', 'tiltUp');
      this._bindHoldButton('btnCtrlTiltFwd', 'tiltDown');
      this._bindHoldButton('btnCtrlSurge', 'surge');
    }

    _bindHoldButton(elementId, inputKey) {
      const el = document.getElementById(elementId);
      if (!el) return;
      const activate = (e) => {
        e.preventDefault();
        this.input[inputKey] = true;
        el.classList.add('active');
      };
      const release = () => {
        this.input[inputKey] = false;
        el.classList.remove('active');
      };
      el.addEventListener('pointerdown', activate);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointerleave', release);
      el.addEventListener('pointercancel', release);
    }

    _toggleAudio() {
      const enabled = MA.audio.toggle();
      this.ui.updateAudioButtons(enabled);
    }

    _updateCamera(lerpFactor) {
      const v = this.state.vehicle;
      const targetX = Math.max(0, v.x - this.renderer.width * 0.3);
      const targetY = v.y - this.renderer.height * 0.56;
      const clampedY = Math.max(-140, Math.min(220, targetY));

      this.state.camera.x += (targetX - this.state.camera.x) * lerpFactor;
      this.state.camera.y += (clampedY - this.state.camera.y) * lerpFactor;
    }

    _checkContextualTips() {
      const tips = this.runtimeLevel.config.tips || [];
      const vx = this.state.vehicle.x;
      for (let i = 0; i < tips.length; i++) {
        const tip = tips[i];
        if (!this.runtimeLevel.triggeredTips.has(i) && vx >= tip.x) {
          this.runtimeLevel.triggeredTips.add(i);
          this.ui.showBanner(tip.text, 4800);
        }
      }
    }

    _stepParticles(dt) {
      const list = this.state.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    _handleLevelCompletion() {
      const lvl = this.runtimeLevel.config;
      const v = this.state.vehicle;
      const distM = Math.round((lvl.finishX - this.state.startX) / MA.CONSTANTS.PX_PER_METER);
      const conditionBonus = Math.round(v.condition * 5);
      const timeBonus = Math.max(0, Math.round((lvl.parTimeSec - this.state.elapsed) * 12));
      const totalScore = this.state.score + distM * 2 + conditionBonus + timeBonus;

      const prev = this.progress[lvl.id];
      this.progress[lvl.id] = {
        completed: true,
        bestScore: Math.max(prev ? prev.bestScore : 0, totalScore),
        bestTime: prev ? Math.min(prev.bestTime, this.state.elapsed) : this.state.elapsed
      };
      this._saveProgress();

      this._clearInputs();
      MA.audio.setGameplayState(false, lvl.rainIntensity);
      MA.audio.playVictory();

      if (lvl.id === 3) {
        this.mode = 'victory';
        const campaignTotal = [1, 2, 3].reduce(
          (sum, id) => sum + (this.progress[id] ? this.progress[id].bestScore : 0),
          0
        );
        this.ui.showVictory({
          finalLevelScore: totalScore,
          totalCampaignScore: campaignTotal,
          time: this.state.elapsed,
          condition: Math.round(v.condition)
        });
      } else {
        this.mode = 'complete';
        this.ui.showLevelComplete(lvl, {
          totalScore,
          time: this.state.elapsed,
          conditionBonus,
          collected: this.state.collectedCount,
          totalItems: this.state.collectibles.length
        });
      }
    }

    _handleGameOver(reason) {
      const lvl = this.runtimeLevel.config;
      const v = this.state.vehicle;
      const distM = Math.max(0, Math.round((v.x - this.state.startX) / MA.CONSTANTS.PX_PER_METER));

      this.mode = 'gameover';
      this._clearInputs();
      MA.audio.setGameplayState(false, lvl.rainIntensity);
      MA.audio.playGameOver();

      this.ui.showGameOver(reason, {
        distanceM: distM,
        score: this.state.score + distM * 2,
        time: this.state.elapsed,
        levelCode: lvl.code
      });
    }

    _loop(timestamp) {
      if (!this.lastFrameTs) this.lastFrameTs = timestamp;
      const rawDt = (timestamp - this.lastFrameTs) / 1000;
      this.lastFrameTs = timestamp;
      const dt = Math.min(0.033, Math.max(0.001, rawDt));

      if (this.mode === 'menu') {
        // Gentle ambient wave motion behind main menu
        this.state.time += dt;
        MA.physics.stepFloatingBodies(this.runtimeLevel.config, this.state, dt);
      } else if (this.mode === 'playing') {
        this.state.time += dt;
        this.state.elapsed += dt;

        // Two sub-steps for stable suspension & Archimedes buoyancy
        const subDt = dt * 0.5;
        for (let s = 0; s < 2; s++) {
          MA.physics.stepFloatingBodies(this.runtimeLevel.config, this.state, subDt);
          MA.physics.stepVehicle(this.runtimeLevel.config, this.state, this.input, subDt);
        }

        this._stepParticles(dt);
        this._updateCamera(Math.min(1, dt * 7.5));
        this._checkContextualTips();
        this.ui.updateHUD(this.runtimeLevel.config, this.state);

        const v = this.state.vehicle;
        const speedRatio = Math.min(1, Math.hypot(v.vx, v.vy) / 360);
        MA.audio.updateTelemetry(speedRatio, v.submergedRatio, v.surgeActive);

        // Check End Conditions
        if (v.condition <= 0) {
          this._handleGameOver('Vehicle hull and suspension condition failed.');
        } else if (v.capsizeTimer > 3.2) {
          this._handleGameOver('Rover capsized in floodwaters.');
        } else if (v.x >= this.runtimeLevel.config.finishX) {
          this._handleLevelCompletion();
        }
      }

      this.renderer.render(this.runtimeLevel.config, this.state, dt);
      global.requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    MA.app = new MonsoonGameApp();
  });
})(window);
