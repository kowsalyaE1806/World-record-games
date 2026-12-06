/* js/audio.js — Procedural Web Audio engine for Monsoon Archimedes */
(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.initialized = false;

      this.masterGain = null;
      this.rainGain = null;
      this.engineOsc = null;
      this.engineGain = null;
      this.waterFilter = null;
      this.waterGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.isGameplayActive = false;
      this.currentIntensity = 1;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? 0.55 : 0;
        this.masterGain.connect(this.ctx.destination);

        this._setupRainAmbience();
        this._setupEngineAndWaterLoop();
        this._startMusicLoop();

        this.initialized = true;
      } catch (err) {
        // Audio gracefully disabled if browser blocks Web Audio
        this.ctx = null;
      }
    }

    _createNoiseBuffer(seconds) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink/brownish rain texture
        lastOut = (lastOut + 0.06 * white) / 1.06;
        data[i] = lastOut * 2.4 + white * 0.25;
      }
      return buffer;
    }

    _setupRainAmbience() {
      const noiseBuf = this._createNoiseBuffer(3.0);
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1400;
      bandpass.Q.value = 0.6;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.14;

      rainSrc.connect(bandpass);
      bandpass.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();
    }

    _setupEngineAndWaterLoop() {
      // Subtle amphibious motor hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 54;

      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 210;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();

      // Water churn / hydro-jet sound when driving in water
      const waterBuf = this._createNoiseBuffer(2.0);
      const waterSrc = this.ctx.createBufferSource();
      waterSrc.buffer = waterBuf;
      waterSrc.loop = true;

      this.waterFilter = this.ctx.createBiquadFilter();
      this.waterFilter.type = 'lowpass';
      this.waterFilter.frequency.value = 480;

      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0;

      waterSrc.connect(this.waterFilter);
      this.waterFilter.connect(this.waterGain);
      this.waterGain.connect(this.masterGain);
      waterSrc.start();
    }

    _startMusicLoop() {
      // Atmospheric pentatonic monsoon marimba/pad pulse (D minor / F major gentle adventure)
      const scaleNotes = [
        293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23,
        261.63, 329.63, 392.0, 440.0, 523.25, 587.33, 523.25, 392.0
      ];
      const bassNotes = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 196.0, 174.61];

      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;

        const now = this.ctx.currentTime;
        const noteFreq = scaleNotes[this.musicStep % scaleNotes.length];
        const playMelody = this.isGameplayActive || this.musicStep % 2 === 0;

        if (playMelody) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(noteFreq, now);

          const vol = this.isGameplayActive ? 0.055 : 0.032;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(vol, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.58);
        }

        if (this.musicStep % 2 === 0 && this.isGameplayActive) {
          const bassFreq = bassNotes[(this.musicStep / 2) % bassNotes.length];
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bGain.gain.setValueAtTime(0.001, now);
          bGain.gain.exponentialRampToValueAtTime(0.055, now + 0.05);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
          bOsc.connect(bGain);
          bGain.connect(this.masterGain);
          bOsc.start(now);
          bOsc.stop(now + 0.95);
        }

        this.musicStep++;
      }, 420);
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.05);
      }
    }

    toggle() {
      this.init();
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    setGameplayState(active, rainIntensity) {
      this.isGameplayActive = active;
      this.currentIntensity = rainIntensity || 1;
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (this.rainGain) {
        const targetRain = active ? 0.12 + 0.08 * this.currentIntensity : 0.09;
        this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
      }
      if (!active && this.engineGain && this.waterGain) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        this.waterGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    updateTelemetry(speedRatio, subRatio, surgeActive) {
      if (!this.ctx || !this.enabled || !this.isGameplayActive) return;
      const now = this.ctx.currentTime;

      if (this.engineOsc && this.engineGain) {
        const freq = 48 + speedRatio * 75 + (surgeActive ? 24 : 0);
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.03 + speedRatio * 0.05, now, 0.08);
      }

      if (this.waterGain && this.waterFilter) {
        const churn = subRatio > 0.04 ? Math.min(0.2, subRatio * (0.06 + speedRatio * 0.14)) : 0;
        this.waterGain.gain.setTargetAtTime(churn, now, 0.08);
        this.waterFilter.frequency.setTargetAtTime(340 + speedRatio * 550, now, 0.08);
      }
    }

    playSplash(strength) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260 + Math.random() * 90, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);

      const vol = Math.min(0.18, 0.05 + (strength || 0.5) * 0.12);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playCollect(kind) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freqs =
        kind === 'repair'
          ? [440, 554.37, 659.25]
          : kind === 'orb'
          ? [587.33, 783.99, 987.77]
          : [523.25, 659.25, 880];

      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    }

    playImpact(severity) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.18);
      const vol = Math.min(0.22, 0.06 + (severity || 0.5) * 0.14);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playVictory() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.11;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }

    playGameOver() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [329.63, 293.66, 246.94, 196.0];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.14;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
  }

  MA.audio = new SoundEngine();
})(window);
