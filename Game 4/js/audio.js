(function (global) {
  'use strict';

  const RM = (global.RuinsMapping = global.RuinsMapping || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicMode = 'menu';
      this.lastStepAt = 0;

      try {
        const savedMute = global.localStorage.getItem('ruins_mapping_muted');
        if (savedMute === 'true') {
          this.muted = true;
        }
      } catch (e) {
        // Ignore storage unavailability
      }
    }

    initContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);

      return true;
    }

    unlock() {
      const ok = this.initContext();
      if (ok && !this.musicTimer) {
        this.startMusic(this.musicMode);
      }
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        global.localStorage.setItem('ruins_mapping_muted', String(this.muted));
      } catch (e) {
        // Ignore storage unavailability
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
      }
      return this.muted;
    }

    setMusicMode(mode) {
      this.musicMode = mode;
      if (this.ctx && !this.musicTimer) {
        this.startMusic(mode);
      }
    }

    startMusic(mode) {
      this.musicMode = mode || 'explore';
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.musicTimer = setInterval(() => this._tickMusic(), 460);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _tickMusic() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

      // D Dorian / Minor pentatonic atmospheric patterns
      const exploreScale = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 440.0, 392.0];
      const templePads = [146.83, 174.61, 196.0, 164.81];
      const tenseScale = [293.66, 329.63, 349.23, 440.0, 493.88, 440.0, 349.23, 329.63];

      const step = this.musicStep++;
      const now = this.ctx.currentTime;

      if (this.musicMode === 'paused') return;

      // Soft ambient bass drone on every 4 steps
      if (step % 4 === 0) {
        const padFreq = templePads[Math.floor(step / 4) % templePads.length];
        this._playNote(padFreq, now, 1.7, 'triangle', 0.09, this.musicGain, 520);
      }

      // Delicate melody pluck
      const pattern = this.musicMode === 'intense' ? tenseScale : exploreScale;
      if (this.musicMode === 'menu' && step % 2 !== 0) return;

      const idx = (step * 3 + (step % 5)) % pattern.length;
      const noteFreq = pattern[idx];
      if (step % 3 !== 2 || this.musicMode === 'intense') {
        this._playNote(noteFreq, now + 0.02, 0.55, 'sine', 0.075, this.musicGain, 1400);
      }
    }

    _playNote(freq, startTime, duration, type, volume, targetBus, cutoff) {
      if (!this.ctx || !targetBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff || 2200, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(targetBus);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    playSfx(name) {
      if (this.muted) return;
      if (!this.initContext()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      switch (name) {
        case 'step': {
          if (now - this.lastStepAt < 0.24) return;
          this.lastStepAt = now;
          this._playNote(115 + Math.random() * 25, now, 0.055, 'triangle', 0.06, this.sfxGain, 320);
          break;
        }
        case 'uiClick': {
          this._playNote(540, now, 0.06, 'sine', 0.12, this.sfxGain, 1800);
          break;
        }
        case 'fragment': {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this._playNote(f, now + i * 0.065, 0.34, 'triangle', 0.18, this.sfxGain, 2800);
          });
          break;
        }
        case 'gem': {
          this._playNote(880, now, 0.14, 'sine', 0.14, this.sfxGain, 3000);
          this._playNote(1318.5, now + 0.07, 0.22, 'sine', 0.14, this.sfxGain, 3200);
          break;
        }
        case 'secret': {
          [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
            this._playNote(f, now + i * 0.07, 0.36, 'sine', 0.16, this.sfxGain, 2600);
          });
          break;
        }
        case 'switch': {
          this._playNote(210, now, 0.09, 'square', 0.09, this.sfxGain, 650);
          this._playNote(440, now + 0.05, 0.22, 'triangle', 0.15, this.sfxGain, 1800);
          break;
        }
        case 'door': {
          this._playNote(130, now, 0.26, 'sawtooth', 0.1, this.sfxGain, 420);
          this._playNote(587.33, now + 0.12, 0.28, 'sine', 0.14, this.sfxGain, 2200);
          break;
        }
        case 'push': {
          this._playNote(140, now, 0.11, 'triangle', 0.12, this.sfxGain, 350);
          break;
        }
        case 'dart': {
          this._playNote(420, now, 0.05, 'sine', 0.04, this.sfxGain, 900);
          break;
        }
        case 'hit': {
          this._playNote(180, now, 0.12, 'sawtooth', 0.2, this.sfxGain, 600);
          this._playNote(105, now + 0.07, 0.22, 'sawtooth', 0.18, this.sfxGain, 400);
          break;
        }
        case 'exitOpen': {
          [440, 554.37, 659.25, 880].forEach((f, i) => {
            this._playNote(f, now + i * 0.08, 0.4, 'triangle', 0.18, this.sfxGain, 2600);
          });
          break;
        }
        case 'levelWin': {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            this._playNote(f, now + i * 0.09, 0.42, 'triangle', 0.2, this.sfxGain, 3200);
          });
          break;
        }
        case 'gameWin': {
          [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => {
            this._playNote(f, now + i * 0.11, 0.5, 'triangle', 0.22, this.sfxGain, 3400);
          });
          break;
        }
        case 'gameOver': {
          [293.66, 261.63, 220.0, 174.61].forEach((f, i) => {
            this._playNote(f, now + i * 0.16, 0.35, 'sawtooth', 0.12, this.sfxGain, 700);
          });
          break;
        }
        default:
          break;
      }
    }
  }

  RM.audio = new AudioEngine();
})(window);
