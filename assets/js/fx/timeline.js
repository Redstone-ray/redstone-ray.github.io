/*
  timeline.js — the CV drawn as an engineer would draw it: a time axis from the
  start of the degree to its end, and every entry a thin glass tube that liquid
  has filled up to the date it ended (or up to today, if it is still running).
  FX.timeline.mount(el, { cv, degree }) -> { destroy() }

  Lanes, top to bottom: the degree; month-range entries (work terms) as capsules
  on one lane; year-range entries (teams) on their own lane(s), since they overlap
  the terms. The chart duplicates the CV list, so it is aria-hidden; the list
  stays the accessible content. Rows in #cv-body carry data-cv-key="<group>:<i>"
  and light up with the matching bar (and the other way round).
*/
(function () {
  'use strict';
  const FX = (window.FX = window.FX || {});

  const STYLE_ID = 'fx-timeline-style';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const NARROW = 700;          // under this: no in-bar text, tighter lanes
  const AXIS_MS = 650;         // the axis draws left to right
  const FILL_MS = 700;         // each tube fills
  const STAGGER_MS = 90;
  const BAR_LEAD_MS = 380;     // bars start while the axis is still drawing

  const CSS = `
.tl{position:relative;margin:0 0 40px;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.tl-stage{position:relative}
.tl-svg{display:block;width:100%;overflow:visible}
.tl-grid{stroke:var(--line);stroke-width:1;opacity:0;transition:opacity .4s var(--ease-out)}
.tl-axis{stroke:var(--tube);stroke-width:var(--tube-w,1.5px);stroke-linecap:round}
.tl-tick{stroke:var(--tube);stroke-width:1;opacity:0;transition:opacity .4s var(--ease-out)}
.tl-year{fill:var(--ink-3);font:400 14px/1 var(--font-ui);letter-spacing:.01em;font-variant-numeric:tabular-nums;
  opacity:0;transition:opacity .4s var(--ease-out)}
.tl-grid.is-on,.tl-tick.is-on,.tl-year.is-on{opacity:1}
.tl-now{stroke:var(--liquid);stroke-width:1;opacity:0;transition:opacity .5s var(--ease-out)}
.tl-now.is-on{opacity:.9}
.tl-bar{transition:opacity .25s var(--ease-out)}
.tl-glass{fill:none;stroke:var(--tube);stroke-width:1.25;transition:stroke-width .2s var(--ease-out),stroke .2s var(--ease-out)}
.tl-liq{fill:var(--liquid);opacity:.78;transition:opacity .2s var(--ease-out)}
.tl-hit{fill:transparent;pointer-events:all;cursor:default}
.tl.has-lit .tl-bar:not(.is-lit){opacity:.42}
.tl-bar.is-lit .tl-glass{stroke-width:2;stroke:color-mix(in srgb,var(--ink) 34%,transparent)}
.tl-bar.is-lit .tl-liq{opacity:1}
.tl-labels{position:absolute;inset:0;pointer-events:none}
.tl-lab{position:absolute;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  font:400 14px/18px var(--font-ui);letter-spacing:.01em;color:var(--ink-2);
  opacity:0;transition:opacity .4s var(--ease-out),color .2s var(--ease-out)}
.tl-lab.is-on{opacity:1}
.tl.has-lit .tl-lab:not(.is-lit).is-on{opacity:.42}
.tl-lab.is-lit{color:var(--ink)}
.tl-read{margin:14px 0 0;min-height:1.5em;font:400 15px/1.5 var(--font-ui);letter-spacing:.01em;color:var(--ink-2);
  font-variant-numeric:tabular-nums;text-wrap:pretty}
.tl-read b{font-weight:400;color:var(--ink)}
.tl-read i{font-style:normal;padding:0 .45em;color:var(--ink-3)}
.tl.is-done:not(.is-off) .tl-liq.is-run{animation:tl-breathe 5.5s var(--ease-fluid) infinite alternate}
@keyframes tl-breathe{from{transform:translateX(0)}to{transform:translateX(-2.5px)}}
html.motion-off .tl-liq.is-run{animation:none!important}
@media (prefers-reduced-motion: reduce){
  .tl-liq.is-run{animation:none!important}
  .tl-grid,.tl-tick,.tl-year,.tl-now,.tl-lab,.tl-bar,.tl-glass,.tl-liq{transition:none}
}
@media (max-width:${NARROW - 1}px){.tl{margin-bottom:32px}.tl-read{margin-top:10px}}
`;

  let instances = 0;
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const motionOff = () => mqReduce.matches || document.documentElement.classList.contains('motion-off');
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);

  // The site's easing tokens, as functions (the rAF tween cannot read a CSS curve).
  function bezier(p1x, p1y, p2x, p2y) {
    const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
    const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t;
    const dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const d = dX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= (X(t) - x) / d;
      }
      t = clamp01(t);
      return ((ay * t + by) * t + cy) * t;
    };
  }
  const easeFluid = bezier(0.65, 0, 0.35, 1);
  const easeOut = bezier(0.16, 1, 0.3, 1);

  // ---- dates ---------------------------------------------------------------
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function parsePart(s) {
    s = s.trim().toLowerCase();
    if (s === 'now' || s === 'present' || s === 'today') return { now: true };
    const m = s.match(/^(?:([a-z]{3,})\.?\s*)?(\d{4})?$/);
    if (!m || (!m[1] && !m[2])) return null;
    let mo = null;
    if (m[1]) {
      mo = MONTHS.indexOf(m[1].slice(0, 3));
      if (mo < 0) return null;
    }
    return { mo, y: m[2] ? +m[2] : null };
  }
  // 'Apr 2026 – now', 'Jan – Apr 2026', '2023 – 2025' -> { start, end, kind, running } (ms), or null
  function parseWhen(when, today) {
    if (typeof when !== 'string') return null;
    const parts = when.split(/\s*[‒–—−-]\s*/);
    if (parts.length !== 2) return null;
    const a = parsePart(parts[0]), b = parsePart(parts[1]);
    if (!a || !b || a.now) return null;
    let start, end, kind, running = false;
    if (a.mo != null) {
      kind = 'month';
      let ay = a.y;
      if (ay == null) {
        if (b.now || b.y == null) return null;
        ay = b.mo != null && a.mo > b.mo ? b.y - 1 : b.y; // 'Nov – Feb 2025' starts the year before
      }
      start = new Date(ay, a.mo, 1).getTime();
    } else {
      if (a.y == null) return null;
      kind = 'year';
      start = new Date(a.y, 0, 1).getTime();
    }
    if (b.now) { end = today; running = true; }
    else if (b.y == null) return null;
    else if (b.mo != null) end = new Date(b.y, b.mo + 1, 0, 23, 59, 59).getTime(); // last day of the month
    else end = new Date(b.y, 11, 31, 23, 59, 59).getTime();
    if (!(end > start)) return null;
    return { start, end, kind, running };
  }
  function isoDay(s, endOfDay) {
    if (typeof s !== 'string') return NaN;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return NaN;
    return endOfDay ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime() : new Date(+m[1], +m[2] - 1, +m[3]).getTime();
  }

  // Build the list of bars from the data. Never invents an entry; skips what it cannot parse.
  function buildModel(cv, degree, today) {
    const t0 = isoDay(degree && degree.start), t1 = isoDay(degree && degree.end, true);
    if (!(t1 > t0)) return null;
    const bars = [];

    // The degree: the education entry that overlaps the degree the most (not high school).
    const edu = Array.isArray(cv && cv.education) ? cv.education : [];
    let bestI = -1, best = 0;
    edu.forEach((e, i) => {
      const r = parseWhen(e && e.when, today);
      if (!r || r.end < t0) return;
      const ov = Math.min(r.end, t1) - Math.max(r.start, t0);
      if (ov > best) { best = ov; bestI = i; }
    });
    if (bestI >= 0) {
      const e = edu[bestI];
      bars.push({ key: 'education:' + bestI, lane: 'degree', entry: e, start: t0, end: t1,
        fillEnd: Math.min(today, t1), running: today < t1 && today > t0 });
    }

    const exp = Array.isArray(cv && cv.experience) ? cv.experience : [];
    exp.forEach((e, i) => {
      const r = parseWhen(e && e.when, today);
      if (!r || r.end < t0) return;
      bars.push({ key: 'experience:' + i, lane: r.kind === 'month' ? 'term' : 'team', entry: e,
        start: Math.max(r.start, t0), end: Math.min(r.end, t1), fillEnd: Math.min(r.end, t1), running: r.running });
    });

    // Terms share one lane; where two touch (both list April), split the overlap at its middle.
    const terms = bars.filter(b => b.lane === 'term').sort((a, b) => a.start - b.start);
    terms.forEach(b => { b.vs = b.start; b.ve = b.end; });
    for (let i = 1; i < terms.length; i++) {
      const p = terms[i - 1], b = terms[i];
      if (p.ve > b.vs) { const mid = (p.ve + b.vs) / 2; p.ve = mid; b.vs = mid; p.cutR = true; b.cutL = true; }
    }
    // Teams: greedy lanes, in case more than one runs at a time.
    const teams = bars.filter(b => b.lane === 'team').sort((a, b) => a.start - b.start);
    const ends = [];
    teams.forEach(b => {
      let k = ends.findIndex(e => e <= b.start);
      if (k < 0) { k = ends.length; ends.push(0); }
      ends[k] = b.end; b.sub = k;
    });
    bars.forEach(b => {
      if (b.vs == null) { b.vs = b.start; b.ve = b.end; }
      if (b.sub == null) b.sub = 0;
    });
    // Fill order: chronological.
    bars.slice().sort((a, b) => a.start - b.start || a.end - b.end).forEach((b, i) => { b.order = i; });
    return { t0, t1, bars, teamLanes: ends.length };
  }

  function el(name, attrs, parent) {
    const n = document.createElementNS(SVGNS, name);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const f1 = n => (Math.round(n * 10) / 10).toString();

  let measureCtx = null;
  function textWidth(s, fontFamily) {
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = '400 14px ' + fontFamily;
    return measureCtx.measureText(s).width + 0.14 * s.length; // + letter-spacing .01em
  }

  let uid = 0;

  FX.timeline = {
    parseWhen, // exposed for checking the parser against the data

    mount(host, opts = {}) {
      const noop = { destroy() {} };
      if (!host) return noop;
      const today = Date.now();
      const model = buildModel(opts.cv, opts.degree, today);
      if (!model || !model.bars.length) return noop;
      injectStyle();
      instances++;
      const id = 'tl' + (++uid);
      const { t0, t1, bars } = model;

      // ---- DOM --------------------------------------------------------------
      const root = document.createElement('div');
      root.className = 'tl';
      root.setAttribute('aria-hidden', 'true'); // a visual duplicate of the CV list below
      const stage = document.createElement('div');
      stage.className = 'tl-stage';
      const svg = el('svg', { class: 'tl-svg', 'aria-hidden': 'true', focusable: 'false' });
      const labels = document.createElement('div');
      labels.className = 'tl-labels';
      const read = document.createElement('p');
      read.className = 'tl-read';
      stage.appendChild(svg);
      stage.appendChild(labels);
      root.appendChild(stage);
      root.appendChild(read);
      host.appendChild(root);

      // ---- state ------------------------------------------------------------
      let W = 0, narrow = false;
      let geo = null;               // per-build geometry
      let elapsed = null;           // null: not arrived yet; number: ms into the arrival; Infinity: done
      let arriveT = 0, raf = 0, ro = null, roRaf = 0, io = null, visible = true;
      let hoverKey = null, tapKey = null, rowKey = null, litKey = undefined;
      const byKey = {};
      bars.forEach(b => { byKey[b.key] = b; });
      const totalMs = BAR_LEAD_MS + (bars.length - 1) * STAGGER_MS + FILL_MS;

      // Default readout: the entry that includes today (the latest to start), else the most recent.
      const defaultBar = (() => {
        const cur = bars.filter(b => b.start <= today && (b.running || b.end >= today))
          .sort((a, b) => (a.lane === 'degree') - (b.lane === 'degree') || b.start - a.start)[0];
        if (cur) return cur;
        return bars.slice().sort((a, b) => b.end - a.end)[0];
      })();

      // ---- build ------------------------------------------------------------
      function build() {
        W = Math.round(root.clientWidth || host.clientWidth || 0);
        if (W < 40) return;
        narrow = W < NARROW;
        const fontFamily = getComputedStyle(root).fontFamily || 'sans-serif';
        const pad = 6;
        const X = t => pad + ((t - t0) / (t1 - t0)) * (W - 2 * pad);
        const nowX = X(Math.min(Math.max(today, t0), t1));

        // lane geometry: [label row] + tube; narrow screens drop the labels
        const labH = narrow ? 0 : 18, labGap = narrow ? 0 : 6;
        const laneGap = narrow ? 20 : 22;
        const lanes = [];
        let y = 4;
        const addLane = (name, th) => {
          const cy = y + labH + labGap + th / 2;
          lanes.push({ name, cy, th, top: y });
          y = cy + th / 2 + laneGap;
        };
        if (bars.some(b => b.lane === 'degree')) addLane('degree', 9);
        if (bars.some(b => b.lane === 'term')) addLane('term', 12);
        for (let k = 0; k < model.teamLanes; k++) addLane('team' + k, 12);
        const axisY = y - laneGap + (narrow ? 18 : 20);
        const H = axisY + (narrow ? 26 : 28);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', W);
        svg.setAttribute('height', H);
        svg.textContent = '';
        labels.textContent = '';
        const laneOf = b => lanes.find(l => l.name === (b.lane === 'team' ? 'team' + b.sub : b.lane));

        const defs = el('defs', null, svg);
        const gGrid = el('g', null, svg);
        const gBars = el('g', null, svg);
        const gTop = el('g', null, svg);

        // years: ticks at each Jan 1 inside the axis, faint gridlines up through the lanes
        const years = [];
        for (let yr = new Date(t0).getFullYear() + 1; ; yr++) {
          const t = new Date(yr, 0, 1).getTime();
          if (t >= t1) break;
          years.push({ yr, x: X(t) });
        }
        const lw = textWidth('2026', fontFamily);
        let step = 1;
        while (years.length > 1 && (years[step] ? years[step].x - years[0].x : Infinity) < lw + 14 && step < years.length) step++;
        const yearEls = years.map((o, i) => {
          const grid = el('line', { class: 'tl-grid', x1: f1(o.x), x2: f1(o.x), y1: 2, y2: f1(axisY) }, gGrid);
          const tick = el('line', { class: 'tl-tick', x1: f1(o.x), x2: f1(o.x), y1: f1(axisY), y2: f1(axisY + 5) }, gGrid);
          let txt = null;
          if (i % step === 0) {
            let anchor = 'middle';
            if (o.x - lw / 2 < 0) anchor = 'start';
            else if (o.x + lw / 2 > W) anchor = 'end';
            txt = el('text', { class: 'tl-year', x: f1(o.x), y: f1(axisY + 22), 'text-anchor': anchor }, gGrid);
            txt.textContent = String(o.yr);
          }
          return { x: o.x, els: [grid, tick, txt].filter(Boolean) };
        });
        const axis = el('line', { class: 'tl-axis', x1: pad, x2: pad, y1: f1(axisY), y2: f1(axisY) }, gGrid);

        // now marker: from above the first lane down to the axis
        const nowLine = (today > t0 && today < t1)
          ? el('line', { class: 'tl-now', x1: f1(nowX), x2: f1(nowX), y1: f1(lanes[0].cy - lanes[0].th / 2 - 6), y2: f1(axisY) }, gTop)
          : null;

        // bars
        const items = bars.map(b => {
          const ln = laneOf(b);
          const th = ln.th, r = th / 2, cy = ln.cy;
          let x0 = X(b.vs), x1 = X(b.ve);
          if (b.cutL) x0 += 2;   // a hair of air where two terms meet
          if (b.cutR) x1 -= 2;
          if (x1 - x0 < th) { const m = (x0 + x1) / 2; x0 = m - th / 2; x1 = m + th / 2; }
          // a running entry has no end yet: a little empty glass ahead of today's meniscus
          if (b.running && b.lane !== 'degree') x1 = Math.min(W - 1, x1 + th * 1.1);
          const g = el('g', { class: 'tl-bar' }, gBars);
          const cid = id + '-c' + b.order;
          const cp = el('clipPath', { id: cid }, defs);
          const ins = th >= 11 ? 2.25 : 2; // air between the glass and the liquid
          el('rect', { x: f1(x0 + ins), y: f1(cy - r + ins), width: f1(x1 - x0 - 2 * ins), height: f1(th - 2 * ins), rx: f1(r - ins) }, cp);
          const gl = el('g', { 'clip-path': `url(#${cid})` }, g);
          const liq = el('path', { class: 'tl-liq' + (b.running ? ' is-run' : '') }, gl);
          el('rect', { class: 'tl-glass', x: f1(x0), y: f1(cy - r), width: f1(x1 - x0), height: f1(th), rx: f1(r) }, g);
          // hit area: the label row + tube on desktop, at least 28px tall everywhere
          const hitTop = narrow ? cy - 14 : ln.top;
          const hitBot = narrow ? cy + 14 : cy + r + 6;
          const hit = el('rect', { class: 'tl-hit', x: f1(x0 - 2), y: f1(hitTop), width: f1(x1 - x0 + 4), height: f1(hitBot - hitTop) }, g);
          hit.dataset.key = b.key;
          // the liquid's target: up to today (running) or past the far end (clipped round)
          const target = b.running ? Math.min(nowX, x1) : x1 + th;
          return { b, g, liq, lab: null, x0, x1, ln, cy, th, target };
        });
        // labels sit above their tube and may run on until just before the next tube on the lane
        if (!narrow) {
          items.forEach(it => {
            const next = items.filter(o => o.ln === it.ln && o.x0 > it.x0).reduce((m, o) => Math.min(m, o.x0), W);
            it.lab = makeLabel(it.b, it.x0, Math.max(it.x1, next - 12), it.ln.top, fontFamily);
          });
        }
        geo = { pad, axisX1: W - pad, axis, yearEls, nowLine, nowX, items };
        render();
        applyLit();
      }

      function makeLabel(b, x0, x1, top, fontFamily) {
        const where = (b.entry && b.entry.where) || '';
        if (!where) return null;
        const room = x1 - x0;
        if (room < 44) return null;
        const short = where.split(/\s*[,(·]\s*/)[0];
        let text = where;
        if (textWidth(where, fontFamily) > room) text = short;
        if (textWidth(text, fontFamily) * 0.8 > room) return null; // a name cut by more than a fifth says nothing
        const d = document.createElement('span');
        d.className = 'tl-lab';
        d.textContent = text;
        d.style.left = f1(x0 + 1) + 'px';
        d.style.top = f1(top) + 'px';
        d.style.maxWidth = f1(room - 1) + 'px';
        labels.appendChild(d);
        return d;
      }

      // ---- drawing the state at a moment of the arrival -----------------------
      function liquidPath(xs, xf, cy, th) {
        // a concave meniscus at the front: the rim leads, the middle lags
        const r = th / 2, d = th * 0.32;
        const L = xs - th - 4; // start well inside the clip so the breathing drift never shows a gap
        return `M${f1(L)} ${f1(cy - r)}H${f1(xf)}Q${f1(xf - 2 * d)} ${f1(cy)} ${f1(xf)} ${f1(cy + r)}H${f1(L)}Z`;
      }
      function render() {
        if (!geo) return;
        const e = elapsed == null ? -1 : elapsed;
        const ax = clamp01(e / AXIS_MS);
        const axX = geo.pad + easeOut(ax) * (geo.axisX1 - geo.pad);
        geo.axis.setAttribute('x2', f1(e < 0 ? geo.pad : axX));
        geo.axis.style.opacity = e < 0 ? '0' : '1';
        geo.yearEls.forEach(y => { const on = e >= 0 && y.x <= axX + 1; y.els.forEach(n => n.classList.toggle('is-on', on)); });
        if (geo.nowLine) geo.nowLine.classList.toggle('is-on', e >= 0 && geo.nowX <= axX + 1);
        geo.items.forEach(it => {
          const p = clamp01((e - BAR_LEAD_MS - it.b.order * STAGGER_MS) / FILL_MS);
          if (p <= 0) { it.liq.setAttribute('d', ''); if (it.lab) it.lab.classList.remove('is-on'); return; }
          const xf = it.x0 + easeFluid(p) * (it.target - it.x0);
          it.liq.setAttribute('d', liquidPath(it.x0, xf, it.cy, it.th));
          if (it.lab) it.lab.classList.add('is-on');
        });
        root.classList.toggle('is-done', elapsed === Infinity);
      }

      function frame(now) {
        raf = 0;
        if (!arriveT) arriveT = now; // the clock starts on the first painted frame, not when it was asked for
        elapsed = now - arriveT;
        if (motionOff() || elapsed >= totalMs) elapsed = Infinity;
        render();
        if (elapsed !== Infinity) raf = requestAnimationFrame(frame);
      }
      function arrive() {
        if (elapsed != null) return;
        if (motionOff()) { elapsed = Infinity; render(); return; }
        arriveT = 0;
        elapsed = 0;
        render();
        raf = requestAnimationFrame(frame);
      }
      function finishNow() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (elapsed !== Infinity) { elapsed = Infinity; render(); }
      }

      // ---- lighting + readout -------------------------------------------------
      function setReadout(b) {
        read.textContent = '';
        if (!b) return;
        const e = b.entry || {};
        const bits = [e.where, e.when].filter(Boolean);
        if (e.what) { const w = document.createElement('b'); w.textContent = e.what; read.appendChild(w); }
        bits.forEach((s, i) => {
          if (i > 0 || e.what) { const sep = document.createElement('i'); sep.textContent = '·'; read.appendChild(sep); }
          read.appendChild(document.createTextNode(s));
        });
      }
      function rows() {
        const body = document.getElementById('cv-body');
        return body ? body.querySelectorAll('[data-cv-key]') : [];
      }
      function applyLit() {
        const key = hoverKey || tapKey || rowKey || null;
        const changed = key !== litKey;
        litKey = key;
        root.classList.toggle('has-lit', !!key);
        if (geo) geo.items.forEach(it => {
          const on = it.b.key === key;
          it.g.classList.toggle('is-lit', on);
          if (it.lab) it.lab.classList.toggle('is-lit', on);
        });
        if (changed) {
          setReadout(key ? byKey[key] : defaultBar);
          Array.prototype.forEach.call(rows(), r => r.classList.toggle('is-lit', r.getAttribute('data-cv-key') === key));
        }
      }
      const keyOf = k => (k && byKey[k] ? k : null);

      // bars
      function onOver(e) {
        const h = e.target.closest && e.target.closest('.tl-hit');
        if (!h || e.pointerType === 'touch') return;
        hoverKey = keyOf(h.dataset.key); applyLit();
      }
      function onOut(e) {
        if (e.pointerType === 'touch') return;
        const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.tl-hit');
        if (to) return; // onOver of the next bar takes it
        if (hoverKey) { hoverKey = null; applyLit(); }
      }
      function onClick(e) {
        const h = e.target.closest && e.target.closest('.tl-hit');
        const k = h ? keyOf(h.dataset.key) : null;
        tapKey = k && k !== tapKey ? k : null;
        applyLit();
      }
      // a tap anywhere else lets go of a tapped bar
      function onDocDown(e) {
        if (tapKey && !root.contains(e.target)) { tapKey = null; applyLit(); }
      }
      // rows (delegated: site.js may render or re-render them at any time)
      function rowFrom(n) { return n && n.closest ? n.closest('#cv-body [data-cv-key]') : null; }
      function onRowOver(e) {
        const r = rowFrom(e.target);
        if (!r) return;
        const k = keyOf(r.getAttribute('data-cv-key'));
        if (k !== rowKey) { rowKey = k; applyLit(); }
      }
      function onRowOut(e) {
        const r = rowFrom(e.target);
        if (!r || r.contains(e.relatedTarget)) return;
        if (rowFrom(e.relatedTarget)) return; // the next row's over handles it
        if (rowKey) { rowKey = null; applyLit(); }
      }
      function onRowFocusOut(e) {
        if (!rowFrom(e.target) || rowFrom(e.relatedTarget)) return;
        if (rowKey) { rowKey = null; applyLit(); }
      }

      stage.addEventListener('pointerover', onOver);
      stage.addEventListener('pointerout', onOut);
      stage.addEventListener('click', onClick);
      document.addEventListener('pointerdown', onDocDown, { passive: true });
      document.addEventListener('pointerover', onRowOver, { passive: true });
      document.addEventListener('pointerout', onRowOut, { passive: true });
      document.addEventListener('focusin', onRowOver);
      document.addEventListener('focusout', onRowFocusOut);
      document.addEventListener('motionchange', onMotion);
      // motion switched off mid-arrival: jump to the end (arrive() checks again later)
      function onMotion() { if (motionOff() && elapsed != null) finishNow(); }

      // ---- size + visibility --------------------------------------------------
      build();
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(() => {
          if (roRaf) return;
          roRaf = requestAnimationFrame(() => {
            roRaf = 0;
            if (Math.round(root.clientWidth) !== W) build();
          });
        });
        ro.observe(root);
      }
      // labels are measured with the web font; measure again once it is in
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root.isConnected) build(); });

      if (motionOff() || !('IntersectionObserver' in window)) {
        elapsed = Infinity;
        render();
      }
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(ents => {
          const ent = ents[ents.length - 1];
          visible = ent.isIntersecting;
          root.classList.toggle('is-off', !visible); // the breathing pauses off screen
          if (visible && ent.intersectionRatio >= 0.3) arrive();
        }, { threshold: [0, 0.3] });
        io.observe(root);
      }

      return {
        destroy() {
          if (raf) cancelAnimationFrame(raf);
          if (roRaf) cancelAnimationFrame(roRaf);
          if (ro) ro.disconnect();
          if (io) io.disconnect();
          stage.removeEventListener('pointerover', onOver);
          stage.removeEventListener('pointerout', onOut);
          stage.removeEventListener('click', onClick);
          document.removeEventListener('pointerdown', onDocDown);
          document.removeEventListener('pointerover', onRowOver);
          document.removeEventListener('pointerout', onRowOut);
          document.removeEventListener('focusin', onRowOver);
          document.removeEventListener('focusout', onRowFocusOut);
          document.removeEventListener('motionchange', onMotion);
          Array.prototype.forEach.call(rows(), r => r.classList.remove('is-lit'));
          root.remove();
          if (--instances <= 0) {
            instances = 0;
            const s = document.getElementById(STYLE_ID);
            if (s) s.remove();
          }
        }
      };
    }
  };
})();
