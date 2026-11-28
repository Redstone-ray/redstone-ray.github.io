/*
  wipe.js — project pages open the way a viscous-fingering front grows.
  Not a mounted toy: an API used by the project view.

    FX.wipe.open(el, { x, y })  -> Promise  reveal el through a bloom growing from viewport point (x, y)
    FX.wipe.close(el, { x, y }) -> Promise  the same bloom retracts into (x, y); el ends clipped to nothing
    FX.wipe.clear(el)                       remove every visible trace (clip-path, rim canvas, running state)
    FX.wipe.cancel(el)                      jump the running animation to its end state and resolve it

  el is a full-viewport fixed element (the project <dialog>). Each frame sets
  el.style.clipPath to a polygon in el's own box:

    r(θ, s) = R(s) · (1 + A(s) · f(θ))

  f is a seeded sum of sinusoids (a primary petal count, a tip-splitting
  harmonic and a slow asymmetry), normalised to [-1, 1]. Early on A ≈ 0 so the
  front is a near-circle; fingers develop through the middle; by the end the
  innermost trough has passed every corner and the clip-path is removed.

  A thin accent line rides just inside the front (a canvas inside el), fading out
  over the last third. close() replays the last open's seed backwards, faster.
  Motion off: both resolve at once and leave no clip-path.
*/
(function () {
  'use strict';
  const FX = (window.FX = window.FX || {});

  const N = 160;                // polygon vertices
  const A_MAX = 0.30;           // peak finger amplitude
  const A_END = 0.12;           // amplitude left when the front leaves the screen
  const OPEN_MS = 900, OPEN_MS_NARROW = 700, CLOSE_MS = 620;
  const RIM_W = 2, RIM_INSET = 1.5;

  const runs = new WeakMap();   // el -> running animation
  const seeds = new WeakMap();  // el -> seed of the last open (close mirrors it)

  const reduced = function () {
    return (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      document.documentElement.classList.contains('motion-off');
  };
  const clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const smooth = function (a, b, v) { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // cubic-bezier(x1, y1, x2, y2) as a function of t, like CSS timing functions.
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = function (t) { return ((ax * t + bx) * t + cx) * t; };
    const sy = function (t) { return ((ay * t + by) * t + cy) * t; };
    const dx = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x, d = dx(t);
        if (Math.abs(e) < 1e-5) break;
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      if (t < 0 || t > 1 || Math.abs(sx(t) - x) > 1e-3) { // Newton wandered: bisect
        let lo = 0, hi = 1; t = x;
        for (let i = 0; i < 24; i++) { if (sx(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return sy(t);
    };
  }
  // Open: a slow injection start, steady growth, a soft finish.
  const EASE_OPEN = bezier(0.5, 0.02, 0.22, 1);
  // Close: lets go gently, then drains into the point.
  const EASE_CLOSE = bezier(0.45, 0, 0.6, 1);

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The angular profile f(θ) sampled at the N vertex angles, max |f| = 1.
  function profile(seed) {
    const r = rng(seed);
    const n = 5 + Math.floor(r() * 5);               // primary petals: 5–9
    const p1 = r() * Math.PI * 2;
    const split = 0.18 + r() * 0.16;                 // tip-splitting: dents each petal's tip
    const k = 2 + Math.floor(r() * 2);               // slow asymmetry, so no two petals match
    const pk = r() * Math.PI * 2;
    const ak = 0.16 + r() * 0.12;
    const m = 3 * n + (r() < 0.5 ? -1 : 1);          // a faint high harmonic: uneven fringes
    const pm = r() * Math.PI * 2;
    const am = 0.06 + r() * 0.05;
    const f = new Float32Array(N);
    let max = 0;
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const u = n * th + p1;
      // Petal strength varies around the ring, as real fingers do.
      const env = 1 + 0.28 * Math.cos(th * 1 + pk * 1.7);
      let v = env * (Math.cos(u) - split * Math.cos(2 * u)) + ak * Math.cos(k * th + pk) + am * Math.cos(m * th + pm);
      f[i] = v;
      if (Math.abs(v) > max) max = Math.abs(v);
    }
    for (let i = 0; i < N; i++) f[i] /= max || 1;
    return f;
  }

  const COS = new Float32Array(N), SIN = new Float32Array(N);
  for (let i = 0; i < N; i++) { COS[i] = Math.cos((i / N) * Math.PI * 2); SIN[i] = Math.sin((i / N) * Math.PI * 2); }

  // Shape parameter s in [0, 1]: s = 0 is a point, s = 1 covers every corner.
  function amp(s) { return A_MAX * smooth(0.06, 0.5, s) * (1 - (1 - A_END / A_MAX) * smooth(0.62, 1, s)); }

  function points(run, s, inset) {
    const R = run.rEnd * s, A = amp(s), f = run.f, out = new Array(N);
    for (let i = 0; i < N; i++) {
      // The finger amplitude grows with R, so tips lead and troughs lag.
      const r = Math.max(0, R * (1 + A * f[i]) - inset);
      out[i] = [run.cx + r * COS[i], run.cy + r * SIN[i]];
    }
    return out;
  }

  function polygon(pts) {
    let s = 'polygon(';
    for (let i = 0; i < pts.length; i++) s += (i ? ',' : '') + pts[i][0].toFixed(1) + 'px ' + pts[i][1].toFixed(1) + 'px';
    return s + ')';
  }

  /* -------- rim -------- */
  function accentFor(el) {
    const cs = getComputedStyle(el);
    // A light ink colour means el is a dark surface.
    const m = (cs.color || '').match(/\d+(\.\d+)?/g);
    const dark = m && m.length >= 3 && (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) > 140;
    const night = cs.getPropertyValue('--accent-night').trim();
    const day = cs.getPropertyValue('--accent').trim();
    return (dark && night) || day || night || '#e8962c';
  }

  function makeRim(el) {
    const c = document.createElement('canvas');
    c.className = 'fx-wipe-rim';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none;display:block;margin:0;padding:0;border:0';
    const w = window.innerWidth, h = window.innerHeight;
    // 1x, whatever the screen. The canvas is redrawn and re-uploaded to the GPU on
    // every frame; at 2x on a laptop that's ~6M pixels a frame, which alone dropped
    // the bloom to 60 fps (worst from the first tile, where the front is longest).
    // A 2px line loses almost nothing at 1x.
    const dpr = 1;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    el.appendChild(c);
    const ctx = c.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, ctx: ctx, w: w, h: h, color: accentFor(el) };
  }

  function drawRim(run, s, alpha) {
    const rim = run.rim;
    if (!rim || !rim.ctx) return;
    const ctx = rim.ctx;
    ctx.clearRect(0, 0, rim.w, rim.h);
    // Faded out: drop the canvas so the rest of the move uploads nothing.
    if (alpha <= 0.01 && s > 0.5) { removeRim(run); return; }
    if (alpha <= 0.01 || s <= 0) return;
    // The canvas sits in the viewport; the clip polygon is in el's box.
    const pts = points(run, s, RIM_INSET + RIM_W / 2);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = pts[i][0] + run.ox, y = pts[i][1] + run.oy;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rim.color;
    // a faint soft glow, then the line
    ctx.globalAlpha = alpha * 0.16;
    ctx.lineWidth = RIM_W * 4;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = RIM_W;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /* -------- runs -------- */
  function removeRim(run) {
    if (run && run.rim && run.rim.c.parentNode) run.rim.c.parentNode.removeChild(run.rim.c);
    if (run) run.rim = null;
  }

  // Stop a run. endState: 'open' clears the clip, 'closed' clips to nothing, null leaves the frame as is.
  function stop(el, run, endState) {
    if (!run || run.done) return;
    run.done = true;
    if (run.raf) cancelAnimationFrame(run.raf);
    clearTimeout(run.safety);
    removeRim(run);
    if (endState === 'open') el.style.clipPath = '';
    else if (endState === 'closed') el.style.clipPath = 'circle(0px at ' + run.cx.toFixed(1) + 'px ' + run.cy.toFixed(1) + 'px)';
    if (runs.get(el) === run) runs.delete(el);
    run.resolve();
  }

  function start(el, opts, dir) {
    const o = opts || {};
    const prev = runs.get(el);
    // Pick up from where a running animation is, so reversing mid-way doesn't jump.
    let from = dir === 'open' ? 0 : 1;
    if (prev && !prev.done) { from = prev.s; stop(el, prev, null); }

    return new Promise(function (resolve) {
      if (!el || !el.style) { resolve(); return; }
      if (reduced()) { el.style.clipPath = ''; resolve(); return; }

      const run = { done: false, raf: 0, safety: 0, rim: null, s: from, dir: dir, resolve: resolve };
      try {
        let seed = seeds.get(el);
        if (dir === 'open' || seed == null) { seed = (Math.random() * 4294967296) >>> 0; seeds.set(el, seed); }
        run.f = profile(seed);

        const b = el.getBoundingClientRect();
        const vw = window.innerWidth, vh = window.innerHeight;
        const x = isFinite(o.x) ? +o.x : vw / 2, y = isFinite(o.y) ? +o.y : vh / 2;
        const w = b.width || vw, h = b.height || vh;
        run.ox = b.left; run.oy = b.top;
        run.cx = x - b.left; run.cy = y - b.top;
        // The innermost trough at the end (R · (1 − A_END)) must clear the farthest corner.
        const far = Math.max(Math.hypot(run.cx, run.cy), Math.hypot(w - run.cx, run.cy), Math.hypot(run.cx, h - run.cy), Math.hypot(w - run.cx, h - run.cy));
        run.rEnd = (far + 2) / (1 - A_END);

        const full = dir === 'open' ? (vw < 700 ? OPEN_MS_NARROW : OPEN_MS) : CLOSE_MS;
        // A partial run (reversing mid-way) takes its share of the time.
        const span = dir === 'open' ? 1 - from : from;
        const dur = Math.max(120, full * span);
        const ease = dir === 'open' ? EASE_OPEN : EASE_CLOSE;
        run.rim = makeRim(el);
        runs.set(el, run);

        const t0 = performance.now();
        const frame = function (now) {
          if (run.done) return;
          try {
            const t = clamp01((now - t0) / dur);
            const e = ease(t);
            const s = dir === 'open' ? from + (1 - from) * e : from * (1 - e);
            run.s = s;
            el.style.clipPath = polygon(points(run, s, 0));
            // The rim lives while the fingers form, then fades. Opening, it's gone by
            // 60% of the move: the late, near-full-screen frames are the costly ones,
            // and painting a screen-sized canvas then dropped them to 60 fps.
            drawRim(run, s, dir === 'open' ? 1 - smooth(0.35, 0.6, t) : 1 - smooth(2 / 3, 1, t));
            if (t >= 1) { stop(el, run, dir === 'open' ? 'open' : 'closed'); return; }
            run.raf = requestAnimationFrame(frame);
          } catch (err) {
            stop(el, run, 'open'); // never leave a clip-path behind
          }
        };
        frame(t0);
        // rAF sleeps in background tabs: make sure the promise still settles.
        run.safety = setTimeout(function () { stop(el, run, dir === 'open' ? 'open' : 'closed'); }, dur + 500);
      } catch (err) {
        stop(el, run, 'open');
        el.style.clipPath = '';
        resolve();
      }
    });
  }

  FX.wipe = {
    open: function (el, opts) { return start(el, opts, 'open'); },
    close: function (el, opts) { return start(el, opts, 'close'); },
    cancel: function (el) {
      const run = el && runs.get(el);
      if (run) stop(el, run, endFor(run));
    },
    clear: function (el) {
      if (!el) return;
      const run = runs.get(el);
      if (run) stop(el, run, null);
      el.style.clipPath = '';
      const left = el.querySelectorAll(':scope > .fx-wipe-rim');
      for (let i = 0; i < left.length; i++) left[i].remove();
      // The seed stays (invisible) so a later close still mirrors the last open.
    }
  };

  function endFor(run) { return run.dir === 'open' ? 'open' : 'closed'; }
})();
