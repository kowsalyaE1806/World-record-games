/* tests/physics.test.js — Zero-dependency syntax, buoyancy, and 3-level playthrough checks */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const sandbox = { window: {}, console };
sandbox.window = sandbox;

function loadScript(relPath) {
  const code = fs.readFileSync(path.join(root, relPath), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: relPath });
}

// 1. Parse every JS source file
const jsFiles = [
  'js/levels.js',
  'js/audio.js',
  'js/physics.js',
  'js/renderer.js',
  'js/ui.js',
  'js/main.js'
];
for (const file of jsFiles) {
  new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
}

loadScript('js/levels.js');
loadScript('js/physics.js');

const MA = sandbox.MA;
assert.strictEqual(MA.levels.ALL.length, 3, 'Must contain exactly 3 playable levels');

// 2. Simulate completing all 3 levels end-to-end
for (const lvlId of [1, 2, 3]) {
  const rt = MA.levels.buildRuntimeLevel(lvlId);
  const v = MA.physics.createVehicle(rt.startX, rt.startY);
  const state = {
    time: 0,
    elapsed: 0,
    startX: rt.startX,
    vehicle: v,
    staticObstacles: rt.staticObstacles,
    floatingObstacles: rt.floatingObstacles,
    floatingPlatforms: rt.floatingPlatforms,
    collectibles: rt.collectibles,
    particles: [],
    score: 0,
    collectedCount: 0
  };

  let reachedFinish = false;
  let maxDepth = 0;
  let maxBuoyancy = 0;
  const dt = 1 / 60;

  for (let step = 0; step < 120 * 60; step++) {
    state.time += dt;
    state.elapsed += dt;

    const input = {
      left: false,
      right: true,
      tiltUp: Math.sin(v.angle) > 0.18,
      tiltDown: Math.sin(v.angle) < -0.18,
      surge: v.inWater && (v.waterDepthMeters > 1.2 || v.currentForceX < -50) && v.energy > 12
    };

    const subDt = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      MA.physics.stepFloatingBodies(rt.config, state, subDt);
      MA.physics.stepVehicle(rt.config, state, input, subDt);
    }

    assert(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.angle), `NaN state in level ${lvlId}`);
    maxDepth = Math.max(maxDepth, v.waterDepthMeters);
    maxBuoyancy = Math.max(maxBuoyancy, v.buoyancyPct);

    assert(v.condition > 0, `Vehicle disabled in level ${lvlId} at x=${v.x.toFixed(1)}`);
    assert(v.capsizeTimer <= 3.2, `Vehicle capsized in level ${lvlId} at x=${v.x.toFixed(1)}`);

    if (v.x >= rt.config.finishX) {
      reachedFinish = true;
      break;
    }
  }

  assert(reachedFinish, `Level ${lvlId} did not reach finishX=${rt.config.finishX}`);
  assert(maxBuoyancy > 0, `Level ${lvlId} did not exercise buoyancy`);
  console.log(
    `PASS Level ${lvlId} (${rt.config.name}): time=${state.elapsed.toFixed(1)}s, ` +
      `maxDepth=${maxDepth.toFixed(2)}m, maxBuoyancy=${maxBuoyancy}%, cond=${v.condition.toFixed(1)}%`
  );
}

// 3. Verify reverse driving & braking
{
  const rt = MA.levels.buildRuntimeLevel(1);
  const v = MA.physics.createVehicle(500, MA.physics.getTerrainY(rt.config, 500) - 40);
  const state = {
    time: 0,
    startX: 180,
    vehicle: v,
    staticObstacles: [],
    floatingObstacles: [],
    floatingPlatforms: [],
    collectibles: [],
    particles: [],
    score: 0,
    collectedCount: 0
  };

  for (let i = 0; i < 90; i++) {
    MA.physics.stepVehicle(
      rt.config,
      state,
      { left: true, right: false, tiltUp: false, tiltDown: false, surge: false },
      1 / 60
    );
  }
  assert(v.x < 480, `Expected reverse movement below 480, got ${v.x.toFixed(1)}`);
  console.log(`PASS Reverse control: moved from 500 to ${v.x.toFixed(1)}`);
}
