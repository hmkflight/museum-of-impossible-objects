/* The Museum of Impossible Objects — shared machinery.
   Classic script (no modules) so the page also opens straight from disk. */
(function () {
  'use strict';

  var M = (window.MIO = {});
  M.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  M.coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  M.rooms = [];
  M.register = function (def) { M.rooms.push(def); };

  M.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  M.lerp = function (a, b, t) { return a + (b - a) * t; };
  M.damp = function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); };
  M.smooth = function (a, b, x) { var t = M.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  M.dpr = function () { return Math.min(window.devicePixelRatio || 1, 2); };

  /* Size a canvas to its box. scale < 1 renders fewer pixels for heavy shaders. */
  M.fit = function (canvas, scale) {
    var r = canvas.getBoundingClientRect();
    var s = M.dpr() * (scale || 1);
    var w = Math.max(2, Math.round(r.width * s));
    var h = Math.max(2, Math.round(r.height * s));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      return true;
    }
    return false;
  };

  /* ---------------- WebGL2 ---------------- */
  M.gl = function (canvas, opts) {
    var o = {
      antialias: false, alpha: false, depth: false, stencil: false,
      premultipliedAlpha: true, preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    };
    if (opts) for (var k in opts) o[k] = opts[k];
    var gl = null;
    try { gl = canvas.getContext('webgl2', o); } catch (e) { gl = null; }
    if (!gl) throw new Error('WebGL2 unavailable');
    return gl;
  };

  M.program = function (gl, vs, fs) {
    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        var log = gl.getShaderInfoLog(s);
        console.error(log + '\n' + src.split('\n').map(function (l, i) { return (i + 1) + ': ' + l; }).join('\n'));
        throw new Error('Shader failed to compile: ' + log);
      }
      return s;
    }
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {};
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
    }
    return { p: p, u: u };
  };

  M.QUAD_VS = '#version 300 es\nin vec2 a;\nout vec2 vUv;\nvoid main(){ vUv = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';

  /* A full-screen fragment shader on one canvas. */
  M.Shader = function (canvas, fs, opts) {
    var gl = M.gl(canvas, opts);
    var prog = M.program(gl, M.QUAD_VS, fs);
    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog.p, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return {
      gl: gl,
      u: prog.u,
      draw: function (set) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog.p);
        gl.uniform2f(prog.u.uRes, canvas.width, canvas.height);
        if (set) set(gl, prog.u);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }
    };
  };

  /* ---------------- Pointer drag with inertia ---------------- */
  M.drag = function (el, h) {
    var active = false, lx = 0, ly = 0, id = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      active = true; id = e.pointerId; lx = e.clientX; ly = e.clientY;
      try { el.setPointerCapture(id); } catch (err) {}
      if (h.start) h.start(e);
    });
    el.addEventListener('pointermove', function (e) {
      if (h.hover) h.hover(e);
      if (!active || e.pointerId !== id) return;
      var dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (h.move) h.move(dx, dy, e);
    });
    function end(e) {
      if (!active || (e && e.pointerId !== id)) return;
      active = false;
      if (h.end) h.end(e);
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    if (h.key) {
      el.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!k) return;
        e.preventDefault();
        h.key(k[0], k[1]);
      });
    }
    return { get active() { return active; } };
  };

  /* Hide a room's "how to look" hint after the first real interaction. */
  M.used = function (section) {
    var hint = section.querySelector('.hint');
    if (hint) hint.classList.add('gone');
  };

  /* Toggle-button group: one pressed at a time. */
  M.chips = function (container, onPick) {
    var buttons = Array.prototype.slice.call(container.querySelectorAll('[data-pick]'));
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        onPick(b.getAttribute('data-pick'), b);
      });
    });
  };
})();
