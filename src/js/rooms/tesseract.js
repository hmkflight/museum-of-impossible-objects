/* Room II — A Cube Turning a Corner You Don't Have.
   Regular 4D polytopes, rotated in 4D, projected 4D→3D→2D. Colour is the w coordinate. */
(function () {
  'use strict';
  var M = window.MIO;
  var PHI = (1 + Math.sqrt(5)) / 2;

  var EVEN = [[0,1,2,3],[0,2,3,1],[0,3,1,2],[1,0,3,2],[1,2,0,3],[1,3,2,0],[2,0,1,3],[2,1,3,0],[2,3,0,1],[3,0,2,1],[3,1,0,2],[3,2,1,0]];

  function signs(n) { var out = []; for (var m = 0; m < (1 << n); m++) { var s = []; for (var i = 0; i < n; i++) s.push(m & (1 << i) ? -1 : 1); out.push(s); } return out; }
  function perms(arr) {
    if (arr.length <= 1) return [arr.slice()];
    var out = [];
    arr.forEach(function (v, i) { var rest = arr.slice(0, i).concat(arr.slice(i + 1)); perms(rest).forEach(function (p) { out.push([v].concat(p)); }); });
    return out;
  }
  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (v) { var k = v.map(function (x) { return x.toFixed(4); }).join(','); if (!seen[k]) { seen[k] = 1; out.push(v); } });
    return out;
  }

  function build(kind) {
    var V = [];
    if (kind === '8') signs(4).forEach(function (s) { V.push(s); });
    if (kind === '16') for (var i = 0; i < 4; i++) [1, -1].forEach(function (sg) { var v = [0, 0, 0, 0]; v[i] = sg; V.push(v); });
    if (kind === '24') perms([1, 1, 0, 0]).forEach(function (p) { signs(4).forEach(function (s) { V.push(p.map(function (x, j) { return x * s[j]; })); }); });
    if (kind === '600') {
      for (var a = 0; a < 4; a++) [1, -1].forEach(function (sg) { var v = [0, 0, 0, 0]; v[a] = sg; V.push(v); });
      signs(4).forEach(function (s) { V.push(s.map(function (x) { return x * 0.5; })); });
      var base = [PHI / 2, 0.5, 1 / (2 * PHI), 0];
      signs(3).forEach(function (s) {
        var b = [base[0] * s[0], base[1] * s[1], base[2] * s[2], 0];
        EVEN.forEach(function (p) { V.push([b[p[0]], b[p[1]], b[p[2]], b[p[3]]]); });
      });
    }
    V = uniq(V);
    var r = Math.hypot.apply(null, V[0]);
    V = V.map(function (v) { return v.map(function (x) { return x / r; }); });
    var dmin = Infinity, i2, j2;
    for (i2 = 0; i2 < V.length; i2++) for (j2 = i2 + 1; j2 < V.length; j2++) dmin = Math.min(dmin, dist(V[i2], V[j2]));
    var E = [];
    for (i2 = 0; i2 < V.length; i2++) for (j2 = i2 + 1; j2 < V.length; j2++) if (dist(V[i2], V[j2]) < dmin * 1.001) E.push([i2, j2]);
    return { V: V, E: E };
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]); }

  var INFO = {
    '8': ['Hypercube, Passing Through', '16 corners, 32 edges, 8 cubes', 'Named the tesseract by Charles Howard Hinton, 1888'],
    '16': ['Sixteen-Cell, Turning Inside Out', '8 corners, 24 edges, 16 tetrahedra', 'Ludwig Schläfli, 1852'],
    '24': ['Twenty-Four-Cell, Which Has No 3D Cousin', '24 corners, 96 edges, 24 octahedra', 'Ludwig Schläfli, 1852'],
    '600': ['Six-Hundred-Cell, Mostly Triangles', '120 corners, 720 edges, 600 tetrahedra', 'Ludwig Schläfli, 1852']
  };

  // Colour ramp across w: deep cyan → violet → hot magenta → peach
  var RAMP = [[64, 220, 255], [120, 140, 255], [214, 92, 255], [255, 84, 170], [255, 190, 140]];
  function ramp(t) {
    t = M.clamp(t, 0, 1) * (RAMP.length - 1);
    var i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i, a = RAMP[i], b = RAMP[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  var BUCKETS = 12;
  var COLORS = [];
  for (var bi = 0; bi < BUCKETS; bi++) { var c = ramp(bi / (BUCKETS - 1)); COLORS.push('rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'); }

  var room = {
    id: 'tesseract',
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.stage = sec.querySelector('.stage');
      this.outAngle = sec.querySelector('[data-out="angle"]');
      this.outName = sec.querySelector('[data-out="name"]');
      this.outMedium = sec.querySelector('[data-out="medium"]');
      this.outMaker = sec.querySelector('[data-out="maker"]');
      this.cache = {};
      this.kind = '8'; this.next = null; this.fade = 1;
      this.shape = this.get('8');
      this.a = { xw: 0.6, yw: 0.2, zw: 0, xy: 0.3, xz: 0.5, yz: 0.15 };
      this.v = { xw: 0, yw: 0 };
      this.lastDeg = -1;
      this.drag = M.drag(this.stage, {
        start: function () { M.used(sec); },
        move: function (dx, dy) { self.a.xw += dx * 0.008; self.a.yw += dy * 0.008; self.v.xw = dx * 0.5; self.v.yw = dy * 0.5; },
        key: function (x, y) { self.a.xw += x * 0.15; self.a.yw += y * 0.15; M.used(sec); }
      });
      M.chips(sec.querySelector('[data-group="shape"]'), function (k) { if (k !== self.kind) self.next = k; });
      this.resize();
    },
    get: function (k) { return this.cache[k] || (this.cache[k] = build(k)); },
    resize: function () { M.fit(this.canvas, 1); },
    frame: function (t, dt) {
      var s = this, a = s.a, ctx = s.ctx, cv = s.canvas, W = cv.width, H = cv.height;
      var sp = M.reduce ? 0.15 : 1;
      if (!s.drag.active) {
        a.xw += (0.23 * sp + s.v.xw * 0.02) * dt * 1.0;
        a.yw += s.v.yw * 0.02 * dt;
        s.v.xw *= Math.exp(-2 * dt); s.v.yw *= Math.exp(-2 * dt);
      }
      a.zw += 0.11 * sp * dt;
      a.xz += 0.07 * sp * dt;
      a.yz += 0.031 * sp * dt;

      if (s.next) {
        s.fade -= dt * 3;
        if (s.fade <= 0) {
          s.kind = s.next; s.next = null; s.fade = 0; s.shape = s.get(s.kind);
          s.outName.textContent = INFO[s.kind][0];
          s.outMedium.textContent = INFO[s.kind][1];
          if (s.outMaker) s.outMaker.textContent = INFO[s.kind][2];
        }
      } else if (s.fade < 1) s.fade = Math.min(1, s.fade + dt * 2.5);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);

      var wide = W / H > 1.25;
      var cx = wide ? W * 0.6 : W * 0.5, cy = wide ? H * 0.52 : H * 0.48;
      var R = Math.min(wide ? W * 0.28 : W * 0.44, H * 0.4) * 1.8;

      var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.1);
      halo.addColorStop(0, 'rgba(110, 90, 255, 0.16)');
      halo.addColorStop(0.5, 'rgba(60, 40, 160, 0.06)');
      halo.addColorStop(1, 'rgba(7, 10, 31, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      var V = s.shape.V, E = s.shape.E, n = V.length;
      var P = new Float32Array(n * 4);
      var c1 = Math.cos(a.xw), s1 = Math.sin(a.xw), c2 = Math.cos(a.yw), s2 = Math.sin(a.yw), c3 = Math.cos(a.zw), s3 = Math.sin(a.zw);
      var c4 = Math.cos(a.xy), s4 = Math.sin(a.xy), c5 = Math.cos(a.xz), s5 = Math.sin(a.xz), c6 = Math.cos(a.yz), s6 = Math.sin(a.yz);
      for (var i = 0; i < n; i++) {
        var x = V[i][0], y = V[i][1], z = V[i][2], w = V[i][3], q;
        q = x * c1 - w * s1; w = x * s1 + w * c1; x = q;
        q = y * c2 - w * s2; w = y * s2 + w * c2; y = q;
        q = z * c3 - w * s3; w = z * s3 + w * c3; z = q;
        q = x * c4 - y * s4; y = x * s4 + y * c4; x = q;
        q = x * c5 - z * s5; z = x * s5 + z * c5; x = q;
        q = y * c6 - z * s6; z = y * s6 + z * c6; y = q;
        var f4 = 1.55 / (2.35 - w);
        var X = x * f4, Y = y * f4, Z = z * f4;
        var f3 = 3.4 / (4.4 - Z);
        P[i * 4] = cx + X * f3 * R;
        P[i * 4 + 1] = cy - Y * f3 * R;
        P[i * 4 + 2] = w;
        P[i * 4 + 3] = f3 * f4;
      }

      var dpr = M.dpr();
      var thin = s.kind === '600' ? 0.6 : s.kind === '24' ? 0.85 : 1;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      var buckets = [];
      for (var b = 0; b < BUCKETS; b++) buckets.push([]);
      for (var e = 0; e < E.length; e++) {
        var i0 = E[e][0], i1 = E[e][1];
        var wm = (P[i0 * 4 + 2] + P[i1 * 4 + 2]) * 0.5;
        buckets[Math.round(M.clamp((wm + 1) / 2, 0, 1) * (BUCKETS - 1))].push(e);
      }
      var passes = [[10 * thin, 0.06], [4 * thin, 0.15], [1.5 * thin, 0.95]];
      for (var pi = 0; pi < passes.length; pi++) {
        ctx.lineWidth = passes[pi][0] * dpr;
        ctx.globalAlpha = passes[pi][1] * s.fade;
        for (b = 0; b < BUCKETS; b++) {
          var list = buckets[b];
          if (!list.length) continue;
          ctx.strokeStyle = COLORS[b];
          ctx.beginPath();
          for (var k = 0; k < list.length; k++) {
            var ed = E[list[k]];
            ctx.moveTo(P[ed[0] * 4], P[ed[0] * 4 + 1]);
            ctx.lineTo(P[ed[1] * 4], P[ed[1] * 4 + 1]);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = s.fade;
      var dot = (s.kind === '600' ? 1.4 : 3) * dpr;
      for (i = 0; i < n; i++) {
        var col = COLORS[Math.round(M.clamp((P[i * 4 + 2] + 1) / 2, 0, 1) * (BUCKETS - 1))];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(P[i * 4], P[i * 4 + 1], dot * Math.min(1.6, P[i * 4 + 3]), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      var deg = Math.round(((a.xw * 180 / Math.PI) % 360 + 360) % 360);
      if (deg !== s.lastDeg) { s.lastDeg = deg; s.outAngle.textContent = deg + '°'; }
    }
  };
  M.register(room);
})();
