/* Exit — The Way Out Is Up.
   A loop of sixteen steps that rises at every step and still comes back to where it began.
   In 3D it is an open spiral: each lap ends a fixed distance from its start. The camera
   looks straight down that line, so the end lands on the beginning, pixel for pixel.
   Drawn like an engraving: paper blocks, ink edges, hatched shadows. */
(function () {
  'use strict';
  var M = window.MIO;

  /* The walk: 6 steps along +x, 6 along +z, 2 back along -x, 2 back along -z, rising all the way.
     A lap ends (4, 6, 4) from where it began, and the camera looks exactly along that line.
     (Looking along (1, 1, 1) also closes the loop, but flattens the risers.) */
  var CFG = { runs: [6, 6, 2, 2], vy: 1.5 };
  var RUNS = [[1, 0, CFG.runs[0]], [0, 1, CFG.runs[1]], [-1, 0, CFG.runs[2]], [0, -1, CFG.runs[3]]];
  var N = CFG.runs[0] + CFG.runs[1] + CFG.runs[2] + CFG.runs[3];
  var H = CFG.runs[0] - CFG.runs[2], VY = CFG.vy, RISE = H * VY / N, WALKERS = 5;
  var cells = [];
  (function () {
    var x = 0, z = 0;
    cells.push([0, 0, 0]);
    RUNS.forEach(function (r) {
      for (var i = 0; i < r[2]; i++) { x += r[0]; z += r[1]; cells.push([x, cells.length * RISE, z]); }
    });
    cells.length = N;                          // cell N would be cell 0 moved by (H, H, H)
  })();
  function cellAt(k) {
    var lap = Math.floor(k / N), c = cells[((k % N) + N) % N];
    return [c[0] + lap * H, c[1] + lap * H * VY, c[2] + lap * H];
  }

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform vec3 uC[' + N + '];',
    'uniform vec4 uW[' + WALKERS + '];',
    'uniform vec3 uPivot, uR, uU, uD;',
    'uniform float uZoom;',
    'out vec4 o;',
    'const vec3 PAPER = vec3(0.93, 0.89, 0.80);',
    'const vec3 INK = vec3(0.085, 0.075, 0.06);',
    'const vec3 BG = vec3(0.082, 0.075, 0.059);',
    'const float DEEP = 1.6;',
    'float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }',
    'float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }',
    'float map(vec3 p, out int id){',
    '  float d = 1e9; id = -1;',
    '  for (int i = 0; i < ' + N + '; i++){',
    '    vec3 c = uC[i];',
    '    float b = sdBox(p - vec3(c.x, c.y - DEEP, c.z), vec3(0.5, DEEP, 0.5));',
    '    if (b < d){ d = b; id = i; }',
    '  }',
    '  for (int j = 0; j < ' + WALKERS + '; j++){',
    '    vec3 f = uW[j].xyz;',
    '    float w = min(sdCap(p, f + vec3(0.0, 0.16, 0.0), f + vec3(0.0, 0.58, 0.0), 0.12), length(p - f - vec3(0.0, 0.8, 0.0)) - 0.105);',
    '    if (w < d){ d = w; id = 100 + j; }',
    '  }',
    '  return d;',
    '}',
    'float mapD(vec3 p){ int i; return map(p, i); }',
    'void main(){',
    '  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;',
    '  vec3 ro = uPivot - uD * 40.0 + (uv.x * uR + uv.y * uU) * uZoom;',
    '  float t = 0.0; int id = -1; bool hit = false;',
    '  for (int i = 0; i < 120; i++){',
    '    float d = map(ro + uD * t, id);',
    '    if (d < 0.0015){ hit = true; break; }',
    '    t += d; if (t > 90.0) break;',
    '  }',
    '  vec2 sc = uv * 0.5;',
    '  vec3 col = BG + vec3(0.04, 0.032, 0.02) * max(0.0, 1.0 - length(sc * vec2(0.8, 1.0)) * 2.1);',
    '  if (hit){',
    '    vec3 p = ro + uD * t;',
    '    vec2 e = vec2(0.002, 0.0);',
    '    vec3 n = normalize(vec3(mapD(p + e.xyy) - mapD(p - e.xyy), mapD(p + e.yxy) - mapD(p - e.yxy), mapD(p + e.yyx) - mapD(p - e.yyx)));',
    '    float px = 2.0 * uZoom / uRes.y;',
    '    if (id >= 100){',
    '      col = INK + vec3(0.1, 0.09, 0.07) * max(dot(n, normalize(vec3(-0.3, 1.0, 0.6))), 0.0);',
    '      vec4 w = uW[id - 100];',
    '      if (w.w > 0.5 && p.y > w.y + 0.84) col = vec3(0.72, 0.12, 0.08);',
    '    } else {',
    '      vec3 c = uC[id];',
    '      vec3 q = p - vec3(c.x, c.y - DEEP, c.z);',
    '      vec3 hb = vec3(0.5, DEEP, 0.5);',
    '      vec3 gap = hb - abs(q);',
    '      vec3 an = abs(n);',
    '      float edge = an.y > 0.5 ? min(gap.x, gap.z) : an.x > 0.5 ? min(gap.y, gap.z) : min(gap.x, gap.y);',
    '      vec2 fc = gl_FragCoord.xy;',
    '      float lw = max(px * 1.1, 0.012);',
    '      if (an.y > 0.5){',
    '        col = PAPER;',
    '      } else if (an.x > 0.5){',
    '        col = PAPER * 0.8;',
    '        col *= 1.0 - 0.16 * smoothstep(0.42, 0.5, abs(fract((fc.x + fc.y) / 6.0) - 0.5));',
    '      } else {',
    '        col = PAPER * 0.6;',
    '        col *= 1.0 - 0.22 * smoothstep(0.38, 0.5, abs(fract((fc.x - fc.y) / 5.0) - 0.5));',
    '        col *= 1.0 - 0.16 * smoothstep(0.42, 0.5, abs(fract((fc.x + fc.y) / 5.0) - 0.5));',
    '      }',
    '      col = mix(INK, col, smoothstep(lw * 0.5, lw * 1.5, edge));',
    '      col = mix(col, BG, smoothstep(0.15, 2.4, c.y - p.y));',
    '    }',
    '  }',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  var D = norm([-1, -VY, -1]);
  var R = norm(cross(D, [0, 1, 0]));
  var U = cross(R, D);

  var room = {
    id: 'exit', heavy: true, scale: 0.9,
    init: function (sec) {
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.sh = M.Shader(this.canvas, FS);
      if (M.coarse) this.scale = 0.7;
      this.centers = new Float32Array(N * 3);
      cells.forEach(function (c, i) { this.centers.set(c, i * 3); }, this);
      this.walk = new Float32Array(WALKERS * 4);
      /* frame the loop: project every block's corners, then centre and fit */
      var lo = [1e9, 1e9], hi = [-1e9, -1e9];
      cells.forEach(function (c) {
        [[-0.5, 0, -0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, 0.5], [0.5, -1.4, 0.5], [-0.5, -1.4, 0.5], [0.5, -1.4, -0.5]].forEach(function (o) {
          var p = [c[0] + o[0], c[1] + o[1], c[2] + o[2]];
          var x = dot(p, R), y = dot(p, U);
          lo[0] = Math.min(lo[0], x); lo[1] = Math.min(lo[1], y); hi[0] = Math.max(hi[0], x); hi[1] = Math.max(hi[1], y);
        });
      });
      var cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2 + 0.35;
      this.pivot = [R[0] * cx + U[0] * cy, R[1] * cx + U[1] * cy, R[2] * cx + U[2] * cy];
      this.half = [(hi[0] - lo[0]) / 2 + 0.6, (hi[1] - lo[1]) / 2 + 0.9];
      this.resize();
    },
    resize: function () { M.fit(this.canvas, this.scale); },
    frame: function (t) {
      var s = this, aspect = s.canvas.width / s.canvas.height;
      var zoom = Math.max(s.half[1], s.half[0] / aspect);
      var speed = M.reduce ? 0.12 : 0.55;
      for (var j = 0; j < WALKERS; j++) {
        var sp = t * speed + j * (N / WALKERS) + (j % 2) * 0.4;
        var k = Math.floor(sp), f = sp - k;
        k = ((k % N) + N) % N;
        var a = cellAt(k), b = cellAt(k + 1);
        var m = M.smooth(0.2, 0.8, f);
        var y = a[1] + (b[1] - a[1]) * m + 0.06 * Math.abs(Math.sin(Math.PI * f * 2));
        s.walk.set([a[0] + (b[0] - a[0]) * m, y, a[2] + (b[2] - a[2]) * m, j === 2 ? 1 : 0], j * 4);
      }
      s.sh.draw(function (gl, u) {
        gl.uniform3fv(u.uC, s.centers);
        gl.uniform4fv(u.uW, s.walk);
        gl.uniform3fv(u.uPivot, s.pivot);
        gl.uniform3fv(u.uR, R); gl.uniform3fv(u.uU, U); gl.uniform3fv(u.uD, D);
        gl.uniform1f(u.uZoom, zoom);
      });
    }
  };
  M.register(room);
})();
