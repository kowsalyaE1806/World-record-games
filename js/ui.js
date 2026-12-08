(function (global) {
  'use strict';

  const RM = (global.RuinsMapping = global.RuinsMapping || {});

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderStars(count) {
    let out = '';
    for (let i = 0; i < 3; i++) {
      out += i < count ? '★' : '☆';
    }
    return out;
  }

  function initAmbientBackground() {
    const canvas = document.getElementById('bg-embers-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const embers = Array.from({ length: 34 }, () => ({
      x: Math.random() * global.innerWidth,
      y: Math.random() * global.innerHeight,
      r: 1.2 + Math.random() * 2.2,
      vy: 14 + Math.random() * 22,
      vx: (Math.random() - 0.5) * 10,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }
    resize();
    global.addEventListener('resize', resize);

    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const e of embers) {
        e.y -= e.vy * dt;
        e.x += e.vx * dt;
        if (e.y < -10) {
          e.y = canvas.height + 10;
          e.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = `rgba(245, 189, 65, ${e.alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      global.requestAnimationFrame(loop);
    }
    global.requestAnimationFrame(loop);
  }

  function bootstrap() {
    initAmbientBackground();

    const screens = {
      title: document.getElementById('screen-title'),
      levels: document.getElementById('screen-levels'),
      game: document.getElementById('screen-game'),
    };

    const overlays = {
      pause: document.getElementById('overlay-pause'),
      levelComplete: document.getElementById('overlay-level-complete'),
      gameOver: document.getElementById('overlay-game-over'),
      victory: document.getElementById('overlay-victory'),
    };

    const modalInstructions = document.getElementById('modal-instructions');
    const tabletBanner = document.getElementById('tablet-banner');
    const tabletTitle = document.getElementById('tablet-title');
    const tabletText = document.getElementById('tablet-text');

    const hud = {
      levelName: document.getElementById('hud-level-name'),
      hearts: document.getElementById('hud-hearts'),
      fragments: document.getElementById('hud-fragments'),
      exitBadge: document.getElementById('hud-exit-badge'),
      score: document.getElementById('hud-score'),
      timer: document.getElementById('hud-timer'),
      audioLabel: document.getElementById('hud-audio-label'),
    };

    const gameCanvas = document.getElementById('game-canvas');

    const engine = new RM.GameEngine(gameCanvas, {
      onHudUpdate: updateHud,
      onTabletChange: handleTabletChange,
      onStateChange: syncOverlaysFromState,
      onLevelComplete: showLevelComplete,
      onGameOver: showGameOver,
      onGameVictory: showVictory,
      onToggleMute: toggleAudio,
      isModalOpen: () => !modalInstructions.classList.contains('hidden'),
      onCloseModal: closeInstructions,
    });

    RM.activeEngine = engine;

    function showScreen(key) {
      Object.values(screens).forEach((el) => el.classList.remove('active'));
      if (screens[key]) screens[key].classList.add('active');
      if (key === 'levels') renderLevelCards();
    }

    function hideAllOverlays() {
      Object.values(overlays).forEach((el) => el.classList.add('hidden'));
    }

    function syncOverlaysFromState(state) {
      hideAllOverlays();
      if (state === RM.GAME_STATES.PAUSED) {
        overlays.pause.classList.remove('hidden');
      } else if (state === RM.GAME_STATES.MENU) {
        showScreen('title');
      }
    }

    function updateAudioLabels() {
      const muted = RM.audio.isMuted();
      const text = muted ? 'Sound: Off' : 'Sound: On';
      const titleBtn = document.getElementById('btn-title-audio');
      const pauseBtn = document.getElementById('btn-pause-audio');
      if (titleBtn) {
        titleBtn.querySelector('span').textContent = text;
        titleBtn.setAttribute('aria-pressed', String(muted));
      }
      if (pauseBtn) pauseBtn.textContent = text;
      if (hud.audioLabel) hud.audioLabel.textContent = text;
    }

    function toggleAudio() {
      RM.audio.unlock();
      RM.audio.toggleMute();
      updateAudioLabels();
    }

    function updateHud(data) {
      hud.levelName.textContent = `${data.levelId}. ${data.levelName}`;
      hud.fragments.textContent = `${data.fragmentsCollected} / ${data.fragmentsTotal}`;
      hud.score.textContent = String(data.score);
      hud.timer.textContent = formatTime(data.elapsed);

      if (data.exitUnlocked) {
        hud.exitBadge.textContent = 'Exit Open!';
        hud.exitBadge.className = 'exit-status open';
      } else {
        hud.exitBadge.textContent = 'Exit Sealed';
        hud.exitBadge.className = 'exit-status sealed';
      }

      let heartsHtml = '';
      for (let i = 0; i < data.maxHealth; i++) {
        heartsHtml += `<span class="heart ${i < data.health ? '' : 'empty'}">♥</span>`;
      }
      hud.hearts.innerHTML = heartsHtml;
    }

    function handleTabletChange(tablet) {
      if (!tablet) {
        tabletBanner.classList.add('hidden');
        return;
      }
      tabletTitle.textContent = tablet.title;
      tabletText.textContent = tablet.text;
      tabletBanner.classList.remove('hidden');
    }

    function renderLevelCards() {
      const grid = document.getElementById('level-cards-grid');
      const progress = engine.getProgress().levels;
      grid.innerHTML = '';

      RM.LEVELS.forEach((lvl, idx) => {
        const stats = progress[lvl.id] || {};
        const stars = stats.stars || 0;
        const bestScore = stats.bestScore ? String(stats.bestScore) : '—';
        const bestTime = stats.bestTime ? formatTime(stats.bestTime) : '—';

        const card = document.createElement('article');
        card.className = 'level-card';
        card.innerHTML = `
          <div>
            <div class="level-card-top">
              <div class="level-numeral">${lvl.code}</div>
              <span class="difficulty-tag">${lvl.difficulty}</span>
            </div>
            <h3>Level ${lvl.id}: ${lvl.name}</h3>
            <p class="level-card-sub">${lvl.subtitle}</p>
            <p class="level-card-desc">${lvl.description}</p>
          </div>
          <div>
            <div class="level-stars" aria-label="${stars} of 3 stars">${renderStars(stars)}</div>
            <div class="level-meta">
              <div><span>Fragments</span><strong>${lvl.fragments.length} Shards</strong></div>
              <div><span>Best Score</span><strong>${bestScore}</strong></div>
              <div><span>Best Time</span><strong>${bestTime}</strong></div>
              <div><span>Status</span><strong>${stats.completed ? 'Mapped' : 'Unexplored'}</strong></div>
            </div>
            <button class="btn btn-primary" style="width:100%" data-play-level="${idx}">
              Play Level ${lvl.id}
            </button>
          </div>
        `;
        grid.appendChild(card);
      });

      grid.querySelectorAll('[data-play-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-play-level'));
          RM.audio.playSfx('uiClick');
          launchLevel(idx, false);
        });
      });
    }

    function launchLevel(idx, isCampaignStart) {
      hideAllOverlays();
      tabletBanner.classList.add('hidden');
      showScreen('game');
      if (isCampaignStart) {
        engine.startCampaign();
      } else {
        engine.startLevel(idx);
      }
    }

    function showLevelComplete(summary) {
      hideAllOverlays();
      document.getElementById('lc-title').textContent = `Level ${summary.level.id}: ${summary.level.name}`;
      document.getElementById('lc-stars').textContent = renderStars(summary.stars);
      document.getElementById('lc-base-score').textContent = String(summary.baseScore);
      document.getElementById('lc-time-bonus').textContent = `+${summary.timeBonus}`;
      document.getElementById('lc-nodmg-bonus').textContent = `+${summary.noDamageBonus}`;
      document.getElementById('lc-total-score').textContent = String(summary.finalScore);
      document.getElementById('lc-time').textContent = formatTime(summary.elapsed);
      document.getElementById('lc-secrets').textContent =
        `${summary.secrets} secret • ${summary.gemsCollected}/${summary.gemsTotal} gems`;
      overlays.levelComplete.classList.remove('hidden');
    }

    function showGameOver(summary) {
      hideAllOverlays();
      document.getElementById('go-level').textContent = `Level ${summary.level.id}: ${summary.level.name}`;
      document.getElementById('go-score').textContent = String(summary.score);
      overlays.gameOver.classList.remove('hidden');
    }

    function showVictory(summary) {
      hideAllOverlays();
      document.getElementById('vic-score').textContent = String(summary.totalRunScore || summary.finalScore);
      document.getElementById('vic-time').textContent = formatTime(summary.totalRunTime || summary.elapsed);
      document.getElementById('vic-secrets').textContent = String(summary.totalSecretsFound);
      document.getElementById('vic-stars').textContent = renderStars(summary.stars);
      overlays.victory.classList.remove('hidden');
    }

    function openInstructions() {
      RM.audio.playSfx('uiClick');
      modalInstructions.classList.remove('hidden');
    }

    function closeInstructions() {
      RM.audio.playSfx('uiClick');
      modalInstructions.classList.add('hidden');
    }

    // Wire Title Screen buttons
    document.getElementById('btn-start-game').addEventListener('click', () => {
      RM.audio.unlock();
      RM.audio.playSfx('uiClick');
      launchLevel(0, true);
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      RM.audio.unlock();
      RM.audio.playSfx('uiClick');
      showScreen('levels');
    });

    document.getElementById('btn-instructions').addEventListener('click', openInstructions);
    document.getElementById('btn-title-audio').addEventListener('click', toggleAudio);
    document.getElementById('btn-levels-back').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      showScreen('title');
    });

    // Wire Instructions Modal buttons
    document.getElementById('btn-close-instructions').addEventListener('click', closeInstructions);
    document.getElementById('btn-instructions-play').addEventListener('click', () => {
      closeInstructions();
      if (screens.title.classList.contains('active')) {
        launchLevel(0, true);
      }
    });

    // Wire HUD buttons
    document.getElementById('btn-hud-audio').addEventListener('click', toggleAudio);
    document.getElementById('btn-hud-restart').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      tabletBanner.classList.add('hidden');
      engine.restartLevel();
    });
    document.getElementById('btn-hud-pause').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      if (engine.gameState === RM.GAME_STATES.PAUSED) engine.resume();
      else engine.pause();
    });

    // Wire Pause Overlay buttons
    document.getElementById('btn-pause-resume').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      engine.resume();
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      tabletBanner.classList.add('hidden');
      engine.restartLevel();
    });
    document.getElementById('btn-pause-instructions').addEventListener('click', openInstructions);
    document.getElementById('btn-pause-audio').addEventListener('click', toggleAudio);
    document.getElementById('btn-pause-levels').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('levels');
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('title');
    });

    // Wire Level Complete buttons
    document.getElementById('btn-lc-next').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      const nextIdx = Math.min(RM.LEVELS.length - 1, engine.currentLevelIndex + 1);
      launchLevel(nextIdx, false);
    });
    document.getElementById('btn-lc-replay').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.restartLevel();
    });
    document.getElementById('btn-lc-levels').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('levels');
    });
    document.getElementById('btn-lc-menu').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('title');
    });

    // Wire Game Over buttons
    document.getElementById('btn-go-retry').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.restartLevel();
    });
    document.getElementById('btn-go-levels').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('levels');
    });
    document.getElementById('btn-go-menu').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('title');
    });

    // Wire Grand Victory buttons
    document.getElementById('btn-vic-replay').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      launchLevel(0, true);
    });
    document.getElementById('btn-vic-levels').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('levels');
    });
    document.getElementById('btn-vic-menu').addEventListener('click', () => {
      RM.audio.playSfx('uiClick');
      hideAllOverlays();
      engine.returnToMenu();
      showScreen('title');
    });

    // Touch controls binding
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.getAttribute('data-dir');
      const press = (e) => {
        e.preventDefault();
        engine.setVirtualInput(dir, true);
      };
      const release = (e) => {
        e.preventDefault();
        engine.setVirtualInput(dir, false);
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });

    document.getElementById('btn-touch-interact').addEventListener('click', () => {
      engine.interactAction();
    });

    updateAudioLabels();
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
