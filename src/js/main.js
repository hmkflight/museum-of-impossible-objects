/* The Museum of Impossible Objects — the attendant.
   Wakes each room just before you reach it, runs only the rooms you can see,
   and turns the lights down on heavy rooms if the machine is struggling. */
(function () {
  'use strict';
  var M = window.MIO;
  var byId = {};
  M.rooms.forEach(function (r) { byId[r.id] = r; });

  var live = [];
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-room]'));

  function wake(sec) {
    var room = byId[sec.getAttribute('data-room')];
    if (!room || room.ready || room.failed) return;
    try {
      room.init(sec);
      room.ready = true;
      room.visible = true;
      room.ema = 16;
      room.sec = sec;
      live.push(room);
      var stage = sec.querySelector('.stage');
      if (stage && sec.querySelector('.hint')) stage.classList.add('grab');
    } catch (err) {
      room.failed = true;
      sec.classList.add('no-gl');
      if (window.console) console.warn('[museum] ' + room.id + ': ' + err.message);
    }
  }

  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { wake(e.target); near.unobserve(e.target); } });
    }, { rootMargin: '400px 0px' });
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var room = byId[e.target.getAttribute('data-room')];
        if (room) room.visible = e.isIntersecting;
      });
    }, { rootMargin: '60px 0px' });
    sections.forEach(function (s) { near.observe(s); seen.observe(s); });
  } else {
    sections.forEach(wake);
  }

  /* ---- one clock for the whole building ---- */
  var last = 0, paused = false, t = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (paused) { last = now; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    t += dt;
    for (var i = 0; i < live.length; i++) {
      var r = live[i];
      if (!r.visible || !r.frame) continue;
      var t0 = performance.now();
      try { r.frame(t, dt); } catch (err) {
        r.frame = null; r.sec.classList.add('no-gl');
        if (window.console) console.warn('[museum] ' + r.id + ': ' + err.message);
        continue;
      }
      if (r.heavy) {
        /* GPU time does not show up here directly, so watch the whole frame interval instead */
        var gap = now - (r.lastNow || now);
        if (gap > 0 && gap < 120) r.ema = r.ema * 0.94 + gap * 0.06;
        r.lastNow = now;
        r.cpu = performance.now() - t0;
        r.cool = Math.max(0, (r.cool || 0) - dt);
        if (r.ema > 26 && r.cool === 0 && r.scale > 0.36) {
          r.scale = Math.max(0.35, r.scale * 0.85);
          r.cool = 1.2;
          r.ema = 18;
          if (r.resize) r.resize();
        }
      }
    }
  }
  requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', function () { paused = document.hidden; });

  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { live.forEach(function (r) { if (r.resize) r.resize(); }); }, 120);
  });

  /* ---- where am I ---- */
  var now = document.getElementById('whereNow');
  var all = Array.prototype.slice.call(document.querySelectorAll('section[data-name]'));
  if (now && 'IntersectionObserver' in window) {
    var where = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var name = e.target.getAttribute('data-name');
        var ink = getComputedStyle(e.target).getPropertyValue('--title').trim();
        if (ink) document.documentElement.style.setProperty('--mast', ink);
        var wall = getComputedStyle(e.target).getPropertyValue('--wall').trim();
        if (wall) document.documentElement.style.setProperty('--mast-wall', wall);
        var parts = name.split(' · ');
        now.innerHTML = parts.length > 1 ? '<b>' + parts[0] + '</b> · ' + parts.slice(1).join(' · ') : name;
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    all.forEach(function (s) { where.observe(s); });
  }

  /* ---- the room index ---- */
  var dlg = document.getElementById('roomIndex');
  var open = document.getElementById('openIndex');
  var close = document.getElementById('closeIndex');
  if (dlg && open) {
    open.addEventListener('click', function () {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
    if (close) close.addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
      if (e.target.closest && e.target.closest('a')) dlg.close();
    });
  }
})();
