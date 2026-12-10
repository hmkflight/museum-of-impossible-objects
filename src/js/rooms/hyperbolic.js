/* Room V — Infinity in a Saucer.
   A blue-and-white porcelain dish painted with a hyperbolic {p,q} tiling. Every tile is the
   same size; the dish only looks finite because the edge is infinitely far away.
   The view is a Möbius map. After every move it is re-centred by a symmetry of the tiling,
   so you can walk forever without losing float precision. */
(function () {
  'use strict';
  var M = window.MIO;

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes, uC;',
    'uniform vec4 uMa, uMb;',
    'uniform float uFlip, uP, uQ, uR, uFade;',
    'out vec4 o;',
    'const float PI = 3.14159265;',
    'const vec3 PORC = vec3(0.958, 0.952, 0.928);',
    'const vec3 COB = vec3(0.07, 0.15, 0.46);',
    'const vec3 WASH = vec3(0.45, 0.56, 0.80);',
    'const vec3 WALL = vec3(0.059, 0.067, 0.09);',
    'const vec3 GOLD = vec3(0.86, 0.68, 0.34);',
    'vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }',
    'vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / dot(b, b); }',
    'float fill(float d, float aa){ return 1.0 - smoothstep(-aa, aa, d); }',

    'vec3 floorAt(vec2 z, float rz, out float pxn){',
    '  vec2 u = uFlip > 0.5 ? vec2(z.x, -z.y) : z;',
    '  vec2 w = cdiv(cmul(uMa.xy, u) + uMa.zw, cmul(uMb.xy, u) + uMb.zw);',
    '  float a0 = PI / uP;',
    '  float sp = sin(a0), cq = cos(PI / uQ);',
    '  float dd = 1.0 / sqrt(1.0 - sp * sp / (cq * cq));',
    '  float rr = dd * sp / cq;',
    '  vec2 cc = vec2(dd, 0.0);',
    '  float par = uFlip;',
    '  for (int i = 0; i < 64; i++){',
    '    float a = atan(w.y, w.x);',
    '    a -= floor(a / (2.0 * a0)) * 2.0 * a0;',
    '    if (a > a0){ a = 2.0 * a0 - a; par += 1.0; }',
    '    w = length(w) * vec2(cos(a), sin(a));',
    '    vec2 dv = w - cc; float l2 = dot(dv, dv);',
    '    if (l2 >= rr * rr) break;',
    '    w = cc + dv * (rr * rr / l2); par += 1.0;',
    '  }',
    '  float hin = 2.0 * atanh(dd - rr);',
    '  float lw = min(length(w), 0.9999);',
    '  float rho = 2.0 * atanh(lw) / hin;',
    '  float th = atan(w.y, w.x) / a0;',
    '  float metric = 2.0 / (1.0 - lw * lw) / hin;',
    '  float edge = (length(w - cc) - rr) * metric;',
    '  pxn = 2.0 / (uR * max(1.0 - rz * rz, 1e-5)) / hin;',
    '  float aa = pxn * 0.9;',
    '  bool odd = mod(par, 2.0) > 0.5;',
    '  vec3 ink = odd ? WASH : COB;',
    '  vec3 col = PORC;',
    /* petals point at the edge midpoints; each one creased down its middle by the mirror */
    '  float petal = rho - 0.76 * pow(max(cos(th * PI * 0.5), 0.0), 0.75);',
    '  float pm = fill(petal, aa) * smoothstep(0.2 - aa, 0.2 + aa, rho);',
    '  col = mix(col, ink, pm);',
    '  float vein = abs(rho - 0.47) - 0.018;',
    '  col = mix(col, PORC, fill(vein, aa) * pm * step(th, 0.55) * 0.85);',
    /* a seed between the petals, pointing at the corners */
    '  vec2 vp = tanh(0.8 * hin * 0.5) * vec2(cos(a0), sin(a0));',
    '  float seed = length(w - vp) * metric - 0.075;',
    '  col = mix(col, COB, fill(seed, aa));',
    /* centre: ring and dot */
    '  col = mix(col, COB, fill(abs(rho - 0.13) - 0.032, aa));',
    '  col = mix(col, ink, fill(rho - 0.045, aa));',
    /* border band with a white line through it */
    '  col = mix(col, COB, fill(edge - 0.1, aa));',
    '  col = mix(col, PORC, fill(abs(edge - 0.05) - 0.012, aa) * 0.9);',
    /* far away, tiles are smaller than a pixel: blend to their average */
    '  vec3 avg = mix(PORC, mix(COB, WASH, 0.5), 0.36);',
    '  return mix(col, avg, smoothstep(0.18, 0.7, pxn));',
    '}',

    'void main(){',
    '  vec2 px = gl_FragCoord.xy;',
    '  vec2 z = (px - uC) / uR;',
    '  float rz = length(z);',
    '  float pxe = 1.0 / uR;',
    /* the wall, and the shadow the saucer throws on it */
    '  float shd = smoothstep(1.32, 0.96, length((z - vec2(0.03, -0.05)) * vec2(1.0, 0.98)));',
    '  vec3 col = WALL * (1.0 - 0.6 * shd) + vec3(0.02, 0.025, 0.04) * (1.0 - length(px / uRes - 0.5));',
    /* the lip of the saucer */
    '  if (rz < 1.08){',
    '    float t = clamp((rz - 1.0) / 0.075, 0.0, 1.0);',
    '    float ang = atan(z.y, z.x);',
    '    float light = 0.55 + 0.45 * cos(ang - 2.2) * (0.5 - t);',
    '    vec3 lip = PORC * (0.78 + 0.22 * sin(t * PI)) * (0.85 + 0.25 * light);',
    '    lip = mix(lip, GOLD * (0.7 + 0.5 * light), smoothstep(0.52, 0.56, t) * (1.0 - smoothstep(0.76, 0.8, t)));',
    '    col = mix(lip, col, smoothstep(1.075 - pxe, 1.075 + pxe, rz));',
    '  }',
    '  if (rz < 1.0){',
    '    float pxn;',
    '    vec3 f = floorAt(z, rz, pxn);',
    '    f = mix(mix(PORC, COB, 0.18), f, uFade);',
    /* glaze: the dish curves up at the rim, a window glints in it */
    '    f *= 0.86 + 0.14 * sqrt(1.0 - rz * rz);',
    '    vec2 g = z - vec2(-0.46, 0.5);',
    '    float glint = smoothstep(0.1, 0.0, max(abs(g.x * 1.25 + g.y * 0.35) - 0.13, abs(g.y - g.x * 0.3) - 0.07));',
    '    f += vec3(0.95, 0.97, 1.0) * (glint * 0.16 + 0.06 * exp(-dot(g, g) * 5.0));',
    '    float lineIn = abs(rz - 0.995) - 0.004;',
    '    f = mix(f, COB, fill(lineIn, pxe) * 0.8);',
    '    col = mix(f, col, smoothstep(1.0 - pxe, 1.0 + pxe, rz));',
    '  }',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  /* ---- complex 2x2 matrices: [ar, ai, br, bi, cr, ci, dr, di] ---- */
  function cm(xr, xi, yr, yi) { return [xr * yr - xi * yi, xr * yi + xi * yr]; }
  function mul(X, Y) {
    var r = new Array(8);
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      var p = cm(X[i * 4], X[i * 4 + 1], Y[j * 2], Y[j * 2 + 1]);
      var q = cm(X[i * 4 + 2], X[i * 4 + 3], Y[4 + j * 2], Y[4 + j * 2 + 1]);
      r[i * 4 + j * 2] = p[0] + q[0]; r[i * 4 + j * 2 + 1] = p[1] + q[1];
    }
    return r;
  }
  function conj(X) { return [X[0], -X[1], X[2], -X[3], X[4], -X[5], X[6], -X[7]]; }
  function norm(X) {
    var a = cm(X[0], X[1], X[6], X[7]), b = cm(X[2], X[3], X[4], X[5]);
    var s = 1 / Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]));
    return X.map(function (v) { return v * s; });
  }
  function apply(X, z) {
    var n = cm(X[0], X[1], z[0], z[1]); n[0] += X[2]; n[1] += X[3];
    var d = cm(X[4], X[5], z[0], z[1]); d[0] += X[6]; d[1] += X[7];
    var dd = d[0] * d[0] + d[1] * d[1];
    return [(n[0] * d[0] + n[1] * d[1]) / dd, (n[1] * d[0] - n[0] * d[1]) / dd];
  }
  function T(v) {
    var s = 1 / Math.sqrt(Math.max(1e-9, 1 - v[0] * v[0] - v[1] * v[1]));
    return [s, 0, s * v[0], s * v[1], s * v[0], -s * v[1], s, 0];
  }
  function Rot(a) { var c = Math.cos(a / 2), s = Math.sin(a / 2); return [c, s, 0, 0, 0, 0, c, -s]; }
  var I = [1, 0, 0, 0, 0, 0, 1, 0];

  function geom(p, q) {
    var a0 = Math.PI / p, sp = Math.sin(a0), cq = Math.cos(Math.PI / q);
    var d = 1 / Math.sqrt(1 - sp * sp / (cq * cq));
    var r = d * sp / cq;
    var hin = 2 * Math.atanh(d - r);
    return { a0: a0, d: d, r: r, hin: hin };
  }

  var room = {
    id: 'hyperbolic', heavy: true, scale: 1,
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.stage = sec.querySelector('.stage');
      this.outDist = sec.querySelector('[data-out="dist"]');
      this.outSym = sec.querySelector('[data-out="sym"]');
      this.sh = M.Shader(this.canvas, FS);
      if (M.coarse) this.scale = 0.75;
      this.p = 7; this.q = 3; this.g = geom(7, 3);
      this.want = null; this.fade = 1;
      this.reset();
      this.vel = [0, 0]; this.idle = 0; this.lastMove = 0;
      M.chips(sec.querySelector('[data-group="tiling"]'), function (k) { self.want = k.split(',').map(Number); });
      this.drag = M.drag(this.stage, {
        start: function () { M.used(sec); self.vel = [0, 0]; self.idle = 0; self.lastMove = performance.now(); },
        move: function (dx, dy, e) {
          var r = self.canvas.getBoundingClientRect(), L = self.layout;
          var nx = e.clientX - r.left, ny = e.clientY - r.top;
          var z1 = [(nx - L.cx) / L.R, -(ny - L.cy) / L.R];
          var z0 = [z1[0] - dx / L.R, z1[1] + dy / L.R];
          if (Math.hypot(z1[0], z1[1]) > 0.92 || Math.hypot(z0[0], z0[1]) > 0.92) { z1 = [z1[0] - z0[0], z1[1] - z0[1]]; z0 = [0, 0]; }
          self.move(mul(T(z0), T([-z1[0], -z1[1]])));
          var now = performance.now(), dts = Math.max(0.008, (now - self.lastMove) / 1000);
          self.lastMove = now;
          var vx = (z1[0] - z0[0]) / dts, vy = (z1[1] - z0[1]) / dts;
          self.vel = [M.lerp(self.vel[0], vx, 0.5), M.lerp(self.vel[1], vy, 0.5)];
          self.idle = 0;
        },
        end: function () { if (performance.now() - self.lastMove > 90) self.vel = [0, 0]; },
        key: function (x, y) { self.move(T([-x * 0.06, y * 0.06])); self.idle = 0; M.used(sec); }
      });
      this.resize();
    },
    reset: function () { this.Mx = I.slice(); this.Mt = I.slice(); this.flip = false; },
    move: function (A) {
      this.Mt = norm(mul(this.Mt, A));
      this.Mx = norm(mul(this.Mx, this.flip ? conj(A) : A));
    },
    /* Pull the point under the centre of the dish back into the fundamental triangle
       by applying symmetries of the tiling on the left. The picture does not change. */
    recenter: function () {
      var g = this.g, X = this.Mx, flip = this.flip;
      var w = apply(X, [0, 0]);
      for (var i = 0; i < 80; i++) {
        var ang = Math.atan2(w[1], w[0]);
        var k = Math.floor(ang / (2 * g.a0));
        if (k !== 0) { var Rr = Rot(-k * 2 * g.a0); X = mul(Rr, X); w = apply(Rr, w); ang -= k * 2 * g.a0; }
        if (ang > g.a0) {
          var Rl = [Math.cos(g.a0), Math.sin(g.a0), 0, 0, 0, 0, Math.cos(g.a0), -Math.sin(g.a0)];
          X = mul(Rl, conj(X)); flip = !flip;
          var e2 = [Math.cos(2 * g.a0), Math.sin(2 * g.a0)];
          w = cm(e2[0], e2[1], w[0], -w[1]);
        }
        var dx = w[0] - g.d, dy = w[1], l2 = dx * dx + dy * dy;
        if (l2 >= g.r * g.r) break;
        var Ri = [g.d / g.r, 0, -1 / g.r, 0, 1 / g.r, 0, -g.d / g.r, 0];
        X = mul(Ri, conj(X)); flip = !flip;
        w = [g.d + dx * g.r * g.r / l2, dy * g.r * g.r / l2];
      }
      this.Mx = norm(X); this.flip = flip;
    },
    resize: function () {
      M.fit(this.canvas, this.scale);
      var r = this.canvas.getBoundingClientRect(), W = r.width, H = r.height;
      var wide = W / H > 1.2 && W > 760;
      this.k = this.canvas.width / Math.max(1, W);
      this.layout = wide
        ? { cx: W * 0.6, cy: H * 0.5, R: Math.min(H * 0.4, W * 0.27) }
        : { cx: W * 0.5, cy: H * 0.57, R: Math.min(W * 0.46, H * 0.34) };
    },
    frame: function (t, dt) {
      var s = this;
      if (s.want) {
        s.fade = Math.max(0, s.fade - dt * 4);
        if (s.fade === 0) {
          s.p = s.want[0]; s.q = s.want[1]; s.g = geom(s.p, s.q); s.want = null; s.reset();
          s.outSym.textContent = '{' + s.p + ', ' + s.q + '}';
        }
      } else if (s.fade < 1) s.fade = Math.min(1, s.fade + dt * 2.5);

      if (!s.drag.active) {
        s.idle += dt;
        var vm = Math.hypot(s.vel[0], s.vel[1]);
        if (vm > 1e-4) {
          var st = [s.vel[0] * dt, s.vel[1] * dt];
          var sl = Math.hypot(st[0], st[1]);
          if (sl > 0.2) { st[0] *= 0.2 / sl; st[1] *= 0.2 / sl; }
          s.move(T([-st[0], -st[1]]));
          s.vel[0] *= Math.exp(-2.2 * dt); s.vel[1] *= Math.exp(-2.2 * dt);
        }
        if (!M.reduce) {
          var amt = M.smooth(2.5, 6, s.idle);
          var hd = 0.13 * t;
          s.move(T([-Math.cos(hd) * 0.045 * dt * amt, -Math.sin(hd) * 0.045 * dt * amt]));
          s.move(Rot(0.03 * dt * amt));
        }
      }
      s.recenter();

      var L = s.layout, k = s.k;
      var X = s.Mx;
      s.sh.draw(function (gl, u) {
        gl.uniform4f(u.uMa, X[0], X[1], X[2], X[3]);
        gl.uniform4f(u.uMb, X[4], X[5], X[6], X[7]);
        gl.uniform1f(u.uFlip, s.flip ? 1 : 0);
        gl.uniform1f(u.uP, s.p); gl.uniform1f(u.uQ, s.q);
        gl.uniform2f(u.uC, L.cx * k, s.canvas.height - L.cy * k);
        gl.uniform1f(u.uR, L.R * k);
        gl.uniform1f(u.uFade, s.fade);
      });

      var Mt = s.Mt;
      var dist = 2 * Math.log(Math.hypot(Mt[0], Mt[1]) + Math.hypot(Mt[2], Mt[3]));
      var tiles = (dist / (2 * s.g.hin)).toFixed(2);
      if (tiles !== s.lastTiles) { s.lastTiles = tiles; s.outDist.textContent = tiles; }
    }
  };
  M.register(room);
})();
