/* Room VIII — A Colour That Isn't There.
   Sunset: stare at a colour-negative of a sunset (same brightness, opposite hue) for 20 s,
   then the picture turns to pure grey and your tired cones paint it in.
   Stygian: stare at saturated yellow, then at black, and see a blue darker than black. */
(function () {
  'use strict';
  var M = window.MIO;
  var STARE = 20, AFTER = 14;

  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y) { return 0.5 * noise(x, y) + 0.25 * noise(x * 2.03 + 5, y * 2.03) + 0.125 * noise(x * 4.1, y * 4.1 + 3); }
  function sstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var STOPS = [[0, [0.15, 0.1, 0.38]], [0.42, [0.74, 0.27, 0.52]], [0.74, [1.0, 0.48, 0.2]], [1, [1.0, 0.8, 0.4]]];
  function sky(t) {
    for (var i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
      var a = STOPS[i - 1], b = STOPS[i];
      return mix3(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
    }
    return STOPS[STOPS.length - 1][1].slice();
  }
  function hillTop(u) { var k = sstep(0.42, 0.02, u); return 0.62 - 0.15 * Math.pow(k, 0.8) - 0.012 * Math.sin(u * 40) * sstep(0.0, 0.3, k); }

  /* Paint the sunset once, in three states: as it is, as its negative, and as grey. */
  function scene(W, H) {
    var out = ['orig', 'inv', 'gray'].map(function () {
      var c = document.createElement('canvas'); c.width = W; c.height = H; return c;
    });
    var data = out.map(function (c) { return c.getContext('2d').createImageData(W, H); });
    var asp = W / H, hz = 0.62, sx = 0.63, sy = 0.5;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var u = x / W, v = y / H, col;
      var dx = (u - sx) * asp, dy = v - sy, d = Math.sqrt(dx * dx + dy * dy);
      if (v < hz) {
        col = sky(v / hz);
        var g = Math.exp(-d * d * 20) * 0.55;
        col = [col[0] + g, col[1] + g * 0.7, col[2] + g * 0.35];
        var cl = sstep(0.52, 0.72, fbm(u * 3.2, v * 26)) * sstep(0.12, 0.24, v) * sstep(0.52, 0.4, v);
        var lit = sstep(0.0, 0.6, 1 - Math.abs(v - 0.44) * 3);
        col = mix3(col, mix3([0.3, 0.1, 0.28], [1.0, 0.56, 0.45], lit), cl * 0.85);
        var sun = sstep(0.082, 0.076, d);
        col = mix3(col, [1.0, 0.95, 0.74], sun);
      } else {
        var t = (v - hz) / (1 - hz);
        col = mix3([0.12, 0.2, 0.42], [0.03, 0.06, 0.17], Math.sqrt(t));
        col = mix3(col, [0.95, 0.5, 0.32], Math.exp(-t * 10) * 0.55);
        var wdt = 0.045 + t * 0.3;
        var colm = Math.exp(-(dx * dx) / (wdt * wdt));
        var rip = sstep(0.42, 0.78, noise(u * 34 / (1 + t * 2), v * 180 / (0.5 + t)));
        col = mix3(col, [1.0, 0.78, 0.36], colm * rip * 0.95);
      }
      var ht = hillTop(u);
      if (u < 0.44 && v > ht && v < hz + 0.03 * sstep(0.42, 0.0, u)) col = [0.07, 0.045, 0.1];
      if (u > 0.112 && u < 0.128 && v > ht - 0.13 && v < ht + 0.01) {
        col = [0.07, 0.045, 0.1];
        if (v < ht - 0.11) col = [1.0, 0.9, 0.55];
      }
      var lb = Math.exp(-(Math.pow((u - 0.12) * asp, 2) + Math.pow(v - (hillTop(0.12) - 0.12), 2)) * 900) * 0.6;
      col = [col[0] + lb, col[1] + lb * 0.9, col[2] + lb * 0.5];
      col = col.map(function (c) { return Math.min(1, Math.max(0, c)); });
      var L = 0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2];
      var inv = col.map(function (c) { return Math.min(1, Math.max(0, L - 1.3 * (c - L))); });
      var i4 = (y * W + x) * 4;
      var sets = [col, inv, [L, L, L]];
      for (var s = 0; s < 3; s++) {
        var px = data[s].data;
        px[i4] = sets[s][0] * 255; px[i4 + 1] = sets[s][1] * 255; px[i4 + 2] = sets[s][2] * 255; px[i4 + 3] = 255;
      }
    }
    out.forEach(function (c, i) { c.getContext('2d').putImageData(data[i], 0, 0); });
    return { orig: out[0], inv: out[1], gray: out[2] };
  }

  var room = {
    id: 'afterimage',
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.stage = sec.querySelector('.stage');
      this.outCount = sec.querySelector('[data-out="count"]');
      this.outState = sec.querySelector('[data-out="state"]');
      this.pics = scene(720, 450);
      this.mode = null; this.phase = 'idle'; this.clock = 0; this.dirty = true;
      sec.querySelector('[data-act="sunset"]').addEventListener('click', function () { self.start('sunset'); });
      sec.querySelector('[data-act="stygian"]').addEventListener('click', function () { self.start('stygian'); });
      this.stage.addEventListener('click', function () { if (self.phase !== 'idle') self.stop(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && self.phase !== 'idle') self.stop(); });
      this.resize();
    },
    start: function (mode) {
      this.mode = mode; this.phase = 'stare'; this.clock = 0; this.dirty = true;
      this.sec.classList.add('is-staring');
      document.documentElement.classList.add('is-staring-anywhere');
      this.sec.scrollIntoView({ behavior: M.reduce ? 'auto' : 'smooth', block: 'start' });
      this.outState.textContent = 'seconds of staring';
    },
    stop: function () {
      this.phase = 'idle'; this.dirty = true;
      this.sec.classList.remove('is-staring');
      document.documentElement.classList.remove('is-staring-anywhere');
      this.outCount.textContent = String(STARE);
      this.outState.textContent = this.mode ? 'seconds. Again?' : 'seconds of staring';
    },
    resize: function () {
      var c = this.canvas, r = c.getBoundingClientRect(), d = M.dpr();
      c.width = Math.max(2, Math.round(r.width * d)); c.height = Math.max(2, Math.round(r.height * d));
      this.W = r.width; this.H = r.height; this.d = d;
      this.dirty = true;
    },
    rect: function () {
      var W = this.W, H = this.H, wide = W / H > 1.2 && W > 760;
      var h, w, cx, cy;
      if (this.phase === 'idle' && wide) { h = H * 0.6; w = Math.min(h * 1.6, W * 0.5); h = w / 1.6; cx = W * 0.64; cy = H * 0.47; }
      else if (this.phase === 'idle') { w = W * 0.86; h = w / 1.6; cx = W / 2; cy = H * 0.52; }
      else { h = H * 0.8; w = Math.min(h * 1.6, W * 0.94); h = w / 1.6; cx = W / 2; cy = H / 2; }
      return { x: cx - w / 2, y: cy - h / 2, w: w, h: h, cx: cx, cy: cy };
    },
    frame: function (t, dt) {
      var s = this;
      if (s.phase === 'stare' || s.phase === 'after') {
        s.clock += dt; s.dirty = true;
        if (s.phase === 'stare') {
          var left = Math.max(0, Math.ceil(STARE - s.clock));
          if (String(left) !== s.outCount.textContent) s.outCount.textContent = String(left);
          if (s.clock >= STARE) { s.phase = 'after'; s.clock = 0; }
        } else if (s.clock >= AFTER) s.stop();
      }
      if (s.dirty) { s.draw(); s.dirty = false; }
    },
    draw: function () {
      var s = this, ctx = s.ctx, W = s.W, H = s.H;
      ctx.setTransform(s.d, 0, 0, s.d, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
      var r = s.rect(), dotR = Math.max(4, r.h * 0.012);
      var cap = '';
      if (s.phase === 'idle') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(r.x + 6, r.y + 10, r.w, r.h);
        ctx.drawImage(s.pics.gray, r.x, r.y, r.w, r.h);
        ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 8; ctx.strokeRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
        return;
      }
      if (s.mode === 'sunset') {
        ctx.drawImage(s.phase === 'stare' ? s.pics.inv : s.pics.gray, r.x, r.y, r.w, r.h);
      } else {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        if (s.phase === 'stare') {
          ctx.fillStyle = '#ffe600';
          ctx.beginPath(); ctx.arc(r.cx, r.cy, r.h * 0.34, 0, Math.PI * 2); ctx.fill();
        }
      }
      var light = s.mode === 'stygian' && s.phase === 'after';
      ctx.fillStyle = light ? '#3a3a3a' : '#000';
      ctx.beginPath(); ctx.arc(r.cx, r.cy, dotR, 0, Math.PI * 2); ctx.fill();
      if (s.phase === 'stare') {
        var f = Math.min(1, s.clock / STARE);
        ctx.strokeStyle = s.mode === 'stygian' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(r.cx, r.cy, dotR * 3.2, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
        cap = 'Keep your eyes on the dot.   ' + Math.max(0, Math.ceil(STARE - s.clock));
      } else {
        cap = s.mode === 'sunset'
          ? (s.clock < 1.2 ? 'Keep looking at the dot.' : 'Every pixel is grey now. The colour is yours.')
          : (s.clock < 1.2 ? 'Keep looking at the dot.' : 'That blue disc is darker than the black around it.');
      }
      ctx.font = '500 15px "Schibsted Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = s.mode === 'stygian' ? 'rgba(255,255,255,0.55)' : 'rgba(20,20,20,0.85)';
      var ty = Math.min(H - 26, r.y + r.h + 16);
      ctx.fillText(cap, W / 2, ty);
      ctx.font = '400 13px "Schibsted Grotesk", system-ui, sans-serif';
      ctx.fillStyle = s.mode === 'stygian' ? 'rgba(255,255,255,0.3)' : 'rgba(20,20,20,0.5)';
      ctx.fillText('Esc or click to stop', W / 2, Math.max(12, r.y - 30));
    }
  };
  M.register(room);
})();
