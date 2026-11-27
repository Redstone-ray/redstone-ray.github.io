/*
  worklist.js — the work section read as a contents page.
  FX.worklist.mount(el, { projects, order }) -> { destroy(), rowFor(slug), view() }

  el is #work-list (it carries `hidden`). Builds an <ol> of rows, one link per
  project (#/work/<slug>), in `order` then any project not in it.
  Fine pointers: hovering a row slides its title and dims the rest, and a
  preview of the cover follows the cursor (lerped), arriving with a short plain fade.
  Keyboard focus anchors the preview at the right of the focused row.
  Touch / coarse pointers / narrow screens: a small fixed thumbnail per row.

  Also wires the #work-view switch (grid / list): data-view on #work,
  aria-pressed, `hidden` on the two containers, remembered in localStorage
  (rd-work-view), and a window `resize` after returning to the grid so it
  lays itself out again.
*/
(function () {
  'use strict';
  const FX = (window.FX = window.FX || {});

  const STYLE_ID = 'fx-worklist-style';
  const KEY = 'rd-work-view';
  const PV_W = 300;            // preview width (px)
  const LERP = 0.14;
  const OFF_X = 32, OFF_Y = 22; // preview offset down-right of the pointer
  const CLEAR = 28;            // gap kept between the hovered title's text and the preview
  const EDGE = 16;

  const CSS = `
.worklist[hidden]{display:none!important}
.worklist{position:relative}
.wl-list{list-style:none;margin:0;padding:0;border-bottom:1px solid var(--line)}
.wl-item{margin:0;padding:0;border-top:1px solid var(--line)}
.wl-row{display:grid;grid-template-columns:minmax(84px,1fr) minmax(0,6fr) minmax(0,3fr);column-gap:clamp(16px,2.4vw,40px);
  align-items:baseline;min-height:84px;padding:16px 0 18px;color:var(--ink);text-decoration:none;
  -webkit-tap-highlight-color:transparent}
.wl-row:focus{outline:none}
.wl-row:focus-visible{outline:2px solid var(--accent);outline-offset:4px;border-radius:var(--radius,2px)}
.wl-year{font:400 var(--fs-meta,14px)/1.4 var(--font-ui);letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--ink-3)}
.wl-main{display:block;min-width:0}
.wl-title{display:block;font:500 clamp(22px,2.3vw,36px)/1.1 var(--font-display);letter-spacing:-.02em;color:var(--ink);
  text-wrap:balance;transition:transform .3s var(--ease-out),color .25s ease}
.wl-cap{display:block;margin-top:6px;max-width:43.2em;font:400 15px/1.45 var(--font-ui);color:var(--ink-3);text-wrap:pretty;
  transition:color .25s ease}
.wl-where{display:block;font:400 15px/1.45 var(--font-ui);color:var(--ink-2);text-wrap:pretty;transition:color .25s ease}
.wl-role{display:block;color:var(--ink-3)}
.wl-thumb{display:none}
@media (hover:hover) and (pointer:fine) and (min-width:700px){
  .wl-list.is-hovering .wl-row:not(.is-active) .wl-title,
  .wl-list.is-hovering .wl-row:not(.is-active) .wl-where{color:var(--ink-3)}
  .wl-row.is-active .wl-title{transform:translateX(12px)}
}
@media (max-width:699px),(hover:none),(pointer:coarse){
  .wl-row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"year thumb" "main thumb" "where thumb";
    column-gap:16px;align-items:start;min-height:0;padding:16px 0 18px}
  .wl-year{grid-area:year;margin-bottom:4px}
  .wl-main{grid-area:main}
  .wl-where{grid-area:where;margin-top:6px;font-size:14px}
  .wl-title{font-size:clamp(24px,6.4vw,32px);line-height:1.05}
  .wl-cap{font-size:15px;margin-top:6px}
  .wl-thumb{grid-area:thumb;display:block;align-self:start;height:64px;width:calc(64px * var(--a,1));overflow:hidden;
    position:relative;border-radius:var(--radius,2px);background:var(--wl-bg,var(--tile,#0b0b0b))}
  .wl-thumb img{display:block;width:100%;height:100%;object-fit:cover}
  .wl-thumb.is-contain img{object-fit:contain}
}
.wl-enter .wl-item{opacity:0;transform:translateY(14px)}
.wl-entering .wl-item{transition:opacity .5s var(--ease-out),transform .6s var(--ease-out);transition-delay:calc(var(--i,0) * 30ms)}
.wl-fade{opacity:0!important;transition:opacity .15s ease!important}
.wl-preview{position:fixed;left:0;top:0;z-index:60;width:${PV_W}px;height:200px;pointer-events:none;
  overflow:hidden;border-radius:var(--radius,2px);background:var(--wl-bg,var(--tile,#0b0b0b));
  opacity:0;transition:opacity .22s ease-out,height .3s var(--ease-out),background-color .3s ease;
  will-change:transform,opacity;visibility:hidden}
.wl-preview.is-on{opacity:1;visibility:visible}
.wl-preview.is-leaving{visibility:visible;opacity:0;transition:opacity .18s ease-out}
.wl-preview::after,.wl-thumb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1}
.wl-preview.is-paper::after,.wl-thumb.is-paper::after{box-shadow:inset 0 0 0 1px var(--line)}
.wl-preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s ease}
.wl-preview img.is-contain{object-fit:contain}
.wl-preview img.is-in{opacity:1}
@media (max-width:699px),(hover:none),(pointer:coarse){.wl-preview{display:none}}
html.motion-off .wl-title,html.motion-off .wl-preview,html.motion-off .wl-preview img,html.motion-off .wl-entering .wl-item{transition:none!important}
@media (prefers-reduced-motion:reduce){.wl-title,.wl-preview,.wl-preview img,.wl-entering .wl-item{transition:none!important}}
`;

  const reduced = function () {
    return (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      document.documentElement.classList.contains('motion-off');
  };
  const mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  const listen = function (m, f) { if (m.addEventListener) m.addEventListener('change', f); else if (m.addListener) m.addListener(f); };
  const unlisten = function (m, f) { if (m.removeEventListener) m.removeEventListener('change', f); else if (m.removeListener) m.removeListener(f); };
  const store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // Mirrors smallOf() in site.js: every local .webp has a 720px "-sm" twin,
  // except posters and remote images.
  const NO_SMALL = [];
  function smallOf(src) {
    if (!src || /^https?:\/\//i.test(src) || !/\.webp$/i.test(src) || /-(sm|poster)\.webp$/i.test(src)) return null;
    for (let i = 0; i < NO_SMALL.length; i++) if (src.indexOf(NO_SMALL[i]) === 0) return null;
    return src.replace(/\.webp$/i, '-sm.webp');
  }
  // The still image that represents a cover, and a fallback if the small twin is missing.
  function coverSrc(c) {
    if (!c) return null;
    if (c.type === 'video') return c.poster ? { src: c.poster, full: c.poster } : null;
    if (!c.src) return null;
    const src = c.still && reduced() ? c.still : c.src;
    return { src: smallOf(src) || src, full: src };
  }
  // Paper-coloured covers (drawings, light renders) need an edge on the paper page.
  function isPaper(c) { return !!c && (/\.svg$/i.test(c.src || '') || (c.tone === 'light' && c.type !== 'video') || /^#(f|e)[0-9a-f]{5}$/i.test(c.bg || '')); }
  function aspectOf(p) { const a = p.cover && +p.cover.aspect; return a > 0 ? a : 1.33; }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function img(c, cls) {
    const s = coverSrc(c);
    if (!s) return null;
    const i = el('img', cls);
    i.alt = '';
    i.decoding = 'async';
    i.draggable = false;
    i.src = s.src;
    if (s.full !== s.src) i.addEventListener('error', function () { i.src = s.full; }, { once: true });
    if (c.fit === 'contain') i.classList.add('is-contain');
    return i;
  }

  function mount(host, opts) {
    injectStyle();
    const o = opts || {};
    const projects = (Array.isArray(o.projects) ? o.projects : []).filter(function (p) { return p && p.slug && !p.hidden; });
    const bySlug = new Map(projects.map(function (p) { return [p.slug, p]; }));
    const seen = new Set();
    const list = [];
    (Array.isArray(o.order) ? o.order : []).forEach(function (s) {
      const p = bySlug.get(s);
      if (p && !seen.has(s)) { seen.add(s); list.push(p); }
    });
    projects.forEach(function (p) { if (!seen.has(p.slug)) { seen.add(p.slug); list.push(p); } });

    const work = host.closest('#work') || document.getElementById('work');
    const gridEl = document.getElementById('grid');
    const sw = document.getElementById('work-view');
    const btns = sw ? Array.prototype.slice.call(sw.querySelectorAll('button[data-view]')) : [];
    const mqFine = mq('(hover: hover) and (pointer: fine) and (min-width: 700px)');
    const mqCompact = mq('(max-width: 699px), (hover: none), (pointer: coarse)');

    /* -------- rows -------- */
    const ol = el('ol', 'wl-list');
    const rows = new Map();
    list.forEach(function (p, i) {
      const li = el('li', 'wl-item');
      li.style.setProperty('--i', String(i));
      const a = el('a', 'wl-row');
      a.href = '#/work/' + p.slug;
      a.setAttribute('data-slug', p.slug);
      a.append(el('span', 'wl-year', p.year || ''));
      const main = el('span', 'wl-main');
      main.append(el('span', 'wl-title', p.title));
      if (p.caption) main.append(el('span', 'wl-cap', p.caption));
      a.append(main);
      const where = el('span', 'wl-where');
      if (p.where) where.append(el('span', 'wl-wh', p.where));
      if (p.role) where.append(el('span', 'wl-role', p.role));
      a.append(where);
      li.append(a);
      ol.append(li);
      rows.set(p.slug, a);
    });
    host.replaceChildren(ol);
    host.classList.add('worklist');

    // Thumbnails only when the compact layout is in use, so desktop never loads them.
    function syncThumbs() {
      if (!mqCompact.matches) return;
      rows.forEach(function (a, slug) {
        if (a.querySelector('.wl-thumb')) return;
        const p = bySlug.get(slug), c = p.cover || {};
        const i = img(c, '');
        if (!i) return;
        i.loading = 'lazy';
        const t = el('span', 'wl-thumb' + (c.fit === 'contain' ? ' is-contain' : '') + (isPaper(c) ? ' is-paper' : ''));
        t.setAttribute('aria-hidden', 'true');
        t.style.setProperty('--a', String(Math.min(1.5, Math.max(0.8, aspectOf(p)))));
        if (c.bg) t.style.setProperty('--wl-bg', c.bg);
        t.append(i);
        a.append(t);
      });
    }
    syncThumbs();
    listen(mqCompact, syncThumbs);

    /* -------- floating preview -------- */
    const pv = el('div', 'wl-preview');
    pv.setAttribute('aria-hidden', 'true');
    document.body.append(pv);
    const st = { x: 0, y: 0, tx: 0, ty: 0, w: PV_W, h: 200, px: 0, py: 0, raf: 0, over: false, slug: null, placed: false, anchor: null, leaveT: 0, row: null, titleRight: 0 };

    // Right edge of the row's title text (the block is wider than its words), plus
    // the 12px hover slide.
    function measureTitle(a) {
      const t = a && a.querySelector('.wl-title');
      if (!t) return 0;
      let right = 0;
      try {
        const rg = document.createRange();
        rg.selectNodeContents(t);
        const rs = rg.getClientRects();
        for (let i = 0; i < rs.length; i++) right = Math.max(right, rs[i].right);
      } catch (e) { right = t.getBoundingClientRect().right; }
      return right + 12;
    }

    function target() {
      const vw = window.innerWidth, vh = window.innerHeight;
      let x, y;
      if (st.anchor) {
        const r = st.anchor.getBoundingClientRect();
        x = r.right - st.w;
        y = r.top + r.height / 2 - st.h / 2;
      } else {
        // Sit right of the pointer and clear of the hovered title's words, in the
        // band before the where/role column. No room there: drop below the row.
        x = Math.max(st.px + OFF_X, st.titleRight + CLEAR);
        y = st.py + OFF_Y;
        if (x + st.w > vw - EDGE) {
          x = st.px + OFF_X;
          if (st.row) y = Math.max(y, st.row.getBoundingClientRect().bottom + 10);
        }
      }
      st.tx = Math.max(EDGE, Math.min(vw - EDGE - st.w, x));
      st.ty = Math.max(EDGE, Math.min(vh - EDGE - st.h, y));
    }
    function place() { pv.style.transform = 'translate3d(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px,0)'; }
    function step() {
      st.raf = 0;
      target();
      if (reduced() || !st.placed) { st.x = st.tx; st.y = st.ty; st.placed = true; }
      else { st.x += (st.tx - st.x) * LERP; st.y += (st.ty - st.y) * LERP; }
      place();
      // Only while the pointer is over the list (or the preview is still settling).
      const moving = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) > 0.3;
      if ((st.over || st.anchor) && moving && !document.hidden) st.raf = requestAnimationFrame(step);
    }
    function kick() { if (!st.raf) st.raf = requestAnimationFrame(step); }

    function show(slug) {
      const p = bySlug.get(slug);
      if (!p) return;
      clearTimeout(st.leaveT);
      if (slug !== st.slug) {
        st.slug = slug;
        const c = p.cover || {};
        st.h = Math.round(PV_W / aspectOf(p));
        pv.style.height = st.h + 'px';
        pv.classList.toggle('is-paper', isPaper(c));
        pv.style.setProperty('--wl-bg', c.bg || '');
        if (!c.bg) pv.style.removeProperty('--wl-bg');
        const i = img(c, '');
        const old = Array.prototype.slice.call(pv.querySelectorAll('img'));
        if (i) {
          pv.append(i);
          const fadeIn = function () { i.classList.add('is-in'); };
          if (i.complete) requestAnimationFrame(fadeIn);
          else { i.addEventListener('load', fadeIn, { once: true }); i.addEventListener('error', fadeIn, { once: true }); }
        }
        // Cross-fade: the old image leaves once the new one is over it.
        old.forEach(function (n) {
          n.classList.remove('is-in');
          setTimeout(function () { if (n.parentNode) n.remove(); }, reduced() ? 0 : 320);
        });
      }
      if (!pv.classList.contains('is-on')) {
        pv.classList.remove('is-leaving');
        st.placed = false; // arrive where it belongs, then follow
        target(); st.x = st.tx; st.y = st.ty; st.placed = true; place();
        void pv.offsetWidth;
        pv.classList.add('is-on');
      }
      kick();
    }
    function hide() {
      if (!pv.classList.contains('is-on')) return;
      pv.classList.remove('is-on');
      pv.classList.add('is-leaving');
      clearTimeout(st.leaveT);
      st.leaveT = setTimeout(function () {
        pv.classList.remove('is-leaving');
        pv.querySelectorAll('img').forEach(function (n) { n.remove(); });
        st.slug = null;
      }, reduced() ? 0 : 340);
    }
    function setActive(a) {
      rows.forEach(function (r) { r.classList.toggle('is-active', r === a); });
      ol.classList.toggle('is-hovering', !!a);
    }

    function rowOf(t) { return t && t.closest ? t.closest('.wl-row') : null; }
    const onMove = function (e) {
      if (e.pointerType !== 'mouse' || !mqFine.matches) return;
      st.px = e.clientX; st.py = e.clientY;
      const a = rowOf(e.target);
      st.over = !!a;
      if (!a) { setActive(null); hide(); return; }
      st.anchor = null;
      if (a !== st.row) { st.row = a; st.titleRight = measureTitle(a); }
      setActive(a);
      show(a.getAttribute('data-slug'));
      kick();
    };
    const onLeave = function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      st.over = false;
      if (st.anchor) return;
      setActive(null);
      hide();
    };
    const onFocusIn = function (e) {
      const a = rowOf(e.target);
      if (!a || !mqFine.matches) return;
      let kb = true;
      try { kb = a.matches(':focus-visible'); } catch (err) { /* old browser: assume keyboard */ }
      if (!kb) return;
      st.anchor = a;
      st.placed = false;
      setActive(a);
      show(a.getAttribute('data-slug'));
      target(); st.x = st.tx; st.y = st.ty; place();
    };
    const onFocusOut = function (e) {
      if (!st.anchor) return;
      if (e.relatedTarget && rowOf(e.relatedTarget)) return; // the next row takes over
      st.anchor = null;
      if (!st.over) { setActive(null); hide(); }
    };
    // Scrolling moves the rows under a still pointer; let the preview catch up.
    let scrollRaf = 0;
    const onScroll = function () {
      if (!(st.over || st.anchor) || scrollRaf) return;
      scrollRaf = requestAnimationFrame(function () {
        scrollRaf = 0;
        if (st.anchor) { kick(); return; }
        const a = rowOf(document.elementFromPoint(st.px, st.py));
        if (!a) { st.over = false; setActive(null); hide(); return; }
        setActive(a); show(a.getAttribute('data-slug'));
      });
    };
    const onClick = function () {
      // The project opens over the page: drop the preview right away.
      st.over = false; st.anchor = null; setActive(null); hide();
    };
    const onFine = function () { if (!mqFine.matches) { st.over = false; st.anchor = null; setActive(null); hide(); } };

    ol.addEventListener('pointermove', onMove, { passive: true });
    ol.addEventListener('pointerleave', onLeave, { passive: true });
    ol.addEventListener('focusin', onFocusIn);
    ol.addEventListener('focusout', onFocusOut);
    ol.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    listen(mqFine, onFine);

    // Motion switched off: animated .svg covers swap to their stills.
    const onMotion = function () {
      rows.forEach(function (a, slug) {
        const t = a.querySelector('.wl-thumb img');
        const s = coverSrc((bySlug.get(slug) || {}).cover);
        if (t && s && t.getAttribute('src') !== s.src) t.src = s.src;
      });
      if (st.slug) { const s = st.slug; st.slug = null; if (pv.classList.contains('is-on')) show(s); }
    };
    document.addEventListener('motionchange', onMotion);

    /* -------- the grid / list switch -------- */
    let view = 'grid', timers = [];
    const clearTimers = function () { timers.forEach(clearTimeout); timers = []; };
    const later = function (f, ms) { timers.push(setTimeout(f, ms)); };

    function apply(v) {
      view = v;
      if (work) work.setAttribute('data-view', v);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
      if (gridEl) gridEl.hidden = v !== 'grid';
      host.hidden = v !== 'list';
      if (v !== 'list') { st.over = false; st.anchor = null; setActive(null); hide(); }
    }
    function cleanup() {
      host.classList.remove('wl-fade', 'wl-enter', 'wl-entering');
      if (gridEl) gridEl.classList.remove('wl-fade');
      if (gridEl) { gridEl.style.opacity = ''; gridEl.style.transition = ''; }
    }
    // Tell the page (the tube re-routes) once the new view has its final height.
    function settled() { document.dispatchEvent(new CustomEvent('workviewchange', { detail: { view: view } })); }
    function setView(v, animate) {
      if (v !== 'list') v = 'grid';
      clearTimers();
      cleanup();
      if (v === view && (host.hidden === (v !== 'list'))) { apply(v); return; }
      const out = view === 'list' ? host : gridEl;
      if (!animate || reduced() || !out) {
        apply(v);
        if (v === 'grid') window.dispatchEvent(new Event('resize'));
        if (animate) settled();
        return;
      }
      // The outgoing view drains away, then the other one comes in.
      out.classList.add('wl-fade');
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
      later(function () {
        out.classList.remove('wl-fade');
        if (v === 'list') host.classList.add('wl-enter');
        else if (gridEl) { gridEl.style.opacity = '0'; }
        apply(v);
        if (v === 'grid') window.dispatchEvent(new Event('resize'));
        void host.offsetWidth;
        // A timer, not rAF: a throttled tab must never strand the rows invisible.
        later(function () {
          if (v === 'list') {
            host.classList.add('wl-entering');
            host.classList.remove('wl-enter');
            later(function () { cleanup(); settled(); }, 600 + list.length * 30);
          } else if (gridEl) {
            gridEl.style.transition = 'opacity .3s ease';
            gridEl.style.opacity = '';
            later(function () { cleanup(); settled(); }, 340);
          }
        }, 20);
      }, 150);
    }
    const onSwitch = function (e) {
      const b = e.target.closest && e.target.closest('button[data-view]');
      if (!b) return;
      const v = b.getAttribute('data-view') === 'list' ? 'list' : 'grid';
      store.set(KEY, v);
      setView(v, true);
    };
    if (sw) {
      sw.hidden = false;
      sw.addEventListener('click', onSwitch);
    }
    setView(store.get(KEY) === 'list' ? 'list' : 'grid', false);

    return {
      // For the project view: the row that opened a project, to use as its origin.
      rowFor: function (slug) { return rows.get(slug) || null; },
      view: function () { return view; },
      destroy: function () {
        clearTimers();
        cleanup();
        cancelAnimationFrame(st.raf);
        cancelAnimationFrame(scrollRaf);
        clearTimeout(st.leaveT);
        ol.removeEventListener('pointermove', onMove);
        ol.removeEventListener('pointerleave', onLeave);
        ol.removeEventListener('focusin', onFocusIn);
        ol.removeEventListener('focusout', onFocusOut);
        ol.removeEventListener('click', onClick);
        window.removeEventListener('scroll', onScroll);
        document.removeEventListener('motionchange', onMotion);
        unlisten(mqFine, onFine);
        unlisten(mqCompact, syncThumbs);
        if (sw) {
          sw.removeEventListener('click', onSwitch);
          sw.hidden = true;
          btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === 'grid')); });
        }
        if (work) work.removeAttribute('data-view');
        const wasList = view === 'list';
        if (gridEl) gridEl.hidden = false;
        host.hidden = true;
        host.replaceChildren();
        if (pv.parentNode) pv.remove();
        const s = document.getElementById(STYLE_ID);
        if (s) s.remove();
        if (wasList) window.dispatchEvent(new Event('resize'));
      }
    };
  }

  FX.worklist = { mount: mount };
})();
