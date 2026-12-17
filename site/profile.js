/* Model profile drawer: one model's scores, benchmark-by-benchmark observed vs expected, and head-to-head compare. */
(function () {
  'use strict';
  const App = window.ECIApp;
  const { s, h, $, lin, niceTicks, fmt, sgn, orgColor, bindTip, legend, segmented, T, BENCH, SCEN } = App;
  const D = App.D;
  const sig = (z) => 1 / (1 + Math.exp(-z));

  // per-model benchmark observations from the S4 fit
  const OBS = {};
  D.bench.forEach((b) => b.obs.forEach(([m, v]) => { (OBS[m] = OBS[m] || []).push({ b: b.b, v }); }));
  const expected = (m, b) => (D.cap[m] == null ? null : sig(BENCH[b].a * (D.cap[m] - BENCH[b].D)));
  const LB = {}; D.leaderboard.forEach((r) => { LB[r.m] = r; });
  const MODELS = D.leaderboard.slice().sort((a, b) => b.S4 - a.S4).map((r) => r.m);

  const drawer = $('drawer'), scrim = $('scrim');
  let cur = null, cmp = null, sortBy = 'resid', lastFocus = null, closeT = 0;
  // charts size themselves from the drawer's width, so each one is kept as a redraw function for viewport changes
  let redraws = [];
  const chart = (fn) => { redraws.push(fn); fn(); };

  function open(m, c) {
    if (!LB[m] && !App.META[m]) return;
    cur = m; cmp = c && c !== m ? c : null;
    clearTimeout(closeT); // reopening during the slide-out must not hide the new drawer
    if (drawer.hidden) lastFocus = document.activeElement;
    // show first: a hidden drawer has no width, and the charts would fall back to a fixed 500px
    drawer.hidden = false; scrim.hidden = false;
    build();
    drawer.classList.add('closing');
    void drawer.offsetWidth; // commit the off-screen position so the slide-in transition runs
    drawer.classList.remove('closing');
    document.body.style.overflow = 'hidden';
    drawer.scrollTop = 0;
    const btn = drawer.querySelector('.dr-close'); if (btn) btn.focus();
  }
  function close() {
    if (drawer.hidden) return;
    drawer.classList.add('closing');
    App.hideTip();
    clearTimeout(closeT);
    closeT = setTimeout(() => { drawer.hidden = true; scrim.hidden = true; drawer.classList.remove('closing'); redraws = []; }, 220);
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus && lastFocus.isConnected) lastFocus.focus();
  }
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (drawer.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    // modal dialog: Tab cycles inside the drawer
    const f = [...drawer.querySelectorAll('button, select, [tabindex="0"]')].filter((n) => !n.disabled);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (!drawer.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  });
  App.openProfile = open;
  App.charts.push(() => { if (!drawer.hidden) redraws.forEach((fn) => fn()); });

  function metaLine(m) {
    const x = App.META[m] || {};
    return [x.org, x.date ? 'released ' + x.date : null, x.access, x.detail && x.detail !== 'Unknown' ? x.detail : null].filter(Boolean).join(' · ');
  }
  function tile(el, label, value, sub, sw) {
    const t = h('div', { class: 'tile' }, el);
    const l = h('div', { class: 'label' }, t);
    if (sw) { const k = h('span', { class: 'swatch' }, l); k.style.background = sw; }
    l.appendChild(document.createTextNode(label));
    h('div', { class: 'value', text: value }, t);
    if (sub) h('div', { class: 'sub', text: sub }, t);
  }

  function build(focusSel) {
    drawer.replaceChildren();
    redraws = [];
    const head = h('div', { class: 'dr-head' }, drawer);
    const r1 = h('div', { class: 'row1' }, head);
    const tt = h('h2', { id: 'dr-title' }, r1);
    const sw = h('span', { class: 'swatch' }, tt); sw.style.background = App.colorOf(cur);
    tt.appendChild(document.createTextNode(cmp ? `${cur} vs ${cmp}` : cur));
    const cb = h('button', { class: 'dr-close', type: 'button', 'aria-label': 'Close', text: '×' }, r1);
    cb.addEventListener('click', close);
    h('div', { class: 'meta', text: cmp ? `${metaLine(cur)}\n` : metaLine(cur) }, head);
    if (cmp) h('div', { class: 'meta', text: metaLine(cmp) }, head);

    const cr = h('div', { class: 'dr-compare' }, head);
    const sel = h('select', { 'aria-label': 'Compare with another model' }, cr);
    h('option', { value: '', text: 'Compare with another model…' }, sel);
    MODELS.filter((m) => m !== cur).forEach((m) => h('option', { value: m, text: `${m}  ·  ${fmt(LB[m].S4, 1)}` }, sel));
    sel.value = cmp || '';
    // rebuilding replaces the control that was just used, so hand keyboard focus to its replacement
    sel.addEventListener('change', () => { cmp = sel.value || null; build('select'); });
    if (cmp) {
      const sw2 = h('button', { class: 'btn', type: 'button', text: 'Swap', 'data-act': 'swap' }, cr);
      sw2.addEventListener('click', () => { const t = cur; cur = cmp; cmp = t; build('[data-act="swap"]'); });
      const x = h('button', { class: 'btn', type: 'button', text: 'Single view' }, cr);
      x.addEventListener('click', () => { cmp = null; build('select'); });
    }

    const body = h('div', { class: 'dr-body' }, drawer);
    if (cmp) buildCompare(body); else buildSingle(body);
    const f = focusSel && drawer.querySelector(focusSel);
    if (f) f.focus();
  }

  // ------------------------------------------------------------ single model
  function buildSingle(body) {
    const m = cur, lb = LB[m], x = App.META[m] || {}, t = T[m];
    const tiles = h('div', { class: 'dr-tiles' }, body);
    tile(tiles, 'Epoch official', fmt(x.eci), x.lo != null ? `90% CI ${fmt(x.lo, 1)}–${fmt(x.hi, 1)}` : 'not scored by Epoch');
    tile(tiles, 'CCI (S4)', lb ? fmt(lb.S4) : '—', lb ? `#${lb.rank} of ${D.leaderboard.length}${x.eci != null ? ' · ' + sgn(lb.S4 - x.eci) + ' vs Epoch' : ''}` : '', App.colorOf(m));
    tile(tiles, 'Benchmarks scored', String((OBS[m] || []).length), t && t.b4 ? `P(#1) ${(t.rank4[0] * 100).toFixed(0)}% · boot ${fmt(t.b4.lo, 1)}–${fmt(t.b4.hi, 1)}` : 'in the S4 fit');

    if (lb) {
      h('h3', { text: 'Score under each scenario' }, body);
      h('p', { class: 'sub', text: 'Each dot is this model\'s score in one scenario; the ring is Epoch\'s official score.' }, body);
      const el = h('div', { class: 'chart' }, body);
      chart(() => scenStrip(el, [m]));
    }
    if (t && t.boot4 && t.boot4.length) {
      h('h3', { text: 'Bootstrap distribution (S4)' }, body);
      h('p', { class: 'sub', text: `${t.boot4.length} refits, each dropping 20% of benchmarks.` }, body);
      const el = h('div', { class: 'chart' }, body);
      chart(() => histogram(el, t.boot4, App.colorOf(m)));
    }
    const obs = OBS[m] || [];
    if (!obs.length) return;
    h('h3', { text: 'Benchmark scores: observed vs expected' }, body);
    h('p', { class: 'sub', text: 'The bar is the observed score. The tick is what the S4 fit expects from this model\'s overall capability. Large gaps show where a model over- or under-performs its level.' }, body);
    const ctl = h('div', { class: 'controls' }, body);
    const seg = h('div', { class: 'seg seg-sm' }, ctl);
    const el = h('div', { class: 'chart' }, body);
    chart(function draw() {
      segmented(seg, [{ k: 'resid', l: 'Over / under' }, { k: 'score', l: 'Score' }, { k: 'info', l: 'Frontier info' }], sortBy, (k) => { sortBy = k; draw(); });
      residBars(el, m, obs);
    });
  }

  function scenStrip(el, models) {
    const W = Math.max(300, el.clientWidth || 500), rh = 26, L = 112, R = 14, top = 6;
    const rows = [{ k: 'official', l: 'Epoch official' }].concat(SCEN.map((q) => ({ k: q.k, l: q.l })));
    const get = (m, k) => (k === 'official' ? (App.META[m] || {}).eci : (T[m] ? T[m][k] : (LB[m] || {})[k]));
    const vals = [];
    models.forEach((m) => rows.forEach((r) => { const v = get(m, r.k); if (v != null) vals.push(v); }));
    if (!vals.length) return;
    const lo = Math.floor(Math.min(...vals) - 0.6), hi = Math.ceil(Math.max(...vals) + 0.6);
    const Hh = top + rows.length * rh + 22;
    const svg = App.svgIn(el, W, Hh, 'Scores by scenario');
    const x = lin(lo, hi, L, W - R);
    const ax = s('g', { class: 'ax' }, svg);
    niceTicks(lo, hi, 5).forEach((tk) => { s('line', { x1: x(tk), x2: x(tk), y1: top, y2: top + rows.length * rh, class: 'gridline' }, ax); s('text', { x: x(tk), y: Hh - 4, 'text-anchor': 'middle', text: tk }, ax); });
    rows.forEach((r, i) => {
      const cy = top + i * rh + rh / 2;
      s('text', { x: 0, y: cy + 4, class: r.k === 'S4' ? 'lbl-1 lbl-strong' : 'lbl-2', text: r.l }, svg);
      const vs = models.map((m) => get(m, r.k));
      if (models.length === 2 && vs[0] != null && vs[1] != null) s('line', { x1: x(vs[0]), x2: x(vs[1]), y1: cy, y2: cy, style: 'stroke:var(--muted);stroke-width:2' }, svg);
      models.forEach((m, j) => {
        const v = vs[j];
        if (v == null) return;
        const ring = r.k === 'official' || (j === 1 && App.colorOf(models[0]) === App.colorOf(models[1]));
        const g = s('g', null, svg);
        s('circle', { cx: x(v), cy, r: 12, class: 'hit' }, g);
        s('circle', { cx: x(v), cy, r: 5, style: ring ? `fill:var(--surface-1);stroke:${r.k === 'official' && models.length === 1 ? 'var(--muted)' : App.colorOf(m)};stroke-width:2` : `fill:${App.colorOf(m)};stroke:var(--surface-1);stroke-width:2` }, g);
        bindTip(g, () => ({ title: m, rows: [{ v: fmt(v), l: r.l, c: App.colorOf(m) }] }));
      });
    });
  }

  function histogram(el, xs, color) {
    const W = Math.max(300, el.clientWidth || 500), Hh = 120, L = 30, R = 10, B = 22, top = 8;
    const lo = Math.floor(Math.min(...xs)), hi = Math.ceil(Math.max(...xs));
    const nb = 24, bw = (hi - lo) / nb, bins = new Array(nb).fill(0);
    xs.forEach((v) => { bins[Math.min(nb - 1, Math.floor((v - lo) / bw))]++; });
    const svg = App.svgIn(el, W, Hh, 'Histogram of bootstrap scores');
    const x = lin(lo, hi, L, W - R), y = lin(0, Math.max(...bins), Hh - B, top);
    const ax = s('g', { class: 'ax' }, svg);
    niceTicks(lo, hi, 6).forEach((tk) => s('text', { x: x(tk), y: Hh - 6, 'text-anchor': 'middle', text: tk }, ax));
    s('line', { x1: L, x2: W - R, y1: Hh - B, y2: Hh - B, class: 'baseline' }, svg);
    bins.forEach((c, i) => {
      if (!c) return;
      const x0 = x(lo + i * bw) + 1, x1 = x(lo + (i + 1) * bw) - 1, yy = y(c);
      const g = s('g', null, svg);
      s('path', { d: `M${x0},${Hh - B}V${yy + 3}Q${x0},${yy} ${x0 + 3},${yy}H${x1 - 3}Q${x1},${yy} ${x1},${yy + 3}V${Hh - B}Z`, style: `fill:${color}`, class: 'lift' }, g);
      bindTip(g, () => ({ title: `${fmt(lo + i * bw, 1)} – ${fmt(lo + (i + 1) * bw, 1)}`, rows: [{ v: String(c), l: 'resamples', c: color }] }));
    });
    const med = App.quantile(xs, 0.5);
    s('line', { x1: x(med), x2: x(med), y1: top, y2: Hh - B, style: 'stroke:var(--text-primary);stroke-width:1.5' }, svg);
    s('text', { x: x(med) + 5, y: top + 10, class: 'lbl-num', text: `median ${fmt(med)}` }, svg);
  }

  function residBars(el, m, obs) {
    const rows = obs.map((o) => ({ ...o, e: expected(m, o.b), info: BENCH[o.b].info }));
    rows.forEach((r) => { r.res = r.e == null ? 0 : r.v - r.e; });
    rows.sort(sortBy === 'score' ? (a, b) => b.v - a.v : sortBy === 'info' ? (a, b) => b.info - a.info : (a, b) => b.res - a.res);
    const W = Math.max(300, el.clientWidth || 500), rh = 24, L = Math.min(200, W * 0.38), R = 58, top = 4;
    const Hh = top + rows.length * rh + 22;
    const svg = App.svgIn(el, W, Hh, 'Observed and expected score per benchmark');
    const x = lin(0, 1, L, W - R);
    const ax = s('g', { class: 'ax' }, svg);
    [0, 0.25, 0.5, 0.75, 1].forEach((tk) => { s('line', { x1: x(tk), x2: x(tk), y1: top, y2: top + rows.length * rh, class: 'gridline' }, ax); s('text', { x: x(tk), y: Hh - 4, 'text-anchor': 'middle', text: tk * 100 + '%' }, ax); });
    rows.forEach((r, i) => {
      const y = top + i * rh, cy = y + rh / 2;
      const g = s('g', { class: 'row' }, svg);
      s('rect', { x: 0, y: y + 1, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
      App.fitText(s('text', { x: 0, y: cy + 4, class: 'lbl-2', style: 'font-size:12px', text: r.b }, g), L - 8);
      s('path', { d: App.hbar(x(0), x(Math.max(r.v, 0.002)), cy - 6, 12), style: 'fill:var(--bench);opacity:0.8' }, g);
      if (r.e != null) s('line', { x1: x(r.e), x2: x(r.e), y1: cy - 9, y2: cy + 9, style: 'stroke:var(--text-primary);stroke-width:2;stroke-linecap:round' }, g);
      s('text', { x: W, y: cy + 4, 'text-anchor': 'end', class: 'lbl-num' + (Math.abs(r.res) > 0.15 ? ' lbl-strong' : ''), text: r.e == null ? '' : sgn(r.res * 100, 1) }, g);
      bindTip(g, () => ({
        title: r.b,
        rows: [
          { v: (r.v * 100).toFixed(1) + '%', l: 'observed', c: 'var(--bench)' },
          { v: r.e == null ? '—' : (r.e * 100).toFixed(1) + '%', l: 'expected from the S4 fit' },
          { v: r.e == null ? '—' : sgn(r.res * 100, 1) + ' pts', l: r.res >= 0 ? 'above expectation' : 'below expectation' },
          { v: fmt(r.info, 2), l: 'frontier information ×1000' },
        ],
      }), true);
    });
    s('text', { x: W, y: Hh - 4, 'text-anchor': 'end', class: 'lbl', text: 'pts vs fit' }, svg);
  }

  // ------------------------------------------------------------ compare
  function buildCompare(body) {
    const a = cur, b = cmp, ca = App.colorOf(a), cbc = App.colorOf(b), same = ca === cbc;
    const tiles = h('div', { class: 'dr-tiles' }, body);
    const s4a = LB[a] ? LB[a].S4 : null, s4b = LB[b] ? LB[b].S4 : null;
    const ea = (App.META[a] || {}).eci, eb = (App.META[b] || {}).eci;
    tile(tiles, 'S4 gap', s4a != null && s4b != null ? sgn(s4a - s4b) : '—', `${fmt(s4a)} vs ${fmt(s4b)}`);
    tile(tiles, 'Epoch gap', ea != null && eb != null ? sgn(ea - eb) : '—', `${fmt(ea)} vs ${fmt(eb)}`);
    const pair = D.pair.keys.includes(a) && D.pair.keys.includes(b) ? D.pair.P[D.pair.keys.indexOf(a)][D.pair.keys.indexOf(b)] : null;
    tile(tiles, `P(${App.short(a)} ahead)`, pair != null ? (pair * 100).toFixed(0) + '%' : '—', pair != null ? `share of ${D.nboot} resamples` : 'only for the top 7 models');

    if (LB[a] && LB[b]) {
      h('h3', { text: 'Score under each scenario' }, body);
      const lg = h('div', { class: 'legend' }, body);
      legend(lg, [{ l: a, c: ca }, same ? { l: b, cls: 'key-ring', border: cbc } : { l: b, c: cbc }]);
      const el = h('div', { class: 'chart' }, body);
      chart(() => scenStrip(el, [a, b]));
    }

    const A = {}, B = {};
    (OBS[a] || []).forEach((o) => { A[o.b] = o.v; });
    (OBS[b] || []).forEach((o) => { B[o.b] = o.v; });
    const shared = Object.keys(A).filter((k) => k in B).map((k) => ({ b: k, va: A[k], vb: B[k], d: A[k] - B[k] })).sort((p, q) => q.d - p.d);
    const wins = shared.filter((r) => r.d > 0.0005).length, losses = shared.filter((r) => r.d < -0.0005).length;
    h('h3', { text: `Shared benchmarks (${shared.length})` }, body);
    h('p', { class: 'sub', text: shared.length ? `${App.short(a)} scores higher on ${wins}, ${App.short(b)} on ${losses}${shared.length - wins - losses ? `, tied on ${shared.length - wins - losses}` : ''}.` : 'These two models have no benchmark in common in the S4 data.' }, body);
    if (shared.length) {
      const lg = h('div', { class: 'legend' }, body);
      legend(lg, [{ l: a, c: ca }, same ? { l: b, cls: 'key-ring', border: cbc } : { l: b, c: cbc }]);
      const el = h('div', { class: 'chart' }, body);
      chart(() => dumbbell(el, shared, a, b, ca, cbc, same));
    }
    const onlyA = Object.keys(A).filter((k) => !(k in B)), onlyB = Object.keys(B).filter((k) => !(k in A));
    [[a, onlyA], [b, onlyB]].forEach(([m, list]) => {
      if (!list.length) return;
      h('h3', { text: `Only ${App.short(m)} has a score (${list.length})` }, body);
      const p = h('p', { class: 'sub' }, body);
      list.sort().forEach((k) => h('span', { class: 'chip', text: `${k} ${(m === a ? A[k] : B[k]) * 100 | 0}%` }, p));
    });
  }

  function dumbbell(el, rows, a, b, ca, cbc, same) {
    const W = Math.max(300, el.clientWidth || 500), rh = 26, L = Math.min(200, W * 0.38), R = 56, top = 4;
    const Hh = top + rows.length * rh + 22;
    const svg = App.svgIn(el, W, Hh, `Benchmark scores, ${a} vs ${b}`);
    const x = lin(0, 1, L, W - R);
    const ax = s('g', { class: 'ax' }, svg);
    [0, 0.25, 0.5, 0.75, 1].forEach((tk) => { s('line', { x1: x(tk), x2: x(tk), y1: top, y2: top + rows.length * rh, class: 'gridline' }, ax); s('text', { x: x(tk), y: Hh - 4, 'text-anchor': 'middle', text: tk * 100 + '%' }, ax); });
    rows.forEach((r, i) => {
      const cy = top + i * rh + rh / 2;
      const g = s('g', { class: 'row' }, svg);
      s('rect', { x: 0, y: cy - rh / 2 + 1, width: W, height: rh - 2, rx: 6, class: 'row-hl' }, g);
      App.fitText(s('text', { x: 0, y: cy + 4, class: 'lbl-2', style: 'font-size:12px', text: r.b }, g), L - 8);
      s('line', { x1: x(r.va), x2: x(r.vb), y1: cy, y2: cy, style: `stroke:${r.d >= 0 ? ca : cbc};stroke-width:3;opacity:0.35;stroke-linecap:round` }, g);
      s('circle', { cx: x(r.vb), cy, r: 5, style: same ? `fill:var(--surface-1);stroke:${cbc};stroke-width:2` : `fill:${cbc};stroke:var(--surface-1);stroke-width:2` }, g);
      s('circle', { cx: x(r.va), cy, r: 5, style: `fill:${ca};stroke:var(--surface-1);stroke-width:2` }, g);
      s('text', { x: W, y: cy + 4, 'text-anchor': 'end', class: 'lbl-num' + (Math.abs(r.d) > 0.1 ? ' lbl-strong' : ''), text: sgn(r.d * 100, 1) }, g);
      bindTip(g, () => ({
        title: r.b,
        rows: [
          { v: (r.va * 100).toFixed(1) + '%', l: a, c: ca },
          { v: (r.vb * 100).toFixed(1) + '%', l: b, c: cbc },
          { v: sgn(r.d * 100, 1) + ' pts', l: `${App.short(a)} − ${App.short(b)}` },
        ],
      }), true);
    });
    s('text', { x: W, y: Hh - 4, 'text-anchor': 'end', class: 'lbl', text: 'pts' }, svg);
  }
})();
