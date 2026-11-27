/*
  meniscus.js — a liquid surface on the straight edge between a night section and
  the page. FX.meniscus.mount(el, { side: 'bottom' | 'top' }) -> { destroy() }

  The night section is treated as a wide, shallow tank of something dense. Its
  surface sits a little past the section's edge and is a 1D chain of nodes
  (spring to rest + neighbour coupling + damping, fixed 60 Hz step). Scrolling
  makes the liquid lag the page; on fine pointers, moving across the surface
  line nudges it locally. At both walls the surface climbs slightly (a static
  contact-angle upturn), and a faint highlight runs along it.

  The canvas lives in a zero-height wrapper beside `el`, not inside it (the hero
  clips its overflow). The loop sleeps when the surface is still, off screen,
  or in a hidden tab; with motion off it draws the flat surface once.
*/
(function () {
  'use strict';
  const FX = (window.FX = window.FX || {});

  const STYLE_ID = 'fx-meniscus-style';
  const CANVAS_H = 32;   // css px
  const REST = 14;       // rest level, px past the edge (tube.js knows this number too)
  const MAX_D = 12;      // displacement clamp
  const SPACING = 24;    // px per node
  const WALL_UP = 2;     // contact-angle climb at each wall: barely there, or it reads as a rounded corner
  const WALL_W = 90;     // over this many px
  const HI_FADE = 120;   // the highlight fades out over this many px at each end
  const STEP = 1 / 60;

  // Dense, heavy and quickly damped: a low natural frequency, slow lateral waves.
  const K = 26;          // spring to rest (1/s^2)  ~0.8 Hz
  const C = 170;         // neighbour coupling (1/s^2), waves ~13 nodes/s
  const DAMP = 3.2;      // 1/s
  const SCROLL_GAIN = 0.022;
  const POINTER_GAIN = 0.05;

  const CSS = `
.fxm{position:relative;z-index:1;height:0;margin:0;padding:0;border:0;pointer-events:none}
.fxm canvas{position:absolute;left:0;width:100%;height:${CANVAS_H}px;display:block;pointer-events:none}
.fxm[data-side="bottom"] canvas{top:-1px}
.fxm[data-side="top"] canvas{bottom:-1px}
@media print{.fxm{display:none!important}}
`;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  let live = 0; // mounted instances (the style tag goes with the last one)

  FX.meniscus = {
    mount(el, opts) {
      if (!el || !el.parentNode) return { destroy() {} };
      injectStyle();
      live++;
      const side = opts && opts.side === 'top' ? 'top' : 'bottom';
      const root = document.documentElement;
      const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
      const mqFine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
      const motionOff = () => mqReduce.matches || root.classList.contains('motion-off');

      const wrap = document.createElement('div');
      wrap.className = 'fxm';
      wrap.setAttribute('data-side', side);
      wrap.setAttribute('aria-hidden', 'true');
      const cv = document.createElement('canvas');
      wrap.appendChild(cv);
      el.parentNode.insertBefore(wrap, side === 'bottom' ? el.nextSibling : el);
      const ctx = cv.getContext('2d');

      // ---- state --------------------------------------------------------------
      let W = 0, dpr = 1, n = 0;
      let d = new Float32Array(0), v = new Float32Array(0), acc = new Float32Array(0);
      let fill = '#050403', hi = 'rgb(242,169,59)', hiAlpha = 0.25;
      let raf = 0, last = 0, lag = 0, quiet = 0;
      let visible = true, destroyed = false;
      let lastScroll = window.scrollY || 0;
      let surfDocY = 0;      // the rest surface, in document y (for pointer hits)
      let px = null, py = 0, pt = 0;

      // canvas y of the rest surface
      const restY = side === 'bottom' ? 1 + REST : CANVAS_H - 1 - REST;

      function readColours() {
        const bg = getComputedStyle(el).backgroundColor;
        if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) fill = bg;
        // resolve var(--accent-night) to something canvas understands; scent.js changes it
        cv.style.color = 'var(--accent-night, #f2a93b)';
        hi = getComputedStyle(cv).color || hi;
        // over a dark page the highlight would outline the tank like a panel: keep it fainter
        hiAlpha = lum(getComputedStyle(root).backgroundColor) < 0.2 ? 0.13 : 0.25;
      }
      function lum(c) {
        const m = /rgba?\(([^)]+)\)/.exec(c || '');
        if (!m) return 1;
        const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
        return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255;
      }
      function withAlpha(c, a) {
        const m = /rgba?\(([^)]+)\)/.exec(c || '');
        if (!m) return c;
        const p = m[1].split(/[\s,\/]+/).filter(Boolean).slice(0, 3);
        return `rgba(${p.join(',')},${a})`;
      }

      function resize() {
        const r = wrap.getBoundingClientRect();
        const w = Math.max(1, Math.round(r.width));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(CANVAS_H * dpr);
        surfDocY = r.top + (window.scrollY || 0) + (side === 'bottom' ? REST : -REST);
        if (w !== W) {
          // resample the chain so a resize mid-wave keeps its shape
          const nn = clamp(Math.round(w / SPACING) + 1, 24, 96);
          const nd = new Float32Array(nn), nv = new Float32Array(nn);
          for (let i = 0; i < nn; i++) {
            if (!n) break;
            const f = i * (n - 1) / (nn - 1), i0 = Math.floor(f), i1 = Math.min(n - 1, i0 + 1), t = f - i0;
            nd[i] = d[i0] + (d[i1] - d[i0]) * t;
            nv[i] = v[i0] + (v[i1] - v[i0]) * t;
          }
          d = nd; v = nv; acc = new Float32Array(nn); n = nn; W = w;
        }
        draw();
      }

      // ---- simulation -----------------------------------------------------------
      function step() {
        for (let i = 0; i < n; i++) {
          const l = d[i > 0 ? i - 1 : i], r = d[i < n - 1 ? i + 1 : i]; // free ends
          acc[i] = -K * d[i] + C * (l + r - 2 * d[i]) - DAMP * v[i];
        }
        for (let i = 0; i < n; i++) {
          v[i] += acc[i] * STEP;
          let x = d[i] + v[i] * STEP;
          // a soft wall at ±MAX_D, so a hard flick saturates instead of clipping
          if (x > MAX_D) { x = MAX_D; if (v[i] > 0) v[i] *= -0.2; }
          else if (x < -MAX_D) { x = -MAX_D; if (v[i] < 0) v[i] *= -0.2; }
          d[i] = x;
        }
      }
      function energy() {
        let e = 0;
        for (let i = 0; i < n; i++) e += K * d[i] * d[i] + v[i] * v[i];
        return e / Math.max(1, n);
      }

      // ---- drawing --------------------------------------------------------------
      function surfaceY(i, x) {
        // static wall climb: the surface turns away from the bulk near each wall
        const dw = Math.min(x, W - x);
        const up = dw < WALL_W ? WALL_UP * Math.pow(1 - dw / WALL_W, 2) : 0;
        const out = side === 'bottom' ? 1 : -1;
        return restY + d[i] + out * up;
      }
      function draw(flat) {
        if (!n) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, CANVAS_H);
        // sample finer than the node chain near the walls so the upturn is smooth
        const xs = [], ys = [];
        const step = W / (n - 1);
        for (let i = 0; i < n; i++) {
          const x = i * step;
          xs.push(x); ys.push(flat ? surfaceYFlat(x) : surfaceY(i, x));
        }
        const path = new Path2D();
        path.moveTo(xs[0], ys[0]);
        // quadratic through midpoints: smooth, passes near every node
        for (let i = 1; i < n - 1; i++) {
          const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[i] + ys[i + 1]) / 2;
          path.quadraticCurveTo(xs[i], ys[i], mx, my);
        }
        path.lineTo(xs[n - 1], ys[n - 1]);

        const body = new Path2D(path);
        const edge = side === 'bottom' ? 0 : CANVAS_H;
        body.lineTo(W, edge); body.lineTo(0, edge); body.closePath();
        ctx.fillStyle = fill;
        ctx.fill(body);

        // the highlight fades to nothing towards the walls, so the ends never outline a corner
        const g = ctx.createLinearGradient(0, 0, W, 0);
        const f = clamp(HI_FADE / W, 0, 0.5);
        const on = withAlpha(hi, hiAlpha), off = withAlpha(hi, 0);
        g.addColorStop(0, off); g.addColorStop(f, on); g.addColorStop(1 - f, on); g.addColorStop(1, off);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.stroke(path);
      }
      function surfaceYFlat(x) {
        const dw = Math.min(x, W - x);
        const up = dw < WALL_W ? WALL_UP * Math.pow(1 - dw / WALL_W, 2) : 0;
        return restY + (side === 'bottom' ? 1 : -1) * up;
      }

      // ---- loop -----------------------------------------------------------------
      function frame(now) {
        raf = 0;
        if (destroyed || !visible || document.hidden) return;
        if (motionOff()) { sleepStatic(); return; } // switched off mid-wave: settle flat, no loop
        // fixed steps against real elapsed time; catch-up capped at 0.25s (15 steps)
        lag += Math.min(0.25, Math.max(0, (now - last) / 1000));
        last = now;
        while (lag >= STEP) { step(); lag -= STEP; }
        draw();
        if (energy() < 0.05) {
          if (++quiet > 20) { for (let i = 0; i < n; i++) { d[i] = 0; v[i] = 0; } draw(); return; } // asleep
        } else quiet = 0;
        raf = requestAnimationFrame(frame);
      }
      function wake() {
        if (raf || destroyed || !visible || document.hidden || motionOff()) return;
        readColours(); // cheap, and keeps up with scent.js changing the accent
        quiet = 0; lag = 0; last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      function sleepStatic() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        for (let i = 0; i < n; i++) { d[i] = 0; v[i] = 0; }
        readColours();
        draw(true);
      }

      // ---- input ----------------------------------------------------------------
      let phase = Math.random() * 10;
      function onScroll() {
        const y = window.scrollY || 0;
        const ds = y - lastScroll;
        lastScroll = y;
        if (!ds || !visible || motionOff()) return;
        // the liquid lags the page: scrolling down leaves the surface low for a moment.
        // A gentle, slowly drifting variation along the surface keeps it from moving as a slab.
        const g = clamp(ds, -160, 160) * SCROLL_GAIN;
        phase += 0.13;
        for (let i = 0; i < n; i++) {
          const k = 1 + 0.35 * Math.sin(i * 0.41 + phase) + 0.2 * Math.sin(i * 0.17 - phase * 0.7);
          v[i] += g * k * 10;
        }
        wake();
      }

      function onPointer(e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (!mqFine.matches || !visible || motionOff() || !n) return;
        const now = e.timeStamp || performance.now();
        const sy = surfDocY - (window.scrollY || 0); // the surface line in viewport y
        const x = e.clientX, y = e.clientY;
        if (px !== null && now - pt < 120) {
          const dt = Math.max(8, now - pt) / 1000;
          const vy = (y - py) / dt, vx = (x - px) / dt;
          const crossed = (py - sy) * (y - sy) <= 0;
          const near = Math.abs(y - sy) < 22;
          if (crossed || near) {
            const r = wrap.getBoundingClientRect();
            const fi = clamp((x - r.left) / Math.max(1, W) * (n - 1), 0, n - 1);
            // mostly the vertical speed pushes; sliding along the line drags a little
            const push = clamp(vy * 0.6 + Math.abs(vx) * 0.12 * Math.sign(vy || 1), -2400, 2400) * POINTER_GAIN * (crossed ? 1 : 0.5);
            const sig = 1.6;
            const i0 = Math.max(0, Math.floor(fi - 4)), i1 = Math.min(n - 1, Math.ceil(fi + 4));
            for (let i = i0; i <= i1; i++) {
              const dd = (i - fi) / sig;
              v[i] += push * Math.exp(-0.5 * dd * dd);
            }
            wake();
          }
        }
        px = x; py = y; pt = now;
      }

      function onMotion() {
        if (motionOff()) sleepStatic();
        else { readColours(); draw(); }
      }
      function onTheme() { readColours(); if (motionOff()) draw(true); else { draw(); wake(); } }
      function onVisibility() { if (!document.hidden && energy() > 0.05) wake(); }

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('themechange', onTheme);
      document.addEventListener('motionchange', onMotion);
      document.addEventListener('visibilitychange', onVisibility);
      if (mqReduce.addEventListener) mqReduce.addEventListener('change', onMotion);

      let ro = null, io = null, rt = 0;
      const scheduleResize = () => { if (!rt) rt = requestAnimationFrame(() => { rt = 0; if (!destroyed) resize(); }); };
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(scheduleResize);
        ro.observe(wrap);
        ro.observe(document.body); // the wrapper's document y moves when content above it grows
      } else window.addEventListener('resize', scheduleResize, { passive: true });
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(ents => {
          visible = ents[ents.length - 1].isIntersecting;
          if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
          else if (visible && energy() > 0.05) wake();
        });
        io.observe(cv);
      }

      readColours();
      resize();
      if (motionOff()) draw(true);

      return {
        destroy() {
          destroyed = true;
          if (raf) cancelAnimationFrame(raf);
          if (rt) cancelAnimationFrame(rt);
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('pointermove', onPointer);
          window.removeEventListener('resize', scheduleResize);
          document.removeEventListener('themechange', onTheme);
          document.removeEventListener('motionchange', onMotion);
          document.removeEventListener('visibilitychange', onVisibility);
          if (mqReduce.removeEventListener) mqReduce.removeEventListener('change', onMotion);
          if (ro) ro.disconnect();
          if (io) io.disconnect();
          wrap.remove();
          if (--live <= 0) { live = 0; const st = document.getElementById(STYLE_ID); if (st) st.remove(); }
        }
      };
    }
  };
})();
