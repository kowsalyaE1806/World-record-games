/**
 * Automated verification suite for Orrery Commutator.
 * Run with: node tests/verify.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const jsFiles = ['audio.js', 'storage.js', 'physics.js', 'levels.js', 'renderer.js', 'main.js'];

const requiredFiles = [
  '.gitignore',
  '.nojekyll',
  'index.html',
  'README.md',
  'assets/favicon.svg',
  'assets/orrery-emblem.svg',
  'css/style.css',
  ...jsFiles.map((f) => path.join('js', f)),
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required file: ${full}`);
  }
}
console.log('1/5 All required project files and assets verified.');

for (const f of jsFiles) {
  const code = fs.readFileSync(path.join(root, 'js', f), 'utf8');
  new vm.Script(code, { filename: f });
}
console.log('2/5 All 6 JavaScript modules passed syntax validation.');

const context = {
  window: {},
  localStorage: (() => {
    const store = {};
    return {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
    };
  })(),
  Math,
  Date,
  JSON,
  Number,
  Boolean,
  Array,
  Object,
  String,
  console,
};
context.window = context;

for (const f of ['storage.js', 'physics.js', 'levels.js']) {
  const code = fs.readFileSync(path.join(root, 'js', f), 'utf8');
  vm.runInNewContext(code, context, { filename: f });
}

const { OrreryLevels, OrreryPhysics, OrreryStorage } = context;

if (OrreryLevels.LEVELS.length !== 3) {
  throw new Error(`Expected exactly 3 levels, found ${OrreryLevels.LEVELS.length}`);
}
for (const lvl of OrreryLevels.LEVELS) {
  if (!lvl.difficulty) {
    throw new Error(`Missing difficulty metadata on Level ${lvl.id}`);
  }
}
console.log('3/5 Verified exact 3-level structure and metadata.');

function alignRingGapWithBall(ring, ball, gates) {
  const openGap = ring.gaps.find((g) => OrreryPhysics.getGapState(g, gates));
  if (!openGap) return false;
  const ballAngle = Math.atan2(ball.y, ball.x);
  const gapMidLocal = (openGap.start + openGap.end) * 0.5;
  ring.angle = OrreryPhysics.normAngle(ballAngle - gapMidLocal);
  return true;
}

for (const lvl of OrreryLevels.LEVELS) {
  const state = OrreryLevels.createLevelState(lvl.id);
  state.ball.launched = true;
  state.ball.vx = state.launcher.vx;
  state.ball.vy = state.launcher.vy;

  let reachedTarget = false;
  let switchesHit = 0;

  for (let step = 0; step < 60 * 60; step++) {
    const dt = 1 / 60;
    const dist = Math.hypot(state.ball.x, state.ball.y);
    for (let r = 0; r < state.rings.length; r++) {
      const ring = state.rings[r];
      const hasPendingSwitch = state.switches.some(
        (sw) => !sw.active && Math.abs(sw.radius - dist) < 40
      );
      if (!hasPendingSwitch && dist > ring.radius && dist < ring.radius + 75) {
        alignRingGapWithBall(ring, state.ball, state.gates);
      }
    }

    if (step % 90 === 45) {
      OrreryPhysics.applyKineticPulse(state);
    }

    OrreryPhysics.stepPhysics(state, dt, {
      onSwitch(sw) {
        switchesHit++;
        const gate = state.gates[sw.gateId];
        if (gate) {
          gate.open = true;
          if (gate.timed) gate.remaining = sw.duration;
        }
      },
      onTargetReached() {
        reachedTarget = true;
      },
    });

    if (Number.isNaN(state.ball.x) || Number.isNaN(state.ball.y)) {
      throw new Error(`NaN coordinates in Level ${lvl.id} at step ${step}`);
    }
    if (reachedTarget) {
      console.log(`    - Level ${lvl.id} (${lvl.name} [${lvl.difficulty}]) solved in ${(step / 60).toFixed(2)}s (switches: ${switchesHit})`);
      break;
    }
  }

  if (!reachedTarget) {
    throw new Error(`Level ${lvl.id} (${lvl.name}) was not solved within 60s simulated play.`);
  }
}
console.log('4/5 Simulated physics walkthrough passed for all 3 levels.');

const l2 = OrreryLevels.createLevelState(2);
l2.ball.launched = true;
l2.gates.gate_l2_timed.open = true;
l2.gates.gate_l2_timed.remaining = 0.5;
l2.switches[0].active = true;
let closedFired = false;
for (let i = 0; i < 40; i++) {
  OrreryPhysics.stepPhysics(l2, 1 / 60, {
    onGateClose() { closedFired = true; },
  });
}
if (!closedFired || l2.gates.gate_l2_timed.open || l2.switches[0].active) {
  throw new Error('Timed gate did not close and reset properly.');
}

const saved = OrreryStorage.recordLevelResult(1, 'Orbital Training', 2400, 35, 42);
if (saved.medal !== 'GOLD' || saved.records.levels[1].bestScore !== 2400) {
  throw new Error('Storage persistence check failed.');
}
console.log('5/5 Timed gate expiration and scoreboard storage verified.');
