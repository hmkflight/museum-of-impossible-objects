/* Room I — The Tribar.
   Three real beams along x, then y, then z. Their ends are 1.732 m apart, but the gap
   points exactly along (1,1,1), so an orthographic eye on that line sees a closed
   triangle. The lamp sits on the same line, so the shadow is closed too. */
(function () {
  'use strict';
  var M = window.MIO;

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform vec3 uDir, uRight, uUp;',
    'uniform vec2 uCenter;',
    'uniform float uZoom;',
    'uniform int uAA;',
    'out vec4 o;',
    'const vec3 PIVOT = vec3(0.8333333, 0.5, 0.1666667);',
    'const vec3 LDIR = vec3(0.57735027);',
    'const vec3 WALLP = vec3(0.8333333, 0.5, 0.1666667) - vec3(0.57735027) * 1.75;',
    'const float HW = 0.13;',
    'const vec3 WALLC = vec3(0.839, 0.263, 0.176);',
    'float box(vec3 p, vec3 b){ vec3 q = abs(p) - b + 0.012; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.012; }',
    'float tri(vec3 p){',
    '  float a = box(p - vec3(0.5, 0.0, 0.0), vec3(0.5 + HW, HW, HW));',
    '  float b = box(p - vec3(1.0, 0.5, 0.0), vec3(HW, 0.5 + HW, HW));',
    '  float c = box(p - vec3(1.0, 1.0, 0.5), vec3(HW, HW, 0.5 + HW));',
    '  return min(a, min(b, c));',
    '}',
    'float wall(vec3 p){ return dot(p - WALLP, LDIR); }',
    'vec3 nrm(vec3 p){ const vec2 e = vec2(1.0, -1.0) * 0.0012;',
    '  return normalize(e.xyy * tri(p + e.xyy) + e.yyx * tri(p + e.yyx) + e.yxy * tri(p + e.yxy) + e.xxx * tri(p + e.xxx)); }',
    'float ao(vec3 p, vec3 n){ float s = 0.0, w = 1.0; for (int i = 1; i <= 5; i++){ float h = 0.035 * float(i); s += w * (h - tri(p + n * h)); w *= 0.72; } return clamp(1.0 - 2.4 * s, 0.0, 1.0); }',
    'float shadow(vec3 ro, vec3 rd){ float r = 1.0, t = 0.04; for (int i = 0; i < 80; i++){ float h = tri(ro + rd * t); r = min(r, 30.0 * h / t); t += clamp(h, 0.008, 0.14); if (r < 0.002 || t > 5.0) break; } return clamp(r, 0.0, 1.0); }',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }',
    'vec3 render(vec2 uv){',
    '  vec3 ro = PIVOT - uDir * 6.0 + (uv.x * uRight + uv.y * uUp) * uZoom;',
    '  float t = 0.0; float hit = -1.0;',
    '  for (int i = 0; i < 120; i++){',
    '    vec3 p = ro + uDir * t;',
    '    float dt = tri(p), dw = wall(p);',
    '    float d = min(dt, dw);',
    '    if (d < 0.0005){ hit = dt < dw ? 1.0 : 0.0; break; }',
    '    t += d;',
    '    if (t > 16.0) break;',
    '  }',
    '  vec3 p = ro + uDir * t;',
    '  vec3 A = normalize(vec3(1.0, -1.0, 0.0));',
    '  vec3 B = cross(LDIR, A);',
    '  if (hit > 0.5){',
    '    vec3 n = nrm(p);',
    '    vec3 key = normalize(vec3(0.32, 0.92, 0.52));',
    '    float dif = max(dot(n, key), 0.0);',
    '    float lamp = max(dot(n, LDIR), 0.0);',
    '    float occ = ao(p, n);',
    '    vec3 plaster = vec3(0.955, 0.94, 0.905) * (0.97 + 0.03 * noise(vec2(dot(p, A), dot(p, B)) * 90.0));',
    '    vec3 col = plaster * (0.16 + 0.6 * dif + 0.3 * lamp) * mix(0.5, 1.0, occ);',
    '    col += WALLC * 0.34 * max(dot(n, -LDIR), 0.0) * occ;',
    '    col += vec3(0.08, 0.06, 0.05) * pow(1.0 - max(dot(n, -uDir), 0.0), 3.0);',
    '    return col;',
    '  }',
    '  float sh = shadow(p + LDIR * 0.003, LDIR);',
    '  vec2 wp = vec2(dot(p, A), dot(p, B));',
    '  float grain = noise(wp * 7.0) * 0.6 + noise(wp * 31.0) * 0.4;',
    '  vec3 col = mix(WALLC * vec3(0.42, 0.36, 0.38), WALLC, sh);',
    '  col *= 0.95 + 0.07 * grain;',
    '  float d = length(p - WALLP);',
    '  col *= 1.06 - 0.09 * d;',
    '  return col;',
    '}',
    'void main(){',
    '  vec3 acc = vec3(0.0);',
    '  for (int j = 0; j < 3; j++){ if (j >= uAA) break;',
    '    for (int i = 0; i < 3; i++){ if (i >= uAA) break;',
    '      vec2 off = (vec2(float(i), float(j)) + 0.5) / float(uAA) - 0.5;',
    '      vec2 uv = (2.0 * (gl_FragCoord.xy + off) - uRes) / uRes.y - uCenter;',
    '      acc += render(uv);',
    '    }',
    '  }',
    '  acc /= float(uAA * uAA);',
    '  o = vec4(pow(acc, vec3(0.97)), 1.0);',
    '}'
  ].join('\n');

  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function rot(v, k, a) {
    var c = Math.cos(a), s = Math.sin(a), d = dot(k, v), x = cross(k, v);
    return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
  }

  var D0 = norm([-1, -1, -1]);
  var R0 = norm(cross(D0, [0, 1, 0]));
  var U0 = cross(R0, D0);

  var room = {
    id: 'tribar', heavy: true, scale: 0.72, aa: 2,
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.stage = sec.querySelector('.stage');
      this.out = sec.querySelector('[data-out="gap"]');
      this.sh = M.Shader(this.canvas, FS);
      if (M.coarse) { this.aa = 1; this.scale = 0.6; }
      this.yaw = 0; this.pitch = 0; this.vy = 0; this.vp = 0;
      this.idle = 10; this.walkAt = -1; this.lastGap = -1;
      this.drag = M.drag(this.stage, {
        start: function () { self.walkAt = -1; M.used(sec); },
        move: function (dx, dy) {
          self.yaw = M.clamp(self.yaw + dx * 0.0055, -1.2, 1.2);
          self.pitch = M.clamp(self.pitch + dy * 0.0055, -0.95, 0.95);
          self.idle = 0;
        },
        key: function (x, y) { self.yaw = M.clamp(self.yaw + x * 0.12, -1.2, 1.2); self.pitch = M.clamp(self.pitch + y * 0.12, -0.95, 0.95); self.idle = 0; M.used(sec); }
      });
      sec.querySelector('[data-act="walk"]').addEventListener('click', function () { self.walkAt = 0; M.used(sec); });
      this.resize();
    },
    resize: function () { M.fit(this.canvas, this.scale); },
    frame: function (t, dt) {
      var s = this;
      s.idle += dt;
      if (s.walkAt >= 0) {
        s.walkAt += dt;
        var w = s.walkAt;
        var env = M.smooth(0, 2.6, w) * (1 - M.smooth(4.6, 7.4, w));
        s.yaw = -1.0 * env; s.pitch = -0.28 * env;
        if (w > 7.5) { s.walkAt = -1; s.idle = 10; }
      } else if (!s.drag.active && s.idle > 0.9) {
        s.yaw = M.damp(s.yaw, 0, 1.7, dt);
        s.pitch = M.damp(s.pitch, 0, 1.7, dt);
      }
      var roll = 0.5236 + (M.reduce ? 0 : t * 0.045);
      var R = rot(R0, D0, roll), U = rot(U0, D0, roll);
      var dir = rot(D0, U, s.yaw), R1 = rot(R, U, s.yaw);
      var dir2 = rot(dir, R1, s.pitch), U2 = rot(U, R1, s.pitch);
      var c = this.canvas, aspect = c.width / c.height;
      var cx = aspect > 1.25 ? Math.min(aspect * 0.3, 0.75) : 0;
      var cy = aspect > 1.25 ? -0.04 : 0.12;
      var zoom = aspect > 1.25 ? 1.02 : 1.0 / Math.min(1, aspect) * 0.95;
      s.sh.draw(function (gl, u) {
        gl.uniform3fv(u.uDir, dir2);
        gl.uniform3fv(u.uRight, R1);
        gl.uniform3fv(u.uUp, U2);
        gl.uniform2f(u.uCenter, cx, cy);
        gl.uniform1f(u.uZoom, zoom);
        gl.uniform1i(u.uAA, s.scale < 0.5 ? 1 : s.aa);
      });
      var v = [1, 1, 1], k = dot(v, dir2);
      var gap = Math.hypot(v[0] - k * dir2[0], v[1] - k * dir2[1], v[2] - k * dir2[2]);
      if (Math.abs(gap - s.lastGap) > 0.0004) {
        s.lastGap = gap;
        s.out.textContent = gap.toFixed(3) + ' m';
      }
    }
  };
  M.register(room);
})();
