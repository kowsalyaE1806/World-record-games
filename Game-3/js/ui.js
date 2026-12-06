/* js/ui.js — Screen management, level select rendering, and live HUD updates */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  class UIManager {
    constructor() {
      this.screens = {
        mainMenu: document.getElementById('screenMainMenu'),
        levelSelect: document.getElementById('screenLevelSelect'),
        instructions: document.getElementById('screenInstructions'),
        pause: document.getElementById('screenPause'),
        levelComplete: document.getElementById('screenLevelComplete'),
        gameOver: document.getElementById('screenGameOver'),
        victory: document.getElementById('screenVictory')
      };

      this.hud = document.getElementById('hud');
      this.touchControls = document.getElementById('touchControls');
      this.banner = document.getElementById('hudBanner');
      this.bannerTimeout = null;

      this.els = {
        hudLevelName: document.getElementById('hudLevelName'),
        hudConditionText: document.getElementById('hudConditionText'),
        hudConditionBar: document.getElementById('hudConditionBar'),
        hudEnergyText: document.getElementById('hudEnergyText'),
        hudEnergyBar: document.getElementById('hudEnergyBar'),
        hudDistanceText: document.getElementById('hudDistanceText'),
        hudDistanceBar: document.getElementById('hudDistanceBar'),
        hudSpeedText: document.getElementById('hudSpeedText'),
        hudDepthText: document.getElementById('hudDepthText'),
        hudBuoyancyText: document.getElementById('hudBuoyancyText'),
        hudScoreText: document.getElementById('hudScoreText'),
        hudTimerText: document.getElementById('hudTimerText'),
        hudAudioIcon: document.getElementById('hudAudioIcon'),
        btnAudioMenu: document.getElementById('btnAudioMenu'),
        levelCardsContainer: document.getElementById('levelCardsContainer'),
        pauseLevelInfo: document.getElementById('pauseLevelInfo'),
        completeTitle: document.getElementById('completeTitle'),
        completeSubtitle: document.getElementById('completeSubtitle'),
        completeStats: document.getElementById('completeStats'),
        btnNextLevel: document.getElementById('btnNextLevel'),
        gameOverReason: document.getElementById('gameOverReason'),
        gameOverStats: document.getElementById('gameOverStats'),
        victoryStats: document.getElementById('victoryStats')
      };
    }

    showScreen(name) {
      Object.keys(this.screens).forEach((key) => {
        if (this.screens[key]) {
          this.screens[key].classList.toggle('hidden', key !== name);
        }
      });
    }

    hideAllScreens() {
      this.showScreen('__none__');
    }

    setGameplayVisible(visible) {
      this.hud.classList.toggle('hidden', !visible);
      this.touchControls.classList.toggle('hidden', !visible);
      if (!visible) this.hideBanner();
    }

    showBanner(message, durationMs) {
      this.banner.textContent = message;
      this.banner.classList.remove('hidden');
      if (this.bannerTimeout) global.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = global.setTimeout(() => {
        this.hideBanner();
      }, durationMs || 4200);
    }

    hideBanner() {
      this.banner.classList.add('hidden');
    }

    updateAudioButtons(enabled) {
      this.els.hudAudioIcon.textContent = enabled ? '🔊' : '🔇';
      this.els.btnAudioMenu.textContent = enabled ? 'Sound: ON' : 'Sound: OFF';
    }

    renderLevelCards(progressMap, onSelectLevel) {
      const container = this.els.levelCardsContainer;
      container.innerHTML = '';

      MA.levels.ALL.forEach((lvl) => {
        const best = progressMap[lvl.id];
        const card = document.createElement('div');
        card.className = 'level-card';
        const meters = Math.round(lvl.finishX / MA.CONSTANTS.PX_PER_METER);

        card.innerHTML = `
          <div>
            <span class="level-tag">${lvl.code}${best && best.completed ? ' · CLEARED' : ''}</span>
            <h3>${lvl.name}</h3>
            <div class="level-sub">${lvl.subtitle}</div>
            <p>${lvl.description}</p>
          </div>
          <div>
            <div class="level-meta">
              <span>Distance: ${meters} m</span>
              <span>Best: ${best ? best.bestScore : 0} pts</span>
            </div>
            <button class="btn btn-primary" style="width:100%" type="button">Play ${lvl.code}</button>
          </div>
        `;

        card.querySelector('button').addEventListener('click', () => onSelectLevel(lvl.id));
        container.appendChild(card);
      });
    }

    updateHUD(level, state) {
      const v = state.vehicle;
      const pxPerM = MA.CONSTANTS.PX_PER_METER;
      const totalM = Math.round(level.finishX / pxPerM);
      const distM = Math.min(totalM, Math.max(0, Math.round((v.x - state.startX) / pxPerM)));
      const pct = Math.min(100, Math.max(0, Math.round((distM / totalM) * 100)));

      this.els.hudLevelName.textContent = `${level.code} · ${level.name}`;

      // Condition
      const cond = Math.round(v.condition);
      this.els.hudConditionText.textContent = `${cond}%`;
      this.els.hudConditionBar.style.width = `${cond}%`;
      this.els.hudConditionBar.classList.toggle('warn', cond <= 60 && cond > 30);
      this.els.hudConditionBar.classList.toggle('critical', cond <= 30);

      // Hydro Surge energy
      const energy = Math.round(v.energy);
      this.els.hudEnergyText.textContent = `${energy}%`;
      this.els.hudEnergyBar.style.width = `${energy}%`;

      // Distance
      this.els.hudDistanceText.textContent = `${distM} / ${totalM} m`;
      this.els.hudDistanceBar.style.width = `${pct}%`;

      // Speed (convert px/s to realistic km/h readout)
      const speedKmh = Math.round(Math.hypot(v.vx, v.vy) * 0.16);
      this.els.hudSpeedText.textContent = `${speedKmh} km/h`;

      // Water depth
      const depth = v.waterDepthMeters;
      let depthLabel = 'Dry';
      if (depth >= 2.2) depthLabel = 'Deep';
      else if (depth >= 0.7) depthLabel = 'Flooded';
      else if (depth >= 0.12) depthLabel = 'Puddle';
      this.els.hudDepthText.textContent = `${depth.toFixed(1)} m · ${depthLabel}`;

      // Buoyancy %
      this.els.hudBuoyancyText.textContent = `${v.buoyancyPct}%`;

      // Score & Timer
      const totalLiveScore = state.score + distM * 2;
      this.els.hudScoreText.textContent = String(totalLiveScore);
      this.els.hudTimerText.textContent = formatTime(state.elapsed);
    }

    showPause(level) {
      this.els.pauseLevelInfo.textContent = `${level.code} — ${level.name} (${level.subtitle})`;
      this.showScreen('pause');
    }

    showLevelComplete(level, summary) {
      this.els.completeTitle.textContent = `${level.name} Cleared!`;
      this.els.completeSubtitle.textContent = `Reached ${level.subtitle} shelter safely.`;
      this.els.completeStats.innerHTML = `
        <div class="stat-box"><span class="stat-k">Level Score</span><span class="stat-v">${summary.totalScore}</span></div>
        <div class="stat-box"><span class="stat-k">Time</span><span class="stat-v">${formatTime(summary.time)}</span></div>
        <div class="stat-box"><span class="stat-k">Condition Bonus</span><span class="stat-v">+${summary.conditionBonus}</span></div>
        <div class="stat-box"><span class="stat-k">Items Collected</span><span class="stat-v">${summary.collected} / ${summary.totalItems}</span></div>
      `;
      this.els.btnNextLevel.classList.toggle('hidden', level.id >= 3);
      this.showScreen('levelComplete');
    }

    showGameOver(reason, summary) {
      this.els.gameOverReason.textContent = reason;
      this.els.gameOverStats.innerHTML = `
        <div class="stat-box"><span class="stat-k">Distance Covered</span><span class="stat-v">${summary.distanceM} m</span></div>
        <div class="stat-box"><span class="stat-k">Score</span><span class="stat-v">${summary.score}</span></div>
        <div class="stat-box"><span class="stat-k">Elapsed Time</span><span class="stat-v">${formatTime(summary.time)}</span></div>
        <div class="stat-box"><span class="stat-k">Sector</span><span class="stat-v">${summary.levelCode}</span></div>
      `;
      this.showScreen('gameOver');
    }

    showVictory(campaignSummary) {
      this.els.victoryStats.innerHTML = `
        <div class="stat-box"><span class="stat-k">Final Level Score</span><span class="stat-v">${campaignSummary.finalLevelScore}</span></div>
        <div class="stat-box"><span class="stat-k">Campaign Total</span><span class="stat-v">${campaignSummary.totalCampaignScore}</span></div>
        <div class="stat-box"><span class="stat-k">Final Time</span><span class="stat-v">${formatTime(campaignSummary.time)}</span></div>
        <div class="stat-box"><span class="stat-k">Hull Integrity</span><span class="stat-v">${campaignSummary.condition}%</span></div>
      `;
      this.showScreen('victory');
    }
  }

  MA.UIManager = UIManager;
})(window);
