/**
 * Amber Spectroscope - 2D Optical Raytracing & Simulation Engine
 * Supports 8-direction grid ray propagation, specular mirror reflection,
 * chromatic prism dispersion, biconvex lens 45-degree refraction & focusing,
 * obstacle blocking, and target crystal wavelength/focus validation.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.OpticsEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DIRS = [
    { dr: -1, dc: 0, name: 'N' },   // 0
    { dr: -1, dc: 1, name: 'NE' },  // 1
    { dr: 0, dc: 1, name: 'E' },    // 2
    { dr: 1, dc: 1, name: 'SE' },   // 3
    { dr: 1, dc: 0, name: 'S' },    // 4
    { dr: 1, dc: -1, name: 'SW' },  // 5
    { dr: 0, dc: -1, name: 'W' },   // 6
    { dr: -1, dc: -1, name: 'NW' }  // 7
  ];

  function cyclicDiff(a, b) {
    var d = Math.abs(a - b) % 8;
    return d > 4 ? 8 - d : d;
  }

  function keyOf(r, c) {
    return r + ',' + c;
  }

  /**
   * Simulates all light beams on the provided board state.
   * @param {Object} board - { rows, cols, cells: Map/Object keyed by "r,c" }
   * @returns {Object} { segments, events, targetStates, allActivated }
   */
  function simulate(board) {
    var rows = board.rows;
    var cols = board.cols;
    var cells = board.cells;

    var segments = [];
    var events = [];
    var targetStates = {};
    var queue = [];
    var visited = new Set();

    // Initialize target tracking and emitter rays
    Object.keys(cells).forEach(function (k) {
      var item = cells[k];
      if (!item) return;
      if (item.type === 'target') {
        targetStates[k] = {
          row: item.row,
          col: item.col,
          requiredColor: item.requiredColor || 'amber',
          requiresFocus: Boolean(item.requiresFocus),
          label: item.label || 'Crystal',
          activated: false,
          hits: [],
          warning: null
        };
      } else if (item.type === 'emitter') {
        queue.push({
          r: item.row,
          c: item.col,
          dir: ((item.dir % 8) + 8) % 8,
          color: item.color || 'amber',
          focused: Boolean(item.focused)
        });
      }
    });

    var maxSegments = 450;
    var stepCount = 0;

    while (queue.length > 0 && stepCount < maxSegments) {
      var ray = queue.shift();
      var stateKey = ray.r + ',' + ray.c + ',' + ray.dir + ',' + ray.color + ',' + (ray.focused ? 1 : 0);
      if (visited.has(stateKey)) {
        continue;
      }
      visited.add(stateKey);

      var vec = DIRS[ray.dir];
      var nr = ray.r + vec.dr;
      var nc = ray.c + vec.dc;

      // Check bench bounds
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        segments.push({
          r1: ray.r,
          c1: ray.c,
          r2: ray.r + vec.dr * 0.48,
          c2: ray.c + vec.dc * 0.48,
          color: ray.color,
          focused: ray.focused,
          dir: ray.dir,
          hitEdge: true
        });
        stepCount++;
        continue;
      }

      segments.push({
        r1: ray.r,
        c1: ray.c,
        r2: nr,
        c2: nc,
        color: ray.color,
        focused: ray.focused,
        dir: ray.dir,
        hitEdge: false
      });
      stepCount++;

      var nextKey = keyOf(nr, nc);
      var item = cells[nextKey];

      if (!item) {
        queue.push({
          r: nr,
          c: nc,
          dir: ray.dir,
          color: ray.color,
          focused: ray.focused
        });
        continue;
      }

      if (item.type === 'wall' || item.type === 'emitter') {
        events.push({ type: 'block', r: nr, c: nc, color: ray.color });
        continue;
      }

      if (item.type === 'target') {
        var tState = targetStates[nextKey];
        if (tState) {
          tState.hits.push({ color: ray.color, focused: ray.focused });
          var colorMatch = tState.requiredColor === 'any' || ray.color === tState.requiredColor;
          var focusMatch = !tState.requiresFocus || ray.focused;
          if (colorMatch && focusMatch) {
            tState.activated = true;
            tState.warning = null;
            events.push({ type: 'activate', r: nr, c: nc, color: ray.color });
          } else if (!tState.activated) {
            tState.warning = !colorMatch ? 'wrong-color' : 'needs-focus';
            events.push({ type: 'mismatch', r: nr, c: nc, color: ray.color, reason: tState.warning });
          }
        }
        continue;
      }

      if (item.type === 'mirror') {
        var mRot = ((item.rot || 0) % 4 + 4) % 4;
        if (ray.dir % 4 === mRot) {
          // Parallel grazing passes cleanly
          queue.push({
            r: nr,
            c: nc,
            dir: ray.dir,
            color: ray.color,
            focused: ray.focused
          });
        } else {
          var reflectedDir = (2 * mRot - ray.dir + 8) % 8;
          events.push({ type: 'reflect', r: nr, c: nc, color: ray.color });
          queue.push({
            r: nr,
            c: nc,
            dir: reflectedDir,
            color: ray.color,
            focused: ray.focused
          });
        }
        continue;
      }

      if (item.type === 'prism') {
        var pRot = ((item.rot || 0) % 4 + 4) % 4;
        var apex = pRot * 2;        // 0:N, 2:E, 4:S, 6:W
        var base = (apex + 4) % 8;

        if (ray.dir === apex) {
          // Hitting the frosted base face absorbs the beam
          events.push({ type: 'absorb', r: nr, c: nc, color: ray.color });
          continue;
        }

        if (ray.color === 'white') {
          events.push({ type: 'disperse', r: nr, c: nc, color: 'white' });
          if (ray.dir === base) {
            // Head-on at apex tip: symmetric 3-color dispersion
            queue.push({ r: nr, c: nc, dir: (ray.dir - 1 + 8) % 8, color: 'amber', focused: ray.focused });
            queue.push({ r: nr, c: nc, dir: ray.dir, color: 'violet', focused: ray.focused });
            queue.push({ r: nr, c: nc, dir: (ray.dir + 1) % 8, color: 'cyan', focused: ray.focused });
          } else {
            // Side entry: disperse toward prism base
            var delta = (base - ray.dir + 8) % 8;
            var step = (delta >= 1 && delta <= 3) ? 1 : -1;
            queue.push({ r: nr, c: nc, dir: ray.dir, color: 'amber', focused: ray.focused });
            queue.push({ r: nr, c: nc, dir: (ray.dir + step + 8) % 8, color: 'violet', focused: ray.focused });
            queue.push({ r: nr, c: nc, dir: (ray.dir + 2 * step + 8) % 8, color: 'cyan', focused: ray.focused });
          }
        } else {
          // Monochromatic beam refracts 45 deg toward base if side-entering, else passes straight
          var outDir = ray.dir;
          if (ray.dir !== base) {
            var cDelta = (base - ray.dir + 8) % 8;
            var cStep = (cDelta >= 1 && cDelta <= 3) ? 1 : -1;
            outDir = (ray.dir + cStep + 8) % 8;
          }
          events.push({ type: 'refract', r: nr, c: nc, color: ray.color });
          queue.push({ r: nr, c: nc, dir: outDir, color: ray.color, focused: ray.focused });
        }
        continue;
      }

      if (item.type === 'lens') {
        var axis = ((item.rot || 0) % 4 + 4) % 4; // 0:N/S, 1:NE/SW, 2:E/W, 3:SE/NW
        var end1 = axis;
        var end2 = (axis + 4) % 8;
        var d1 = cyclicDiff(ray.dir, end1);
        var d2 = cyclicDiff(ray.dir, end2);

        if (d1 <= 1) {
          events.push({ type: 'focus', r: nr, c: nc, color: ray.color });
          queue.push({ r: nr, c: nc, dir: end1, color: ray.color, focused: true });
        } else if (d2 <= 1) {
          events.push({ type: 'focus', r: nr, c: nc, color: ray.color });
          queue.push({ r: nr, c: nc, dir: end2, color: ray.color, focused: true });
        } else {
          // 90-degree edge grazing passes straight unfocused
          queue.push({ r: nr, c: nc, dir: ray.dir, color: ray.color, focused: ray.focused });
        }
        continue;
      }
    }

    var targetList = Object.keys(targetStates).map(function (k) {
      return targetStates[k];
    });
    var allActivated = targetList.length > 0 && targetList.every(function (t) {
      return t.activated;
    });

    return {
      segments: segments,
      events: events,
      targetStates: targetStates,
      allActivated: allActivated
    };
  }

  return {
    DIRS: DIRS,
    cyclicDiff: cyclicDiff,
    keyOf: keyOf,
    simulate: simulate
  };
}));
