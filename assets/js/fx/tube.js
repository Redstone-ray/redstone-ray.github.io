/*
  tube.js — the plumbing: a hairline glass capillary from the hero's cue, down the
  left gutter past every section heading, to a nozzle beside "Say hi" in the footer.
  FX.tube.mount(document.body, {}) -> { destroy(), refresh() }

  The route is read from [data-port] elements in document order:
    source (.hero__cue)  ->  stop (section headings)  ->  sink (#ft-mail)
  Amber liquid fills the tube up to a front that follows the scroll position
  (a critically damped spring, so it flows instead of snapping). As the front
  passes a stop, the collar ring fills and the heading "wets" to full ink; at the
  sink, the words "Say hi" fill from the bottom up.

  Everything is drawn in one absolutely positioned SVG over the whole document.
  The route is built from axis-aligned runs and quarter-circle bends, so lengths
  and positions along it are exact (no sampling of the DOM path needed); the
  liquid path gets pathLength = our own total so dash units match.
*/
(function () {
  'use strict';
  const FX = (window.FX = window.FX || {});

  const STYLE_ID = 'fx-tube-style';
  const NS = 'http://www.w3.org/2000/svg';
  const BEND_R = 12;        // bend radius of the glass
  const DROP = 10;          // the droplet that sits at the source at scroll 0
  const PROBE = 0.62;       // the front sits at this fraction of the viewport
  const OMEGA = 7.5;        // spring stiffness (rad/s), critically damped
  const VMAX = 2800;        // px/s speed cap so a long jump still flows
  const MENISCUS_REST = 14; // fx/meniscus.js extends the night colour this far past the edge

  const SUPPORTS_CLIP = '(-webkit-background-clip:text) or (background-clip:text)';
  const CSS = `
.fxtube{position:absolute;left:0;top:0;z-index:40;display:block;overflow:visible;pointer-events:none;max-width:none}
.fxtube *{pointer-events:none}
.fxtube-glass{fill:none;stroke-width:var(--tube-w,1.5px);stroke-linecap:round;stroke-linejoin:round}
.fxtube-liq{fill:none;stroke-width:2.25px;stroke-linecap:round;stroke-linejoin:round}
.fxtube-gp{stop-color:var(--tube,rgba(18,18,18,.18))}
.fxtube-gn{stop-color:rgba(243,239,231,.22)}
.fxtube-lp{stop-color:var(--liquid,var(--accent,#e8962c))}
.fxtube-ln{stop-color:var(--accent-night,#f2a93b)}
.fxtube-stub{fill:none;stroke:var(--tube,rgba(18,18,18,.18));stroke-width:var(--tube-w,1.5px);stroke-linecap:round}
.fxtube-stub.is-night{stroke:rgba(243,239,231,.22)}
.fxtube-ring{fill:transparent;stroke:var(--tube,rgba(18,18,18,.18));stroke-width:var(--tube-w,1.5px);transition:fill .6s var(--ease-fluid,ease)}
.fxtube-ring.is-full{fill:var(--liquid,var(--accent,#e8962c))}
.fxtube-ring.is-night{stroke:rgba(243,239,231,.22)}
.fxtube-ring.is-night.is-full{fill:var(--accent-night,#f2a93b)}
.fxtube-nozzle{fill:none;stroke:rgba(243,239,231,.22);stroke-width:var(--tube-w,1.5px);stroke-linejoin:round;stroke-linecap:round}
.fxtube-nozzle.is-page{stroke:var(--tube,rgba(18,18,18,.18))}
.fxtube-bead{fill:var(--liquid,var(--accent,#e8962c))}
.fxtube-bead.is-night{fill:var(--accent-night,#f2a93b)}

@property --fxtube-fill{syntax:'<percentage>';inherits:false;initial-value:0%}
.fxtube-say{--fxtube-fill:0%;transition:--fxtube-fill 1.4s var(--ease-fluid,ease)}
.fxtube-say.is-full{--fxtube-fill:100%}

@supports (${SUPPORTS_CLIP}){
  html.has-tube [data-port="stop"]{
    background-image:linear-gradient(90deg,var(--ink) 0 40%,var(--ink-3) 60% 100%);
    background-size:250% 100%;background-position:100% 0;background-repeat:no-repeat;
    -webkit-background-clip:text;background-clip:text;color:transparent;
    transition:background-position .9s var(--ease-fluid,ease)}
  html.has-tube [data-port="stop"].is-wet{background-position:0 0}
  .fxtube-say{
    background-image:linear-gradient(to top,var(--accent-night,#f2a93b) 0 var(--fxtube-fill),var(--fxtube-ink,#f3efe7) var(--fxtube-fill) 100%);
    -webkit-background-clip:text;background-clip:text;color:transparent}
}
@supports not (${SUPPORTS_CLIP}){
  html.has-tube [data-port="stop"]{color:var(--ink-3);transition:color .9s var(--ease-fluid,ease)}
  html.has-tube [data-port="stop"].is-wet{color:var(--ink)}
  .fxtube-say{transition:color 1.4s var(--ease-fluid,ease)}
  .fxtube-say.is-full{color:var(--accent-night,#f2a93b)}
}
html.motion-off.has-tube [data-port="stop"],html.motion-off .fxtube-say,html.motion-off .fxtube-ring{transition:none}
@media (prefers-reduced-motion: reduce){
  html.has-tube [data-port="stop"],.fxtube-say,.fxtube-ring{transition:none}
}
@media print{.fxtube{display:none!important}}
`;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const r2 = x => Math.round(x * 100) / 100;

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ---- route geometry ---------------------------------------------------
     A polyline of axis-aligned points becomes lines + quarter arcs. Each segment
     knows its start length, so "where along the tube is y?" and "where is the
     point at length L?" are both exact. */
  function buildRoute(pts, R) {
    // drop repeats and collinear middles
    const p = [];
    for (const q of pts) {
      const last = p[p.length - 1];
      if (last && Math.abs(last.x - q.x) < 0.5 && Math.abs(last.y - q.y) < 0.5) continue;
      p.push({ x: q.x, y: q.y });
      const n = p.length;
      if (n >= 3) {
        const a = p[n - 3], b = p[n - 2], c = p[n - 1];
        if ((Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5) || (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5)) p.splice(n - 2, 1);
      }
    }
    const segs = [];
    let d = '';
    let total = 0;
    if (p.length < 2) return { segs, d: '', total: 0, end: p[0] || { x: 0, y: 0 }, endDir: { x: 0, y: 1 } };
    const dir = (a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      return { x: dx / L, y: dy / L, L };
    };
    let cur = { x: p[0].x, y: p[0].y };
    d = `M${r2(cur.x)} ${r2(cur.y)}`;
    const line = to => {
      const L = Math.hypot(to.x - cur.x, to.y - cur.y);
      if (L > 0.01) {
        segs.push({ t: 'L', s: total, len: L, x0: cur.x, y0: cur.y, x1: to.x, y1: to.y });
        d += `L${r2(to.x)} ${r2(to.y)}`;
        total += L;
      }
      cur = { x: to.x, y: to.y };
    };
    for (let i = 1; i < p.length; i++) {
      const b = p[i];
      if (i === p.length - 1) { line(b); break; }
      const din = dir(p[i - 1], b), dout = dir(b, p[i + 1]);
      const inRoom = i === 1 ? din.L : din.L / 2;
      const outRoom = i + 1 === p.length - 1 ? dout.L : dout.L / 2;
      const r = Math.max(0, Math.min(R, inRoom, outRoom));
      const S = { x: b.x - din.x * r, y: b.y - din.y * r };
      const E = { x: b.x + dout.x * r, y: b.y + dout.y * r };
      line(S);
      if (r > 0.01) {
        const sweep = din.x * dout.y - din.y * dout.x > 0 ? 1 : 0;
        const len = Math.PI * r / 2;
        segs.push({ t: 'A', s: total, len, sx: S.x, sy: S.y, cx: S.x + dout.x * r, cy: S.y + dout.y * r, r, din, dout });
        d += `A${r2(r)} ${r2(r)} 0 0 ${sweep} ${r2(E.x)} ${r2(E.y)}`;
        total += len;
        cur = E;
      }
    }
    const last = p[p.length - 1];
    return { segs, d, total, end: last, endDir: dir(p[p.length - 2], last) };
  }

  function pointAt(route, L) {
    const segs = route.segs;
    if (!segs.length) return { x: route.end.x, y: route.end.y };
    L = clamp(L, 0, route.total);
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].s <= L) lo = m; else hi = m - 1; }
    const g = segs[lo];
    const t = g.len ? clamp((L - g.s) / g.len, 0, 1) : 0;
    if (g.t === 'L') return { x: g.x0 + (g.x1 - g.x0) * t, y: g.y0 + (g.y1 - g.y0) * t };
    const th = t * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    return { x: g.cx - g.dout.x * g.r * c + g.din.x * g.r * s, y: g.cy - g.dout.y * g.r * c + g.din.y * g.r * s };
  }

  // The route never climbs, so y(L) is non-decreasing: sample it once, then
  // invert by binary search. Returns the first length at which the tube reaches y.
  function makeLookup(route) {
    const n = Math.max(2, Math.ceil(route.total / 4) + 1);
    const ls = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const L = route.total * i / (n - 1);
      ls[i] = L;
      ys[i] = pointAt(route, L).y;
    }
    return function lenAtY(y) {
      if (y <= ys[0]) return 0;
      if (y > ys[n - 1]) return route.total;
      let lo = 0, hi = n - 1; // first i with ys[i] >= y
      while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] >= y) hi = m; else lo = m + 1; }
      if (lo === 0) return 0;
      const y0 = ys[lo - 1], y1 = ys[lo];
      const f = y1 > y0 ? (y - y0) / (y1 - y0) : 1;
      return ls[lo - 1] + (ls[lo] - ls[lo - 1]) * f;
    };
  }

  function firstLineMid(h) {
    const cs = getComputedStyle(h);
    const r = h.getBoundingClientRect();
    const fs = parseFloat(cs.fontSize) || 16;
    let lh = parseFloat(cs.lineHeight);
    if (!isFinite(lh)) lh = fs * 1.15; // 'normal'
    const top = r.top + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.borderTopWidth) || 0);
    return { y: top + Math.min(lh, r.height) / 2, x: r.left + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.borderLeftWidth) || 0), fs };
  }

  // The headline's last line box. site.js splits the h1 into word masks (.hw) that
  // do not move during the intro (their inner spans do), so prefer those; else a
  // Range over the text. Lines are grouped by top; returns { left, top, height }.
  function lastLine(h) {
    let rects = [];
    const masks = h.querySelectorAll('.hw');
    if (masks.length) rects = Array.prototype.map.call(masks, m => m.getBoundingClientRect());
    else {
      const rg = document.createRange();
      rg.selectNodeContents(h);
      rects = Array.prototype.slice.call(rg.getClientRects());
    }
    rects = rects.filter(r => r.width > 0 && r.height > 0);
    if (!rects.length) return null;
    let maxTop = -Infinity;
    for (const r of rects) maxTop = Math.max(maxTop, r.top);
    const line = rects.filter(r => r.top > maxTop - 4);
    let left = Infinity, top = Infinity, bottom = -Infinity;
    for (const r of line) { left = Math.min(left, r.left); top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); }
    if (masks.length) {
      // the masks are padded for descenders (.14em below, .08em at the sides)
      const fs = parseFloat(getComputedStyle(h).fontSize) || 40;
      left += fs * 0.08; bottom -= fs * 0.14;
    }
    return { left, top, height: bottom - top };
  }

  // The alphabetic baseline of an inline element, measured with a zero-size probe
  // (the inline box itself spans ascent to descent, not the glyphs).
  function baselineOf(node, rect) {
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;overflow:hidden';
    node.appendChild(probe);
    const y = probe.getBoundingClientRect().bottom;
    probe.remove();
    return isFinite(y) ? y : rect.bottom - rect.height * 0.22;
  }

  // How far the first glyph's ink starts right of the text box (the side bearing
  // of the big serif "S" is ~10px at 300px), from canvas text metrics.
  let measureCtx = null;
  function inkOffset(node) {
    const t = (node.textContent || '').trim().charAt(0);
    if (!t) return 0;
    try {
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      const cs = getComputedStyle(node);
      measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = measureCtx.measureText(t);
      return isFinite(m.actualBoundingBoxLeft) ? Math.max(0, -m.actualBoundingBoxLeft) : 0;
    } catch (e) { return 0; }
  }

  let mounted = null;

  FX.tube = {
    mount(host, opts) {
      if (mounted) return mounted;
      host = host || document.body;
      injectStyle();
      const root = document.documentElement;
      const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
      const motionOff = () => mqReduce.matches || root.classList.contains('motion-off');

      // ---- SVG --------------------------------------------------------------
      const svg = el('svg', { class: 'fxtube', 'aria-hidden': 'true', focusable: 'false', width: '0', height: '0' });
      const defs = el('defs', {}, svg);
      const uid = 'fxtube' + Math.random().toString(36).slice(2, 7);
      const gGlass = el('linearGradient', { id: uid + '-g', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
      const gLiq = el('linearGradient', { id: uid + '-l', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
      const glass = el('path', { class: 'fxtube-glass', stroke: `url(#${uid}-g)` }, svg);
      const stubs = el('g', {}, svg);
      const liquid = el('path', { class: 'fxtube-liq', stroke: `url(#${uid}-l)`, 'stroke-dasharray': '0 1' }, svg);
      const rings = el('g', {}, svg);
      const nozzle = el('path', { class: 'fxtube-nozzle' }, svg);
      const bead = el('circle', { class: 'fxtube-bead', r: '3', cx: '0', cy: '0' }, svg);
      host.appendChild(svg);
      root.classList.add('has-tube');

      // ---- "Say hi" wrapper ---------------------------------------------------
      const sink = document.querySelector('[data-port="sink"]');
      let say = null, sayText = null;
      if (sink) {
        const tn = Array.prototype.find.call(sink.childNodes, n => n.nodeType === 3 && n.data.trim());
        if (tn) {
          sayText = tn;
          say = document.createElement('span');
          say.className = 'fxtube-say';
          say.textContent = tn.data;
          sink.replaceChild(say, tn);
        }
      }
      function readInk() {
        // background-clip:text needs the normal colour spelled out (the span's own is transparent)
        if (sink && say) say.style.setProperty('--fxtube-ink', getComputedStyle(sink).color);
      }
      readInk();

      // ---- state --------------------------------------------------------------
      let route = null, lenAtY = null;
      let stops = [];          // { h, len, ring, night }
      let docH = 0, nightA = 0, nightB = Infinity;
      let drawn = DROP, target = DROP, vel = 0;
      let raf = 0, buildRaf = 0, scrollRaf = 0, last = 0;
      let sayFull = false, destroyed = false;
      const wet = new Set();

      // ---- build --------------------------------------------------------------
      // one rAF coalesces the burst of resize / font / observer calls; the timer is a
      // backstop for a throttled or frozen-frame tab, so the route still exists
      let buildT = 0;
      function scheduleBuild() {
        if (buildRaf || destroyed) return;
        buildRaf = requestAnimationFrame(build);
        buildT = setTimeout(build, 250);
      }

      function build() {
        if (buildRaf) cancelAnimationFrame(buildRaf);
        clearTimeout(buildT);
        buildRaf = 0; buildT = 0;
        if (destroyed) return;
        // the SVG itself must not count towards the document height we measure
        svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
        const de = document.documentElement;
        const docW = de.clientWidth;
        docH = Math.max(de.scrollHeight, document.body.scrollHeight);
        const sx = window.scrollX || 0, sy = window.scrollY || 0;
        const o = svg.getBoundingClientRect();
        const ox = o.left + sx, oy = o.top + sy;   // the SVG's own origin in document space
        const X = x => x + sx - ox, Y = y => y + sy - oy;

        const ports = Array.prototype.slice.call(document.querySelectorAll('[data-port]'));
        const src = ports.find(n => n.getAttribute('data-port') === 'source');
        const snk = ports.find(n => n.getAttribute('data-port') === 'sink');
        const hero = (src && src.closest('.hero')) || document.querySelector('.hero');
        const foot = (snk && snk.closest('footer')) || document.querySelector('footer');
        const wrap = document.querySelector('.wrap');
        if (!wrap || !snk) { svg.style.display = 'none'; return; }
        svg.style.display = '';

        const wr = wrap.getBoundingClientRect();
        const pl = parseFloat(getComputedStyle(wrap).paddingLeft) || 0;
        const tx = Math.round(X(wr.left + pl / 2));

        const heroB = hero ? Y(hero.getBoundingClientRect().bottom) : 0;
        const footT = foot ? Y(foot.getBoundingClientRect().top) : docH;
        nightA = heroB + (document.querySelector('.fxm[data-side="bottom"]') ? MENISCUS_REST : 0);
        nightB = footT - (document.querySelector('.fxm[data-side="top"]') ? MENISCUS_REST : 0);

        // ---- source: liquid comes out of the headline's last line, at the gutter
        const pts = [];
        let source = null; // { y, x (text left), night }
        const title = hero && hero.querySelector('.hero__title');
        const lastL = title && lastLine(title);
        if (lastL) {
          // the text block drifts up as the hero scrolls away (--hy): measure it at rest
          const tw = title.closest('.hero__text');
          const hy = tw ? parseFloat(tw.style.getPropertyValue('--hy')) || 0 : 0;
          source = { y: Math.round(Y(lastL.top + lastL.height / 2 - hy)) + 0.5, x: X(lastL.left) };
          pts.push({ x: tx, y: source.y });
        } else {
          const sr = src ? src.getBoundingClientRect() : null;
          if (sr && sr.width > 0 && sr.height > 0) {
            // fallback (no headline): from the cue, a bend, then the gutter
            const cx = X(sr.left + sr.width / 2), cy = Y(sr.top + sr.height / 2);
            const k = Math.min(heroB - 8, Math.max(heroB - 20, cy + BEND_R));
            pts.push({ x: cx, y: Math.min(cy, k) }, { x: cx, y: k }, { x: tx, y: k });
          } else {
            pts.push({ x: tx, y: heroB - 20 });
          }
        }

        // ---- sink: a bend into a short taper aimed at the foot of the "S", on the baseline
        const sayEl = say || snk;
        const ar = sayEl.getBoundingClientRect();
        const sinkY = Y(baselineOf(sayEl, ar));
        const endX = X(ar.left + inkOffset(sayEl)) - 4;
        let endDir;
        if (endX - tx >= 8) {
          pts.push({ x: tx, y: sinkY }, { x: endX, y: sinkY });
          endDir = { x: 1, y: 0 };
        } else {
          pts.push({ x: tx, y: sinkY });
          endDir = { x: 0, y: 1 };
        }
        route = buildRoute(pts, BEND_R);
        lenAtY = makeLookup(route);

        // ---- draw static parts
        const H = Math.max(docH, Math.ceil(sinkY + 20));
        svg.setAttribute('width', String(docW));
        svg.setAttribute('height', String(H));
        svg.setAttribute('viewBox', `0 0 ${docW} ${H}`);
        glass.setAttribute('d', route.d);
        liquid.setAttribute('d', route.d);
        liquid.setAttribute('pathLength', String(route.total));
        for (const g of [gGlass, gLiq]) {
          g.setAttribute('y2', String(H));
          while (g.firstChild) g.removeChild(g.firstChild);
          const a = clamp(nightA / H, 0, 1), b = clamp(nightB / H, a, 1);
          const pc = g === gGlass ? 'fxtube-gp' : 'fxtube-lp', nc = g === gGlass ? 'fxtube-gn' : 'fxtube-ln';
          [[0, nc], [a, nc], [a, pc], [b, pc], [b, nc], [1, nc]].forEach(s => el('stop', { offset: String(s[0]), class: s[1] }, g));
        }

        // stops: a collar ring on the tube and a short stub towards the heading
        while (stubs.firstChild) stubs.removeChild(stubs.firstChild);
        while (rings.firstChild) rings.removeChild(rings.firstChild);
        const small = docW < 640;
        const rr = small ? 3.5 : 4.5;
        stops = [];
        const fitting = (h, y, textX) => {
          const night = y < nightA || y > nightB;
          const hx = textX - 6;
          if (hx > tx + rr + 2) el('path', { class: 'fxtube-stub' + (night ? ' is-night' : ''), d: `M${r2(tx + rr)} ${y}H${r2(hx)}` }, stubs);
          const ring = el('circle', { class: 'fxtube-ring' + (night ? ' is-night' : ''), cx: String(tx), cy: String(y), r: String(rr) }, rings);
          stops.push({ h, ring, len: lenAtY(y) });
        };
        if (source) fitting(null, source.y, source.x); // always full: the liquid starts here
        ports.filter(n => n.getAttribute('data-port') === 'stop').forEach(h => {
          const r = h.getBoundingClientRect();
          if (!r.width && !r.height) return; // hidden
          const m = firstLineMid(h);
          fitting(h, Math.round(Y(m.y)) + 0.5, X(m.x));
        });

        // nozzle: a short taper at the end, like a drawn glass tip
        const e = route.end, dx = endDir.x, dy = endDir.y, nx = -dy, ny = dx;
        const back = 7, wide = 2.6, tip = 1.1;
        nozzle.setAttribute('d',
          `M${r2(e.x - dx * back + nx * wide)} ${r2(e.y - dy * back + ny * wide)}L${r2(e.x + nx * tip)} ${r2(e.y + ny * tip)}` +
          `M${r2(e.x - dx * back - nx * wide)} ${r2(e.y - dy * back - ny * wide)}L${r2(e.x - nx * tip)} ${r2(e.y - ny * tip)}`);
        nozzle.classList.toggle('is-page', e.y < nightB && e.y > nightA);

        target = computeTarget();
        if (motionOff()) { drawn = target; vel = 0; wetAll(); }
        else drawn = clamp(drawn, 0, route.total);
        render();
        kick();
      }

      // ---- front ----------------------------------------------------------------
      function computeTarget() {
        if (!route || !route.total) return 0;
        const ih = window.innerHeight, sy = window.scrollY || 0;
        const max = Math.max(0, docH - ih);
        if (max > 0 && sy >= max - 1) return route.total; // the very end: full
        // over the last stretch the probe slides to the bottom of the viewport,
        // so the tube fills smoothly instead of jumping at the end
        const ramp = Math.min(ih * 0.6, max);
        let f = PROBE;
        if (ramp > 0) { const u = clamp((sy - (max - ramp)) / ramp, 0, 1); f = PROBE + (1 - PROBE) * u * u * (3 - 2 * u); }
        return clamp(lenAtY(sy + ih * f), Math.min(DROP, route.total), route.total);
      }

      function render() {
        if (!route) return;
        const L = clamp(drawn, 0, route.total);
        liquid.setAttribute('stroke-dasharray', `${r2(L)} ${r2(route.total + 10)}`);
        const p = pointAt(route, L);
        bead.setAttribute('cx', r2(p.x)); bead.setAttribute('cy', r2(p.y));
        bead.classList.toggle('is-night', p.y <= nightA || p.y >= nightB);
        for (const s of stops) {
          const full = L >= s.len - 0.5;
          s.ring.classList.toggle('is-full', full);
          if (full && s.h && !wet.has(s.h)) { wet.add(s.h); s.h.classList.add('is-wet'); }
        }
        const atSink = L >= route.total - 0.5;
        if (say && atSink !== sayFull) { sayFull = atSink; say.classList.toggle('is-full', atSink); }
      }

      function wetAll() {
        for (const s of stops) if (s.h && !wet.has(s.h)) { wet.add(s.h); s.h.classList.add('is-wet'); }
      }

      function tick(now) {
        raf = 0;
        if (destroyed || document.hidden) return;
        // real elapsed time (capped), sub-stepped for stability, so the front arrives
        // in the same wall-clock time at 120, 30 or 2 frames a second
        let dt = Math.min(1, Math.max(0, (now - last) / 1000));
        last = now;
        while (dt > 0) {
          const h = Math.min(dt, 1 / 120);
          dt -= h;
          // critically damped spring towards the target, with a speed cap
          const a = -OMEGA * OMEGA * (drawn - target) - 2 * OMEGA * vel;
          vel = clamp(vel + a * h, -VMAX, VMAX);
          drawn += vel * h;
        }
        if (Math.abs(drawn - target) < 0.3 && Math.abs(vel) < 3) { drawn = target; vel = 0; }
        render();
        if (drawn !== target) raf = requestAnimationFrame(tick);
      }

      function kick() {
        if (destroyed || !route) return;
        if (motionOff()) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          drawn = target; vel = 0; wetAll(); render();
          return;
        }
        if (!raf && drawn !== target && !document.hidden) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      }

      function onScroll() {
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          if (destroyed || !route) return;
          target = computeTarget();
          kick();
        });
      }

      function onMotion() {
        if (motionOff()) { wetAll(); target = computeTarget(); kick(); }
        else kick();
      }
      function onVisible() { if (!document.hidden) kick(); }
      function onTheme() { readInk(); scheduleBuild(); }

      // ---- listeners ------------------------------------------------------------
      window.addEventListener('scroll', onScroll, { passive: true });
      // site.js re-splits the headline after a resize; measure again once it settles
      let settleT = 0;
      const onResize = () => { scheduleBuild(); clearTimeout(settleT); settleT = setTimeout(scheduleBuild, 300); };
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('load', scheduleBuild);
      document.addEventListener('visibilitychange', onVisible);
      document.addEventListener('motionchange', onMotion);
      document.addEventListener('themechange', onTheme);
      if (mqReduce.addEventListener) mqReduce.addEventListener('change', onMotion);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleBuild);
      let ro = null;
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(scheduleBuild);
        ro.observe(document.body);
        document.querySelectorAll('[data-port]').forEach(n => ro.observe(n));
      }
      scheduleBuild();

      mounted = {
        refresh() { scheduleBuild(); },
        destroy() {
          destroyed = true;
          if (raf) cancelAnimationFrame(raf);
          if (buildRaf) cancelAnimationFrame(buildRaf);
          clearTimeout(buildT);
          if (scrollRaf) cancelAnimationFrame(scrollRaf);
          raf = buildRaf = scrollRaf = 0;
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onResize);
          clearTimeout(settleT);
          window.removeEventListener('load', scheduleBuild);
          document.removeEventListener('visibilitychange', onVisible);
          document.removeEventListener('motionchange', onMotion);
          document.removeEventListener('themechange', onTheme);
          if (mqReduce.removeEventListener) mqReduce.removeEventListener('change', onMotion);
          if (ro) ro.disconnect();
          svg.remove();
          wet.forEach(h => h.classList.remove('is-wet'));
          wet.clear();
          if (say && say.parentNode) {
            sayText.data = say.textContent;
            say.parentNode.replaceChild(sayText, say);
          }
          root.classList.remove('has-tube');
          const st = document.getElementById(STYLE_ID);
          if (st) st.remove();
          mounted = null;
        }
      };
      return mounted;
    }
  };
})();
