/* Room VI — The Painting of This Room.
   One picture, painted once, on an annulus between the gilt frame and the edge of the room.
   Everything inside the frame is the same annulus again at 1/K, forever. The zoom loops
   with no seam because the picture is its own painting. "Spiral" applies the conformal
   twist from Escher's Print Gallery: one turn around the centre is one painting deeper. */
(function () {
  'use strict';
  var M = window.MIO;
  var K = 3.4;

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes, uC;',
    'uniform float uPhi, uMix, uScale;',
    'out vec4 o;',
    'const float K = 3.4;',
    'const float LK = 1.2237754;',
    'const float AP = 1.5;',
    'const float I0 = 0.46;',
    'const float MI = 0.3956;',
    'const float MO = 0.5382;',
    'const vec3 AVG = vec3(0.10, 0.16, 0.115);',
    'vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }',
    'float bn(vec2 q){ return max(abs(q.x) / AP, abs(q.y)); }',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float box(vec2 p, vec2 c, vec2 b){ vec2 d = abs(p - c) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }',
    'float fill(float d, float aa){ return 1.0 - smoothstep(-aa, aa, d); }',

    /* the gilt frame, as a moulding profile seen from the front */
    'vec3 gilt(vec2 q, float b, float aa){',
    '  float t = clamp((b - MI) / (MO - MI), 0.0, 1.0);',
    '  bool xs = abs(q.x) / AP > abs(q.y);',
    '  vec2 sd = xs ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y));',
    '  float s = 1.1 * cos(3.14159 * t) + 0.55 * cos(3.14159 * 5.0 * t) - 0.3;',
    '  vec3 n = normalize(vec3(-sd * s * 0.9, 1.0));',
    '  vec3 L = normalize(vec3(-0.25, 0.75, 0.62));',
    '  float dif = max(dot(n, L), 0.0);',
    '  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 22.0);',
    '  vec3 col = vec3(0.52, 0.36, 0.13) * (0.18 + 0.95 * dif) + vec3(1.0, 0.84, 0.52) * spec * 0.85;',
    '  float along = xs ? q.y : q.x;',
    '  float bead = smoothstep(0.66, 0.7, t) * (1.0 - smoothstep(0.8, 0.84, t));',
    '  col *= 1.0 - bead * 0.45 * smoothstep(0.2, 0.9, abs(sin(along * 3.14159 / 0.022)));',
    '  col *= 1.0 - 0.75 * fill(abs(t - 0.45) - 0.035, aa / (MO - MI));',
    '  col *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.08, t));',
    '  col *= 1.0 - 0.5 * fill(abs(abs(q.x) / AP - abs(q.y)) - 0.002, aa);',
    '  return col;',
    '}',

    /* the room itself: wall, floor, bench, a visitor with a red beret */
    'vec3 content(vec2 q, float aa){',
    '  float x = q.x, y = q.y;',
    '  float sp = exp(-x * x / 0.85 - (y - 0.12) * (y - 0.12) / 1.3);',
    '  vec3 wall = vec3(0.07, 0.205, 0.145);',
    '  wall *= 0.94 + 0.06 * smoothstep(0.2, 0.25, abs(fract(x / 0.11) - 0.5));',
    '  wall = wall * (0.45 + 1.15 * sp) + vec3(0.14, 0.1, 0.035) * sp * sp;',
    '  wall = mix(wall, vec3(0.45, 0.34, 0.16) * (0.5 + 0.7 * sp), fill(abs(y - 1.02) - 0.008, aa));',
    '  if (y < -0.56) wall *= 0.7;',
    '  wall = mix(wall, vec3(0.32, 0.26, 0.13) * (0.4 + 0.6 * sp), fill(abs(y + 0.56) - 0.006, aa));',
    '  float fsh = bn(q - vec2(0.03, -0.045));',
    '  wall *= 1.0 - 0.55 * (1.0 - smoothstep(MO - 0.01, MO + 0.08, fsh));',
    '  vec3 col = wall;',
    /* wall label */
    '  float lab = box(q, vec2(0.98, -0.33), vec2(0.065, 0.04));',
    '  col *= 1.0 - 0.4 * fill(box(q, vec2(0.985, -0.336), vec2(0.065, 0.04)), aa * 3.0);',
    '  col = mix(col, vec3(0.93, 0.91, 0.85) * (0.55 + 0.5 * sp), fill(lab, aa));',
    '  float tl = min(box(q, vec2(0.965, -0.312), vec2(0.04, 0.005)), min(box(q, vec2(0.975, -0.332), vec2(0.05, 0.003)), box(q, vec2(0.96, -0.348), vec2(0.035, 0.003))));',
    '  col = mix(col, vec3(0.25), fill(tl, aa) * fill(lab, aa));',
    /* track light */
    '  col = mix(col, vec3(0.02), fill(min(box(q, vec2(0.0, 1.21), vec2(0.03, 0.055)), box(q, vec2(0.0, 1.3), vec2(0.006, 0.05))), aa));',
    /* floor */
    '  if (y < -0.8){',
    '    float dpt = 1.0 / max(-y, 0.2);',
    '    float xw = x * dpt;',
    '    float across = xw / 0.16;',
    '    float pid = floor(across);',
    '    float along = dpt * 1.7 + hash(vec2(pid, 3.0)) * 3.0;',
    '    float jid = floor(along);',
    '    vec3 oak = vec3(0.44, 0.27, 0.14) * (0.78 + 0.4 * hash(vec2(pid, jid)));',
    '    oak *= 0.93 + 0.07 * sin(xw * 140.0 + sin(dpt * 30.0 + pid) * 2.0);',
    '    float aw = aa * dpt / 0.16;',
    '    oak *= 1.0 - 0.45 * fill(abs(fract(across) - 0.5) - 0.48, aw);',
    '    oak *= 1.0 - 0.3 * fill(abs(fract(along) - 0.5) - 0.49, aa * dpt * dpt * 1.7);',
    '    oak *= 0.5 + 0.6 * exp(-x * x / 1.2);',
    '    oak += vec3(0.2, 0.15, 0.08) * exp(-x * x / 0.05) * smoothstep(-1.4, -0.86, y) * 0.6;',
    '    col = mix(col, oak, smoothstep(-0.86 + aa, -0.86 - aa, y));',
    '    col = mix(col, vec3(0.035, 0.07, 0.05), fill(abs(y + 0.83) - 0.03, aa));',
    /* shadows on the floor */
    '    col *= 1.0 - 0.6 * fill(length((q - vec2(0.0, -1.13)) / vec2(0.5, 0.05)) - 1.0, 0.25);',
    '    col *= 1.0 - 0.65 * fill(length((q - vec2(-0.88, -1.135)) / vec2(0.2, 0.03)) - 1.0, 0.3);',
    '  }',
    /* bench */
    '  float legs = min(min(box(q, vec2(-0.35, -1.04), vec2(0.008, 0.09)), box(q, vec2(0.35, -1.04), vec2(0.008, 0.09))),',
    '                  min(box(q, vec2(-0.31, -1.0), vec2(0.006, 0.05)), box(q, vec2(0.31, -1.0), vec2(0.006, 0.05))));',
    '  col = mix(col, vec3(0.03), fill(legs, aa));',
    '  float seat = box(q, vec2(0.0, -0.952), vec2(0.4, 0.018)) - 0.006;',
    '  vec3 leather = vec3(0.075, 0.05, 0.04) + vec3(0.25, 0.18, 0.12) * smoothstep(-0.95, -0.932, y) * exp(-x * x / 0.2);',
    '  col = mix(col, leather, fill(seat, aa));',
    /* the visitor, looking at the painting */
    '  vec2 v = q - vec2(-0.915, 0.0);',
    '  float hw = mix(0.105, 0.078, clamp((v.y + 0.74) / 0.56, 0.0, 1.0));',
    '  float coat = max(abs(v.x) - hw, abs(v.y + 0.46) - 0.28) - 0.012;',
    '  float leg = min(box(v, vec2(-0.035, -0.93), vec2(0.021, 0.2)), box(v, vec2(0.035, -0.93), vec2(0.021, 0.2)));',
    '  float shoe = min(length((v - vec2(-0.03, -1.125)) / vec2(0.04, 0.016)) - 1.0, length((v - vec2(0.045, -1.125)) / vec2(0.04, 0.016)) - 1.0) * 0.02;',
    '  float neck = box(v, vec2(0.0, -0.16), vec2(0.022, 0.03));',
    '  float head = length(v - vec2(0.0, -0.08)) - 0.058;',
    '  float body = min(min(coat, leg), min(min(shoe, neck), head));',
    '  vec3 person = vec3(0.07, 0.065, 0.07) * (1.0 + 1.8 * smoothstep(0.02, 0.1, v.x) * exp(-pow(v.x - 0.1, 2.0) * 300.0));',
    '  col = mix(col, person, fill(body, aa));',
    '  float beret = length((v - vec2(-0.008, -0.035)) / vec2(0.072, 0.03)) - 1.0;',
    '  col = mix(col, vec3(0.72, 0.1, 0.07) * (0.8 + 0.4 * smoothstep(-0.04, 0.06, v.x)), fill(beret * 0.03, aa));',
    '  return col;',
    '}',

    'vec3 pic(vec2 q, float aa){',
    '  float b = bn(q);',
    '  vec3 c = content(q, aa);',
    '  c *= 1.0 - 0.6 * smoothstep(K * MI - 0.08, K * MI, b);',
    '  c = mix(gilt(q, b, aa), c, smoothstep(MO - aa, MO + aa, b));',
    '  c = mix(c, gilt(q / K, b / K, aa / K), smoothstep(K * MI - aa, K * MI + aa, b));',
    '  return mix(c, AVG, smoothstep(0.015, 0.09, aa));',
    '}',

    'vec3 view(vec2 p, float pp, vec2 al){',
    '  float r = max(length(p), 1e-7);',
    '  vec2 w = vec2(log(r), atan(p.y, p.x));',
    '  vec2 wi = cmul(al, w) - vec2(uPhi * LK, 0.0);',
    '  vec2 q = exp(wi.x) * vec2(cos(wi.y), sin(wi.y));',
    '  for (int i = 0; i < 48; i++){ if (bn(q) >= I0) break; q *= K; }',
    '  for (int i = 0; i < 6; i++){ if (bn(q) < K * I0) break; q /= K; }',
    '  float aa = pp * length(al) * length(q) / r;',
    '  return pic(q, aa);',
    '}',

    'void main(){',
    '  float unit = 0.5 * uRes.y * uScale;',
    '  vec2 p = (gl_FragCoord.xy - uC) / unit;',
    '  float pp = 1.0 / unit;',
    '  vec3 a = vec3(0.0), b = vec3(0.0);',
    '  if (uMix < 0.999) a = view(p, pp, vec2(1.0, 0.0));',
    '  if (uMix > 0.001) b = view(p, pp, vec2(1.0, -LK / 6.2831853));',
    '  vec3 col = mix(a, b, uMix);',
    '  col *= clamp(pow(length(p) * 1.1, 0.13), 0.0, 1.0);',
    '  vec2 sv = gl_FragCoord.xy / uRes - 0.5;',
    '  col *= 1.0 - 0.35 * dot(sv, sv);',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var room = {
    id: 'droste', heavy: true, scale: 0.85,
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.stage = sec.querySelector('.stage');
      this.out = sec.querySelector('[data-out="depth"]');
      this.unit = sec.querySelector('[data-out="depthUnit"]');
      this.sh = M.Shader(this.canvas, FS);
      if (M.coarse) this.scale = 0.65;
      this.phi = 0.18; this.mode = 0; this.mix = 0; this.lastDepth = -1;
      this.paused = M.reduce;
      var pause = sec.querySelector('[data-act="pause"]');
      function syncPause() {
        pause.setAttribute('aria-pressed', self.paused ? 'true' : 'false');
        pause.textContent = self.paused ? 'Carry on falling' : 'Hold still';
      }
      syncPause();
      pause.addEventListener('click', function () { self.paused = !self.paused; syncPause(); });
      M.chips(sec.querySelector('[data-group="twist"]'), function (k) { self.mode = k === 'spiral' ? 1 : 0; });
      this.drag = M.drag(this.stage, {
        move: function (dx, dy) { self.phi = Math.max(0, self.phi - dy * 0.004 + dx * 0.001); },
        key: function (x, y) { self.phi = Math.max(0, self.phi - y * 0.08); }
      });
      this.resize();
    },
    resize: function () {
      M.fit(this.canvas, this.scale);
      var r = this.canvas.getBoundingClientRect(), W = r.width, H = r.height;
      var wide = W / H > 1.2 && W > 760;
      var cx = wide ? W * 0.56 : W * 0.5, cy = wide ? H * 0.5 : H * 0.46;
      var half = Math.max(cx, W - cx) / (H / 2);
      this.uScale = Math.max(half / 1.5, Math.max(cy, H - cy) / (H / 2)) / 1.28;
      this.k = this.canvas.width / Math.max(1, W);
      this.cpx = [cx * this.k, (H - cy) * this.k];
    },
    frame: function (t, dt) {
      var s = this;
      if (!s.paused && !s.drag.active) s.phi += dt * 0.085;
      s.mix = M.damp(s.mix, s.mode, 5, dt);
      if (Math.abs(s.mix - s.mode) < 0.002) s.mix = s.mode;
      var f = s.phi - Math.floor(s.phi);
      s.sh.draw(function (gl, u) {
        gl.uniform2f(u.uC, s.cpx[0], s.cpx[1]);
        gl.uniform1f(u.uPhi, f);
        gl.uniform1f(u.uMix, s.mix);
        gl.uniform1f(u.uScale, s.uScale);
      });
      var d = Math.floor(s.phi) + 1;
      if (d !== s.lastDepth) { s.lastDepth = d; s.out.textContent = d; if (s.unit) s.unit.textContent = d === 1 ? 'painting deep' : 'paintings deep'; }
    }
  };
  M.register(room);
})();
