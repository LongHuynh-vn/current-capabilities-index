/* Current Capabilities Index (CCI) site. Plain SVG, no dependencies. Data comes from data.js (window.ECI). */
(function () {
  'use strict';
  const D = window.ECI;
  const NS = 'http://www.w3.org/2000/svg';
  // the top two public models with an Epoch score (set by build_data.py); the gap, replication and leave-one-out views compare these two
  const LA = D.lead.a, LB = D.lead.b;

  // ---------------------------------------------------------------- helpers
  function s(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, attrs, parent) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  const $ = (id) => document.getElementById(id);
  function lin(d0, d1, r0, r1) {
    const f = (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
    f.inv = (p) => d0 + (p - r0) / (r1 - r0) * (d1 - d0);
    f.d = [d0, d1];
    return f;
  }
  function niceTicks(a, b, n) {
    const raw = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    const st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
    const out = [];
    for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10));
    return out;
  }
  const fmt = (v, d = 2) => (v == null || isNaN(v)) ? '—' : v.toFixed(d);
  const sgn = (v, d = 2) => (v == null || isNaN(v)) ? '—' : (v > 0.0000001 ? '+' : v < -0.0000001 ? '−' : '') + Math.abs(v).toFixed(d);
  const pct = (v, d = 0) => (v == null) ? '—' : (v * 100).toFixed(d) + '%';
  function quantile(arr, p) {
    const a = arr.slice().sort((x, y) => x - y);
    const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return a[lo] + (a[hi] - a[lo]) * (i - lo);
  }
  const short = (m) => m.replace(/^Claude /, '').replace(/^Gemini 4 /, 'Gemini ');
  // The two FrontierMath names differ only near the end, so cutting them off makes them look the same. For tight labels.
  const shortBench = (b) => b.replace(/^FrontierMath-Tiers-1-3-(v\d+)-Private$/, 'FrontierMath T1–3 $1').replace(/^FrontierMath-Tier-4-(v\d+)-Private$/, 'FrontierMath T4 $1');
  const width = (el) => Math.max(280, el.clientWidth);
  const isNarrow = () => window.innerWidth < 640;
  const isCompact = () => window.innerWidth <= 860; // same breakpoint as the CSS: touch-sized rows and controls
  // Trim an SVG label to a pixel width, ending in an ellipsis. Tooltips and tables keep the full text.
  function fitText(node, maxW) {
    const len = node.getComputedTextLength ? node.getComputedTextLength() : 0;
    if (!len || len <= maxW) return;
    const full = node.textContent;
    let n = Math.min(full.length - 1, Math.ceil(full.length * maxW / len));
    do { node.textContent = full.slice(0, n).trimEnd() + '…'; n--; } while (n > 0 && node.getComputedTextLength() > maxW);
  }

  // rounded data-end bar, square at the baseline (x0)
  function hbar(x0, x1, y, hh, r) {
    r = Math.min(r == null ? 4 : r, Math.abs(x1 - x0), hh / 2);
    if (Math.abs(x1 - x0) < 0.5) return `M${x0},${y}h0.5v${hh}h-0.5Z`;
    const d = x1 > x0 ? 1 : -1;
    return `M${x0},${y}H${x1 - d * r}Q${x1},${y} ${x1},${y + r}V${y + hh - r}Q${x1},${y + hh} ${x1 - d * r},${y + hh}H${x0}Z`;
  }

  // ---------------------------------------------------------------- orgs and color
  const ORGS = [
    { k: 'OpenAI', label: 'OpenAI', v: '--org-openai' },
    { k: 'Anthropic', label: 'Anthropic', v: '--org-anthropic' },
    { k: 'Google DeepMind', label: 'Google DeepMind', v: '--org-google' },
    { k: 'Other', label: 'Other labs', v: '--org-other' },
  ];
  const orgKey = (o) => (o === 'OpenAI' || o === 'Anthropic' || o === 'Google DeepMind') ? o : 'Other';
  const orgColor = (o) => `var(${ORGS.find((x) => x.k === orgKey(o)).v})`;
  const ORG = {};
  D.tracked.forEach((t) => { ORG[t.m] = t.org; });
  D.epoch.forEach((e) => { if (!ORG[e.m]) ORG[e.m] = e.org; });
  D.leaderboard.forEach((e) => { if (!ORG[e.m]) ORG[e.m] = e.org; });
  const colorOf = (m) => orgColor(ORG[m] || 'Other');

  // ---------------------------------------------------------------- provisional models
  // In the CCI but not scored by Epoch yet. Every chart and table marks them with the same dagger after the name.
  const PROV = new Set(D.leaderboard.filter((r) => r.prov).map((r) => r.m));
  const PROV_NOTE = 'Provisional: no Epoch score yet';
  const provRows = (m) => (PROV.has(m) ? [{ v: '† Provisional', l: 'no Epoch score yet' }] : []);
  // append the mark to an SVG <text> or HTML element that already holds the model's name
  function provMark(node, m) {
    if (!PROV.has(m)) return;
    if (node.namespaceURI === NS) s('tspan', { class: 'prov-mark', dx: 2, text: '†' }, node);
    else h('span', { class: 'prov-mark', title: PROV_NOTE, text: '†' }, node);
  }

  // ---------------------------------------------------------------- shared app state + global filter
  const App = window.ECIApp = { D, charts: [] };
  const META = {};
  D.epoch.forEach((e) => { META[e.m] = { org: e.org, date: e.date, access: e.access, detail: e.detail, country: e.country, eci: e.eci, lo: e.lo, hi: e.hi }; });
  D.leaderboard.forEach((r) => {
    if (!META[r.m]) META[r.m] = { org: r.org, date: r.date, access: r.access, detail: r.detail, country: r.country, eci: r.official };
    Object.assign(META[r.m], { s4: r.S4, rank: r.rank });
  });
  App.META = META;
  // `limited`: also show models that are not public. Off by default: the CCI ranks public models.
  App.filter = { limited: false, q: '', orgs: null, access: 'all', from: null, to: null, minEci: null, bench: 'all' };
  const LIMITED = new Set(D.leaderboard.filter((r) => r.lim).map((r) => r.m));
  const LBROW = {}; D.leaderboard.forEach((r) => { LBROW[r.m] = r; });
  // Unlike the other filters, this one sets who takes part in the ranking, so ranks and rank probabilities follow it.
  const inScope = (m) => App.filter.limited || !LIMITED.has(m);
  const rankOf = (m) => { const r = LBROW[m]; return r ? (App.filter.limited ? r.rank : r.prank) : null; };   // null: not ranked
  const rankProbs = (t) => (App.filter.limited ? t.rank4all : t.rank4);
  const scopeText = () => (App.filter.limited ? `all ${D.leaderboard.length} models` : `${D.leaderboard.length - LIMITED.size} public models`);
  // Epoch files invitation-only models (GPT-Ada) under "Other", but their weights are closed. "Unknown" access stays null.
  const weightsOf = (x) => (x.access === 'Open weights' ? 'open' : x.access === 'Closed weights' || x.detail === 'Limited access' ? 'closed' : null);
  App.weightsOf = weightsOf;
  function passes(m) {
    const f = App.filter, x = META[m] || { org: ORG[m] || 'Unknown' };
    if (!inScope(m)) return false;
    if (f.q && !m.toLowerCase().includes(f.q) && !(x.org || '').toLowerCase().includes(f.q)) return false;
    if (f.orgs && !f.orgs.has(x.org)) return false;
    if (f.access !== 'all' && weightsOf(x) !== f.access) return false;
    if (f.from && (!x.date || x.date < f.from)) return false;
    if (f.to && (!x.date || x.date > f.to)) return false;
    if (f.minEci != null) { const v = x.eci != null ? x.eci : x.s4; if (v == null || v < f.minEci) return false; }
    return true;
  }
  const benchPasses = (b) => App.filter.bench === 'all' || b.group === App.filter.bench;
  App.passes = passes; App.benchPasses = benchPasses;
  const openProfile = (m, cmp) => { hideTip(); if (App.openProfile) App.openProfile(m, cmp); };
  function emptyIn(el, msg) { el.replaceChildren(); const d = document.createElement('div'); d.className = 'empty'; d.textContent = msg || 'No models match the current filters.'; el.appendChild(d); }

  function isDark() {
    const t = document.documentElement.dataset.theme;
    if (t) return t === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  const RAMP = ['#cde2fb', '#b7d3f6', '#9ec5f4', '#86b6ef', '#6da7ec', '#5598e7', '#3987e5', '#2a78d6', '#256abf', '#1c5cab', '#184f95', '#104281', '#0d366b'];
  function hex2rgb(x) { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function rgb2hex(c) { return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); }
  function seq(t) { // sequential blue; dark mode runs dark -> light so "more" is always more contrast
    t = Math.max(0, Math.min(1, t));
    const ramp = isDark() ? RAMP.slice(0, 11).reverse() : RAMP;
    const i = t * (ramp.length - 1), lo = Math.floor(i), hi = Math.ceil(i);
    return mix(ramp[lo], ramp[hi], i - lo);
  }
  function div(t) { // diverging, t in [-1, 1]: red <- gray -> blue
    const dk = isDark();
    const mid = dk ? '#383835' : '#f0efec', pos = dk ? '#3987e5' : '#2a78d6', neg = dk ? '#e66767' : '#e34948';
    t = Math.max(-1, Math.min(1, t));
    return t >= 0 ? mix(mid, pos, t) : mix(mid, neg, -t);
  }
  function inkOn(bg) {
    const c = hex2rgb(bg).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return L > 0.179 ? '#0b0b0b' : '#ffffff';   // whichever of the two has more contrast (they tie at 0.179)
  }

  // ---------------------------------------------------------------- tooltip
  const tip = $('tip');
  let tipFocus = null;   // re-places the tooltip of the keyboard-focused mark; null when a pointer opened it
  function showTip(ev, title, rows) {
    tip.replaceChildren();
    if (title) h('div', { class: 't-title', text: title }, tip);
    rows.forEach((r) => {
      const row = h('div', { class: 't-row' }, tip);
      if (r.c) { const k = h('span', { class: 'key-line' }, row); k.style.background = r.c; }
      h('span', { class: 'v', text: r.v }, row);
      if (r.l) h('span', { class: 'l', text: r.l }, row);
    });
    tip.classList.add('on');
    moveTip(ev);
  }
  function moveTip(ev) {
    const pad = 14, w = tip.offsetWidth, hh = tip.offsetHeight;
    let x = ev.clientX + pad, y = ev.clientY + pad;
    if (x + w > window.innerWidth - 8) x = ev.clientX - w - pad;
    if (y + hh > window.innerHeight - 8) y = (ev.top != null ? ev.top : ev.clientY) - hh - pad;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { tip.classList.remove('on'); tipFocus = null; }
  // Tabbing to a row below the fold scrolls the page: the tooltip of a focused mark follows it, any other one closes.
  // Capture, so scrolling inside the coverage grid or the drawer counts too.
  window.addEventListener('scroll', () => { if (tipFocus) tipFocus(); else hideTip(); }, { passive: true, capture: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') hideTip(); }, true);
  // fn(ev) returns { title, rows } or null. focusable: also a tab stop, with the tooltip on keyboard focus.
  // touch: a tap opens the tooltip and it stays until the next tap or scroll. Off for charts that handle taps themselves.
  function bindTip(node, fn, focusable, touch = !!focusable) {
    const show = (ev) => { const t = fn(ev); if (t) showTip(ev, t.title, t.rows); else hideTip(); };
    const byTouch = (ev) => touch && ev.pointerType === 'touch';
    node.addEventListener('pointermove', (ev) => { if (!byTouch(ev)) { tipFocus = null; show(ev); } });
    node.addEventListener('pointerleave', (ev) => { if (!byTouch(ev)) hideTip(); });
    if (touch) node.addEventListener('pointerup', (ev) => { if (byTouch(ev)) show(ev); });
    if (!focusable) return;
    node.setAttribute('tabindex', '0');
    const place = () => {
      const r = node.getBoundingClientRect(), t = fn(null);
      if (!t || r.bottom < 0 || r.top > window.innerHeight) { tip.classList.remove('on'); return; }
      showTip({ clientX: r.left + 40, clientY: r.bottom, top: r.top }, t.title, t.rows);
    };
    node.addEventListener('focus', () => { if (node.matches(':focus-visible')) { tipFocus = place; place(); } });
    node.addEventListener('blur', hideTip);
    // role="img" hides everything inside an svg from screen readers, so a chart with tab stops becomes a group
    if (node.ownerSVGElement) node.ownerSVGElement.setAttribute('role', 'group');
    if (!node.getAttribute('aria-label')) {
      const t = fn(null);
      if (t) node.setAttribute('aria-label', `${t.title}: ${t.rows.map((r) => [r.v, r.l].filter(Boolean).join(' ')).join(', ')}`);
      if (t && !node.getAttribute('role')) node.setAttribute('role', 'img');
    }
  }

  // ---------------------------------------------------------------- shared pieces
  function svgIn(el, w, hgt, label) {
    el.replaceChildren();
    const svg = s('svg', { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}`, role: 'img', 'aria-label': label }, el);
    return svg;
  }
  function xAxis(svg, x, y0, y1, ticks, fmtT, bottom) {
    const g = s('g', { class: 'ax' }, svg);
    ticks.forEach((t) => {
      s('line', { x1: x(t), x2: x(t), y1: y0, y2: y1, class: 'gridline' }, g);
      s('text', { x: x(t), y: bottom ? y1 + 16 : y0 - 6, 'text-anchor': 'middle', text: fmtT ? fmtT(t) : t }, g);
    });
    return g;
  }
  function orgLegend(el) {
    el.replaceChildren();
    ORGS.forEach((o) => {
      const it = h('span', { class: 'item' }, el);
      const k = h('span', { class: 'key-dot' }, it); k.style.background = `var(${o.v})`;
      h('span', { text: o.label }, it);
    });
  }
  function legend(el, items) {
    el.replaceChildren();
    items.forEach((i) => {
      const it = h('span', { class: 'item' }, el);
      const k = h('span', { class: i.cls || 'key-dot', text: i.glyph || '' }, it);
      if (i.c) k.style.background = i.c;
      if (i.border) k.style.borderColor = i.border;
      h('span', { text: i.l }, it);
    });
  }
  const PROV_KEY = { l: PROV_NOTE, cls: 'prov-mark', glyph: '†' };
  // legend for a chart whose card has no legend element of its own: created once, right above the chart
  function legendAbove(chart, items) {
    let el = chart.previousElementSibling;
    if (!el || !el.classList.contains('legend')) { el = h('div', { class: 'legend' }); chart.before(el); }
    el.style.display = items.length ? '' : 'none';
    legend(el, items);
  }
  // Enter or Space activates a focusable row. preventDefault matters: opening the drawer moves focus to its Close
  // button, and without it the same key press would go on to "click" that button and close the drawer again.
  function onActivate(node, fn) {
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }
  function segmented(el, opts, cur, onPick) {
    // picking an option re-renders the toggle: keep keyboard focus on the button that was pressed
    const at = [...el.children].indexOf(document.activeElement);
    el.replaceChildren();
    opts.forEach((o) => {
      const b = h('button', { type: 'button', text: o.l, 'aria-pressed': String(o.k === cur) }, el);
      b.addEventListener('click', () => onPick(o.k));
    });
    if (at >= 0 && el.children[at]) el.children[at].focus();
  }
  // Column options: l label, f cell text, num right-aligned, cls extra class, sw swatch color, m model name (adds the
  // provisional mark), v2 quieter second value, key: stays in view when a phone scrolls the table sideways.
  function makeTable(el, cols, rows, opts) {
    const t = h('table');
    const tr = h('tr', null, h('thead', null, t));
    // sorting re-renders the table: remember which header had keyboard focus and give it back afterwards
    const hadFocus = opts && opts.sort ? [...el.querySelectorAll('th')].indexOf(document.activeElement) : -1;
    el.replaceChildren(t);
    cols.forEach((c, i) => {
      const th = h('th', { text: c.l, scope: 'col', class: (c.num ? 'num ' : '') + (c.key ? 'col-key ' : '') + (opts && opts.sort ? 'sortable' : '') }, tr);
      if (opts && opts.sort) {
        th.tabIndex = 0;
        th.setAttribute('aria-sort', opts.sortCol === i ? (opts.sortDir > 0 ? 'ascending' : 'descending') : 'none');
        th.addEventListener('click', () => opts.sort(i));
        onActivate(th, () => opts.sort(i));
        if (i === hadFocus) th.focus();
      }
      if (opts && opts.sortCol === i) th.textContent = c.l + (opts.sortDir > 0 ? ' ↑' : ' ↓');
    });
    const tb = h('tbody', null, t);
    if (!rows.length) h('td', { colspan: cols.length, class: 'empty', text: (opts && opts.empty) || 'No models match the current filters.' }, h('tr', null, tb));
    rows.forEach((r) => {
      const row = h('tr', null, tb);
      if (opts && opts.rowClick) { row.className = 'clickable'; row.tabIndex = 0; row.addEventListener('click', () => opts.rowClick(r)); onActivate(row, () => opts.rowClick(r)); }
      cols.forEach((c) => {
        const v = c.f(r);
        const td = h('td', { class: (c.num ? 'num' : '') + (c.key ? ' col-key' : '') + (c.cls ? ' ' + c.cls(r) : '') }, row);
        if (c.sw) { const sw = h('span', { class: 'swatch' }, td); sw.style.background = c.sw(r); }
        td.appendChild(document.createTextNode(v == null ? '—' : v));
        if (c.m) provMark(td, c.m(r));
        if (c.v2) h('span', { class: 'cell-2', text: c.v2(r) }, td);
      });
    });
    return t;
  }
  const MODEL_COL = { l: 'Model', key: true, f: (r) => r.m, m: (r) => r.m, sw: (r) => colorOf(r.m) };

  const TABLES = {};
  document.querySelectorAll('.table-toggle[data-for]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.for, box = $(id + '-table');
      const show = box.hidden;
      box.hidden = !show;
      btn.textContent = show ? 'Hide table' : 'Show table';
      if (show && TABLES[id]) TABLES[id](box);
    });
  });
  function refreshTable(id) { const box = $(id + '-table'); if (box && !box.hidden && TABLES[id]) TABLES[id](box); }

  // ---------------------------------------------------------------- derived data
  const T = {}; D.tracked.forEach((t) => { T[t.m] = t; });
  // Show the published two-decimal scores everywhere, so charts, tables and gaps agree with the archive's CSV. The tracked
  // rows carry a third decimal, and rounding those again can land 0.01 off (171.345 is published as 171.34).
  D.tracked.forEach((t) => {
    ['S2', 'S4', 'S5', 'S6', 'noSpire'].forEach((k) => { if (t[k] != null) t[k] = LBROW[t.m] && LBROW[t.m][k] != null ? LBROW[t.m][k] : +t[k].toFixed(2); });
    if (t.prevS4 != null) t.prevS4 = +t.prevS4.toFixed(2);
  });
  D.tracked.forEach((t) => {
    t.b4 = t.boot4.length ? { med: quantile(t.boot4, 0.5), lo: quantile(t.boot4, 0.05), hi: quantile(t.boot4, 0.95) } : null;
    t.b5 = t.boot5.length ? { med: quantile(t.boot5, 0.5), lo: quantile(t.boot5, 0.05), hi: quantile(t.boot5, 0.95) } : null;
  });
  const byS4 = D.tracked.slice().sort((a, b) => b.S4 - a.S4);
  const BENCH = {}; D.bench.forEach((b) => { BENCH[b.b] = b; });
  const GROUP_LABEL = { epoch: 'Epoch set', swap: 'version replacement', new: 'new benchmark' };
  const STATUS_LABEL = { saturated: 'saturated', near: 'near-saturated', active: '' };

  // ---------------------------------------------------------------- tiles
  function renderTiles() {
    const [a, second] = byS4.filter((t) => inScope(t.m)), el = $('tiles');   // either can be provisional, unlike LA and LB
    el.replaceChildren();
    const tile = (cls, label, value, sub, sw) => {
      const t = h('div', { class: 'tile ' + cls }, el);
      const l = h('div', { class: 'label' }, t);
      if (sw) { const k = h('span', { class: 'swatch' }, l); k.style.background = sw; }
      l.appendChild(document.createTextNode(label));
      h('div', { class: 'value', text: value }, t);
      h('div', { class: 'sub', text: sub }, t);
    };
    tile('hero-tile', `${a.m}, CCI`, fmt(a.S4), a.prov ? 'Provisional: no Epoch score yet' : `Epoch official ${fmt(a.official)}`, colorOf(a.m));
    const provs = [a, second].filter((t) => t.prov).map((t) => short(t.m));
    tile('', `Lead over ${short(second.m)}`, sgn(a.S4 - second.S4), provs.length ? `${provs.join(' and ')} ${provs.length > 1 ? 'are' : 'is'} provisional` : `On Epoch's set: ${sgn(a.official - second.official)}`);
    // resampling only drops scores a model has; it says nothing about the ones a provisional model still lacks
    tile('', 'Holds #1 when resampled', share(rankProbs(a)[0]), `of ${D.nboot} resamples, 20% of benchmarks dropped each${a.prov ? '. Does not cover its missing scores' : ''}`);
    tile('', 'Benchmarks in S4', String(D.nbenchS4), `${D.nobsS4.toLocaleString()} scores in the fit`);
  }

  // ---------------------------------------------------------------- leaderboard
  const SCEN = [
    { k: 'S4', l: 'S4 (headline)', long: 'S4: current versions + 9 new benchmarks' },
    { k: 'S5', l: 'S5', long: 'S5: S4 without 7 saturated benchmarks' },
    { k: 'S6', l: 'S6', long: 'S6: S5 without 5 near-saturated benchmarks' },
    { k: 'S2', l: 'S2', long: 'S2: version swaps only' },
    { k: 'noSpire', l: 'S4 − SpireClimb', long: 'S4 without SpireClimb' },
  ];
  // A model's place among all models in the ranking, per scenario: the same numbers as the All models table and the
  // profiles. Only the "Public only" switch changes who is ranked; no other filter renumbers the rows it leaves.
  const RANK = {};
  D.bench.forEach((b) => { b.allObs = b.obs; });
  function applyScope() {
    // each benchmark's observed scores, count and best score follow the switch too (its fitted curve does not)
    D.bench.forEach((b) => { b.obs = b.allObs.filter(([m]) => inScope(m)); b.n = b.obs.length; b.best = Math.max(...b.obs.map(([, v]) => v)); });
    SCEN.forEach(({ k }) => {
      RANK[k] = {};
      D.leaderboard.filter((r) => r[k] != null && inScope(r.m)).sort((a, b) => b[k] - a[k] || a.rank - b.rank).forEach((r, i) => { RANK[k][r.m] = k === 'S4' ? rankOf(r.m) : i + 1; });
    });
  }
  const lbRows = () => D.tracked.filter((t) => passes(t.m)).sort((a, b) => RANK[lbScen][a.m] - RANK[lbScen][b.m]);
  const NO_TRACKED = 'None of the tracked models match the current filters.';
  let lbScen = 'S4', lbState = null, lbOrderT = 0;
  function renderLeaderboard(animate) {
    const sc = SCEN.find((x) => x.k === lbScen);
    segmented($('lb-scen'), SCEN, lbScen, (k) => { lbScen = k; renderLeaderboard(true); refreshTable('lb'); });
    $('lb-sub').textContent = `${sc.long} · ${D.nbench[lbScen]} benchmarks · # is the rank among ${scopeText()}`;
    const hasBoot = lbScen === 'S4' || lbScen === 'S5';
    const legItems = [
      { l: 'CCI score, by lab', c: 'linear-gradient(90deg, var(--org-openai) 0 33%, var(--org-anthropic) 33% 66%, var(--org-google) 66%)' },
      { l: 'Epoch official', cls: 'key-ring' },
    ];
    if (hasBoot) legItems.push({ l: 'Bootstrap 5–95% range', cls: 'key-band', c: 'color-mix(in srgb, var(--text-secondary) 28%, transparent)' });
    const rows = lbRows();
    if (rows.some((t) => PROV.has(t.m))) legItems.push(PROV_KEY);
    legend($('lb-legend'), legItems);
    const lg = $('lb-legend');
    const orgBox = h('span', { class: 'item lg-orgs' }, lg);
    ORGS.forEach((o) => { const it = h('span', { class: 'item' }, orgBox); const k = h('span', { class: 'key-dot' }, it); k.style.background = `var(${o.v})`; h('span', { text: o.label }, it); });

    const el = $('lb-chart'), W = width(el), nar = isNarrow() || W < 520;   // also narrow when the card is, e.g. mid-resize
    const L = nar ? 120 : 186, R = nar ? 48 : 150, top = 26, rh = isCompact() ? 32 : 30;
    const rankX = nar ? 15 : 32;   // ranks right-align here, names start 7px further on
    if (!rows.length) { lbState = null; emptyIn(el, NO_TRACKED); return; }
    const Hh = top + rows.length * rh + 26;
    const key = [W, isDark(), rows.map((r) => r.m).sort().join(',')].join('|');
    // fixed domain across scenarios so toggling compares positions
    let lo = Infinity, hi = -Infinity;
    D.tracked.filter((t) => inScope(t.m)).forEach((t) => {
      SCEN.forEach((c) => { if (t[c.k] != null) { lo = Math.min(lo, t[c.k]); hi = Math.max(hi, t[c.k]); } });
      if (t.official) { lo = Math.min(lo, t.official); hi = Math.max(hi, t.official); }
      if (t.b4) hi = Math.max(hi, t.b4.hi);
      if (t.b5) { lo = Math.min(lo, t.b5.lo); hi = Math.max(hi, t.b5.hi); }
    });
    lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
    const x = lin(lo, hi, L + 8, W - R - 8);
    const vx = W - R + 12 + (nar ? 34 : 52);
    // Build once per (width, theme, row set); scenario switches only move marks so rows and dots glide.
    if (!animate || !lbState || lbState.key !== key) {
      const svg = svgIn(el, W, Hh, 'Dot chart of capability scores by model');
      const ticks = niceTicks(lo, hi, nar ? 3 : 8);
      const ax = xAxis(svg, x, top - 4, top + rows.length * rh, ticks, null, true);
      // the chart is taller than most screens: repeat the scale above the first row
      if (rows.length > 8) ticks.forEach((t) => s('text', { x: x(t), y: 12, 'text-anchor': 'middle', text: t }, ax));
      s('text', { x: rankX, y: 12, class: 'lbl', 'text-anchor': 'end', text: '#' }, svg);
      s('text', { x: rankX + 7, y: 12, class: 'lbl', text: 'Model' }, svg);
      s('text', { x: vx, y: 12, class: 'lbl', 'text-anchor': 'end', text: 'Score' }, svg);
      if (!nar) s('text', { x: W, y: 12, class: 'lbl', 'text-anchor': 'end', text: 'vs Epoch' }, svg);
      const nodes = {};
      rows.forEach((t) => {
        const cy = rh / 2, c = colorOf(t.m);
        const g = s('g', { class: 'row lb-row clickable', role: 'button', 'aria-label': t.m }, svg);
        s('rect', { x: 0, y: 1, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
        if (!nar) s('circle', { cx: 5, cy, r: 4, style: `fill:${c}` }, g);   // phones: the colored score dot is enough
        const n = {
          g,
          rank: s('text', { x: rankX, y: cy + 4, class: 'lbl-rank', 'text-anchor': 'end' }, g),
          label: s('text', { x: rankX + 7, y: cy + 4, class: 'lbl-1', text: nar ? short(t.m) : t.m }, g),
          band: s('rect', { y: cy - 4, height: 8, rx: 4, style: `fill:${c};opacity:0.22` }, g),
          link: s('line', { y1: cy, y2: cy, style: 'stroke:var(--muted);stroke-width:1' }, g),
          off: t.official != null ? s('circle', { cx: x(t.official), cy, r: 4.5, style: 'fill:var(--surface-1);stroke:var(--muted);stroke-width:2' }, g) : null,
          dot: s('circle', { cx: 0, cy: 0, r: 5.5, class: 'lb-mark', style: `fill:${c};stroke:var(--surface-1);stroke-width:2` }, g),
          val: s('text', { x: vx, y: cy + 4, 'text-anchor': 'end' }, g),
          delta: nar ? null : s('text', { x: W, y: cy + 4, class: 'lbl', 'text-anchor': 'end' }, g),
        };
        nodes[t.m] = n;
        provMark(n.label, t.m);
        bindTip(g, () => {
          const v = t[lbScen], b = lbScen === 'S4' ? t.b4 : lbScen === 'S5' ? t.b5 : null;
          return {
            title: t.m,
            rows: [
              { v: fmt(v), l: `${SCEN.find((q) => q.k === lbScen).l} · #${RANK[lbScen][t.m]}`, c },
              ...(t.official != null ? [{ v: `${fmt(t.official)} [${fmt(t.lo, 1)}–${fmt(t.hi, 1)}]`, l: 'Epoch official [CI]' }] : provRows(t.m)),
              ...(b ? [{ v: `${fmt(b.med)} [${fmt(b.lo, 1)}–${fmt(b.hi, 1)}]`, l: 'bootstrap median [5–95%]' }] : []),
              ...(lbScen === 'S4' ? [{ v: pct(rankProbs(t)[0], 1), l: 'resamples at #1' }] : []),
              { v: String(t.n), l: 'benchmarks in S4 · click for profile' },
            ],
          };
        }, true);
        g.addEventListener('click', () => openProfile(t.m));
        onActivate(g, () => openProfile(t.m));
      });
      lbState = { key, nodes };
    }
    rows.forEach((t, i) => {
      const n = lbState.nodes[t.m], v = t[lbScen];
      const b = lbScen === 'S4' ? t.b4 : lbScen === 'S5' ? t.b5 : null;
      const rank = RANK[lbScen][t.m], strong = rank <= 4 ? ' lbl-strong' : '';   // the same four as "Top 4 by scenario"
      n.g.style.transform = `translate(0px, ${top + i * rh}px)`;
      n.g.setAttribute('aria-label', `#${rank} ${t.m}, ${fmt(v)}${PROV.has(t.m) ? ', provisional' : ''}: open profile`);
      n.rank.textContent = rank;
      n.label.setAttribute('class', 'lbl-1' + strong);
      n.dot.style.transform = `translate(${x(v)}px, ${rh / 2}px)`;
      if (b) { n.band.setAttribute('x', x(b.lo)); n.band.setAttribute('width', x(b.hi) - x(b.lo)); n.band.style.display = ''; } else n.band.style.display = 'none';
      if (t.official != null) { n.link.setAttribute('x1', x(t.official)); n.link.setAttribute('x2', x(v)); } else n.link.style.display = 'none';
      n.val.textContent = fmt(v);
      n.val.setAttribute('class', 'lbl-num' + strong);
      if (n.delta) n.delta.textContent = t.official != null ? sgn(v - t.official) : '—';
    });
    // Once the rows have glided to their places, put them in that order in the document too, so Tab moves down the screen.
    clearTimeout(lbOrderT);
    if (animate) {
      const st = lbState;
      lbOrderT = setTimeout(() => {
        if (st !== lbState) return;
        const at = document.activeElement;
        rows.forEach((t) => { const g = st.nodes[t.m].g; g.parentNode.appendChild(g); });
        if (at && at !== document.activeElement) at.focus();
      }, 560);
    }
  }
  TABLES.lb = (box) => {
    const rows = lbRows();
    makeTable(box, [
      { l: '#', num: true, f: (r) => String(RANK[lbScen][r.m]) },
      MODEL_COL,
      { l: 'Epoch official', num: true, f: (r) => fmt(r.official) },
      { l: 'S2', num: true, f: (r) => fmt(r.S2) },
      { l: 'S4', num: true, f: (r) => fmt(r.S4) },
      { l: 'S5', num: true, f: (r) => fmt(r.S5) },
      { l: 'S6', num: true, f: (r) => fmt(r.S6) },
      { l: 'S4 − Spire', num: true, f: (r) => fmt(r.noSpire) },
      { l: 'S4 boot 5–95%', num: true, f: (r) => r.b4 ? `${fmt(r.b4.lo, 1)}–${fmt(r.b4.hi, 1)}` : '—' },
      { l: 'Benchmarks', num: true, f: (r) => String(r.n) },
    ], rows, { empty: NO_TRACKED });
  };

  // ---------------------------------------------------------------- ridgeline
  function kde(xs, grid) {
    const n = xs.length, mean = xs.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    const bw = 1.06 * sd * Math.pow(n, -0.2);
    return grid.map((g) => xs.reduce((a, v) => a + Math.exp(-0.5 * ((g - v) / bw) ** 2), 0) / (n * bw * Math.sqrt(2 * Math.PI)));
  }
  function renderRidge() {
    const el = $('ridge-chart'), W = width(el), nar = isNarrow();
    const models = byS4.filter((t) => passes(t.m)).slice(0, 7);
    legendAbove(el, models.some((t) => PROV.has(t.m)) ? [PROV_KEY] : []);
    if (!models.length) { emptyIn(el, NO_TRACKED); return; }
    // medians get a column of their own on the right: next to the peaks they collide with the curve of the row below
    const L = nar ? 108 : 160, R = nar ? 10 : 62, rh = 50, top = nar ? 14 : 24, amp = 62;
    const Hh = top + models.length * rh + 30;
    const svg = svgIn(el, W, Hh, 'Ridgeline of bootstrap score distributions');
    let lo = Infinity, hi = -Infinity;
    models.forEach((t) => { lo = Math.min(lo, ...t.boot4); hi = Math.max(hi, ...t.boot4); });
    lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
    const x = lin(lo, hi, L, W - R);
    xAxis(svg, x, top, top + models.length * rh, niceTicks(lo, hi, nar ? 4 : 9), null, true);
    if (!nar) s('text', { x: W, y: 12, class: 'lbl', 'text-anchor': 'end', text: 'Median' }, svg);
    const grid = []; for (let i = 0; i <= 220; i++) grid.push(lo + (hi - lo) * i / 220);
    const dens = models.map((t) => kde(t.boot4, grid));
    const dmax = Math.max(...dens.map((d) => Math.max(...d)));
    models.forEach((t, i) => {
      const base = top + (i + 1) * rh - 4, c = colorOf(t.m);
      const g = s('g', { class: 'row' }, svg);
      s('rect', { x: 0, y: base - rh + 6, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
      const yy = (d) => base - d / dmax * amp;
      let p = `M${x(grid[0])},${base}`;
      grid.forEach((gv, j) => { p += `L${x(gv).toFixed(1)},${yy(dens[i][j]).toFixed(1)}`; });
      s('path', { d: p + `L${x(grid[grid.length - 1])},${base}Z`, style: `fill:${c};opacity:0.12` }, g);
      let line = '';
      grid.forEach((gv, j) => { line += (j ? 'L' : 'M') + x(gv).toFixed(1) + ',' + yy(dens[i][j]).toFixed(1); });
      s('path', { d: line, style: `fill:none;stroke:${c};stroke-width:2;stroke-linejoin:round` }, g);
      s('line', { x1: L, x2: W - R, y1: base, y2: base, class: 'baseline' }, g);
      const med = t.b4.med, jm = Math.round((med - lo) / (hi - lo) * 220);
      s('line', { x1: x(med), x2: x(med), y1: base, y2: yy(dens[i][jm]), style: `stroke:${c};stroke-width:2` }, g);
      const strong = RANK.S4[t.m] <= 2 ? ' lbl-strong' : '';
      provMark(s('text', { x: 0, y: base - 4, class: 'lbl-1' + strong, text: nar ? short(t.m) : t.m }, g), t.m);
      if (!nar) s('text', { x: W, y: base - 4, class: 'lbl-num' + strong, 'text-anchor': 'end', text: fmt(med) }, g);
      bindTip(g, () => ({
        title: t.m,
        rows: [
          { v: fmt(med), l: 'median', c },
          ...provRows(t.m),
          { v: `${fmt(t.b4.lo, 1)}–${fmt(t.b4.hi, 1)}`, l: '5–95% range' },
          { v: pct(rankProbs(t)[0], 1), l: 'resamples at #1' },
          { v: pct(rankProbs(t)[1], 1), l: 'resamples at #2' },
        ],
      }), true);
      g.classList.add('clickable');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${t.m}: open profile`);
      g.addEventListener('click', () => openProfile(t.m));
      onActivate(g, () => openProfile(t.m));
    });
  }
  TABLES.ridge = (box) => makeTable(box, [
    MODEL_COL,
    { l: 'Median', num: true, f: (r) => fmt(r.b4.med) },
    { l: '5%', num: true, f: (r) => fmt(r.b4.lo, 1) },
    { l: '95%', num: true, f: (r) => fmt(r.b4.hi, 1) },
    ...[0, 1, 2, 3].map((i) => ({ l: `P(#${i + 1})`, num: true, f: (r) => pct(rankProbs(r)[i], 1) })),
  ], byS4.filter((t) => t.b4 && passes(t.m)), { empty: NO_TRACKED });

  // ---------------------------------------------------------------- heatmaps
  // rowsL are model names; colsL are model names or plain labels
  function heat(el, rowsL, colsL, val, colorFn, label, tipFn, opts) {
    const W = width(el), nar = isNarrow();
    // rotated column labels lean right, so leave room for the last one
    const L = nar ? 98 : 118, top = opts.rotate ? (nar ? 74 : 84) : 26, gap = 2, R = opts.rotate ? (nar ? 48 : 58) : 0;
    const cw = (W - L - R) / colsL.length, ch = nar ? 30 : 34;
    const Hh = top + rowsL.length * ch + 4;
    const svg = svgIn(el, W, Hh, label);
    colsL.forEach((c, j) => {
      const cx = L + j * cw + cw / 2;
      if (opts.rotate) provMark(s('text', { x: cx - 2, y: top - 8, class: 'lbl-2', style: 'font-size:12px', 'text-anchor': 'start', transform: `rotate(-50 ${cx - 2} ${top - 8})`, text: short(c) }, svg), c);
      else s('text', { x: cx, y: top - 9, class: 'lbl-2', 'text-anchor': 'middle', text: c }, svg);
    });
    rowsL.forEach((r, i) => {
      const y = top + i * ch;
      // the row's name is its tab stop: the tooltip reads out the whole row, Enter opens the profile
      const g = s('g', { class: 'row clickable' }, svg);
      s('rect', { x: -4, y: y + 3, width: L - 2, height: ch - 6, rx: 6, class: 'row-hl' }, g);
      provMark(s('text', { x: 0, y: y + ch / 2 + 4, class: 'lbl-1', text: short(r) }, g), r);
      bindTip(g, () => ({
        title: opts.rowTitle(r),
        rows: [...colsL.map((c, j) => ({ v: val(i, j), l: c })).filter((q) => q.v != null && (opts.rotate || q.v > 0)).map((q) => ({ v: pct(q.v, 1), l: opts.colText(q.l) })), ...provRows(r)],
      }), true);
      g.setAttribute('role', 'button');
      g.addEventListener('click', () => openProfile(r));
      onActivate(g, () => openProfile(r));
      colsL.forEach((c, j) => {
        const v = val(i, j), xx = L + j * cw;
        const g = s('g', null, svg);
        if (v == null) {
          s('rect', { x: xx + gap / 2, y: y + gap / 2, width: cw - gap, height: ch - gap, rx: 4, style: 'fill:none' }, g);
          return;
        }
        const fill = colorFn(v);
        s('rect', { x: xx + gap / 2, y: y + gap / 2, width: cw - gap, height: ch - gap, rx: 4, style: `fill:${fill ? fill : 'var(--surface-2)'}`, class: 'lift' }, g);
        // narrow cells drop the % sign and shrink, so "100" never spills out of its cell
        let lbl = opts.label(v);
        if (lbl && cw < 44) lbl = lbl.replace('%', '');
        if (lbl && cw > 22) s('text', { x: xx + cw / 2, y: y + ch / 2 + 4, 'text-anchor': 'middle', style: `fill:${fill ? inkOn(fill) : 'var(--muted)'};font-size:${cw < 44 ? 10.5 : 12}px;font-variant-numeric:tabular-nums`, text: lbl }, g);
        g.classList.add('hoverable');
        bindTip(g, () => tipFn(i, j, v), false, true);
      });
    });
  }
  const TOP_N = D.pair.keys.length - LIMITED.size;   // the data has spare models, so the top 7 is full with and without the limited ones
  const topN = () => byS4.filter((t) => inScope(t.m)).slice(0, TOP_N);
  // whole percents, but never "0%" or "100%" for something that did happen at least once the other way
  const share = (v) => (v > 0 && v < 0.01 ? '<1%' : v < 1 && v > 0.99 ? '>99%' : pct(v));
  function renderRank() {
    const models = topN().filter((t) => passes(t.m));
    if (!models.length) { emptyIn($('rank-chart'), `None of the top ${TOP_N} models match the current filters.`); return; }
    // the ranks are fixed: a filter hides models, it does not move the ones that stay
    heat($('rank-chart'), models.map((t) => t.m), topN().map((_, j) => '#' + (j + 1)),
      (i, j) => rankProbs(models[i])[j],
      (v) => v < 0.0005 ? null : seq(0.12 + 0.88 * v),
      'Heatmap of rank probabilities',
      (i, j, v) => ({ title: models[i].m, rows: [{ v: pct(v, 1), l: `of resamples at rank ${j + 1}` }, ...provRows(models[i].m)] }),
      { label: (v) => v < 0.0005 ? '' : share(v), rowTitle: (m) => `${m}, share of resamples at each rank`, colText: (c) => c });
  }
  function renderPair() {
    const keys = topN().map((t) => t.m).filter(passes);
    if (keys.length < 2) { emptyIn($('pair-chart'), `Needs at least two of the top ${TOP_N} models in the current filter.`); return; }
    const idx = (k) => D.pair.keys.indexOf(k);
    heat($('pair-chart'), keys, keys,
      (i, j) => i === j ? null : D.pair.P[idx(keys[i])][idx(keys[j])],
      (v) => div((v - 0.5) * 2),
      'Heatmap of head-to-head probabilities',
      (i, j, v) => ({ title: `${keys[i]} vs ${keys[j]}`, rows: [{ v: pct(v, 1), l: `of resamples ${short(keys[i])} scores higher` }] }),
      { label: share, rotate: true, rowTitle: (m) => `${m}, share of resamples ahead`, colText: (c) => `vs ${short(c)}` });
  }

  // ---------------------------------------------------------------- diverging bar list
  function divBars(el, items, opts) {
    const W = width(el), nar = isNarrow();
    // phones: the label column grows with the longest label, up to half the chart
    const longest = Math.max(...items.filter((i) => !i.header).map((i) => (i.s || i.l).length));
    const L = nar ? Math.round(Math.min(Math.max(120, longest * 6.2 + 18), W * 0.5)) : (opts.L || 250), rh = 26, bh = 14, top = 8;
    let y = top;
    const layout = items.map((it) => { const o = { it, y }; y += it.header ? 30 : rh; return o; });
    const Hh = y + 26;
    const svg = svgIn(el, W, Hh, opts.label);
    // fit the domain to the data (zero always included) so one-sided results don't leave half the chart empty
    const vals = items.filter((i) => !i.header).map((i) => i.v);
    const mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), pad = (mx - mn) * 0.12 + 0.2;
    const lo = opts.lo != null ? opts.lo : mn - pad, hi = opts.hi != null ? opts.hi : mx + pad;
    const x = lin(lo, hi, L + 8, W - 44);
    // the finest scale whose labels still have room; all labels get a decimal as soon as one needs it
    let ticks, dec = 0;
    for (let n = 8; n >= 2; n--) {
      ticks = niceTicks(lo, hi, n);
      dec = ticks.every(Number.isInteger) ? 0 : 1;
      if (ticks.length < 2 || x(ticks[1]) - x(ticks[0]) >= (dec ? 40 : 28)) break;
    }
    xAxis(svg, x, top, y, ticks, (t) => (t === 0 ? '0' : sgn(t, dec)), true);
    s('line', { x1: x(0), x2: x(0), y1: top, y2: y, class: 'baseline', style: 'stroke-width:1.5' }, svg);
    layout.forEach(({ it, y }) => {
      if (it.header) {
        s('text', { x: 0, y: y + 20, class: 'lbl-2 lbl-strong lbl-halo', text: it.header }, svg);   // on phones it crosses the zero line
        return;
      }
      const g = s('g', { class: 'row' }, svg);
      s('rect', { x: 0, y: y + 1, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
      const lab = s('text', { x: 10, y: y + rh / 2 + 4, class: (it.strong ? 'lbl-1 lbl-strong' : 'lbl-2'), text: nar && it.s ? it.s : it.l }, g);
      const c = opts.color(it.v);
      s('path', { d: hbar(x(0), x(it.v), y + (rh - bh) / 2, bh), style: `fill:${c}`, class: 'lift' }, g);
      const tx = it.v >= 0 ? x(it.v) + 6 : x(it.v) - 6;
      const num = s('text', { x: tx, y: y + rh / 2 + 4, class: 'lbl-num' + (it.strong ? ' lbl-strong' : ''), 'text-anchor': it.v >= 0 ? 'start' : 'end', text: sgn(it.v) }, g);
      // the label may run up to the zero line, or up to the value when the bar points left; past that it is trimmed
      fitText(lab, (it.v >= 0 ? x(0) : tx - (num.getComputedTextLength() || 34)) - 8 - 10);
      bindTip(g, () => ({ title: it.l, rows: [{ v: sgn(it.v), l: opts.unit, c }, ...(it.extra || [])] }), true);
    });
  }

  const SA = short(LA), SB = short(LB), GAPL = `${SA} − ${SB}`;
  // when both models come from one lab, the second one turns grey so the two directions stay distinct
  const CA = colorOf(LA), CB = colorOf(LB) === CA ? 'var(--muted)' : colorOf(LB);
  const gapColor = (v) => v >= 0 ? CA : CB;
  function gapItems() {
    const out = [];
    const RP = {}; D.repl.forEach((r) => { RP[r.name] = r; });
    const vs = `${SA} vs ${SB}`;
    out.push({ header: "Epoch's benchmark set" });
    out.push({ l: 'Epoch official ECI', v: T[LA].official - T[LB].official, extra: [{ v: `${fmt(T[LA].official)} vs ${fmt(T[LB].official)}`, l: vs }] });
    [['O official replication', 'Our replication of Epoch\'s set', 'Our replication'], ['O -SpireClimb', '… without SpireClimb'], ['O -EBR-bench', '… without EBR-bench'],
      ['O -Chess Puzzles', '… without Chess Puzzles'], ['O -MirrorCode', '… without MirrorCode'], ['O -CritPt v2', '… without CritPt v2'],
      ['O -MazeBench', '… without MazeBench'], ['O -saturated', '… without saturated benchmarks', '… without saturated'],
      ['O +ARC (ARC Prize rows)', `… with ${SA}'s ARC Prize rows`, '… with ARC Prize rows']].forEach(([k, l, sl]) => {
      if (RP[k]) out.push({ l, s: sl, v: RP[k].a - RP[k].b, extra: [{ v: `${fmt(RP[k].a)} vs ${fmt(RP[k].b)}`, l: 'raw fit, ' + vs }] });
    });
    out.push({ header: 'CCI scenarios (adjusted relative to Epoch)' });
    SCEN.slice().sort((a, b) => ['S2', 'S4', 'S5', 'S6', 'noSpire'].indexOf(a.k) - ['S2', 'S4', 'S5', 'S6', 'noSpire'].indexOf(b.k)).forEach((sc) => {
      out.push({ l: sc.long.split(':')[0] + (sc.k === 'S4' ? ' (headline)' : sc.k === 'S2' ? ' (version swaps only)' : sc.k === 'S5' ? ' (− saturated)' : sc.k === 'S6' ? ' (− near-saturated)' : ''), v: T[LA][sc.k] - T[LB][sc.k], strong: sc.k === 'S4',
        extra: [{ v: `${fmt(T[LA][sc.k])} vs ${fmt(T[LB][sc.k])}`, l: vs }] });
    });
    return out;
  }
  function renderGap() {
    legend($('gap-legend'), [{ l: `${SA} ahead`, cls: 'key-rect', c: CA }, { l: `${SB} ahead`, cls: 'key-rect', c: CB }]);
    divBars($('gap-chart'), gapItems(), { label: `Bar chart of the ${GAPL} gap by variant`, unit: GAPL, color: gapColor });
  }
  TABLES.gap = (box) => makeTable(box, [
    { l: 'Variant', f: (r) => r.l },
    { l: GAPL, num: true, f: (r) => sgn(r.v) },
    { l: 'Scores', num: true, f: (r) => r.extra ? r.extra[0].v : '' },
  ], gapItems().filter((i) => !i.header));

  function renderScenTable() {
    const sc = [['S2', 'S2 (version swaps only)'], ['S4', 'S4 (headline)'], ['S5', 'S5 (− saturated)'], ['S6', 'S6 (− near-saturated)'], ['noSpire', 'S4 without SpireClimb']];
    const rows = sc.map(([k, l]) => {
      const top = D.tracked.filter((t) => t[k] != null && inScope(t.m)).sort((a, b) => b[k] - a[k]).slice(0, 4);
      return { k, l, top };
    });
    makeTable($('scen-table'), [
      { l: 'Scenario', key: true, f: (r) => r.l },
      { l: 'Benchmarks', num: true, f: (r) => String(D.nbench[r.k]) },
      ...[0, 1, 2, 3].map((i) => ({ l: '#' + (i + 1), f: (r) => short(r.top[i].m), m: (r) => r.top[i].m, v2: (r) => fmt(r.top[i][r.k]), sw: (r) => colorOf(r.top[i].m) })),
      { l: GAPL, num: true, f: (r) => sgn(T[LA][r.k] - T[LB][r.k]) },
    ], rows);
  }

  // ---------------------------------------------------------------- leave-one-out + SpireClimb
  const LOO_SETS = [{ k: 'O', l: "Epoch's set" }, { k: 'S4', l: 'S4' }];
  let looSet = 'O';
  const looRows = () => (looSet === 'O' ? D.loo : D.looS4).slice().sort((a, b) => a.d - b.d);
  function renderLoo() {
    segmented($('loo-set'), LOO_SETS, looSet, (k) => { looSet = k; renderLoo(); refreshTable('loo'); });
    $('loo-sub').textContent = `Change in the ${GAPL} gap (${sgn(D.looBase[looSet])} in a raw fit) when one benchmark is removed from ${looSet === 'O' ? "Epoch's set" : 'S4'}.`;
    legend($('loo-legend'), [{ l: `Removal favors ${SB}`, cls: 'key-rect', c: CB }, { l: `Removal favors ${SA}`, cls: 'key-rect', c: CA }]);
    const items = looRows().map((r) => ({ l: r.b, s: shortBench(r.b), v: r.d, strong: Math.abs(r.d) > 0.75 }));
    divBars($('loo-chart'), items, { L: 200, label: 'Leave-one-benchmark-out gap changes', unit: `change in ${GAPL} gap`, color: (v) => v <= 0 ? CB : CA });
    const sp = D.loo.find((r) => r.b === 'SpireClimb'), sb = BENCH['SpireClimb'];
    const score = (m) => { const o = sb && sb.obs.find(([mm]) => mm === m); return o ? (o[1] * 100).toFixed(1) + '%' : null; };
    const top = sb ? sb.obs[0] : null;
    const largest = sp && D.loo.every((r) => Math.abs(r.d) <= Math.abs(sp.d));
    $('spire-note').textContent = sp ? `Removing SpireClimb from Epoch's set moves the gap by ${sgn(sp.d)} points${largest ? ', the largest single change' : ''}. ` +
      `${LA} has ${score(LA) ? 'a SpireClimb score of ' + score(LA) : 'no SpireClimb score'}; ${LB} ${score(LB) ? 'scores ' + score(LB) : 'has not been tested on it'}` +
      (top && top[0] !== LA && top[0] !== LB ? `, against ${(top[1] * 100).toFixed(1)}% for ${top[0]}` : '') + '. Epoch notes that these games may be training targets for labs.' : '';
  }
  TABLES.loo = (box) => makeTable(box, [
    { l: 'Benchmark removed', f: (r) => r.b },
    { l: `Change in ${GAPL} gap`, num: true, f: (r) => sgn(r.d) },
  ], looRows());

  function hBars(el, rows, opts) {
    const W = width(el), nar = isNarrow();
    const L = opts.L || (nar ? 120 : 170), rh = opts.click && isCompact() ? 32 : (opts.rh || 24), bh = opts.bh || 12, top = 6;
    const Hh = top + rows.length * rh + 24;
    const svg = svgIn(el, W, Hh, opts.label);
    const max = opts.max || Math.max(...rows.map((r) => r.v)) * 1.08;
    const x = lin(0, max, L, W - 48);
    xAxis(svg, x, top, top + rows.length * rh, niceTicks(0, max, nar ? 3 : 5), opts.tick, true);
    s('line', { x1: x(0), x2: x(0), y1: top, y2: top + rows.length * rh, class: 'baseline' }, svg);
    rows.forEach((r, i) => {
      const y = top + i * rh;
      const g = s('g', { class: 'row' }, svg);
      s('rect', { x: 0, y: y + 1, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
      const t = s('text', { x: 0, y: y + rh / 2 + 4, class: r.strong ? 'lbl-1 lbl-strong' : 'lbl-2', text: nar && r.s ? r.s : r.l }, g);
      fitText(t, L - 8);
      if (r.model) provMark(t, r.model);
      if (r.tag && !nar) {   // tags stay in the tooltip and table on phones, and wherever they would reach the bar
        const tag = s('tspan', { class: 'lbl', dx: 6, text: r.tag }, t);
        if (t.getComputedTextLength() > L - 8) tag.remove();
      }
      s('path', { d: hbar(x(0), x(Math.max(r.v, 0)), y + (rh - bh) / 2, bh), style: `fill:${r.c};${r.dim ? 'opacity:0.45' : ''}`, class: 'lift' }, g);
      s('text', { x: x(Math.max(r.v, 0)) + 6, y: y + rh / 2 + 4, class: 'lbl-num', text: opts.val(r.v) }, g);
      bindTip(g, () => opts.tip(r), true);
      if (opts.click) { g.setAttribute('role', 'button'); g.style.cursor = 'pointer'; g.addEventListener('click', () => opts.click(r)); onActivate(g, () => opts.click(r)); }
    });
  }
  function renderSpire() {
    const b = BENCH['SpireClimb'];
    $('spire-sub').textContent = `Slay the Spire 1 and 2 at max difficulty, played through a computer-use harness. ${b.n} models scored.`;
    const obs = b.obs.filter(([m]) => passes(m));
    if (!obs.length) { emptyIn($('spire-chart'), 'No model with a SpireClimb score matches the current filters.'); return; }
    hBars($('spire-chart'), obs.map(([m, y]) => ({ l: m, s: short(m), v: y, c: colorOf(m), strong: m === LA || m === LB, model: m })), {
      click: (r) => openProfile(r.model),
      label: 'SpireClimb scores by model', max: Math.max(0.5, b.best * 1.1), tick: (t) => Math.round(t * 100) + '%', val: (v) => (v * 100).toFixed(1) + '%',
      tip: (r) => ({ title: r.l, rows: [{ v: (r.v * 100).toFixed(1) + '%', l: 'SpireClimb', c: r.c }, ...provRows(r.model)] }),
    });
  }

  // ---------------------------------------------------------------- benchmark explorer
  let bxSel = 'ARC-AGI-3 Standard';
  const sig = (z) => 1 / (1 + Math.exp(-z));
  function renderExplorerControls() {
    const sel = $('bx-select');
    sel.replaceChildren();
    const list = D.bench.filter(benchPasses);
    if (!list.some((b) => b.b === bxSel) && list.length) bxSel = list.slice().sort((a, b) => b.info - a.info)[0].b;
    list.slice().sort((a, b) => a.b.localeCompare(b.b)).forEach((b) => {
      h('option', { value: b.b, text: `${b.b} (${b.n} models)` }, sel);
    });
    sel.value = bxSel;
    sel.onchange = () => selectBench(sel.value);
  }
  function selectBench(name) {
    bxSel = name; $('bx-select').value = name;
    renderScatter(); renderCurve();
  }
  function renderScatter() {
    legend($('bx-scatter-legend'), [
      { l: 'Active benchmark', c: 'var(--bench)' },
      { l: 'Saturated or near-saturated', cls: 'key-ring', border: 'var(--bench)' },
    ]);
    const el = $('bx-scatter'), W = width(el), Hh = 330, L = 54, B = 40, top = 10, R = 12;
    const svg = svgIn(el, W, Hh, 'Scatter of benchmark difficulty and slope');
    const pts = D.bench.filter(benchPasses);
    const all = D.bench;
    let xlo = Math.min(...all.map((b) => b.D)), xhi = Math.max(...all.map((b) => b.D));
    xlo = Math.floor((xlo - 3) / 10) * 10; xhi = Math.ceil((xhi + 3) / 10) * 10;
    const la = all.map((b) => Math.log10(b.a));
    const ylo = Math.floor(Math.min(...la) * 2) / 2 - 0.05, yhi = Math.max(...la) + 0.1;
    const x = lin(xlo, xhi, L, W - R), y = lin(ylo, yhi, Hh - B, top);
    const g0 = s('g', { class: 'ax' }, svg);
    niceTicks(xlo, xhi, 6).forEach((t) => { s('line', { x1: x(t), x2: x(t), y1: top, y2: Hh - B, class: 'gridline' }, g0); s('text', { x: x(t), y: Hh - B + 16, 'text-anchor': 'middle', text: t }, g0); });
    [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2].filter((t) => Math.log10(t) >= ylo && Math.log10(t) <= yhi).forEach((t) => {
      s('line', { x1: L, x2: W - R, y1: y(Math.log10(t)), y2: y(Math.log10(t)), class: 'gridline' }, g0);
      s('text', { x: L - 6, y: y(Math.log10(t)) + 4, 'text-anchor': 'end', text: t }, g0);
    });
    s('text', { x: (L + W - R) / 2, y: Hh - 6, class: 'lbl', 'text-anchor': 'middle', text: 'Difficulty: ECI at which a model scores 50%' }, svg);
    s('text', { x: 0, y: 0, class: 'lbl', transform: `translate(11 ${(top + Hh - B) / 2}) rotate(-90)`, 'text-anchor': 'middle', text: 'Slope per ECI point (log)' }, svg);
    if (172 > xlo && 172 < xhi) {
      s('line', { x1: x(172), x2: x(172), y1: top, y2: Hh - B, style: 'stroke:var(--text-secondary);stroke-width:1;opacity:0.6' }, svg);
      s('text', { x: x(172) - 4, y: Hh - B - 6, class: 'lbl lbl-halo', 'text-anchor': 'end', text: 'frontier (172)' }, svg);
    }
    const sorted = pts.slice().sort((a, b) => (a.b === bxSel) - (b.b === bxSel));
    sorted.forEach((b) => {
      const cx = x(b.D), cy = y(Math.log10(b.a)), on = b.b === bxSel, sat = b.status !== 'active';
      const g = s('g', { style: 'cursor:pointer' }, svg);
      s('circle', { cx, cy, r: 12, class: 'hit', style: 'cursor:pointer' }, g);
      s('circle', {
        cx, cy, r: on ? 7 : 5,
        style: sat ? `fill:var(--surface-1);stroke:var(--bench);stroke-width:2;opacity:${on ? 1 : 0.8}` : `fill:var(--bench);stroke:var(--surface-1);stroke-width:2;opacity:${on ? 1 : 0.7}`,
      }, g);
      if (on) {
        s('circle', { cx, cy, r: 11, style: 'fill:none;stroke:var(--text-primary);stroke-width:1.5' }, g);
        const right = cx < W - 160;
        s('text', { x: right ? cx + 15 : cx - 15, y: cy + 4, class: 'lbl-1 lbl-strong lbl-halo', 'text-anchor': right ? 'start' : 'end', text: shortBench(b.b) }, g);
      }
      bindTip(g, () => ({
        title: b.b,
        rows: [
          { v: fmt(b.D, 1), l: 'difficulty (ECI)', c: 'var(--bench)' },
          { v: fmt(b.a, 3), l: 'slope per ECI point' },
          { v: fmt(b.info, 2), l: 'information at 172 (×1000)' },
          { v: String(b.n), l: 'models scored' },
        ],
      }), false, true);
      g.addEventListener('click', () => selectBench(b.b));
    });
  }
  function renderCurve() {
    orgLegendAll();
    const b = BENCH[bxSel];
    const el = $('bx-curve'), W = width(el), Hh = 300, L = 44, B = 40, top = 12, R = 14;
    const svg = svgIn(el, W, Hh, `Fitted curve and observed scores for ${b.b}`);
    const obs = b.obs.filter(([m]) => D.cap[m] != null).map(([m, v]) => ({ m, v, c: D.cap[m] }));
    const caps = obs.map((o) => o.c);
    let xlo = Math.min(...caps, b.D) - 4, xhi = Math.max(...caps, b.D, 176) + 4;
    xlo = Math.floor(xlo / 5) * 5; xhi = Math.ceil(xhi / 5) * 5;
    const x = lin(xlo, xhi, L, W - R), y = lin(0, 1, Hh - B, top);
    const g0 = s('g', { class: 'ax' }, svg);
    niceTicks(xlo, xhi, isNarrow() ? 4 : 7).forEach((t) => { s('line', { x1: x(t), x2: x(t), y1: top, y2: Hh - B, class: 'gridline' }, g0); s('text', { x: x(t), y: Hh - B + 16, 'text-anchor': 'middle', text: t }, g0); });
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => { s('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: t === 0 ? 'baseline' : 'gridline' }, g0); s('text', { x: L - 6, y: y(t) + 4, 'text-anchor': 'end', text: (t * 100) + '%' }, g0); });
    s('text', { x: (L + W - R) / 2, y: Hh - 6, class: 'lbl', 'text-anchor': 'middle', text: 'Model capability in the S4 fit (ECI)' }, svg);
    // difficulty + frontier markers
    if (b.D > xlo && b.D < xhi) {
      s('line', { x1: x(b.D), x2: x(b.D), y1: y(0.5), y2: Hh - B, style: 'stroke:var(--bench);stroke-width:1' }, svg);
      s('line', { x1: L, x2: x(b.D), y1: y(0.5), y2: y(0.5), style: 'stroke:var(--bench);stroke-width:1;opacity:0.5' }, svg);
    }
    s('line', { x1: x(172), x2: x(172), y1: top, y2: Hh - B, style: 'stroke:var(--text-secondary);stroke-width:1;opacity:0.6' }, svg);
    let p = '';
    for (let i = 0; i <= 200; i++) { const xv = xlo + (xhi - xlo) * i / 200; p += (i ? 'L' : 'M') + x(xv).toFixed(1) + ',' + y(sig(b.a * (xv - b.D))).toFixed(1); }
    s('path', { d: p, style: 'fill:none;stroke:var(--bench);stroke-width:2;stroke-linejoin:round;stroke-linecap:round' }, svg);
    // models outside the global filter stay as faint context so the curve keeps its support
    obs.forEach((o) => { o.on = passes(o.m); });
    obs.slice().sort((a, c) => a.on - c.on).forEach((o) => {
      s('circle', { cx: x(o.c), cy: y(o.v), r: o.on ? 4.5 : 3.5, style: o.on ? `fill:${colorOf(o.m)};stroke:var(--surface-1);stroke-width:2` : 'fill:var(--org-other);opacity:0.35' }, svg);
    });
    // Labels go on last, over the dots. Each takes the first spot clear of dots and other labels, off the curve if possible.
    const placed = [];
    const put = (node, spots, always) => {
      const w = node.getComputedTextLength();
      const box = ([px, py, anchor]) => ({ x: anchor === 'end' ? px - w : px, w, y: py });
      // + 12: a label may run into the card's padding (14px on phones)
      const clear = (q) => q.x > L && q.x + w <= W + 12 && !obs.some((o) => o !== node.own && x(o.c) > q.x - 5 && x(o.c) < q.x + w + 5 && Math.abs(y(o.v) - q.y + 4) < 9)
        && !placed.some((k) => k.x < q.x + w && k.x + k.w > q.x && Math.abs(k.y - q.y) < 14)
        && (!node.own || obs.every((o) => o === node.own || gap(q, o) > 1.3 * gap(q, node.own)));   // clearly nearest to its own dot
      const gap = (q, o) => Math.hypot(Math.max(q.x - x(o.c), 0, x(o.c) - q.x - w), y(o.v) - q.y + 4);
      const onCurve = (q) => [0, 0.25, 0.5, 0.75, 1].some((f) => Math.abs(y(sig(b.a * (x.inv(q.x + w * f) - b.D))) - q.y + 4) < 8);
      const boxes = spots.map(box), q = boxes.find((k) => clear(k) && !onCurve(k)) || boxes.find(clear) || (always ? boxes[0] : null);
      if (!q) { node.remove(); return; }
      node.setAttribute('x', q.x); node.setAttribute('y', q.y); placed.push(q);
    };
    put(s('text', { class: 'lbl lbl-halo', text: '172' }, svg), [[x(172) + 4, Hh - B - 6], [x(172) - 4, Hh - B - 6, 'end'], [x(172) - 4, top + 10, 'end']], true);
    if (b.D > xlo && b.D < xhi) {
      const d = s('text', { class: 'lbl lbl-halo', text: `Difficulty ${fmt(b.D, 1)}` }, svg);
      put(d, x(b.D) - L > 104 ? [[L + 6, y(0.5) - 5], [x(b.D) - 5, Hh - B - 6, 'end']] : [[x(b.D) + 5, Hh - B - 6], [x(b.D) + 5, y(0.5) + 14]], true);
    }
    // the highest-ranked models that have a score here; a label without a clear spot is left to the tooltip
    byS4.map((t) => obs.find((o) => o.m === t.m && o.on)).filter(Boolean).slice(0, 3).sort((a, c) => c.v - a.v).forEach((o) => {
      const t = s('text', { class: 'lbl-2 lbl-halo', text: short(o.m) }, svg), cx = x(o.c), cy = y(o.v) + 4;
      provMark(t, o.m);
      t.own = o;
      put(t, [[cx + 9, cy], [cx - 9, cy, 'end'], [cx + 9, cy + 12], [cx - 9, cy + 12, 'end'], [cx + 9, cy - 10], [cx - 9, cy - 10, 'end']]);
    });
    const hl = s('circle', { r: 8, style: 'fill:none;stroke:var(--text-primary);stroke-width:1.5;opacity:0' }, svg);
    const ov = s('rect', { x: L, y: top, width: W - L - R, height: Hh - B - top, class: 'hit' }, svg);
    bindTip(ov, (ev) => {
      if (!ev) return null;
      const r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      let best = null, bd = 28 * 28;
      obs.forEach((o) => { const d = (x(o.c) - px) ** 2 + (y(o.v) - py) ** 2; if (o.on && d < bd) { bd = d; best = o; } });
      curHover = best;
      if (!best) { hl.style.opacity = 0; ov.style.cursor = ''; return null; }
      hl.setAttribute('cx', x(best.c)); hl.setAttribute('cy', y(best.v)); hl.style.opacity = 1; ov.style.cursor = 'pointer';
      return {
        title: best.m,
        rows: [
          { v: (best.v * 100).toFixed(1) + '%', l: 'observed score', c: colorOf(best.m) },
          { v: (sig(b.a * (best.c - b.D)) * 100).toFixed(1) + '%', l: 'fitted curve' },
          { v: fmt(best.c, 1), l: 'capability in S4 fit · click for profile' },
          ...provRows(best.m),
        ],
      };
    }, false, true);
    let curHover = null;
    ov.addEventListener('click', () => { if (curHover) openProfile(curHover.m); });
    ov.addEventListener('pointerleave', () => { hl.style.opacity = 0; });
    const st = $('bx-stats');
    st.replaceChildren();
    [['Difficulty', fmt(b.D, 1)], ['Slope per point', fmt(b.a, 3)], ['Info at 172 (×1000)', fmt(b.info, 2)], ['Models scored', String(b.n)],
      ['Best score', (b.best * 100).toFixed(1) + '%'], ['Group', GROUP_LABEL[b.group]], ['Status', STATUS_LABEL[b.status] || 'active'], ['Released', b.released || '—']].forEach(([k, v]) => {
      const d = h('div', { class: 'stat' }, st); h('div', { class: 'k', text: k }, d); h('div', { class: 'v', text: v }, d);
    });
  }

  // ---------------------------------------------------------------- information bars
  let infoN = 20;
  function renderInfo() {
    const list = D.bench.filter(benchPasses);
    legendAbove($('info-chart'), list.slice(0, infoN).some((b) => b.status !== 'active') ? [
      { l: 'Active benchmark', cls: 'key-rect', c: 'var(--bench)' },
      { l: 'Saturated or near-saturated', cls: 'key-rect', c: 'color-mix(in srgb, var(--bench) 45%, transparent)' },
    ] : []);
    $('info-n').parentNode.style.display = list.length > 20 ? '' : 'none';   // nothing to choose when a filter leaves 20 or fewer
    segmented($('info-n'), [{ k: 20, l: 'Top 20' }, { k: 999, l: `All ${list.length}` }], infoN, (k) => { infoN = k; renderInfo(); });
    const rows = list.slice(0, infoN).map((b) => ({
      l: b.b, s: shortBench(b.b), v: b.info, c: 'var(--bench)', dim: b.status !== 'active', b,
      tag: [b.group !== 'epoch' ? GROUP_LABEL[b.group] : '', STATUS_LABEL[b.status]].filter(Boolean).join(' · '),
    }));
    hBars($('info-chart'), rows, {
      L: isNarrow() ? 150 : Math.min(330, Math.round(width($('info-chart')) * 0.42)), rh: 24, label: 'Bar chart of frontier information by benchmark', val: (v) => v.toFixed(2),
      tip: (r) => ({ title: r.l, rows: [{ v: r.v.toFixed(2), l: 'information at 172 (×1000)', c: 'var(--bench)' }, { v: fmt(r.b.D, 1), l: 'difficulty' }, { v: fmt(r.b.a, 3), l: 'slope' }, { v: (r.b.best * 100).toFixed(1) + '%', l: 'best score' }] }),
      click: (r) => { selectBench(r.l); document.getElementById('benchmarks').scrollIntoView({ behavior: 'smooth' }); },
    });
  }
  TABLES.info = (box) => makeTable(box, [
    { l: 'Benchmark', f: (r) => r.b },
    { l: 'Group', f: (r) => GROUP_LABEL[r.group] },
    { l: 'Status', f: (r) => STATUS_LABEL[r.status] || 'active' },
    { l: 'Difficulty', num: true, f: (r) => fmt(r.D, 1) },
    { l: 'Slope', num: true, f: (r) => fmt(r.a, 3) },
    { l: 'Info @172 ×1000', num: true, f: (r) => fmt(r.info, 2) },
    { l: 'Models', num: true, f: (r) => String(r.n) },
    { l: 'Best', num: true, f: (r) => (r.best * 100).toFixed(1) + '%' },
  ], D.bench.filter(benchPasses));

  // ---------------------------------------------------------------- coverage heatmap
  function renderCoverage() {
    const el = $('cov-chart');
    el.style.overflowX = 'auto';
    const models = byS4.filter((t) => passes(t.m)), benches = D.bench.filter(benchPasses);
    if (!models.length || !benches.length) { emptyIn(el, NO_TRACKED); $('cov-legend').replaceChildren(); return; }
    const nar = isNarrow();
    const names = benches.map((b) => shortBench(b.b)).map((n) => (n.length > 25 ? n.slice(0, 24) + '…' : n));
    // L names column, R count column; the header is as tall as the longest benchmark name needs
    const L = nar ? 112 : 150, R = 34, gap = 2, ch = isCompact() ? 24 : 20;
    const top = Math.min(150, 20 + Math.max(...names.map((n) => n.length)) * 5.6);
    const cw = Math.min(64, Math.max(nar ? 14 : 11, (width(el) - L - R) / benches.length));
    const gw = cw * benches.length + R, Hh = top + models.length * ch + 4;
    // Names and grid are separate drawings: the names stay put while the grid scrolls sideways under them.
    el.replaceChildren();
    const wrap = h('div', { class: 'cov-wrap' }, el);
    const left = svgIn(h('div', { class: 'cov-names' }, wrap), L, Hh, 'Models');
    const svg = svgIn(h('div', null, wrap), gw, Hh, 'Heatmap of benchmark coverage by model');
    const look = {}; benches.forEach((b) => { look[b.b] = {}; b.obs.forEach(([m, v]) => { look[b.b][m] = v; }); });
    benches.forEach((b, j) => {
      const cx = j * cw + cw / 2 + 3.5;
      const lab = s('text', { x: cx, y: top - 6, class: 'lbl', style: 'font-size:10.5px', transform: `rotate(-90 ${cx} ${top - 6})`, text: names[j] }, svg);
      bindTip(lab, () => ({ title: b.b, rows: [{ v: String(b.n), l: 'models scored' }, { v: fmt(b.info, 2), l: 'information at 172 (×1000)' }] }), false, true);
    });
    s('text', { x: gw, y: top - 6, class: 'lbl', 'text-anchor': 'end', text: 'n' }, svg);
    models.forEach((t, i) => {
      const y = top + i * ch, n = benches.filter((b) => look[b.b][t.m] != null).length;
      const lab = s('g', { class: 'row clickable' }, left);
      s('rect', { x: 1, y: y + 1, width: L - 6, height: ch - 2, rx: 5, class: 'row-hl' }, lab);   // inside the scroll box, or the focus ring is cut off
      provMark(s('text', { x: 5, y: y + ch / 2 + 4, class: 'lbl-1', style: 'font-size:12px', text: nar ? short(t.m) : t.m }, lab), t.m);
      bindTip(lab, () => ({ title: t.m, rows: [{ v: `${n} of ${benches.length}`, l: 'benchmarks scored · click for profile' }, ...provRows(t.m)] }), true);
      lab.setAttribute('role', 'button');
      lab.addEventListener('click', () => openProfile(t.m));
      onActivate(lab, () => openProfile(t.m));
      s('text', { x: gw, y: y + ch / 2 + 4, class: 'lbl-num', 'text-anchor': 'end', text: String(n) }, svg);
      benches.forEach((b, j) => {
        const v = look[b.b][t.m];
        const xx = j * cw;
        if (v == null) { s('rect', { x: xx + gap / 2, y: y + gap / 2, width: cw - gap, height: ch - gap, rx: 2, class: 'cov-none' }, svg); return; }
        const g = s('g', { class: 'hoverable' }, svg), fill = seq(0.08 + 0.92 * v);
        s('rect', { x: xx + gap / 2, y: y + gap / 2, width: cw - gap, height: ch - gap, rx: 2, style: `fill:${fill}`, class: 'lift' }, g);
        // a benchmark filter leaves few, wide columns: print the score when it fits
        if (cw >= 40) s('text', { x: xx + cw / 2, y: y + ch / 2 + 4, 'text-anchor': 'middle', style: `fill:${inkOn(fill)};font-size:11px;font-variant-numeric:tabular-nums`, text: pct(v) }, g);
        bindTip(g, () => ({ title: `${t.m} · ${b.b}`, rows: [{ v: (v * 100).toFixed(1) + '%', l: 'score' }] }), false, true);
      });
    });
    // scale legend
    const lg = $('cov-legend');
    lg.replaceChildren();
    const it = h('span', { class: 'item' }, lg);
    h('span', { text: '0%' }, it);
    const bar = h('span', { style: 'display:inline-block;width:160px;height:10px;border-radius:5px' }, it);
    bar.style.background = `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((v) => seq(0.08 + 0.92 * v)).join(',')})`;
    h('span', { text: '100% score' }, it);
    const it2 = h('span', { class: 'item' }, lg);
    h('span', { class: 'key-rect key-none' }, it2);
    h('span', { text: 'no score' }, it2);
    if (models.some((t) => PROV.has(t.m))) {
      const it3 = h('span', { class: 'item' }, lg);
      h('span', { class: 'prov-mark', text: '†' }, it3);
      h('span', { text: PROV_NOTE }, it3);
    }
  }

  // (the timeline chart lives in trend.js)

  // ---------------------------------------------------------------- all-models table
  let allSort = { col: 0, dir: 1 }, allShowAll = false;
  const ALLCOLS = [
    { l: 'Rank', num: true, f: (r) => String(rankOf(r.m)), k: (r) => rankOf(r.m) },
    { ...MODEL_COL, k: (r) => r.m },
    { l: 'Organization', f: (r) => r.org, k: (r) => r.org, cls: () => 'dim' },
    { l: 'Released', f: (r) => r.date || '—', k: (r) => r.date || null, desc: true, cls: () => 'dim' },
    { l: 'Epoch', num: true, f: (r) => fmt(r.official), k: (r) => r.official },
    { l: 'S2', num: true, f: (r) => fmt(r.S2), k: (r) => r.S2 },
    { l: 'S4', num: true, f: (r) => fmt(r.S4), k: (r) => r.S4 },
    { l: 'S5', num: true, f: (r) => fmt(r.S5), k: (r) => r.S5 },
    { l: 'S6', num: true, f: (r) => fmt(r.S6), k: (r) => r.S6 },
    { l: 'S4 − Spire', num: true, f: (r) => fmt(r.noSpire), k: (r) => r.noSpire },
    { l: 'S4 − Epoch', num: true, f: (r) => r.official != null ? sgn(r.S4 - r.official) : '—', k: (r) => r.official != null ? r.S4 - r.official : null },
  ];
  function renderAll() {
    let rows = D.leaderboard.filter((r) => passes(r.m));
    const c = ALLCOLS[allSort.col];
    rows.sort((a, b) => {
      const A = c.k(a), B = c.k(b);
      if (A == null && B == null) return 0; if (A == null) return 1; if (B == null) return -1;
      return (typeof A === 'string' ? A.localeCompare(B) : A - B) * allSort.dir;
    });
    const total = rows.length;
    if (!allShowAll) rows = rows.slice(0, 25);
    makeTable($('all-table'), ALLCOLS, rows, {
      sortCol: allSort.col, sortDir: allSort.dir,
      sort: (i) => { allSort = { col: i, dir: allSort.col === i ? -allSort.dir : ((ALLCOLS[i].num && i !== 0) || ALLCOLS[i].desc ? -1 : 1) }; renderAll(); },   // scores and dates start with the highest / newest
      rowClick: (r) => openProfile(r.m),
    });
    const cnt = $('all-count');
    cnt.textContent = total ? `Showing ${rows.length} of ${total}` : '';
    if (rows.some((r) => PROV.has(r.m))) {
      cnt.appendChild(document.createTextNode(' · '));
      h('span', { class: 'prov-mark', text: '†' }, cnt);
      cnt.appendChild(document.createTextNode(` ${PROV_NOTE}`));
    }
    $('all-more').textContent = allShowAll ? 'Show first 25' : 'Show all';
    $('all-more').hidden = total <= 25;
  }
  $('all-more').addEventListener('click', () => { allShowAll = !allShowAll; renderAll(); });

  // ---------------------------------------------------------------- method + sources tables
  function renderStatic() {
    $('m-bias').textContent = sgn(D.bias, 3);
    $('m-mae').textContent = fmt(D.mae, 3);
    makeTable($('scen-def'), [
      { l: 'Scenario', f: (r) => r[0] }, { l: 'Benchmarks', num: true, f: (r) => r[1] }, { l: 'Definition', f: (r) => r[2] },
    ], [
      ['O', String(D.nbench.O), "Epoch's official dataset (reproduces Epoch)"],
      ['S2', String(D.nbench.S2), 'Outdated versions removed; FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1 added'],
      ['S4 (headline)', String(D.nbench.S4), 'S2 + HLE-Diamond, MKA, AA-3D v2, Chartography v1.1, RoboDojo Sim, Riemann-bench, MathArena, BenchCAD 2.1, DeepRSI v1.1'],
      ['S5', String(D.nbench.S5), 'S4 minus 7 saturated benchmarks (best frontier score 96–100%)'],
      ['S6', String(D.nbench.S6), 'S5 minus 5 near-saturated benchmarks (best frontier score ≥ ~92%)'],
      ['S4 − SpireClimb', String(D.nbench.noSpire), 'S4 without SpireClimb'],
    ]);
    makeTable($('src-table'), [
      { l: 'Benchmark', f: (r) => r.benchmark }, { l: 'Models', num: true, f: (r) => r.n_models },
      { l: 'Source', f: (r) => r.source }, { l: 'Accessed', f: (r) => r.accessed },
    ], D.sources);
    // long source notes and "re-checked" dates wrap instead of pushing the table past the card
    $('src-table').querySelectorAll('td').forEach((td) => { td.style.whiteSpace = 'normal'; });
    $('src-table').querySelectorAll('td:nth-child(3)').forEach((td) => { td.style.minWidth = '280px'; });
    $('src-table').querySelectorAll('td:nth-child(4)').forEach((td) => { td.style.minWidth = '130px'; });
  }

  // ---------------------------------------------------------------- what's new since the previous snapshot
  const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  // "New" mixes fresh releases with old models that Epoch has only now scored; the old ones start out folded away
  const NEW_DAYS = 60;
  const newSince = new Date(Date.parse(D.snapshot + 'T00:00:00Z') - NEW_DAYS * 864e5).toISOString().slice(0, 10);
  const isRecent = (r) => !!r.date && r.date >= newSince;
  let freshAll = false;
  const newFoot = h('div', { class: 'tbl-foot' });
  $('new-table').after(newFoot);
  const newCount = h('span', null, newFoot), newMore = h('button', { class: 'table-toggle', type: 'button' }, newFoot);
  newMore.addEventListener('click', () => { freshAll = !freshAll; renderFresh(); });
  const movedNote = h('p', { class: 'note' });
  $('moved-table').after(movedNote);
  function renderFresh() {
    const all = D.fresh.filter((r) => passes(r.m)), recent = all.filter(isRecent);
    const foldable = recent.length > 0 && recent.length < all.length;
    const rows = foldable && !freshAll ? recent : all;
    const ranked = D.fresh.filter((r) => inScope(r.m)), prov = ranked.filter((r) => PROV.has(r.m)).map((r) => r.m), nRecent = ranked.filter(isRecent).length;
    const nOlder = ranked.length - nRecent;
    $('new-sub').textContent = `${ranked.length} ${App.filter.limited ? '' : 'public '}models got their first Epoch score since ${D.prevSnapshot}` +
      (nOlder ? `: ${nRecent} came out in the last ${NEW_DAYS} days, and ${nOlder} are older. ` : '. ') +
      (prov.length ? `${andList(prov)} (†) ${prov.length > 1 ? 'are' : 'is'} provisional: Epoch has not scored ${prov.length > 1 ? 'them' : 'it'} yet. ` : '') +
      `Rank is the model's place in the CCI (S4) among ${scopeText()}.`;
    makeTable($('new-table'), [
      { l: 'Rank', num: true, f: (r) => String(rankOf(r.m)) },
      MODEL_COL,
      { l: 'Organization', f: (r) => r.org, cls: () => 'dim' },
      { l: 'Released', f: (r) => r.date || '—', cls: () => 'dim' },
      { l: 'Epoch', num: true, f: (r) => fmt(r.official) },
      { l: 'CCI (S4)', num: true, f: (r) => fmt(r.S4) },
      { l: 'Benchmarks', num: true, f: (r) => String(r.n) },
    ], rows, { rowClick: (r) => openProfile(r.m), empty: 'No new models match the current filters.' });
    newFoot.style.display = foldable ? '' : 'none';
    newCount.textContent = `Showing ${rows.length} of ${all.length}`;
    const nOld = all.length - recent.length;
    newMore.textContent = freshAll ? 'Show recent releases only' : `Show ${nOld} older model${nOld === 1 ? '' : 's'}`;
    const now = byS4.filter((t) => passes(t.m)), moved = now.filter((t) => t.prevS4 != null).slice(0, 8);
    makeTable($('moved-table'), [
      { l: 'Rank', num: true, f: (r) => String(RANK.S4[r.m]) },
      MODEL_COL,
      { l: D.prevSnapshot, num: true, f: (r) => fmt(r.prevS4) },
      { l: D.snapshot, num: true, f: (r) => fmt(r.S4) },
      { l: 'Change', num: true, f: (r) => sgn(r.S4 - r.prevS4) },
    ], moved, { rowClick: (r) => openProfile(r.m), empty: 'No tracked model from the previous snapshot matches the current filters.' });
    // name the new models that rank among the rows shown, so the skipped ranks are not a riddle
    const last = moved.length ? moved[moved.length - 1].S4 : Infinity;
    const skipped = now.filter((t) => t.prevS4 == null && t.S4 > last).map((t) => `#${RANK.S4[t.m]} ${t.m}`);
    movedNote.style.display = skipped.length ? '' : 'none';
    movedNote.textContent = `Not listed: ${andList(skipped)}, new in this snapshot, with no earlier score to compare.`;
  }

  function orgLegendAll() { document.querySelectorAll('.org-legend').forEach(orgLegend); }

  // ---------------------------------------------------------------- render + theme
  function renderCharts() {
    applyScope();
    renderTiles(); renderFresh(); renderLeaderboard(); renderRidge(); renderRank(); renderPair(); renderGap(); renderScenTable();
    renderLoo(); renderSpire(); renderExplorerControls(); renderScatter(); renderCurve(); renderInfo(); renderCoverage();
    App.charts.forEach((fn) => fn());
    orgLegendAll();
  }
  // re-render everything a filter change can touch, then any open table views
  App.renderAll = () => { lbState = null; renderCharts(); renderAll(); Object.keys(TABLES).forEach(refreshTable); };
  App.openProfileHook = openProfile;
  Object.assign(App, {
    s, h, $, lin, niceTicks, fmt, sgn, pct, quantile, short, width, isNarrow, isCompact, fitText, hbar, ORGS, orgKey, orgColor, colorOf, ORG,
    isDark, seq, div, inkOn, showTip, hideTip, bindTip, svgIn, legend, segmented, makeTable, TABLES, T, BENCH, emptyIn,
    LA, LB, SCEN, GROUP_LABEL, STATUS_LABEL, byS4, PROV, PROV_NOTE, provMark,
    LIMITED, inScope, rankOf, rankProbs, scopeText,
  });
  const btn = $('theme-btn');
  const saved = localStorage.getItem('eci-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  const syncBtn = () => { btn.textContent = isDark() ? 'Light' : 'Dark'; };
  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('eci-theme', next);
    syncBtn(); renderCharts();
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { syncBtn(); renderCharts(); });
  syncBtn();
  // filters.js / trend.js / profile.js register themselves first; draw once everything has loaded
  document.addEventListener('DOMContentLoaded', () => {
    if (App.initFilters) App.initFilters();
    renderStatic(); renderAll(); renderCharts();
    document.querySelectorAll('[data-profile]').forEach((b) => b.addEventListener('click', () => openProfile(b.dataset.profile)));
    document.querySelectorAll('[data-compare]').forEach((b) => b.addEventListener('click', () => { const [a, c] = b.dataset.compare.split('|'); openProfile(a, c); }));
  });
  // ---------------------------------------------------------------- section menu (below 860px)
  // A disclosure, not an ARIA menu: the button toggles the nav panel and Tab walks the links in document order.
  (function () {
    const nb = $('nav-btn'), nav = $('site-nav');
    const isOpen = () => nav.classList.contains('open');
    const setOpen = (on) => { nav.classList.toggle('open', on); nb.setAttribute('aria-expanded', String(on)); };
    nb.addEventListener('click', () => setOpen(!isOpen()));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !nav.contains(e.target) && !nb.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { setOpen(false); nb.focus(); } });
    // tabbing past the last link (or back past the button) closes the panel
    nav.addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== nb) setOpen(false); });
    window.matchMedia('(min-width: 861px)').addEventListener('change', () => setOpen(false));
  })();

  let rt; let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(renderCharts, 120);
  });
})();
