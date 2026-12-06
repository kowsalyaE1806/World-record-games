/* tests/ui.test.js — Zero-dependency DOM, asset, and game-state lifecycle checks */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1. Verify all linked assets exist on disk
const assetRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
for (const rel of assetRefs) {
  assert(fs.existsSync(path.join(root, rel)), `Missing asset referenced in index.html: ${rel}`);
}

// 2. Verify every getElementById reference exists in index.html
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const uiAndMain =
  fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8') +
  '\n' +
  fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
const refs = [...uiAndMain.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
const missing = refs.filter((r) => !ids.has(r));
assert.strictEqual(missing.length, 0, `Missing HTML IDs: ${missing.join(', ')}`);

// 3. Mock minimal DOM & test state transitions
function makeClassList() {
  const set = new Set(['hidden']);
  return {
    add: (c) => set.add(c),
    remove: (c) => set.delete(c),
    toggle: (c, force) =>
      force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : force ? set.add(c) : set.delete(c),
    contains: (c) => set.has(c)
  };
}

const noop = () => {};
const ctxMock = new Proxy(
  {
    createLinearGradient: () => ({ addColorStop: noop }),
    measureText: () => ({ width: 20 })
  },
  {
    get(target, prop) {
      return prop in target ? target[prop] : noop;
    }
  }
);

const elements = {};
function makeElement(id) {
  const listeners = {};
  return {
    id,
    textContent: '',
    innerHTML: '',
    style: {},
    classList: makeClassList(),
    getContext: () => ctxMock,
    addEventListener: (ev, fn) => {
      listeners[ev] = listeners[ev] || [];
      listeners[ev].push(fn);
    },
    click: () => (listeners.click || []).forEach((fn) => fn({ preventDefault: noop })),
    querySelector: () => makeElement(`${id}_child`),
    appendChild: noop
  };
}
for (const id of ids) elements[id] = makeElement(id);

const docListeners = {};
const winListeners = {};
let rafCallback = null;

const sandbox = {
  console,
  Math,
  Set,
  localStorage: {
    _data: {},
    getItem(k) { return this._data[k] || null; },
    setItem(k, v) { this._data[k] = v; }
  },
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  addEventListener: (ev, fn) => {
    winListeners[ev] = winListeners[ev] || [];
    winListeners[ev].push(fn);
  },
  requestAnimationFrame: (fn) => { rafCallback = fn; },
  setTimeout: () => 1,
  clearTimeout: noop,
  setInterval: () => 1,
  document: {
    hidden: false,
    getElementById: (id) => elements[id],
    createElement: (tag) => makeElement(tag),
    addEventListener: (ev, fn) => {
      docListeners[ev] = docListeners[ev] || [];
      docListeners[ev].push(fn);
    }
  }
};
sandbox.window = sandbox;

for (const file of ['js/levels.js', 'js/audio.js', 'js/physics.js', 'js/renderer.js', 'js/ui.js', 'js/main.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}

(winListeners.DOMContentLoaded || []).forEach((fn) => fn());
const app = sandbox.MA.app;
assert(app, 'MA.app failed to initialize');

elements.btnInstructions.click();
assert(!elements.screenInstructions.classList.contains('hidden'), 'Instructions failed to open');
elements.btnBackFromInstructions.click();

elements.btnLevelSelect.click();
assert(!elements.screenLevelSelect.classList.contains('hidden'), 'Level Select failed to open');
elements.btnBackFromLevels.click();

elements.btnStartGame.click();
assert.strictEqual(app.mode, 'playing');
assert.strictEqual(app.currentLevelId, 1);

for (let f = 1; f <= 15; f++) rafCallback(f * 16.6);

// Verify visibilitychange auto-pause
sandbox.document.hidden = true;
(docListeners.visibilitychange || []).forEach((fn) => fn());
assert.strictEqual(app.mode, 'paused', 'Tab hide should auto-pause active gameplay');
sandbox.document.hidden = false;

elements.btnResumeGame.click();
assert.strictEqual(app.mode, 'playing');

elements.btnRestartHud.click();
assert.strictEqual(app.mode, 'playing');
assert.strictEqual(app.state.elapsed, 0);

app.startLevel(2);
app._handleLevelCompletion();
assert.strictEqual(app.mode, 'complete');

elements.btnNextLevel.click();
assert.strictEqual(app.currentLevelId, 3);
app._handleLevelCompletion();
assert.strictEqual(app.mode, 'victory');

app.startLevel(1);
app._handleGameOver('Test failure');
assert.strictEqual(app.mode, 'gameover');
elements.btnRetryLevel.click();
assert.strictEqual(app.mode, 'playing');

console.log(`PASS UI lifecycle (${assetRefs.length} assets, ${refs.length} DOM refs, all transitions verified)`);
