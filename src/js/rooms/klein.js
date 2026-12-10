/* Room III — The Bottle With No Inside.
   The classic "bottle" immersion of the Klein bottle (u in [0, π], v in [0, 2π]),
   whose two ends are glued by P(π, π − v) = P(0, v). Rendered as additive glass. */
(function () {
  'use strict';
  var M = window.MIO;

  function P(u, v) {
    var cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
    var c2 = cu * cu, c3 = c2 * cu, c4 = c2 * c2, c5 = c4 * cu, c6 = c4 * c2, c7 = c6 * cu;
    var x = -2 / 15 * cu * (3 * cv - 30 * su + 90 * c4 * su - 60 * c6 * su + 5 * cu * cv * su);
    var y = -1 / 15 * su * (3 * cv - 3 * c2 * cv - 48 * c4 * cv + 48 * c6 * cv - 60 * su + 5 * cu * cv * su - 5 * c3 * cv * su - 80 * c5 * cv * su + 80 * c7 * cv * su);
    var z = 2 / 15 * (3 + 5 * cu * su) * sv;
    // centre and stand it upright: long axis is y in [0, 4.2]
    return [(x - 0.15) / 2.15, (y - 2.1) / 2.15, z / 2.15];
  }
  function N(u, v) {
    var e = 1e-3, a = P(u + e, v), b = P(u - e, v), c = P(u, v + e), d = P(u, v - e);
    var du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    var n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
    var l = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  }

  var VS = [
    '#version 300 es',
    'in vec3 aPos; in vec3 aNor; in vec2 aUV;',
    'uniform mat4 uProj; uniform mat3 uRot;',
    'out vec3 vPos; out vec3 vN; out vec2 vUV; out vec3 vW;',
    'void main(){',
    '  vPos = aPos; vUV = aUV; vN = uRot * aNor;',
    '  vW = uRot * aPos;',
    '  gl_Position = uProj * vec4(vW - vec3(0.0, 0.0, 3.3), 1.0);',
    '}'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec3 vPos; in vec3 vN; in vec2 vUV; in vec3 vW;',
    'uniform float uTime, uFlyOn, uRings;',
    'uniform vec3 uFly[12];',
    'out vec4 o;',
    'void main(){',
    '  vec3 N = normalize(vN);',
    '  vec3 V = normalize(vec3(0.0, 0.0, 3.3) - vW);',
    '  float nv = dot(N, V);',
    '  vec3 Nf = nv < 0.0 ? -N : N;',
    '  float ndv = abs(nv);',
    '  float fres = pow(1.0 - ndv, 2.4);',
    '  vec3 R = reflect(-V, Nf);',
    '  float env = smoothstep(0.62, 0.97, R.y) * 0.9 + smoothstep(0.86, 0.99, R.x) * 0.55 + smoothstep(0.9, 0.995, dot(R, normalize(vec3(-0.7, 0.2, 0.7)))) * 0.5;',
    '  vec3 tint = vec3(0.30, 0.92, 0.80);',
    '  vec3 col = tint * (0.028 + 0.5 * fres) + vec3(1.0, 0.97, 0.9) * env * (0.05 + 0.55 * fres);',
    '  float ph = fract(vUV.x / 3.14159265 - uTime * 0.09);',
    '  float d = min(ph, 1.0 - ph);',
    '  col += uRings * vec3(1.0, 0.72, 0.36) * (exp(-d * d * 900.0) * 0.6 + exp(-d * d * 60.0) * 0.07) * (0.35 + 0.65 * fres + 0.4);',
    '  float g = 0.0;',
    '  for (int i = 0; i < 12; i++){',
    '    float k = 1.0 - float(i) / 12.0;',
    '    vec3 dd = vPos - uFly[i];',
    '    float q = dot(dd, dd);',
    '    g += k * k * (exp(-q * 1100.0) * 1.5 + exp(-q * 70.0) * 0.07);',
    '  }',
    '  col += uFlyOn * vec3(1.0, 0.86, 0.42) * g;',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var BG = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes; uniform vec2 uC;',
    'out vec4 o;',
    'void main(){',
    '  vec2 p = (gl_FragCoord.xy - uC) / uRes.y;',
    '  float r = length(p);',
    '  vec3 col = mix(vec3(0.05, 0.19, 0.17), vec3(0.016, 0.11, 0.10), smoothstep(0.0, 0.75, r));',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function persp(fov, aspect, n, f) {
    var t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function rotYX(yaw, pitch, roll) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    // R = Rx(pitch) * Ry(yaw) * Rz(roll), column-major mat3
    var rz = [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]];
    var ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
    var rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]];
    function mul(a, b) { var r = [[0,0,0],[0,0,0],[0,0,0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) r[i][j] += a[i][k] * b[k][j]; return r; }
    var m = mul(rx, mul(ry, rz));
    return [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];
  }
  function apply(m, p) { return [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]]; }

  var V0 = Math.PI / 2 - 1.05;
  // Continuous walk along u; every lap the glue mirrors v.
  function flyAt(s) {
    var lap = Math.floor(s / Math.PI), u = s - lap * Math.PI;
    var odd = ((lap % 2) + 2) % 2 === 1;
    return { p: P(u, odd ? Math.PI - V0 : V0), u: u, v: odd ? Math.PI - V0 : V0, odd: odd };
  }

  var room = {
    id: 'klein',
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.stage = sec.querySelector('.stage');
      this.out = sec.querySelector('[data-out="side"]');
      var gl = this.gl = M.gl(this.canvas, { antialias: true });
      this.prog = M.program(gl, VS, FS);
      this.bg = M.Shader(this.canvas, BG, { antialias: true });

      var NU = 220, NV = 72, pos = [], nor = [], uvs = [], idx = [];
      for (var i = 0; i <= NU; i++) {
        var u = Math.PI * i / NU;
        for (var j = 0; j <= NV; j++) {
          var v = 2 * Math.PI * j / NV;
          var p = P(u, v), n = N(u, v);
          pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uvs.push(u, v);
        }
      }
      for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) {
        var a = i * (NV + 1) + j, b = a + NV + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      this.count = idx.length;
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      function attr(name, data, size) {
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(self.prog.p, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      }
      attr('aPos', pos, 3); attr('aNor', nor, 3); attr('aUV', uvs, 2);
      var ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
      gl.bindVertexArray(null);

      this.yaw = 0.5; this.pitch = 0.12; this.vyaw = 0;
      this.mode = 'fly';
      this.fly = new Float32Array(36);
      this.lastSide = '';
      this.drag = M.drag(this.stage, {
        start: function () { M.used(sec); },
        move: function (dx, dy) { self.yaw += dx * 0.007; self.pitch = M.clamp(self.pitch + dy * 0.006, -1.2, 1.2); self.vyaw = dx * 0.4; },
        key: function (x, y) { self.yaw += x * 0.15; self.pitch = M.clamp(self.pitch + y * 0.12, -1.2, 1.2); M.used(sec); }
      });
      M.chips(sec.querySelector('[data-group="mode"]'), function (k) { self.mode = k; });
      this.resize();
    },
    resize: function () { M.fit(this.canvas, 1); },
    frame: function (t, dt) {
      var s = this, gl = s.gl, cv = s.canvas;
      if (!s.drag.active) { s.yaw += (M.reduce ? 0.03 : 0.16) * dt + s.vyaw * 0.02 * dt; s.vyaw *= Math.exp(-2.2 * dt); }
      var W = cv.width, H = cv.height, aspect = W / H, wide = aspect > 1.25;
      var cxPix = wide ? W * 0.6 : W * 0.5, cyPix = H * 0.5;

      gl.disable(gl.BLEND);
      s.bg.draw(function (g, u) { g.uniform2f(u.uC, cxPix, cyPix); });

      var rot = rotYX(s.yaw, s.pitch, 0);
      var proj = persp(0.78, aspect, 0.1, 20);
      // shift the projection centre to the right on wide screens
      proj[8] = -(cxPix / W * 2 - 1);
      if (!wide) { var k = Math.min(1, aspect * 1.25); proj[0] *= k; proj[5] *= k; }

      var speed = M.reduce ? 0.12 : 0.36;
      var sNow = t * speed;
      for (var i = 0; i < 12; i++) { var f = flyAt(sNow - i * 0.022); s.fly[i * 3] = f.p[0]; s.fly[i * 3 + 1] = f.p[1]; s.fly[i * 3 + 2] = f.p[2]; }

      gl.useProgram(s.prog.p);
      var u = s.prog.u;
      gl.uniformMatrix4fv(u.uProj, false, proj);
      gl.uniformMatrix3fv(u.uRot, false, rot);
      gl.uniform1f(u.uTime, M.reduce ? t * 0.3 : t);
      gl.uniform1f(u.uFlyOn, s.mode === 'rings' ? 0 : 1);
      gl.uniform1f(u.uRings, s.mode === 'fly' ? 0 : 1);
      gl.uniform3fv(u.uFly, s.fly);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(s.vao);
      gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, 0);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);

      // Which side of the glass is the firefly on? Carry the normal along the walk:
      // every lap the glue flips it, so the same place is reached from the other side.
      var cur = flyAt(sNow), n = N(cur.u, cur.v);
      if (cur.odd) n = [-n[0], -n[1], -n[2]];
      var out = n[0] * (cur.p[0]) + n[1] * (cur.p[1] + 0.05) + n[2] * cur.p[2];
      var side = out > 0 ? 'outside' : 'inside';
      if (side !== s.lastSide) { s.lastSide = side; s.out.textContent = side; }
    }
  };
  M.register(room);
})();
