/**
 * Amber Spectroscope - Web Audio Synthesizer & Ambient Lab Music Engine
 * Generates crisp optical SFX and atmospheric laboratory background music
 * with zero external audio network dependencies.
 */
(function (root) {
  'use strict';

  var AudioManager = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    musicEnabled: true,
    sfxEnabled: true,
    musicTimer: null,
    stepIndex: 0,
    initialized: false,

    init: function () {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.8;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicEnabled ? 0.16 : 0;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? 0.45 : 0;
        this.sfxGain.connect(this.masterGain);

        this.initialized = true;
        if (this.musicEnabled) {
          this.startMusic();
        }
      } catch (e) {
        // AudioContext blocked or unavailable
      }
    },

    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    },

    setMusic: function (enabled) {
      this.musicEnabled = Boolean(enabled);
      this.init();
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.16 : 0, this.ctx.currentTime, 0.08);
      }
      if (this.musicEnabled && !this.musicTimer) {
        this.startMusic();
      } else if (!this.musicEnabled && this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    },

    setSfx: function (enabled) {
      this.sfxEnabled = Boolean(enabled);
      this.init();
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.45 : 0, this.ctx.currentTime, 0.05);
      }
    },

    startMusic: function () {
      if (!this.initialized || this.musicTimer || !this.musicEnabled) return;
      var self = this;
      // Gentle D-minor / Dorian ambient laboratory progression
      var notes = [146.83, 220.0, 261.63, 293.66, 329.63, 293.66, 220.0, 196.0];
      var bass = [73.42, 73.42, 87.31, 87.31, 98.0, 98.0, 82.41, 73.42];

      var tick = function () {
        if (!self.musicEnabled || !self.ctx || self.ctx.state !== 'running') return;
        var now = self.ctx.currentTime;
        var idx = self.stepIndex % notes.length;

        // Soft sine/triangle arpeggio pulse
        var osc = self.ctx.createOscillator();
        var env = self.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[idx], now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
        osc.connect(env);
        env.connect(self.musicGain);
        osc.start(now);
        osc.stop(now + 0.9);

        // Warm sub pad every 2 steps
        if (idx % 2 === 0) {
          var sub = self.ctx.createOscillator();
          var subEnv = self.ctx.createGain();
          sub.type = 'triangle';
          sub.frequency.setValueAtTime(bass[idx], now);
          subEnv.gain.setValueAtTime(0.0001, now);
          subEnv.gain.exponentialRampToValueAtTime(0.14, now + 0.2);
          subEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
          sub.connect(subEnv);
          subEnv.connect(self.musicGain);
          sub.start(now);
          sub.stop(now + 1.7);
        }

        self.stepIndex++;
      };

      tick();
      this.musicTimer = setInterval(tick, 900);
    },

    playTone: function (freq, duration, type, volume, slideTo) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx || this.ctx.state !== 'running') return;

      var now = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.25, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    playClick: function () {
      this.playTone(620, 0.06, 'triangle', 0.18, 480);
    },

    playPlace: function () {
      this.playTone(440, 0.09, 'sine', 0.22, 660);
    },

    playRotate: function () {
      this.playTone(540, 0.07, 'triangle', 0.2, 720);
    },

    playRemove: function () {
      this.playTone(480, 0.09, 'sine', 0.18, 280);
    },

    playCrystal: function () {
      var self = this;
      this.playTone(587.33, 0.18, 'sine', 0.22);
      setTimeout(function () {
        self.playTone(880.0, 0.28, 'triangle', 0.22);
      }, 65);
    },

    playHint: function () {
      var self = this;
      this.playTone(523.25, 0.12, 'sine', 0.2);
      setTimeout(function () {
        self.playTone(783.99, 0.22, 'sine', 0.2);
      }, 80);
    },

    playLevelComplete: function () {
      var self = this;
      [440, 554.37, 659.25, 880].forEach(function (f, i) {
        setTimeout(function () {
          self.playTone(f, 0.3, 'triangle', 0.24);
        }, i * 90);
      });
    },

    playVictory: function () {
      var self = this;
      [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach(function (f, i) {
        setTimeout(function () {
          self.playTone(f, 0.42, 'sine', 0.25);
        }, i * 105);
      });
    },

    playGameOver: function () {
      var self = this;
      [330, 293.66, 246.94, 196].forEach(function (f, i) {
        setTimeout(function () {
          self.playTone(f, 0.28, 'sawtooth', 0.14);
        }, i * 120);
      });
    }
  };

  root.AudioManager = AudioManager;
}(typeof window !== 'undefined' ? window : this));
