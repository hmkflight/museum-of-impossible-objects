/* Room IV — Bigger on the Inside.
   An open steel cube in a pale gallery. A ray that enters a face stops belonging to the
   gallery: it continues, at 24x scale, through one of five other worlds. */
(function () {
  'use strict';
  var M = window.MIO;

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform vec3 uCam, uTarget;',
    'uniform float uTime, uShift, uPitch;',
    'out vec4 o;',
    'const vec3 CC = vec3(0.0, 1.2, 0.0);',
    'const float HB = 0.5;',
    'const float BAR = 0.034;',
    'const float S = 24.0;',
    'const vec3 FOG = vec3(0.796, 0.765, 0.847);',
    'const vec3 SUN = vec3(-0.5345, 0.7928, 0.2928);',

    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }',
    'float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }',
    'float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }',
    'float sdFrame(vec3 p, vec3 b, float e){ p = abs(p) - b; vec3 q = abs(p + e) - e;',
    '  return min(min(length(max(vec3(p.x, q.y, q.z), 0.0)) + min(max(p.x, max(q.y, q.z)), 0.0),',
    '                 length(max(vec3(q.x, p.y, q.z), 0.0)) + min(max(q.x, max(p.y, q.z)), 0.0)),',
    '                 length(max(vec3(q.x, q.y, p.z), 0.0)) + min(max(q.x, max(q.y, p.z)), 0.0)); }',
    'float pedestal(vec3 p){ return sdBox(p - vec3(0.0, 0.35, 0.0), vec3(0.42, 0.35, 0.42)) - 0.003; }',
    'float frameD(vec3 p){ return sdFrame(p - CC, vec3(HB), BAR); }',
    'float outer(vec3 p){ return min(p.y, min(pedestal(p), frameD(p))); }',
    'vec3 outerN(vec3 p){ const vec2 e = vec2(1.0, -1.0) * 0.0007;',
    '  return normalize(e.xyy * outer(p + e.xyy) + e.yyx * outer(p + e.yyx) + e.yxy * outer(p + e.yxy) + e.xxx * outer(p + e.xxx)); }',
    'float outerShadow(vec3 ro, vec3 rd){ float r = 1.0, t = 0.01; for (int i = 0; i < 48; i++){ float h = min(pedestal(ro + rd * t), frameD(ro + rd * t)); r = min(r, 14.0 * h / t); t += clamp(h, 0.01, 0.2); if (r < 0.003 || t > 6.0) break; } return clamp(r, 0.0, 1.0); }',
    'float outerAO(vec3 p, vec3 n){ float s = 0.0, w = 1.0; for (int i = 1; i <= 5; i++){ float h = 0.04 * float(i); s += w * (h - outer(p + n * h)); w *= 0.7; } return clamp(1.0 - 2.0 * s, 0.0, 1.0); }',
    'vec2 boxT(vec3 ro, vec3 rd, out vec3 nE){',
    '  vec3 m = 1.0 / rd; vec3 n = m * (ro - CC); vec3 k = abs(m) * HB;',
    '  vec3 t1 = -n - k; vec3 t2 = -n + k;',
    '  float tN = max(max(t1.x, t1.y), t1.z); float tF = min(min(t2.x, t2.y), t2.z);',
    '  nE = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);',
    '  return vec2(tN, tF);',
    '}',
    'vec3 stars(vec3 rd, float dens){',
    '  vec2 g = vec2(atan(rd.x, rd.z), asin(clamp(rd.y, -1.0, 1.0))) * 160.0;',
    '  vec2 id = floor(g); float h = hash(id);',
    '  float s = smoothstep(dens, 1.0, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5));',
    '  return vec3(0.9, 0.92, 1.0) * s * 1.6;',
    '}',

    /* ---- World 1: the colonnade without end ---- */
    'float colMap(vec3 p){',
    '  vec2 q = mod(p.xz - vec2(4.5, 6.5), 9.0) - 4.5;',
    '  float a = atan(q.y, q.x);',
    '  float c = length(q) - 0.9 - 0.035 * smoothstep(0.2, 1.0, abs(sin(a * 10.0)));',
    '  c = max(c, p.y - 3.6);',
    '  float base = sdBox(vec3(q.x, p.y + 8.4, q.y), vec3(1.3, 0.6, 1.3));',
    '  float cap = sdBox(vec3(q.x, p.y - 3.9, q.y), vec3(1.25, 0.35, 1.25));',
    '  float beam = max(min(abs(q.x), abs(q.y)) - 0.95, abs(p.y - 5.0) - 0.8);',
    '  return min(min(p.y + 9.0, min(c, base)), min(cap, beam));',
    '}',
    'vec3 colN(vec3 p){ const vec2 e = vec2(1.0, -1.0) * 0.01;',
    '  return normalize(e.xyy * colMap(p + e.xyy) + e.yyx * colMap(p + e.yyx) + e.yxy * colMap(p + e.yxy) + e.xxx * colMap(p + e.xxx)); }',
    'vec3 colonnade(vec3 ro, vec3 rd){',
    '  vec3 sun = normalize(vec3(0.45, 0.62, 0.64));',
    '  vec3 sky = mix(vec3(1.0, 0.78, 0.52), vec3(0.42, 0.55, 0.86), clamp(rd.y * 1.6 + 0.25, 0.0, 1.0));',
    '  sky += vec3(1.0, 0.7, 0.4) * pow(max(dot(rd, sun), 0.0), 24.0) * 0.6;',
    '  float t = 0.0; bool hit = false;',
    '  for (int i = 0; i < 110; i++){ vec3 p = ro + rd * t; float d = colMap(p); if (d < 0.002 * t + 0.008){ hit = true; break; } t += d; if (t > 480.0) break; }',
    '  if (!hit) return sky;',
    '  vec3 p = ro + rd * t; vec3 n = colN(p);',
    '  float sh = 1.0, st = 0.5;',
    '  for (int i = 0; i < 28; i++){ float h = colMap(p + n * 0.05 + sun * st); sh = min(sh, 10.0 * h / st); st += clamp(h, 0.2, 6.0); if (sh < 0.01 || st > 60.0) break; }',
    '  sh = clamp(sh, 0.0, 1.0);',
    '  vec3 alb = vec3(0.92, 0.84, 0.72);',
    '  if (p.y < -8.95){ vec2 g = floor(p.xz / 4.5); alb = mod(g.x + g.y, 2.0) < 1.0 ? vec3(0.86, 0.78, 0.66) : vec3(0.62, 0.48, 0.38); }',
    '  float dif = max(dot(n, sun), 0.0);',
    '  vec3 col = alb * (vec3(0.30, 0.32, 0.42) * (0.6 + 0.4 * n.y) + vec3(1.15, 0.92, 0.66) * dif * sh);',
    '  return mix(col, mix(vec3(1.0, 0.82, 0.6), sky, 0.4), 1.0 - exp(-t * 0.0055));',
    '}',

    /* ---- World 2: the sea at night ---- */
    'vec3 nightSky(vec3 rd){',
    '  vec3 moon = normalize(vec3(0.07, 0.085, 1.0));',
    '  vec3 col = mix(vec3(0.07, 0.1, 0.22), vec3(0.01, 0.015, 0.05), pow(clamp(rd.y, 0.0, 1.0), 0.5));',
    '  col += stars(rd, 0.985);',
    '  float m = dot(rd, moon);',
    '  col += vec3(1.0, 0.95, 0.82) * smoothstep(0.99955, 0.9997, m) * 1.4;',
    '  col += vec3(0.6, 0.7, 1.0) * (pow(max(m, 0.0), 420.0) * 0.6 + pow(max(m, 0.0), 14.0) * 0.07);',
    '  return col;',
    '}',
    'vec3 sea(vec3 ro, vec3 rd){',
    '  if (rd.y >= -0.0001) return nightSky(rd);',
    '  float t = (-6.0 - ro.y) / rd.y; vec3 p = ro + rd * t;',
    '  float tm = uTime;',
    '  float amp = exp(-t * 0.004);',
    '  float dx = 0.3 * 0.25 * cos(0.3 * p.x + 0.9 * tm) + 0.2 * 0.18 * cos(0.47 * p.z - 1.3 * tm + p.x * 0.2) + 1.3 * 0.08 * cos(1.3 * p.x + 1.7 * p.z + 2.0 * tm);',
    '  float dz = 0.47 * 0.18 * cos(0.47 * p.z - 1.3 * tm + p.x * 0.2) + 1.7 * 0.08 * cos(1.3 * p.x + 1.7 * p.z + 2.0 * tm) + 0.9 * 0.06 * cos(0.9 * p.z + 0.4 * p.x - 1.1 * tm);',
    '  vec3 n = normalize(vec3(-dx * amp, 1.0, -dz * amp));',
    '  vec3 r = reflect(rd, n);',
    '  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);',
    '  vec3 col = mix(vec3(0.005, 0.02, 0.04), nightSky(r), fres);',
    '  return mix(col, vec3(0.06, 0.09, 0.2), 1.0 - exp(-t * 0.0025));',
    '}',

    /* ---- World 3: a snowfield with one red door (which opens onto this gallery) ---- */
    'float boxHit(vec3 ro, vec3 rd, vec3 c, vec3 b, out vec3 nn){',
    '  vec3 m = 1.0 / rd; vec3 n = m * (ro - c); vec3 k = abs(m) * b;',
    '  vec3 t1 = -n - k; vec3 t2 = -n + k;',
    '  float tN = max(max(t1.x, t1.y), t1.z); float tF = min(min(t2.x, t2.y), t2.z);',
    '  nn = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);',
    '  return (tN > tF || tF < 0.0) ? 1e9 : tN;',
    '}',
    'vec3 snow(vec3 ro, vec3 rd){',
    '  vec3 sky = mix(vec3(0.84, 0.86, 0.9), vec3(0.58, 0.64, 0.76), clamp(rd.y * 2.2, 0.0, 1.0));',
    '  float best = 1e9; vec3 col = sky; vec3 nn;',
    '  float tg = rd.y < 0.0 ? (-7.0 - ro.y) / rd.y : 1e9;',
    '  float td = (70.0 - ro.z) / rd.z;',
    '  vec3 n1, n2, n3;',
    '  float a = boxHit(ro, rd, vec3(-3.0, -1.4, 70.0), vec3(0.55, 5.6, 0.55), n1);',
    '  float b = boxHit(ro, rd, vec3(3.0, -1.4, 70.0), vec3(0.55, 5.6, 0.55), n2);',
    '  float c = boxHit(ro, rd, vec3(0.0, 4.6, 70.0), vec3(3.55, 0.6, 0.55), n3);',
    '  if (tg < best){ best = tg; vec3 p = ro + rd * tg;',
    '    float h = fbm(p.xz * 0.05); float hx = fbm(p.xz * 0.05 + vec2(0.3, 0.0)) - h; float hz = fbm(p.xz * 0.05 + vec2(0.0, 0.3)) - h;',
    '    vec3 gn = normalize(vec3(-hx * 2.0, 1.0, -hz * 2.0));',
    '    float lit = 0.78 + 0.22 * dot(gn, normalize(vec3(-0.4, 0.8, 0.3)));',
    '    float post = min(length(p.xz - vec2(-3.0, 70.0)), length(p.xz - vec2(3.0, 70.0)));',
    '    lit *= 1.0 - 0.35 * exp(-post * post * 0.25);',
    '    vec2 sp = p.xz - vec2(-1.6, 73.5); lit *= 1.0 - 0.18 * smoothstep(4.0, 0.0, length(sp * vec2(0.42, 0.9)));',
    '    col = vec3(0.95, 0.96, 0.99) * lit;',
    '    col = mix(col, sky, 1.0 - exp(-tg * 0.006)); }',
    '  if (td > 0.0 && td < best){ vec3 p = ro + rd * td; if (abs(p.x) < 2.45 && p.y > -7.0 && p.y < 4.0){',
    '    best = td; float fl = smoothstep(-2.8, -3.0, p.y);',
    '    col = mix(FOG * 1.02, vec3(0.88, 0.85, 0.92), fl);',
    '    col *= 0.94 + 0.06 * smoothstep(0.0, 2.4, 2.45 - abs(p.x)); } }',
    '  float tb = min(a, min(b, c));',
    '  if (tb < best){ best = tb; vec3 dn = a == tb ? n1 : b == tb ? n2 : n3;',
    '    float l = 0.55 + 0.35 * max(dot(dn, normalize(vec3(-0.4, 0.8, -0.3))), 0.0) + 0.1 * dn.y;',
    '    col = vec3(0.78, 0.1, 0.08) * l;',
    '    col = mix(col, sky, 1.0 - exp(-tb * 0.006)); }',
    '  return col;',
    '}',

    /* ---- World 4: a ringed planet ---- */
    'vec3 planet(vec3 ro, vec3 rd){',
    '  vec3 col = vec3(0.012, 0.006, 0.03);',
    '  float neb = fbm(vec2(atan(rd.x, rd.z), rd.y) * 3.0);',
    '  col += vec3(0.24, 0.07, 0.3) * pow(neb, 3.0) * 0.6 + vec3(0.02, 0.12, 0.16) * pow(fbm(rd.xy * 4.0 + 3.0), 4.0);',
    '  col += stars(rd, 0.975);',
    '  vec3 pc = vec3(-7.0, 2.0, 112.0); float pr = 25.0;',
    '  vec3 ax = normalize(vec3(0.22, 1.0, -0.32));',
    '  vec3 L = normalize(vec3(-1.0, 0.35, -0.25));',
    '  vec3 oc = ro - pc; float bq = dot(oc, rd); float cq = dot(oc, oc) - pr * pr; float hq = bq * bq - cq;',
    '  float ts = hq > 0.0 ? -bq - sqrt(hq) : 1e9;',
    '  float tr = dot(pc - ro, ax) / dot(rd, ax);',
    '  if (ts < 1e8){ vec3 p = ro + rd * ts; vec3 n = normalize(p - pc);',
    '    float lat = dot(n, ax);',
    '    float band = sin(lat * 26.0 + fbm(vec2(lat * 9.0, dot(n, L) * 2.0)) * 3.0);',
    '    vec3 alb = mix(vec3(0.93, 0.78, 0.6), vec3(0.72, 0.42, 0.32), 0.5 + 0.5 * band);',
    '    alb = mix(alb, vec3(0.98, 0.93, 0.84), smoothstep(0.75, 0.95, abs(lat)));',
    '    float dif = max(dot(n, L), 0.0);',
    '    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);',
    '    col = alb * (0.02 + 1.1 * dif) + vec3(0.6, 0.5, 1.0) * rim * 0.35 * (0.3 + dif);',
    '  }',
    '  if (tr > 0.0 && tr < ts){ vec3 p = ro + rd * tr; float r = length(p - pc);',
    '    if (r > 33.0 && r < 54.0){',
    '      float rr = (r - 33.0) / 21.0;',
    '      float dens = 0.55 + 0.45 * sin(rr * 60.0) * sin(rr * 13.0 + 1.0);',
    '      dens *= smoothstep(0.0, 0.05, rr) * smoothstep(1.0, 0.9, rr) * (1.0 - 0.8 * smoothstep(0.52, 0.56, rr) * smoothstep(0.62, 0.58, rr));',
    '      vec3 so = p - pc; float sb = dot(so, L); float sc = dot(so, so) - pr * pr;',
    '      float shade = (sb < 0.0 && sb * sb - sc > 0.0) ? 0.08 : 1.0;',
    '      vec3 rc = mix(vec3(0.9, 0.8, 0.66), vec3(0.6, 0.5, 0.48), rr) * shade;',
    '      col = mix(col, rc, clamp(dens, 0.0, 1.0) * 0.85);',
    '    }',
    '  }',
    '  return col;',
    '}',

    /* ---- World 5: the well with no bottom ---- */
    'float wellMap(vec3 p){',
    '  float z = mod(p.z, 12.0) - 6.0;',
    '  float ledge = smoothstep(0.7, 0.0, abs(z)) * 0.9;',
    '  return 10.4 - ledge - length(p.xy);',
    '}',
    'vec3 well(vec3 ro, vec3 rd){',
    '  float t = 0.0; bool hit = false;',
    '  for (int i = 0; i < 100; i++){ vec3 p = ro + rd * t; float d = wellMap(p); if (d < 0.01 + 0.001 * t){ hit = true; break; } t += d * 0.9; if (t > 700.0) break; }',
    '  if (!hit) return vec3(0.0);',
    '  vec3 p = ro + rd * t;',
    '  float z = mod(p.z + uTime * 2.0, 12.0) - 6.0;',
    '  float ring = exp(-z * z * 1.6);',
    '  float glow = exp(-z * z * 0.06);',
    '  float a = atan(p.y, p.x);',
    '  float bricks = 0.82 + 0.18 * step(0.08, fract(a * 9.55)) * step(0.06, fract(p.z / 1.5));',
    '  vec3 col = vec3(0.16, 0.13, 0.11) * bricks * (0.2 + 1.6 * glow) + vec3(1.0, 0.62, 0.28) * ring * 2.2;',
    '  return col * exp(-t * 0.0085);',
    '}',

    'vec3 world(vec3 nE, vec3 pe, vec3 rd){',
    '  vec3 fwd = -nE;',
    '  vec3 up = abs(nE.y) > 0.5 ? vec3(0.0, 0.0, -nE.y) : vec3(0.0, 1.0, 0.0);',
    '  vec3 right = cross(fwd, up);',
    '  vec3 lo = vec3(dot(pe, right), dot(pe, up), dot(pe, fwd) + HB) * S;',
    '  vec3 ld = vec3(dot(rd, right), dot(rd, up), dot(rd, fwd));',
    /* a side face levels its world: you look down at the box, but straight out through it */
    '  if (abs(nE.y) < 0.5){ float cp = cos(uPitch), sp = sin(uPitch); ld = vec3(ld.x, ld.y * cp + ld.z * sp, ld.z * cp - ld.y * sp); }',
    '  vec3 c;',
    '  if (nE.z > 0.5) c = colonnade(lo, ld);',
    '  else if (nE.x > 0.5) c = sea(lo, ld);',
    '  else if (nE.z < -0.5) c = snow(lo, ld);',
    '  else if (nE.x < -0.5) c = planet(lo, ld);',
    '  else c = well(lo, ld);',
    '  float edge = (HB - BAR) - max(abs(lo.x), abs(lo.y)) / S;',
    '  return c * (0.72 + 0.28 * smoothstep(0.0, 0.07, edge));',
    '}',

    'void main(){',
    '  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;',
    '  uv.x -= uShift;',
    '  vec3 fw = normalize(uTarget - uCam);',
    '  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));',
    '  vec3 upv = cross(rt, fw);',
    '  vec3 rd = normalize(uv.x * rt + uv.y * upv + 2.9 * fw);',
    '  vec3 ro = uCam;',
    '  vec3 nE; vec2 bt = boxT(ro, rd, nE);',
    '  float tEnt = (bt.x < bt.y && bt.y > 0.0 && bt.x > 0.0) ? bt.x : 1e9;',
    '  float t = 0.0; int hit = 0;',
    '  for (int i = 0; i < 120; i++){',
    '    vec3 p = ro + rd * t; float d = outer(p);',
    '    if (d < 0.0004 * t){ hit = 1; break; }',
    '    if (t + d >= tEnt){ hit = 2; t = tEnt; break; }',
    '    t += d; if (t > 80.0) break;',
    '  }',
    '  vec3 col;',
    '  if (hit == 2){',
    '    vec3 pe = ro + rd * tEnt - CC;',
    '    vec3 ap = abs(pe);',
    '    float inPlane = abs(nE.x) > 0.5 ? max(ap.y, ap.z) : abs(nE.y) > 0.5 ? max(ap.x, ap.z) : max(ap.x, ap.y);',
    '    if (inPlane < HB - BAR){ col = world(nE, pe, rd); }',
    '    else { hit = 1; }',
    '  }',
    '  if (hit == 1){',
    '    vec3 p = ro + rd * t; vec3 n = outerN(p);',
    '    float dF = p.y, dP = pedestal(p), dB = frameD(p);',
    '    float sh = outerShadow(p + n * 0.002, SUN);',
    '    float dif = max(dot(n, SUN), 0.0);',
    '    float occ = outerAO(p, n);',
    '    if (dB < dP && dB < dF){',
    '      vec3 r = reflect(rd, n);',
    '      col = vec3(0.03, 0.028, 0.034) + vec3(1.0) * pow(max(dot(r, SUN), 0.0), 60.0) * 0.8 * sh + FOG * 0.1 * (0.5 + 0.5 * r.y);',
    '    } else if (dP < dF){',
    '      col = vec3(0.95, 0.94, 0.97) * (0.46 + 0.5 * dif * sh) * (0.55 + 0.45 * occ);',
    '    } else {',
    '      vec2 g = abs(fract(p.xz / 1.6) - 0.5);',
    '      float seam = smoothstep(0.497, 0.5, max(g.x, g.y)) * 0.05;',
    '      col = vec3(0.86, 0.83, 0.9) * (0.62 + 0.38 * sh) * (0.6 + 0.4 * occ) * (1.0 - seam);',
    '      col = mix(col, FOG, smoothstep(5.0, 26.0, t));',
    '    }',
    '  } else if (hit == 0){',
    '    col = mix(FOG, FOG * 0.9, clamp(rd.y, 0.0, 1.0));',
    '  }',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var FACES = [
    { n: [0, 0, 1], name: 'a colonnade' },
    { n: [1, 0, 0], name: 'a sea at night' },
    { n: [0, 0, -1], name: 'a snowfield' },
    { n: [-1, 0, 0], name: 'a ringed planet' }
  ];

  var room = {
    id: 'box', heavy: true, scale: 0.8,
    init: function (sec) {
      var self = this;
      this.sec = sec;
      this.canvas = sec.querySelector('canvas');
      this.stage = sec.querySelector('.stage');
      this.out = sec.querySelector('[data-out="face"]');
      this.sh = M.Shader(this.canvas, FS);
      if (M.coarse) this.scale = 0.55;
      this.yaw = 0.62; this.pitch = 0.26; this.vy = 0;
      this.spin = !M.reduce;
      this.lastName = '';
      var spinBtn = sec.querySelector('[data-act="spin"]');
      spinBtn.setAttribute('aria-pressed', this.spin ? 'true' : 'false');
      spinBtn.addEventListener('click', function () {
        self.spin = !self.spin;
        spinBtn.setAttribute('aria-pressed', self.spin ? 'true' : 'false');
        spinBtn.textContent = self.spin ? 'Slowly turning' : 'Standing still';
      });
      if (!this.spin) spinBtn.textContent = 'Standing still';
      this.drag = M.drag(this.stage, {
        start: function () { M.used(sec); },
        move: function (dx, dy) { self.yaw -= dx * 0.006; self.pitch = M.clamp(self.pitch + dy * 0.004, 0.06, 1.25); self.vy = -dx * 0.3; },
        key: function (x, y) { self.yaw -= x * 0.15; self.pitch = M.clamp(self.pitch + y * 0.08, 0.06, 1.25); M.used(sec); }
      });
      this.resize();
    },
    resize: function () { M.fit(this.canvas, this.scale); },
    frame: function (t, dt) {
      var s = this;
      if (!s.drag.active) { s.yaw += (s.spin ? 0.09 : 0) * dt + s.vy * 0.02 * dt; s.vy *= Math.exp(-2 * dt); }
      var c = s.canvas, aspect = c.width / c.height, wide = aspect > 1.25;
      var dist = wide ? 4.6 : 5.0 / Math.min(1, aspect + 0.2);
      var tgt = [0, 0.92, 0];
      var cam = [tgt[0] + dist * Math.sin(s.yaw) * Math.cos(s.pitch), tgt[1] + dist * Math.sin(s.pitch), tgt[2] + dist * Math.cos(s.yaw) * Math.cos(s.pitch)];
      var shift = wide ? Math.min(aspect * 0.22, 0.5) : 0;
      s.sh.draw(function (gl, u) {
        gl.uniform3fv(u.uCam, cam);
        gl.uniform3fv(u.uTarget, tgt);
        gl.uniform1f(u.uTime, t);
        gl.uniform1f(u.uShift, shift);
        gl.uniform1f(u.uPitch, s.pitch);
      });
      var dx = Math.sin(s.yaw), dz = Math.cos(s.yaw), best = FACES[0], bd = -2;
      FACES.forEach(function (f) { var d = f.n[0] * dx + f.n[2] * dz; if (d > bd) { bd = d; best = f; } });
      var name = s.pitch > 0.95 ? 'a well with no bottom' : best.name;
      if (name !== s.lastName) { s.lastName = name; s.out.textContent = name; }
    }
  };
  M.register(room);
})();
