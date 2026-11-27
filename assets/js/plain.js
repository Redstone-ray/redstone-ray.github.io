/*
  Plain version (/plain/): the same content as the home page, as one still
  document. Built once from data.js (window.SITE / PROJECTS / LAYOUT); there is
  no other behaviour here. Media paths in data.js are relative to the site root.
*/
(function () {
  'use strict';

  const SITE = window.SITE;
  const ALL = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
  const LAYOUT = Array.isArray(window.LAYOUT) ? window.LAYOUT : [];
  if (!SITE) return;

  const doc = document;
  const PROJECTS = ALL.filter(function (p) { return p && p.slug && !p.hidden; });
  const BY_SLUG = new Map(PROJECTS.map(function (p) { return [p.slug, p]; }));

  /* -------- tiny DOM helper -------- */
  function h(tag, attrs, kids) {
    const el = doc.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids == null ? [] : kids).forEach(function (c) {
      if (c == null || c === false) return;
      el.append(typeof c === 'string' ? doc.createTextNode(c) : c);
    });
    return el;
  }

  const isExternal = function (u) { return /^https?:\/\//i.test(u); };
  // data.js paths are relative (assets/media/...); this page lives one folder down
  const url = function (u) { return !u ? u : (isExternal(u) || u.charAt(0) === '/' ? u : '/' + u); };
  // Links open in this tab: strip the main site's new-tab markup from inline HTML.
  function sameTab(root) {
    root.querySelectorAll('a[target]').forEach(function (a) { a.removeAttribute('target'); a.removeAttribute('rel'); });
    return root;
  }

  /* -------- images -------- */
  // Every .webp under assets/media has a 720px "-sm" twin (see site.js smallOf).
  function smallOf(src) {
    if (!src || isExternal(src) || !/\.webp$/i.test(src) || /-(sm|poster)\.webp$/i.test(src)) return null;
    return src.replace(/\.webp$/i, '-sm.webp');
  }
  let eager = 2; // the first couple of images load straight away

  // One src chosen for the viewport, like site.js pickSrc (no srcset, so each
  // image shows at its own size, never blown up past it).
  function img(src, alt, aspect) {
    const sm = smallOf(src);
    const pick = sm && window.innerWidth < 600 ? sm : src;
    const a = +aspect > 0 ? +aspect : 0;
    const el = h('img', {
      src: url(pick),
      alt: alt || '',
      width: a ? 1600 : null,
      height: a ? Math.round(1600 / a) : null,
      loading: eager > 0 ? null : 'lazy',
      decoding: 'async'
    });
    eager--;
    if (pick !== src) el.addEventListener('error', function () { el.src = url(src); }, { once: true });
    return el;
  }

  function fig(media, caption, cls) {
    return h('figure', { class: cls || null }, [media, caption ? h('figcaption', { text: caption }) : null]);
  }

  // One gallery entry as figures: images as they are, videos as their poster,
  // a compare as its two images one after the other.
  function figure(it) {
    const wide = it.wide ? 'is-wide' : null;
    if (it.type === 'compare') {
      const labels = Array.isArray(it.labels) ? it.labels : [];
      const one = function (src, label) {
        return fig(img(src, (it.alt || '') + (label ? ' — ' + label : '')), label);
      };
      return h('figure', { class: ['pair', wide].filter(Boolean).join(' ') }, [
        one(it.before, labels[0]),
        one(it.after, labels[1]),
        it.caption ? h('figcaption', { text: it.caption }) : null
      ]);
    }
    if (it.type === 'video') {
      if (!it.poster) return null;
      return fig(img(it.poster, it.alt), it.caption, wide);
    }
    const isSvg = /\.svg$/i.test(it.src || '');
    // a frozen twin for an animated drawing
    const src = it.still || it.src;
    const pic = img(src, it.alt, isSvg ? it.aspect : null);
    let media = pic;
    if (it.srcNarrow) {
      const a = +it.aspectNarrow;
      media = h('picture', null, [
        h('source', { media: '(max-width: 599px)', srcset: url(it.srcNarrow), width: a > 0 ? 1000 : null, height: a > 0 ? Math.round(1000 / a) : null }),
        pic
      ]);
    }
    return fig(media, it.caption, wide);
  }

  // Mirrors renderProject/buildGallery on the main site: the cover leads unless
  // it opts out or the gallery already shows the same file.
  function mediaOf(p) {
    const items = (Array.isArray(p.gallery) ? p.gallery : []).slice();
    const c = p.cover || {};
    const used = new Set();
    items.forEach(function (it) { [it.src, it.before, it.after].forEach(function (s) { if (s) used.add(s); }); });
    if (c.src && !used.has(c.src) && c.lead !== false) {
      const isVideo = c.type === 'video';
      items.unshift({
        type: isVideo ? 'video' : 'image',
        src: c.src, poster: c.poster, still: c.still, alt: c.alt || p.title,
        aspect: c.aspect, wide: true
      });
    }
    return items.map(figure).filter(Boolean);
  }

  /* -------- order: LAYOUT rows flattened, then anything not listed -------- */
  const seen = new Set();
  const order = [];
  LAYOUT.forEach(function (row) {
    if (!Array.isArray(row)) return;
    row.forEach(function (s) {
      const p = BY_SLUG.get(s);
      if (p && !seen.has(s)) { seen.add(s); order.push(p); }
    });
  });
  PROJECTS.forEach(function (p) { if (!seen.has(p.slug)) { seen.add(p.slug); order.push(p); } });

  /* -------- intro -------- */
  const intro = doc.getElementById('intro');
  if (intro && SITE.hero) {
    intro.append(
      SITE.hero.eyebrow ? h('p', { class: 'eyebrow', text: SITE.hero.eyebrow }) : '',
      SITE.hero.headline ? h('p', { class: 'lede', html: SITE.hero.headline }) : ''
    );
  }

  const main = doc.getElementById('main');
  const section = function (id, title, kids) {
    return h('section', { id: id, 'aria-labelledby': id + '-h' }, [h('h2', { id: id + '-h', text: title })].concat(kids));
  };

  /* -------- About -------- */
  const about = [];
  if (SITE.location) about.push(h('p', { class: 'quiet', text: SITE.location }));
  (SITE.about || []).forEach(function (para) { about.push(sameTab(h('p', { html: para }))); });
  about.push(h('figure', { class: 'portrait' }, h('img', {
    src: '/assets/media/about/portrait.webp',
    srcset: '/assets/media/about/portrait-sm.webp 530w, /assets/media/about/portrait.webp 883w',
    sizes: '(min-width: 760px) 340px, 60vw',
    width: 883, height: 1200,
    alt: 'Portrait of Richard Ding',
    decoding: 'async'
  })));
  eager--;
  if (Array.isArray(SITE.facts) && SITE.facts.length) {
    about.push(h('dl', { class: 'kv' }, SITE.facts.map(function (f) {
      return h('div', null, [h('dt', { text: f.k }), h('dd', { text: f.v })]);
    })));
  }

  /* -------- Work -------- */
  const work = order.map(function (p) {
    const meta = h('dl', { class: 'meta' });
    [['Year', p.year], ['Where', p.where], ['Role', p.role]].forEach(function (r) {
      if (r[1]) meta.append(h('div', null, [h('dt', { text: r[0] }), h('dd', { text: r[1] })]));
    });
    const links = Array.isArray(p.links) && p.links.length
      ? h('ul', { class: 'links' }, p.links.map(function (l) { return h('li', null, h('a', { href: l.url, text: l.label })); }))
      : null;
    return h('section', { id: p.slug, class: 'project', 'aria-labelledby': p.slug + '-h' }, [
      h('h3', { id: p.slug + '-h', text: p.title }),
      meta.childNodes.length ? meta : null,
      p.caption ? h('p', { class: 'caption', text: p.caption }) : null
    ].concat((p.body || []).map(function (para) { return sameTab(h('p', { html: para })); }), [links], mediaOf(p)));
  });

  /* -------- CV (same groups and order as the main page) -------- */
  const cv = SITE.cv || {};
  const row = function (e) {
    return h('li', null, [
      e.when ? h('span', { class: 'when', text: e.when }) : null,
      h('span', { class: 'what', text: e.what || '' }),
      e.where ? h('span', { class: 'where', text: e.where }) : null,
      e.note ? h('span', { class: 'note', text: e.note }) : null
    ]);
  };
  const group = function (key, title, list, kv) {
    if (!Array.isArray(list) || !list.length) return null;
    const body = kv
      ? h('dl', { class: 'kv' }, list.map(function (e) { return h('div', null, [h('dt', { text: e.k || '' }), h('dd', { text: e.v || '' })]); }))
      : h('ol', { class: 'cv' }, list.map(row));
    return h('section', { class: 'cv-group', 'aria-labelledby': 'cv-' + key }, [h('h3', { id: 'cv-' + key, text: title }), body]);
  };
  const pubs = cv.publications && cv.publications.show ? cv.publications.items : null;
  const cvKids = [
    h('p', { class: 'quiet' }, [
      SITE.shortRole ? SITE.shortRole + ' · ' : '',
      h('a', { href: 'https://flowcv.com/resume/usnd3jsmnhos', text: 'Full CV' })
    ]),
    group('experience', 'Experience', cv.experience),
    group('education', 'Education', cv.education),
    pubs ? group('publications', 'Publications', pubs) : null,
    group('talks', 'Talks', cv.talks),
    group('awards', 'Awards', cv.awards),
    group('service', 'Service', cv.service),
    group('skills', 'Skills', cv.skills, true)
  ].filter(Boolean);

  /* -------- Contact -------- */
  const contact = h('address', null, h('ul', { class: 'links' }, [
    SITE.email ? h('li', null, h('a', { href: 'mailto:' + SITE.email, text: SITE.email })) : null
  ].concat((SITE.links || []).map(function (l) { return h('li', null, h('a', { href: l.url, text: l.label })); }))));

  main.append(
    section('about', 'About', about),
    section('work', 'Selected work', work),
    section('cv', 'CV', cvKids),
    section('contact', 'Contact', [contact])
  );

  /* -------- Contents -------- */
  const nav = doc.getElementById('contents');
  if (nav) {
    const li = function (id, text, kids) { return h('li', null, [h('a', { href: '#' + id, text: text }), kids || null]); };
    nav.append(h('ol', null, [
      li('about', 'About'),
      li('work', 'Selected work', h('ol', null, order.map(function (p) { return li(p.slug, p.title); }))),
      li('cv', 'CV'),
      li('contact', 'Contact')
    ]));
    nav.hidden = false;
  }

  // A link straight to a project (/plain/#slug) lands once the content exists.
  if (location.hash.length > 1) {
    const target = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
})();
