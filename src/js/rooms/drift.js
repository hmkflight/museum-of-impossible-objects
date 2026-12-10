/* Room VII — The Still Life That Moves.
   A single still image. It is drawn once, on arrival (and again only if the window changes
   size, which the counter admits to). Each wheel steps black → cobalt → white → saffron;
   the edge of your vision reads those luminance steps as motion. Nothing here animates. */
(function () {
  'use strict';
  var M = window.MIO;

  var INK = '#121110', COBALT = '#2140b8', BONE = '#f7f3ea', SAFFRON = '#f0b400';
  var FWD = [INK, COBALT, BONE, SAFFRON];
  var BACK = [INK, SAFFRON, BONE, COBALT];
  var SPAN = [0.32, 0.18, 0.32, 0.18];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wheel(ctx, cx, cy, R, dir, rnd) {
    var rings = R > 120 ? 6 : R > 70 ? 5 : R > 40 ? 4 : 3;
    var core = R * 0.16;
    var band = (R - core) / rings;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rnd() * Math.PI * 2);
    ctx.fillStyle = '#d9d2c1';
    ctx.beginPath(); ctx.arc(0, 0, R + 2, 0, Math.PI * 2); ctx.fill();
    for (var i = 0; i < rings; i++) {
      var ro = R - i * band, ri = ro - band * 0.86;
      var mid = (ro + ri) / 2;
      var n = Math.max(6, Math.round((Math.PI * 2 * mid) / (band * 2.3)));
      var cols = ((i % 2 === 0) === (dir > 0)) ? FWD : BACK;
      var off = i * 0.5 * (Math.PI * 2 / n);
      for (var k = 0; k < n; k++) {
        var a = off + (k * Math.PI * 2) / n;
        var seg = (Math.PI * 2) / n;
        for (var j = 0; j < 4; j++) {
          var w = seg * SPAN[j];
          ctx.fillStyle = cols[j];
          ctx.beginPath();
          ctx.arc(0, 0, ro, a, a + w + 0.004);
          ctx.arc(0, 0, ri, a + w + 0.004, a, true);
          ctx.closePath();
          ctx.fill();
          a += w;
        }
      }
    }
    ctx.fillStyle = '#d9d2c1';
    ctx.beginPath(); ctx.arc(0, 0, core, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, 0, core * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  var room = {
    id: 'drift',
    init: function (sec) {
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.outFrames = sec.querySelector('[data-out="frames"]');
      this.outPainted = sec.querySelector('[data-out="painted"]');
      this.draws = 0;
      this.size = '';
      /* wait for the wall text's fonts, so the wheels can be packed around it */
      var self = this;
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function () { self.paint(); });
      else this.paint();
    },
    resize: function () {
      if (!this.draws) return;
      var r = this.canvas.getBoundingClientRect();
      var key = Math.round(r.width) + 'x' + Math.round(r.height);
      if (key !== this.size) this.paint();
    },
    keepOut: function (stageRect) {
      var boxes = [];
      ['.wall-title', '.placard', '.readout'].forEach(function (sel) {
        var el = this.sec.querySelector(sel);
        if (!el) return;
        var b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        boxes.push({ x: b.left - stageRect.left - 18, y: b.top - stageRect.top - 18, w: b.width + 36, h: b.height + 36 });
      }, this);
      boxes.push({ x: 0, y: -40, w: stageRect.width, h: 40 + 78 });   // the masthead floats over the top of every room
      return boxes;
    },
    paint: function () {
      var t0 = performance.now();
      var c = this.canvas, r = c.getBoundingClientRect();
      var W = r.width, H = r.height, d = M.dpr();
      this.size = Math.round(W) + 'x' + Math.round(H);
      c.width = Math.round(W * d); c.height = Math.round(H * d);
      var ctx = this.ctx;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.fillStyle = '#bdb5a4';
      ctx.fillRect(0, 0, W, H);

      var rnd = rng(1979), keep = this.keepOut(r), placed = [];
      var minDim = Math.min(W, H);
      var big = minDim * (W > 760 ? 0.2 : 0.26), small = Math.max(16, minDim * 0.045);
      function fits(x, y, R) {
        if (x - R < 6 || y - R < 6 || x + R > W - 6 || y + R > H - 6) return false;
        for (var i = 0; i < placed.length; i++) {
          var p = placed[i];
          if (Math.hypot(p.x - x, p.y - y) < p.r + R + Math.max(6, R * 0.08)) return false;
        }
        for (var j = 0; j < keep.length; j++) {
          var b = keep[j];
          var nx = M.clamp(x, b.x, b.x + b.w), ny = M.clamp(y, b.y, b.y + b.h);
          if (Math.hypot(nx - x, ny - y) < R) return false;
        }
        return true;
      }
      for (var R = big; R >= small; R *= 0.9) {
        var tries = R > big * 0.6 ? 220 : 420;
        for (var k = 0; k < tries; k++) {
          var x = rnd() * W, y = rnd() * H;
          if (fits(x, y, R)) placed.push({ x: x, y: y, r: R });
        }
      }
      ctx.shadowColor = 'rgba(40, 32, 20, 0.28)';
      placed.forEach(function (p, i) {
        ctx.shadowBlur = p.r * 0.12; ctx.shadowOffsetY = p.r * 0.04;
        wheel(ctx, p.x, p.y, p.r, i % 2 ? 1 : -1, rnd);
      });
      ctx.shadowColor = 'transparent';

      var ms = performance.now() - t0;
      this.draws += 1;
      this.outFrames.textContent = String(this.draws - 1);
      var now = new Date();
      var hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');
      this.outPainted.textContent = (this.draws === 1 ? 'Once, at ' : 'Again, at ') + hh + ':' + mm + ', in ' + Math.max(1, Math.round(ms)) + ' ms';
    }
  };
  M.register(room);
})();
