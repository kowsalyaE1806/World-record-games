/**
 * Amber Spectroscope - Canvas Board Renderer & Visual Effects
 */
(function (root) {
  'use strict';

  var BEAM_COLORS = {
    amber: { core: '#fff3c4', mid: '#ffb300', glow: 'rgba(255, 179, 0, 0.65)' },
    white: { core: '#ffffff', mid: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.55)' },
    cyan: { core: '#e0faff', mid: '#00e5ff', glow: 'rgba(0, 229, 255, 0.65)' },
    violet: { core: '#fae8ff', mid: '#d946ef', glow: 'rgba(217, 70, 239, 0.65)' }
  };

  function BoardRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rows = 7;
    this.cols = 10;
    this.cellSize = 64;
    this.padLeft = 34;
    this.padTop = 30;
    this.hoverCell = null;
    this.hintTarget = null;
    this.selectedTool = null;
    this.time = 0;
  }

  BoardRenderer.prototype.resize = function (rows, cols) {
    this.rows = rows;
    this.cols = cols;
    var parent = this.canvas.parentElement;
    var maxW = parent ? Math.max(380, parent.clientWidth - 16) : 720;
    var maxH = Math.max(320, window.innerHeight - 250);
    var sizeByW = Math.floor((maxW - this.padLeft - 16) / cols);
    var sizeByH = Math.floor((maxH - this.padTop - 16) / rows);
    this.cellSize = Math.max(38, Math.min(72, sizeByW, sizeByH));

    var cssW = this.padLeft + cols * this.cellSize + 14;
    var cssH = this.padTop + rows * this.cellSize + 14;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cssWidth = cssW;
    this.cssHeight = cssH;
  };

  BoardRenderer.prototype.cellFromPointer = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    var x = clientX - rect.left - this.padLeft;
    var y = clientY - rect.top - this.padTop;
    if (x < 0 || y < 0) return null;
    var col = Math.floor(x / this.cellSize);
    var row = Math.floor(y / this.cellSize);
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return { row: row, col: col };
  };

  BoardRenderer.prototype.cellCenter = function (row, col) {
    return {
      x: this.padLeft + (col + 0.5) * this.cellSize,
      y: this.padTop + (row + 0.5) * this.cellSize
    };
  };

  BoardRenderer.prototype.render = function (state, timestamp) {
    this.time = (timestamp || 0) * 0.001;
    var ctx = this.ctx;
    var s = this.cellSize;
    var w = this.cssWidth || this.canvas.width;
    var h = this.cssHeight || this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Optical bench base plate
    this.drawBenchGrid(ctx, s);

    // Hover & Hint indicators beneath beams
    if (this.hoverCell) {
      this.drawHoverCell(ctx, s, state.cells);
    }
    if (this.hintTarget) {
      this.drawHintHighlight(ctx, s, this.hintTarget);
    }

    // Light Beams (drawn below component housings' top glass highlights, above grid)
    if (state.sim && state.sim.segments) {
      this.drawBeams(ctx, state.sim.segments);
    }

    // Components
    var self = this;
    Object.keys(state.cells).forEach(function (k) {
      var item = state.cells[k];
      if (!item) return;
      var tState = state.sim && state.sim.targetStates ? state.sim.targetStates[k] : null;
      self.drawComponent(ctx, item, s, tState, false);
    });

    // Interaction sparkles (dispersion, reflection, focus)
    if (state.sim && state.sim.events) {
      this.drawEvents(ctx, state.sim.events);
    }
  };

  BoardRenderer.prototype.drawBenchGrid = function (ctx, s) {
    var x0 = this.padLeft;
    var y0 = this.padTop;
    var bw = this.cols * s;
    var bh = this.rows * s;

    // Bench background
    var grad = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
    grad.addColorStop(0, '#071427');
    grad.addColorStop(1, '#050e1c');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255, 179, 0, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0, y0, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Grid lines & optical mounting holes
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (var c = 0; c < this.cols; c++) {
      var cx = x0 + (c + 0.5) * s;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.fillText(String(c + 1), cx, y0 - 14);
      if (c > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0 + c * s, y0);
        ctx.lineTo(x0 + c * s, y0 + bh);
        ctx.stroke();
      }
    }

    for (var r = 0; r < this.rows; r++) {
      var cy = y0 + (r + 0.5) * s;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.fillText('R' + (r + 1), x0 - 17, cy);
      if (r > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + r * s);
        ctx.lineTo(x0 + bw, y0 + r * s);
        ctx.stroke();
      }
    }

    // Optical table threaded pinholes
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    for (var rr = 0; rr < this.rows; rr++) {
      for (var cc = 0; cc < this.cols; cc++) {
        var center = this.cellCenter(rr, cc);
        ctx.beginPath();
        ctx.arc(center.x, center.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  BoardRenderer.prototype.drawHoverCell = function (ctx, s, cells) {
    var r = this.hoverCell.row;
    var c = this.hoverCell.col;
    var x = this.padLeft + c * s;
    var y = this.padTop + r * s;
    var key = r + ',' + c;
    var occupied = cells[key];

    ctx.save();
    if (this.selectedTool === 'remove') {
      ctx.fillStyle = occupied && occupied.movable ? 'rgba(239, 68, 68, 0.18)' : 'rgba(148, 163, 184, 0.08)';
      ctx.strokeStyle = occupied && occupied.movable ? '#f87171' : 'rgba(148, 163, 184, 0.35)';
    } else if (this.selectedTool && !occupied) {
      ctx.fillStyle = 'rgba(255, 179, 0, 0.12)';
      ctx.strokeStyle = 'rgba(255, 179, 0, 0.65)';
    } else {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    }
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    ctx.fillRect(x + 2, y + 2, s - 4, s - 4);

    if (this.selectedTool && this.selectedTool !== 'remove' && !occupied) {
      ctx.globalAlpha = 0.45;
      this.drawComponent(ctx, {
        row: r,
        col: c,
        type: this.selectedTool,
        rot: this.ghostRot || 0,
        movable: true
      }, s, null, true);
    }
    ctx.restore();
  };

  BoardRenderer.prototype.drawHintHighlight = function (ctx, s, hint) {
    var x = this.padLeft + hint.col * s;
    var y = this.padTop + hint.row * s;
    var pulse = 0.55 + 0.45 * Math.sin(this.time * 5);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 213, 79, ' + (0.45 + 0.5 * pulse) + ')';
    ctx.fillStyle = 'rgba(255, 179, 0, ' + (0.08 + 0.1 * pulse) + ')';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, s - 6, s - 6, 8);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.48;
    this.drawComponent(ctx, {
      row: hint.row,
      col: hint.col,
      type: hint.type,
      rot: hint.rot,
      movable: true
    }, s, null, true);
    ctx.restore();
  };

  BoardRenderer.prototype.drawBeams = function (ctx, segments) {
    var self = this;
    ctx.save();
    ctx.lineCap = 'round';

    // Outer glow pass
    segments.forEach(function (seg) {
      var p1 = self.cellCenter(seg.r1, seg.c1);
      var p2 = self.cellCenter(seg.r2, seg.c2);
      var palette = BEAM_COLORS[seg.color] || BEAM_COLORS.amber;

      ctx.strokeStyle = palette.glow;
      ctx.shadowColor = palette.mid;
      ctx.shadowBlur = seg.focused ? 22 : 14;
      ctx.lineWidth = seg.focused ? 10 : 6.5;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // Bright core pass
    ctx.shadowBlur = 0;
    segments.forEach(function (seg) {
      var p1 = self.cellCenter(seg.r1, seg.c1);
      var p2 = self.cellCenter(seg.r2, seg.c2);
      var palette = BEAM_COLORS[seg.color] || BEAM_COLORS.amber;

      ctx.strokeStyle = palette.core;
      ctx.lineWidth = seg.focused ? 3.8 : 2.3;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Animated photon pulse traveling along segment
      var t = (self.time * 1.65) % 1;
      var px = p1.x + (p2.x - p1.x) * t;
      var py = p1.y + (p2.y - p1.y) * t;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, seg.focused ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  };

  BoardRenderer.prototype.drawEvents = function (ctx, events) {
    var self = this;
    ctx.save();
    events.forEach(function (ev) {
      var center = self.cellCenter(ev.r, ev.c);
      if (ev.type === 'disperse') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 12 + 3 * Math.sin(self.time * 6), 0, Math.PI * 2);
        ctx.stroke();
      } else if (ev.type === 'focus') {
        var col = (BEAM_COLORS[ev.color] || BEAM_COLORS.amber).mid;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 14 + 2.5 * Math.cos(self.time * 7), 0, Math.PI * 2);
        ctx.stroke();
      } else if (ev.type === 'block') {
        ctx.fillStyle = 'rgba(255, 179, 0, 0.55)';
        ctx.beginPath();
        ctx.arc(center.x, center.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  };

  BoardRenderer.prototype.drawComponent = function (ctx, item, s, targetState, isGhost) {
    var c = this.cellCenter(item.row, item.col);
    var r = s * 0.36;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Subtle mounting base for movable vs fixed interactive items
    if (!isGhost && (item.type === 'mirror' || item.type === 'prism' || item.type === 'lens')) {
      ctx.fillStyle = item.movable ? 'rgba(255, 179, 0, 0.08)' : 'rgba(56, 189, 248, 0.07)';
      ctx.strokeStyle = item.movable ? 'rgba(255, 179, 0, 0.38)' : 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, 7);
      ctx.fill();
      ctx.stroke();

      if (!item.movable) {
        // Bolted corner pins indicate fixed-position rotatable optic
        ctx.fillStyle = '#64748b';
        var b = s * 0.32;
        [[-b, -b], [b, -b], [-b, b], [b, b]].forEach(function (pt) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    if (item.type === 'wall') {
      var hw = s * 0.42;
      var grad = ctx.createLinearGradient(-hw, -hw, hw, hw);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-hw, -hw, hw * 2, hw * 2, 6);
      ctx.fill();
      ctx.stroke();
      // Hazard diagonal stripe accent
      ctx.strokeStyle = 'rgba(255, 179, 0, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 6, hw - 6);
      ctx.lineTo(hw - 6, -hw + 6);
      ctx.stroke();
    } else if (item.type === 'emitter') {
      var angle = (item.dir - 2) * (Math.PI / 4);
      ctx.rotate(angle);
      var col = (BEAM_COLORS[item.color] || BEAM_COLORS.amber).mid;
      ctx.fillStyle = '#0f2544';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-r * 0.95, -r * 0.72, r * 1.55, r * 1.44, 6);
      ctx.fill();
      ctx.stroke();
      // Nozzle
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(r * 0.58, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r * 0.58, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'mirror') {
      // rot: 0=| (vertical), 1=/, 2=-, 3=\
      var mAngle = (item.rot || 0) * (Math.PI / 4);
      ctx.rotate(mAngle);
      // Mirror plate
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.02);
      ctx.lineTo(0, r * 1.02);
      ctx.stroke();

      ctx.strokeStyle = '#ffd54f';
      ctx.shadowColor = '#ffb300';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.96);
      ctx.lineTo(0, r * 0.96);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (item.type === 'prism') {
      // rot 0: N apex, 1: E apex, 2: S apex, 3: W apex
      var pAngle = (item.rot || 0) * (Math.PI / 2);
      ctx.rotate(pAngle);

      var pGrad = ctx.createLinearGradient(0, -r, 0, r);
      pGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      pGrad.addColorStop(0.5, 'rgba(255, 213, 79, 0.35)');
      pGrad.addColorStop(1, 'rgba(217, 70, 239, 0.5)');

      ctx.fillStyle = pGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);        // Sharp apex at top (N when rot=0)
      ctx.lineTo(r * 0.95, r * 0.82);  // Bottom-right
      ctx.lineTo(-r * 0.95, r * 0.82); // Bottom-left
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Frosted opaque base indicator
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.82);
      ctx.lineTo(r * 0.85, r * 0.82);
      ctx.stroke();

      // Apex bright dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -r * 0.95, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'lens') {
      // axis rot: 0=N/S, 1=NE/SW, 2=E/W, 3=SE/NW
      // Glass lens body sits perpendicular to optical axis
      var lAngle = (item.rot || 0) * (Math.PI / 4);
      ctx.rotate(lAngle);

      // Optical axis guide ticks (top & bottom in local frame)
      ctx.strokeStyle = 'rgba(255, 213, 79, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.1);
      ctx.lineTo(0, r * 1.1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Biconvex horizontal glass lens perpendicular to local N/S optical axis
      ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.strokeStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, 0);
      ctx.quadraticCurveTo(0, -r * 0.55, r * 1.05, 0);
      ctx.quadraticCurveTo(0, r * 0.55, -r * 1.05, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (item.type === 'target') {
      var reqColor = item.requiredColor || 'amber';
      var tPalette = BEAM_COLORS[reqColor] || BEAM_COLORS.amber;
      var active = targetState && targetState.activated;
      var pulse = active ? (1 + 0.14 * Math.sin(this.time * 6)) : 1;

      ctx.scale(pulse, pulse);

      // Focus requirement outer ring
      if (item.requiresFocus) {
        ctx.strokeStyle = active ? '#ffd54f' : 'rgba(255, 179, 0, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Crystal octagon/diamond
      ctx.fillStyle = active ? tPalette.mid : 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = tPalette.mid;
      ctx.shadowColor = tPalette.mid;
      ctx.shadowBlur = active ? 22 : 6;
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(r * 0.72, -r * 0.25);
      ctx.lineTo(r * 0.55, r * 0.85);
      ctx.lineTo(-r * 0.55, r * 0.85);
      ctx.lineTo(-r * 0.72, -r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner crystal facet
      ctx.fillStyle = active ? '#ffffff' : tPalette.glow;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(r * 0.34, 0);
      ctx.lineTo(0, r * 0.52);
      ctx.lineTo(-r * 0.34, 0);
      ctx.closePath();
      ctx.fill();

      // Warning badge if hit by wrong color or unfocused
      if (targetState && targetState.warning && !active) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(r * 0.75, -r * 0.75, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', r * 0.75, -r * 0.75);
      }
    }

    ctx.restore();
  };

  root.BoardRenderer = BoardRenderer;
}(typeof window !== 'undefined' ? window : this));
