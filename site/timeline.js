/* Timeline of the Current Capabilities Index (CCI) by release date, modeled on Epoch's ECI explorer and Artificial Analysis's charts:
   light translucent dots, a dotted Pareto line, sparse halo labels, hover-to-focus, click-to-pin detail card,
   a two-handle date slider, a settings popover (color by / Pareto style / labels), share link, PNG export, table. */
(function () {
  'use strict';
  const App = window.ECIApp;
  const { s, h, $, lin, niceTicks, fmt, sgn, bindTip, makeTable, TABLES, T, isNarrow, width, fitText } = App;
  const D = App.D;
  const DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (t) => { const d = new Date(t); return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

  // ------------------------------------------------------------ data
  const PTS = D.leaderboard.filter((r) => r.date).map((r) => ({
    m: r.m, org: r.org, t: Date.parse(r.date), date: r.date, access: r.access, country: r.country,
    official: r.official, S2: r.S2, S4: r.S4, S5: r.S5, noSpire: r.noSpire,
  }));
  const SNAP = Date.parse(D.snapshot);
  const FULL = [Date.UTC(2023, 0, 1), SNAP + 21 * DAY]; // nothing to show after the data snapshot
  const DEFAULT_WIN = [Date.UTC(2024, 0, 1), FULL[1]];

  const METRICS = [
    { k: 'S4', l: 'CCI (S4)', short: 'CCI' },
    { k: 'S5', l: 'CCI, S5 (no saturated)', short: 'CCI S5' },
    { k: 'S2', l: 'CCI, S2 (swaps only)', short: 'CCI S2' },
    { k: 'noSpire', l: 'CCI, S4 − SpireClimb', short: 'CCI − SpireClimb' },
    { k: 'official', l: 'Epoch official ECI', short: 'Epoch ECI' },
  ];
  const VIEWS = [
    { k: 'scatter', l: 'Scatter + Pareto' },
    { k: 'race', l: 'Race by group' },
    { k: 'shift', l: 'CCI vs Epoch' },
  ];
  const LABS = [['OpenAI', 'OpenAI'], ['Anthropic', 'Anthropic'], ['Google DeepMind', 'Google'], ['Alibaba', 'Alibaba'],
    ['Meta AI', 'Meta'], ['Moonshot', 'Moonshot'], ['DeepSeek', 'DeepSeek'], ['xAI', 'xAI']];
  const OTHER = 'var(--org-other)';
  const COLOR_BY = {
    lab: {
      l: 'Lab',
      groups: LABS.map(([k, l], i) => ({ k, l, c: `var(--lab-${i + 1})` })).concat([{ k: 'Other', l: 'Other', c: OTHER }]),
      of: (p) => (LABS.some(([k]) => k === p.org) ? p.org : 'Other'),
    },
    weights: {
      l: 'Weights',
      groups: [{ k: 'Closed weights', l: 'Closed weights', c: 'var(--lab-1)' }, { k: 'Open weights', l: 'Open weights', c: 'var(--lab-2)' }, { k: 'Other', l: 'Unknown', c: OTHER }],
      of: (p) => (p.access === 'Closed weights' || p.access === 'Open weights' ? p.access : 'Other'),
    },
    country: {
      l: 'Country',
      groups: [{ k: 'United States of America', l: 'United States', c: 'var(--lab-1)' }, { k: 'China', l: 'China', c: 'var(--lab-2)' }, { k: 'Other', l: 'Elsewhere', c: OTHER }],
      of: (p) => (p.country === 'United States of America' || p.country === 'China' ? p.country : 'Other'),
    },
    none: { l: 'None', groups: [{ k: 'all', l: 'All models', c: 'var(--text-secondary)' }], of: () => 'all' },
  };

  const st = {
    view: 'scatter', metric: 'S4', colorBy: 'lab', pareto: 'line', openPareto: true, epochFrontier: false,
    labels: 'frontier', ci: false, win: null, hidden: new Set(), pin: null,
  };
  const CB = () => COLOR_BY[st.colorBy];
  const groupOf = (p) => CB().of(p);
  const groupColor = (g) => (CB().groups.find((x) => x.k === g) || { c: OTHER }).c;
  const colorOfP = (p) => groupColor(groupOf(p));
  const metricOf = (k) => METRICS.find((m) => m.k === k);
  const customKey = () => (st.metric === 'official' ? 'S4' : st.metric);
  const keyNow = () => (st.view === 'shift' ? customKey() : st.metric);
  const val = (p, k) => p[k || keyNow()];
  const isOpen = (p) => p.access === 'Open weights';
  function ci(p, k) {
    if (k === 'official') { const x = App.META[p.m]; return x && x.lo != null ? [x.lo, x.hi] : null; }
    const t = T[p.m];
    if (t && k === 'S4' && t.b4) return [t.b4.lo, t.b4.hi];
    if (t && k === 'S5' && t.b5) return [t.b5.lo, t.b5.hi];
    return null;
  }
  function visible(k, keepHidden) {
    return PTS.filter((p) => App.passes(p.m) && val(p, k) != null && (st.view !== 'shift' || p.official != null) && (keepHidden || !st.hidden.has(groupOf(p))));
  }
  // Pareto front for (earlier release, higher score): models no earlier model had beaten
  function records(pts, k) {
    const out = [];
    let best = -Infinity;
    pts.slice().sort((a, b) => a.t - b.t || val(b, k) - val(a, k)).forEach((p) => { if (val(p, k) > best + 1e-9) { out.push(p); best = val(p, k); } });
    return out;
  }
  function frontierAt(rec, t, k) { let v = null; for (const r of rec) { if (r.t <= t) v = val(r, k); else break; } return v; }
  function clampWin(w) {
    let [a, b] = w;
    const span = Math.min(Math.max(b - a, 60 * DAY), FULL[1] - FULL[0]);
    if (b - a < span) { const c = (a + b) / 2; a = c - span / 2; b = c + span / 2; }
    if (a < FULL[0]) { b += FULL[0] - a; a = FULL[0]; }
    if (b > FULL[1]) { a -= b - FULL[1]; b = FULL[1]; }
    return [Math.max(a, FULL[0]), Math.min(b, FULL[1])];
  }
  const winNow = () => st.win || DEFAULT_WIN;

  // ------------------------------------------------------------ URL state (tv / tm / tc / tw)
  (function readUrl() {
    const p = new URLSearchParams(location.search);
    if (VIEWS.some((v) => v.k === p.get('tv'))) st.view = p.get('tv');
    if (METRICS.some((m) => m.k === p.get('tm'))) st.metric = p.get('tm');
    if (COLOR_BY[p.get('tc')]) st.colorBy = p.get('tc');
    const tw = (p.get('tw') || '').split('~');
    if (tw.length === 2 && /^\d{4}-\d{2}$/.test(tw[0]) && /^\d{4}-\d{2}$/.test(tw[1])) {
      st.win = clampWin([Date.parse(tw[0] + '-01'), Date.parse(tw[1] + '-01')]);
    }
  })();
  function writeUrl() {
    const p = new URLSearchParams(location.search);
    const set = (k, v, def) => (v === def ? p.delete(k) : p.set(k, v));
    set('tv', st.view, 'scatter'); set('tm', st.metric, 'S4'); set('tc', st.colorBy, 'lab');
    if (st.win) p.set('tw', new Date(st.win[0]).toISOString().slice(0, 7) + '~' + new Date(st.win[1]).toISOString().slice(0, 7)); else p.delete('tw');
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }

  // ------------------------------------------------------------ header controls, legend, stats
  function renderControls() {
    App.segmented($('tl-view'), VIEWS, st.view, (k) => { st.view = k; st.pin = null; render(); });
    const sel = $('tl-metric');
    if (!sel.options.length) {
      METRICS.forEach((m) => h('option', { value: m.k, text: m.l }, sel));
      sel.addEventListener('change', () => { st.metric = sel.value; render(); });
    }
    sel.value = st.metric;
    const k = keyNow(), ml = metricOf(k).short;
    const titles = {
      scatter: [`${ml} by release date`, 'Each dot is a model. The dotted line is the Pareto frontier: models that beat every model released before them.'],
      race: [`Best ${ml} so far, by ${CB().l.toLowerCase()}`, `Each step is a new record within a group. Pick the grouping in settings (lab, weights or country).`],
      shift: ['CCI vs Epoch ECI, by release date', `Rings are Epoch's official score and dots are ${ml}. The line between them is how far our benchmark changes move the model.`],
    };
    if (st.view === 'race' && st.colorBy === 'none') titles.race[0] = `Best ${ml} so far`;
    $('tl-title').textContent = titles[st.view][0];
    $('tl-sub').textContent = titles[st.view][1];
  }

  let hotSet = null;
  function renderLegend(ptsAll) {
    const el = $('tl-legend');
    const focused = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.g : null;
    el.replaceChildren();
    const counts = {};
    ptsAll.forEach((p) => { const g = groupOf(p); counts[g] = (counts[g] || 0) + 1; });
    CB().groups.filter((g) => counts[g.k]).forEach((g) => {
      const b = h('button', { class: 'item', type: 'button', 'data-g': g.k, 'aria-pressed': String(!st.hidden.has(g.k)), title: 'Click to hide or show. Double-click to show only this group.' }, el);
      if (g.k === focused) b.focus(); // toggling a group redraws the legend: keep keyboard focus on it
      const key = h('span', { class: st.view === 'race' ? 'key-rect' : 'key-dot' }, b);
      key.style.background = g.c;
      if (st.view === 'race') { key.style.width = '9px'; key.style.height = '9px'; key.style.borderRadius = '2px'; }
      h('span', { text: g.l }, b);
      h('span', { class: 'hint', text: String(counts[g.k]) }, b);
      b.addEventListener('pointerenter', () => setHot({ g: g.k }));
      b.addEventListener('pointerleave', () => setHot(null));
      let clickT;
      b.addEventListener('click', () => {
        clearTimeout(clickT);
        clickT = setTimeout(() => { if (st.hidden.has(g.k)) st.hidden.delete(g.k); else st.hidden.add(g.k); render(); }, 220);
      });
      b.addEventListener('dblclick', () => {
        clearTimeout(clickT);
        const only = CB().groups.map((x) => x.k).filter((x) => x !== g.k);
        const already = only.every((x) => st.hidden.has(x)) && !st.hidden.has(g.k);
        st.hidden = already ? new Set() : new Set(only);
        render();
      });
    });
    const add = (style, l) => { const it = h('span', { class: 'item' }, el); const k = h('span', null, it); Object.assign(k.style, style); h('span', { text: l }, it); };
    const dotted = (c) => ({ width: '18px', height: '0', borderTop: `2px dotted ${c}`, display: 'inline-block' });
    if (st.view === 'scatter' && st.pareto !== 'off') add(st.pareto === 'line' ? dotted('var(--text-primary)') : { width: '16px', height: '2px', background: 'var(--text-primary)', display: 'inline-block' }, 'Pareto frontier');
    if (st.view === 'scatter' && st.openPareto && st.pareto !== 'off') add(st.pareto === 'line' ? dotted('var(--muted)') : { width: '16px', height: '2px', background: 'var(--muted)', display: 'inline-block' }, 'Open-weights frontier');
    if ((st.view === 'scatter' && st.epochFrontier && st.metric !== 'official') || st.view === 'shift') add(dotted('var(--org-other)'), 'Epoch frontier');
    if (st.view === 'shift') add({ width: '9px', height: '9px', borderRadius: '50%', border: '1.5px solid var(--muted)', display: 'inline-block' }, 'Epoch score');
  }

  function tile(el, label, value, sub, sw) {
    const t = h('div', { class: 'tile' }, el);
    const l = h('div', { class: 'label' }, t);
    if (sw) { const k = h('span', { class: 'swatch' }, l); k.style.background = sw; }
    l.appendChild(document.createTextNode(label));
    h('div', { class: 'value', text: value }, t);
    h('div', { class: 'sub', text: sub, title: sub }, t);
  }
  function monthsBack(n) { const d = new Date(SNAP); d.setUTCMonth(d.getUTCMonth() - n); return d.getTime(); }
  function renderStats() {
    const el = $('trend-stats');
    el.replaceChildren();
    const k = keyNow(), pts = visible(k);
    if (!pts.length) return;
    const ml = metricOf(k).short;
    const top = pts.slice().sort((a, b) => val(b, k) - val(a, k))[0];
    tile(el, `Frontier now (${ml})`, fmt(val(top, k)), top.m, colorOfP(top));
    const rec = records(pts, k), then = frontierAt(rec, monthsBack(12), k);
    tile(el, 'Frontier gain, last 12 months', then != null ? sgn(val(top, k) - then, 1) : '—', then != null ? `from ${fmt(then, 1)} a year earlier` : 'no frontier a year earlier');
    const open = pts.filter(isOpen).sort((a, b) => val(b, k) - val(a, k))[0];
    if (open) tile(el, 'Best open-weights model', fmt(val(open, k)), `${open.m} · ${sgn(val(open, k) - val(top, k), 1)} vs frontier`, colorOfP(open));
    else tile(el, 'Best open-weights model', '—', 'none in the current filter');
    const ck = customKey();
    const mv = pts.filter((p) => p.official != null && p[ck] != null).sort((a, b) => b[ck] - a[ck]).slice(0, 25)
      .sort((a, b) => Math.abs(b[ck] - b.official) - Math.abs(a[ck] - a.official))[0];
    if (mv) tile(el, 'Biggest move vs Epoch (top 25)', sgn(mv[ck] - mv.official), `${mv.m} · ${fmt(mv.official)} → ${fmt(mv[ck])}`, colorOfP(mv));
  }

  // ------------------------------------------------------------ main chart
  let G = null; // geometry + nodes of the last draw
  function drawMain() {
    const el = $('trend-chart'), W = width(el), nar = isNarrow();
    const k = keyNow();
    const H = nar ? 400 : 540, L = nar ? 46 : 60, R = st.view === 'race' ? (nar ? 112 : 170) : (nar ? 14 : 28), B = 50, top = 14;
    const ptsAll = visible(k, true);
    renderLegend(ptsAll);
    const pts = visible(k);
    el.querySelectorAll('.pin-card').forEach((n) => n.remove());
    if (!pts.length) { App.emptyIn(el); G = null; $('tl-count').textContent = ''; return; }
    const win = winNow();
    const inw = pts.filter((p) => p.t >= win[0] && p.t <= win[1]);
    $('tl-count').textContent = `${inw.length} of ${pts.length} models in view`;

    // y fits what is in the window, rounded to a clean step (no wasted headroom)
    const ys = [];
    (inw.length ? inw : pts).forEach((p) => {
      ys.push(val(p, k));
      if (st.view === 'shift') ys.push(p.official);
      if (st.ci && st.view === 'scatter') { const c = ci(p, k); if (c) ys.push(c[0], c[1]); }
    });
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 4) { lo -= 2; hi += 2; }
    const tk0 = niceTicks(lo, hi, nar ? 5 : 7), step = tk0.length > 1 ? tk0[1] - tk0[0] : 5;
    const ylo = Math.floor((lo - step * 0.2) / step) * step, yhi = Math.ceil((hi + step * 0.2) / step) * step;
    const x = lin(win[0], win[1], L, W - R), y = lin(ylo, yhi, H - B, top);

    const svg = App.svgIn(el, W, H, `${metricOf(k).l} by release date`);
    const defs = s('defs', null, svg);
    const cp = s('clipPath', { id: 'tl-clip' }, defs);
    s('rect', { x: L - 8, y: top - 8, width: W - L - R + 16, height: H - B - top + 16 }, cp);
    // grid
    const ax = s('g', { class: 'ax' }, svg);
    niceTicks(ylo, yhi, nar ? 5 : 7).forEach((t) => {
      s('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: 'gridline' }, ax);
      s('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end', text: t }, ax);
    });
    const months = (win[1] - win[0]) / (30.4 * DAY);
    const mstep = [1, 2, 3, 6, 12].find((q) => months / q <= (nar ? 4 : 9)) || 12;
    for (let yv = new Date(win[0]).getUTCFullYear(); yv <= new Date(win[1]).getUTCFullYear(); yv++) {
      for (let mo = 0; mo < 12; mo += mstep) {
        const t = Date.UTC(yv, mo, 1);
        if (t < win[0] || t > win[1]) continue;
        s('line', { x1: x(t), x2: x(t), y1: top, y2: H - B, class: 'gridline' }, ax);
        s('text', { x: x(t), y: H - B + 17, 'text-anchor': 'middle', text: mo === 0 ? String(yv) : MON[mo], style: mo === 0 ? 'font-weight:600;fill:var(--text-secondary)' : '' }, ax);
      }
    }
    s('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'baseline' }, svg);
    s('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'ax-title', text: 'Release date' }, svg);
    s('text', { x: 0, y: 0, 'text-anchor': 'middle', class: 'ax-title', transform: `translate(13 ${(top + H - B) / 2}) rotate(-90)`, text: metricOf(k).l }, svg);
    if (SNAP >= win[0] && SNAP <= win[1]) {
      s('line', { x1: x(SNAP), x2: x(SNAP), y1: top, y2: H - B, style: 'stroke:var(--axis);stroke-width:1' }, svg);
      s('text', { x: x(SNAP) - 5, y: H - B - 7, class: 'lbl', 'text-anchor': 'end', text: 'snapshot' }, svg);
    }

    const lines = s('g', { 'clip-path': 'url(#tl-clip)' }, svg);
    const dots = s('g', { 'clip-path': 'url(#tl-clip)' }, svg);
    const labels = [];
    const nodes = []; // {p, n, g}
    const hitPts = [];
    const rec = records(pts, k);
    const recSet = new Set(rec.map((p) => p.m));
    const R0 = nar ? 3.6 : 4.6;
    const dotted = (c, w) => `fill:none;stroke:${c};stroke-width:${w || 2};stroke-dasharray:0.5 4.5;stroke-linecap:round;stroke-linejoin:round`;
    // frontier lines are built as point lists so the label placer can test candidate boxes against them
    const obs = { dots: [], segs: [], soft: [] };
    const xy = (p, kk) => [x(p.t), y(val(p, kk))];
    const polyPts = (arr, kk) => arr.map((p) => xy(p, kk));
    const stepPts = (arr, kk, xEnd) => {
      const out = [];
      arr.forEach((p, i) => { const q = xy(p, kk); if (i) out.push([q[0], out[out.length - 1][1]]); out.push(q); });
      if (xEnd != null && out.length) out.push([xEnd, out[out.length - 1][1]]);
      return out;
    };
    const dOf = (pp) => pp.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('');
    const block = (pp) => { for (let i = 1; i < pp.length; i++) obs.segs.push([pp[i - 1][0], pp[i - 1][1], pp[i][0], pp[i][1]]); return pp; };
    const frontierLine = (arr, kk, color, width) => {
      if (st.pareto === 'off' || arr.length < 1) return;
      if (st.pareto === 'line') s('path', { d: dOf(block(polyPts(arr, kk))), style: dotted(color, width) }, lines);
      else s('path', { d: dOf(block(stepPts(arr, kk))), style: `fill:none;stroke:${color};stroke-width:1.5;stroke-linejoin:round` }, lines);
    };
    const addDot = (p, r, op, extraCls) => {
      const g = groupOf(p);
      const n = s('circle', { cx: x(p.t), cy: y(val(p, k)), r, class: 'pt' + (extraCls ? ' ' + extraCls : ''), style: `fill:${groupColor(g)};fill-opacity:${op};stroke:var(--surface-1);stroke-width:1.2` }, dots);
      nodes.push({ p, n, g });
      hitPts.push({ p, x: x(p.t), y: y(val(p, k)) });
      obs.dots.push({ x: x(p.t), y: y(val(p, k)), r, m: p.m });
    };

    if (st.view === 'scatter') {
      if (st.epochFrontier && st.metric !== 'official') frontierLine(records(pts.filter((p) => p.official != null), 'official'), 'official', 'var(--org-other)', 1.75);
      if (st.openPareto) frontierLine(records(pts.filter(isOpen), k), k, 'var(--muted)', 1.75);
      frontierLine(rec, k, 'var(--text-primary)', 2.25);
      if (st.ci) inw.forEach((p) => {
        const c = ci(p, k);
        if (!c) return;
        const n = s('line', { x1: x(p.t), x2: x(p.t), y1: y(c[0]), y2: y(c[1]), class: 'pt', style: `stroke:${colorOfP(p)};stroke-width:1.5;stroke-opacity:0.4;stroke-linecap:round` }, lines);
        nodes.push({ p, n, g: groupOf(p) });
        obs.soft.push([x(p.t), y(c[0]), x(p.t), y(c[1])]);
      });
      // other groups underneath, Pareto points on top at full strength
      inw.slice().sort((a, b) => (groupOf(a) === 'Other') - (groupOf(b) === 'Other')).reverse().forEach((p) => { if (!recSet.has(p.m)) addDot(p, R0, 0.72); });
      inw.filter((p) => recSet.has(p.m)).forEach((p) => addDot(p, R0 + 1.2, 1));
      if (st.labels !== 'none') {
        rec.filter((p) => p.t >= win[0] && p.t <= win[1]).forEach((p, i, arr) => labels.push({ p, text: p.m, pri: 200 + i - arr.length, strong: i >= arr.length - 2 }));
        if (st.openPareto) { const lastOpen = records(inw.filter(isOpen), k).slice(-1)[0]; if (lastOpen) labels.push({ p: lastOpen, text: lastOpen.m, pri: 120 }); }
        if (st.labels === 'leaders') {
          const best = {};
          inw.forEach((p) => { const g = groupOf(p); if (!best[g] || val(p, k) > val(best[g], k)) best[g] = p; });
          Object.values(best).forEach((p) => labels.push({ p, text: p.m, pri: 150 }));
        }
      }
    } else if (st.view === 'race') {
      const ends = [];
      CB().groups.forEach((gr) => {
        if (st.hidden.has(gr.k)) return;
        const gp = pts.filter((p) => groupOf(p) === gr.k);
        if (!gp.length) return;
        const r = records(gp, k);
        const xEnd = Math.min(W - R, x(Math.max(SNAP, r[r.length - 1].t)));
        const ln = s('path', { d: dOf(block(stepPts(r, k, xEnd))), class: 'ln', 'data-g': gr.k, style: `fill:none;stroke:${gr.c};stroke-width:1.75;stroke-linejoin:round` }, lines);
        nodes.push({ p: null, n: ln, g: gr.k });
        r.forEach((p) => {
          const sz = nar ? 5.5 : 7;
          const n = s('rect', { x: x(p.t) - sz / 2, y: y(val(p, k)) - sz / 2, width: sz, height: sz, rx: 1.2, class: 'pt', style: `fill:${gr.c};stroke:var(--surface-1);stroke-width:1` }, dots);
          nodes.push({ p, n, g: gr.k });
          obs.dots.push({ x: x(p.t), y: y(val(p, k)), r: sz * 0.6, m: p.m });
          if (p.t >= win[0] && p.t <= win[1]) hitPts.push({ p, x: x(p.t), y: y(val(p, k)) });
        });
        const last = r[r.length - 1];
        ends.push({ gr, v: val(last, k), m: last.m, y: y(val(last, k)), xEnd });
      });
      ends.sort((a, b) => a.y - b.y);
      let prev = -Infinity;
      ends.forEach((e) => {
        e.ly = Math.max(e.y, prev + 30); prev = e.ly;
      });
      const overflow = ends.length ? ends[ends.length - 1].ly - (H - B - 18) : 0;
      if (overflow > 0) ends.forEach((e) => { e.ly -= overflow; });
      ends.forEach((e) => {
        const lx = W - R + 12;
        const g = s('g', { class: 'tl-lbl-g' }, svg);
        const ln = s('path', { d: `M${e.xEnd + 2},${e.y}C${lx - 6},${e.y} ${lx - 10},${e.ly} ${lx - 3},${e.ly}`, class: 'ln', style: `fill:none;stroke:${e.gr.c};stroke-width:1` }, g);
        const t1 = s('text', { x: lx, y: e.ly + 1, class: 'tl-lbl strong', style: 'font-size:12px', text: `${e.gr.l} ${fmt(e.v, 1)}` }, g);
        const t2 = s('text', { x: lx, y: e.ly + 15, class: 'tl-lbl', style: 'font-size:11px', text: App.short(e.m) }, g);
        fitText(t1, R - 13); fitText(t2, R - 13); // end labels stay inside the chart's right margin
        [ln, t1, t2].forEach((n) => nodes.push({ p: null, n, g: e.gr.k }));
      });
    } else { // shift
      const pe = records(pts, 'official');
      if (pe.length) s('path', { d: dOf(block(polyPts(pe, 'official'))), style: dotted('var(--org-other)', 2) }, lines);
      if (rec.length) s('path', { d: dOf(block(polyPts(rec, k))), style: dotted('var(--text-primary)', 2.25) }, lines);
      inw.forEach((p) => {
        const c = colorOfP(p), g = groupOf(p);
        const ln = s('line', { x1: x(p.t), x2: x(p.t), y1: y(p.official), y2: y(p[k]), class: 'pt', style: `stroke:${c};stroke-width:2;stroke-opacity:0.45;stroke-linecap:round` }, lines);
        const ring = s('circle', { cx: x(p.t), cy: y(p.official), r: R0 - 1, class: 'pt', style: 'fill:var(--surface-1);stroke:var(--muted);stroke-width:1.3' }, dots);
        nodes.push({ p, n: ln, g }, { p, n: ring, g });
        obs.dots.push({ x: x(p.t), y: y(p.official), r: R0 - 1, m: p.m, ring: true });
        obs.soft.push([x(p.t), y(p.official), x(p.t), y(p[k])]);
      });
      inw.forEach((p) => addDot(p, R0, 0.95));
      if (st.labels !== 'none') {
        // biggest movers among the 40 strongest models in view (small models move a lot and matter little)
        inw.slice().sort((a, b) => b[k] - a[k]).slice(0, 40)
          .sort((a, b) => Math.abs(b[k] - b.official) - Math.abs(a[k] - a.official)).slice(0, 7)
          .forEach((p, i) => labels.push({ p, text: `${p.m} ${sgn(p[k] - p.official, 1)}`, pri: 150 - i }));
        rec.filter((p) => inw.includes(p)).slice(-2).forEach((p, i) => labels.push({ p, text: p.m, pri: 200 + i, strong: true }));
      }
    }
    if (st.pin) {
      const pp = inw.find((p) => p.m === st.pin);
      if (pp) {
        labels.push({ p: pp, text: pp.m, pri: 999, strong: true, pin: true });
        // keep the pinned label out from under its detail card
        const at = cardSpot(x(pp.t), y(val(pp, k)), W, H, CARD_H);
        if (at) obs.card = { x: at.left, y: at.top, w: CARD_W, h: CARD_H };
      }
    }
    const lblNodes = placeLabels(svg, labels, x, y, k, { x0: L, x1: W - R, y0: top, y1: H - B, r: R0, reach: st.view === 'shift' ? (nar ? 64 : 121) : (nar ? 49 : 81) }, obs);
    lblNodes.forEach((o) => nodes.push(o));

    const ring = s('circle', { r: R0 + 5, style: 'fill:none;stroke:var(--text-primary);stroke-width:1.5;opacity:0;pointer-events:none' }, svg);
    const pinRing = s('circle', { r: R0 + 5, style: 'fill:none;stroke:var(--text-primary);stroke-width:2;opacity:0;pointer-events:none' }, svg);
    const ov = s('rect', { x: L, y: top, width: W - L - R, height: H - B - top, class: 'hit', style: 'cursor:crosshair' }, svg);
    G = { svg, x, y, k, L, R, W, H, B, top, nodes, hitPts, ring, pinRing, ov, el, pts };
    if (st.pin) { const pp = hitPts.find((q) => q.p.m === st.pin); if (pp) showPin(pp); else st.pin = null; }

    bindTip(ov, (ev) => {
      if (!ev || drag) return null;
      const hp = nearest(ev);
      if (!hp) { ring.style.opacity = 0; ov.style.cursor = 'crosshair'; setHot(st.pin ? { m: st.pin } : null); return null; }
      ring.setAttribute('cx', hp.x); ring.setAttribute('cy', hp.y); ring.style.opacity = 1; ov.style.cursor = 'pointer';
      setHot({ m: hp.p.m });
      return tipFor(hp.p);
    });
    ov.addEventListener('pointerleave', () => { ring.style.opacity = 0; setHot(st.pin ? { m: st.pin } : null); });
    if (st.pin) setHot({ m: st.pin });
  }

  function nearest(ev) {
    if (!G) return null;
    const r = G.svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    let best = null, bd = 22 * 22;
    G.hitPts.forEach((q) => { const d = (q.x - px) ** 2 + (q.y - py) ** 2; if (d < bd) { bd = d; best = q; } });
    return best;
  }

  // hover focus: fade everything except a model or a group
  function setHot(sel) {
    if (!G) return;
    const key = sel ? (sel.m ? 'm:' + sel.m : 'g:' + sel.g) : null;
    if (key === hotSet) return;
    hotSet = key;
    G.svg.classList.toggle('dim', !!sel);
    G.nodes.forEach((o) => {
      const on = sel && (sel.m ? (o.p && o.p.m === sel.m) : o.g === sel.g);
      o.n.classList.toggle('hot', !!on);
    });
  }

  function tipFor(p) {
    const k = G.k, rows = [];
    const c = ci(p, k);
    rows.push({ v: fmt(val(p, k)) + (c ? `  [${fmt(c[0], 1)}–${fmt(c[1], 1)}]` : ''), l: metricOf(k).short, c: colorOfP(p) });
    if (k !== 'official') rows.push({ v: p.official != null ? `${fmt(p.official)}  (${sgn(val(p, k) - p.official)})` : 'none', l: 'Epoch ECI' });
    const others = records(G.pts.filter((q) => q.m !== p.m), k), prev = frontierAt(others, p.t, k);
    rows.push(prev == null || val(p, k) > prev
      ? { v: prev == null ? 'first' : sgn(val(p, k) - prev), l: 'new record at release' }
      : { v: sgn(val(p, k) - prev), l: 'vs frontier at release' });
    rows.push({ v: p.org, l: (p.access || '').toLowerCase() });
    return { title: `${p.m} · ${p.date}`, rows };
  }

  // ---- label placement
  // Greedy, highest priority first. A label takes the cheapest free spot around its dot: close spots first, then
  // rings further out, joined to the dot by a leader line. A spot is free when the label box touches no frontier
  // line, no dot, no other label and no leader, and its own leader passes through no dot, label or other leader.
  // Whiskers and CCI-vs-Epoch connectors only add cost. Labels that find no free spot within reach are skipped.
  function segHitsRect(x1, y1, x2, y2, b, pad) { // Liang-Barsky clip of a segment against a padded box
    const dx = x2 - x1, dy = y2 - y1;
    let t0 = 0, t1 = 1;
    const clip = (p, q) => {
      if (p === 0) return q >= 0;
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    };
    return clip(-dx, x1 - (b.x - pad)) && clip(dx, b.x + b.w + pad - x1) && clip(-dy, y1 - (b.y - pad)) && clip(dy, b.y + b.h + pad - y1);
  }
  function dotHitsRect(d, b, pad) {
    const nx = Math.max(b.x, Math.min(d.x, b.x + b.w)), ny = Math.max(b.y, Math.min(d.y, b.y + b.h));
    return (d.x - nx) ** 2 + (d.y - ny) ** 2 < (d.r + pad) ** 2;
  }
  function segHitsSeg(a, b) {
    const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
    return o(a[0], a[1], a[2], a[3], b[0], b[1]) !== o(a[0], a[1], a[2], a[3], b[2], b[3]) &&
      o(b[0], b[1], b[2], b[3], a[0], a[1]) !== o(b[0], b[1], b[2], b[3], a[2], a[3]);
  }
  function distToSeg(px, py, q) {
    const dx = q[2] - q[0], dy = q[3] - q[1], l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - q[0]) * dx + (py - q[1]) * dy) / l2)) : 0;
    return Math.hypot(px - q[0] - t * dx, py - q[1] - t * dy);
  }
  const RINGS = [3, 9, 16, 25, 36, 49, 64, 81, 100, 121];
  // 16 compass directions (screen angles, y down, starting east) with a preference penalty. Touching the dot:
  // beside it first, then above, then below. On a leader: up and away first, so leaders do not run along the frontier.
  const PEN_NEAR = [0, 2.5, 3, 4, 4, 4, 3, 2.5, 1, 1.5, 2, 3, 3, 3, 2, 1.5];
  const PEN_FAR = [3, 5, 6, 7, 7, 7, 6, 5, 3, 1.5, 0, 0.5, 1, 1, 0.5, 2];
  const DIRS = PEN_NEAR.map((pen, i) => {
    const a = i * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a);
    // which part of the box faces the dot: an edge for straight directions, a corner for diagonals
    const f = (u) => 0.5 - 0.5 * Math.max(-1, Math.min(1, u * 1.6));
    return { ux, uy, fx: f(ux), fy: f(uy), pen, far: PEN_FAR[i] };
  });
  function placeLabels(svg, labels, x, y, k, box, obs) {
    const g = s('g', { style: 'pointer-events:none' }, svg);
    const hh = 15;
    // only what can reach the plot matters
    const near = (q) => Math.max(q[0], q[2]) >= box.x0 - 4 && Math.min(q[0], q[2]) <= box.x1 + 4;
    const segs = obs.segs.filter(near), soft = obs.soft.filter(near);
    const dots = obs.dots.filter((d) => d.x >= box.x0 - 12 && d.x <= box.x1 + 12);
    // one label per model (highest priority wins), measured so boxes match the rendered text
    const items = [], seen = new Set();
    labels.sort((a, b) => b.pri - a.pri).forEach((lb) => {
      if (seen.has(lb.p.m)) return;
      seen.add(lb.p.m);
      const px = x(lb.p.t), py = y(val(lb.p, k));
      const own = dots.find((d) => d.m === lb.p.m && !d.ring);
      const tn = s('text', { class: 'tl-lbl' + (lb.strong ? ' strong' : ''), text: lb.text }, g);
      const tw = (tn.getComputedTextLength && tn.getComputedTextLength()) || lb.text.length * (lb.strong ? 6.6 : 6.1);
      // the strip just above the dot: another label covering it would leave this one no way out
      items.push({ lb, tn, px, py, own, r: own ? own.r : box.r, w: tw + 8, exit: { x: px - 6, y: py - 48, w: 12, h: 44 } });
    });

    function layout(order) {
      const placed = [], leaders = [], res = new Map();
      order.forEach((it) => {
        const { px, py, r, w, own } = it;
        let best = null;
        for (const d of RINGS) {
          if (d > box.reach) break;
          if (best && best.cost <= d * 1.15) break; // nothing further out can be cheaper
          const kk = r + d;
          for (const q0 of DIRS) {
            const bx = px + q0.ux * kk - q0.fx * w, by = py + q0.uy * kk - q0.fy * hh;
            const b = { x: bx, y: by, w, h: hh };
            if (bx < box.x0 + 2 || bx + w > box.x1 - 1 || by < box.y0 - 12 || by + hh > box.y1 - 2) continue; // may poke into the top margin
            let cost = d * 1.15 + (d >= 9 ? q0.far : q0.pen);
            if (best && cost >= best.cost) continue;
            if (placed.some((q) => bx < q.x + q.w + 3 && bx + w + 3 > q.x && by < q.y + q.h && by + hh > q.y)) continue;
            if (segs.some((q) => segHitsRect(q[0], q[1], q[2], q[3], b, 2.5))) continue;
            if (leaders.some((q) => segHitsRect(q[0], q[1], q[2], q[3], b, 2))) continue;
            // while a model is pinned every other dot is faded, so its label may sit over them
            if (!it.lb.pin && dots.some((q) => q !== own && dotHitsRect(q, b, 1.5))) continue;
            if (it.lb.pin && obs.card && bx < obs.card.x + obs.card.w + 4 && bx + w + 4 > obs.card.x && by < obs.card.y + obs.card.h && by + hh > obs.card.y) continue;
            let lead = null;
            if (d >= 9) {
              // leader from the dot's edge to the nearest point of the label box
              const ex = Math.max(bx + 3, Math.min(px, bx + w - 3)), ey = Math.max(by + 2, Math.min(py, by + hh - 2));
              const len = Math.hypot(ex - px, ey - py) || 1, ux = (ex - px) / len, uy = (ey - py) / len;
              lead = [px + ux * (r + 2), py + uy * (r + 2), ex - ux * 1.5, ey - uy * 1.5];
              if (placed.some((q) => segHitsRect(lead[0], lead[1], lead[2], lead[3], q, 1))) continue;
              if (leaders.some((q) => segHitsSeg(lead, q))) continue;
              cost += segs.filter((q) => segHitsSeg(lead, q)).length * 4; // a leader may cross a frontier line, at a price
              // a leader may pass between dots but not through one
              if (!it.lb.pin && dots.some((q) => q !== own && distToSeg(q.x, q.y, lead) < q.r + 1)) continue;
            }
            cost += soft.filter((q) => segHitsRect(q[0], q[1], q[2], q[3], b, 1.5)).length * 7;
            cost += items.filter((o) => o !== it && !res.has(o) && bx < o.exit.x + o.exit.w && bx + w > o.exit.x && by < o.exit.y + o.exit.h && by + hh > o.exit.y).length * 10;
            if (!best || cost < best.cost) best = { b, lead, cost };
          }
        }
        if (!best) return;
        res.set(it, best);
        placed.push(best.b);
        if (best.lead) leaders.push(best.lead);
      });
      let score = 0;
      res.forEach((v, it) => { score += it.lb.strong ? 4 : 1; });
      return { res, score };
    }
    // greedy placement depends on the order: try priority order, then left to right and right to left
    // (pinned and newest labels always first), and keep whichever order fits the most labels
    const lead = items.filter((it) => it.lb.strong), rest = items.filter((it) => !it.lb.strong);
    const byX = rest.slice().sort((a, b) => a.px - b.px);
    let pick = null;
    [items, lead.concat(byX), lead.concat(byX.slice().reverse())].forEach((order) => {
      if (pick && pick.res.size === items.length) return; // everything already fits
      const r = layout(order);
      if (!pick || r.score > pick.score) pick = r;
    });

    const out = [];
    items.forEach((it) => {
      const hit = pick.res.get(it);
      if (!hit) { it.tn.remove(); return; }
      const grp = groupOf(it.lb.p);
      if (hit.lead) {
        const ln = s('line', { x1: hit.lead[0].toFixed(1), y1: hit.lead[1].toFixed(1), x2: hit.lead[2].toFixed(1), y2: hit.lead[3].toFixed(1), class: 'tl-lead' });
        g.insertBefore(ln, it.tn);
        out.push({ p: it.lb.p, n: ln, g: grp });
      }
      it.tn.setAttribute('x', (hit.b.x + 4).toFixed(1));
      it.tn.setAttribute('y', (hit.b.y + hh / 2 + 4).toFixed(1));
      out.push({ p: it.lb.p, n: it.tn, g: grp });
    });
    return out;
  }

  // ------------------------------------------------------------ pinned detail card (Epoch style)
  const CARD_W = 250, CARD_H = 310; // CARD_H is the tallest the card gets (all rows present)
  // where the card goes: beside the point and inside the chart, or null when the chart is too narrow for that
  function cardSpot(px, py, W, H, ch) {
    let left = px + 16;
    if (left + CARD_W > W - 4) left = px - 16 - CARD_W;
    if (left < 4) return null;
    return { left, top: Math.max(4, Math.min(H - ch - 4, py - ch / 2)) };
  }
  function showPin(hp) {
    const { el, pinRing } = G;
    el.querySelectorAll('.pin-card').forEach((n) => n.remove());
    pinRing.setAttribute('cx', hp.x); pinRing.setAttribute('cy', hp.y); pinRing.style.opacity = 1;
    const p = hp.p, k = G.k, x = App.META[p.m] || {};
    const card = h('div', { class: 'pin-card', role: 'dialog', 'aria-label': p.m }, el);
    const head = h('div', { class: 'pc-head' }, card);
    const sw = h('span', { class: 'swatch' }, head); sw.style.background = colorOfP(p); sw.style.flex = 'none'; sw.style.marginTop = '5px';
    h('span', { text: p.m }, head);
    const xb = h('button', { class: 'pc-x', type: 'button', 'aria-label': 'Close', text: '×' }, head);
    xb.addEventListener('click', (e) => { e.stopPropagation(); setPin(null); });
    const tb = h('tbody', null, h('table', null, card));
    const row = (a, b) => { const tr = h('tr', null, tb); h('td', { text: a }, tr); h('td', { text: b }, tr); };
    row('Organization', p.org);
    if (k !== 'official') row(metricOf(k).short, fmt(val(p, k)));
    row('Epoch ECI', p.official != null ? fmt(p.official) : 'not scored');
    if (x.lo != null) row('Epoch 90% CI', `${fmt(x.lo, 1)} – ${fmt(x.hi, 1)}`);
    if (k !== 'official' && p.official != null) row('Difference', sgn(val(p, k) - p.official));
    const t = T[p.m];
    if (t && t.b4 && k === 'S4') row('Bootstrap 5–95%', `${fmt(t.b4.lo, 1)} – ${fmt(t.b4.hi, 1)}`);
    row('Released', new Date(p.t).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }));
    row('Weights', (p.access || '—').replace(' weights', ''));
    const links = h('div', { class: 'pc-links' }, card);
    const b1 = h('button', { type: 'button', text: 'Profile →' }, links);
    b1.addEventListener('click', () => App.openProfileHook(p.m));
    const vs = p.m === D.lead.a ? D.lead.b : D.lead.a;
    const b2 = h('button', { type: 'button', text: `vs ${App.short(vs)} →` }, links);
    b2.addEventListener('click', () => App.openProfileHook(p.m, vs));
    // beside the point when there is room; on a phone the card would cover the point, so it docks under the chart
    const at = cardSpot(hp.x, hp.y, G.W, G.H, card.offsetHeight);
    if (at) { card.style.left = at.left + 'px'; card.style.top = at.top + 'px'; }
    else card.classList.add('docked');
  }

  // ------------------------------------------------------------ pan, zoom, click to pin
  // pinning redraws the chart so the pinned model gets its label (and loses it again when unpinned)
  function setPin(m) { st.pin = m; hotSet = null; drawMain(); }
  let drag = null;
  function wireMain() {
    const el = $('trend-chart');
    el.addEventListener('wheel', (e) => {
      if (!G || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), win = winNow(), tp = G.x.inv(e.clientX - r.left);
      const f = Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * 0.01)));
      st.win = clampWin([tp - (tp - win[0]) * f, tp + (win[1] - tp) * f]);
      schedule();
    }, { passive: false });
    el.addEventListener('pointerdown', (e) => {
      if (!G || e.button !== 0 || e.target !== G.ov) return;
      drag = { x0: e.clientX, win: winNow().slice(), moved: false };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; el.classList.add('dragging'); App.hideTip(); }
      if (!drag.moved) return;
      const per = (drag.win[1] - drag.win[0]) / (G.W - G.L - G.R);
      st.win = clampWin([drag.win[0] - dx * per, drag.win[1] - dx * per]);
      schedule();
    });
    el.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const click = !drag.moved;
      drag = null; el.classList.remove('dragging');
      if (!click) { writeUrl(); return; }
      const hp = nearest(e);
      if (hp) setPin(hp.p.m); else if (st.pin) setPin(null);
    });
    el.addEventListener('pointercancel', () => { drag = null; el.classList.remove('dragging'); });
    el.addEventListener('dblclick', (e) => { if (e.target === (G && G.ov)) { st.win = null; render(); } });
  }
  let raf = 0;
  function schedule() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { hotSet = null; drawMain(); syncSlider(); });
  }

  // ------------------------------------------------------------ two-handle date slider
  let RS = null;
  function buildSlider() {
    const el = $('tl-range');
    el.replaceChildren();
    const l0 = h('span', { class: 'rs-lbl' }, el);
    const rs = h('div', { class: 'rs' }, el);
    const l1 = h('span', { class: 'rs-lbl' }, el);
    h('div', { class: 'rs-track' }, rs);
    const ticks = h('div', { class: 'rs-ticks' }, rs);
    const sel = h('div', { class: 'rs-sel', title: 'Drag to move the window' }, rs);
    const hA = h('button', { class: 'rs-h', type: 'button', role: 'slider', 'aria-label': 'Start date' }, rs);
    const hB = h('button', { class: 'rs-h', type: 'button', role: 'slider', 'aria-label': 'End date' }, rs);
    for (let yv = 2023; yv <= new Date(FULL[1]).getUTCFullYear(); yv++) { const tk = h('span', null, ticks); tk.style.left = ((Date.UTC(yv, 0, 1) - FULL[0]) / (FULL[1] - FULL[0]) * 100) + '%'; }
    RS = { rs, sel, hA, hB, l0, l1 };
    const tOf = (clientX) => { const r = rs.getBoundingClientRect(); return FULL[0] + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * (FULL[1] - FULL[0]); };
    let mode = null, t0 = 0, w0 = null;
    const start = (m) => (e) => {
      e.preventDefault(); e.stopPropagation();
      mode = m; t0 = tOf(e.clientX); w0 = winNow().slice();
      rs.setPointerCapture(e.pointerId);
    };
    hA.addEventListener('pointerdown', start('a'));
    hB.addEventListener('pointerdown', start('b'));
    sel.addEventListener('pointerdown', start('move'));
    rs.addEventListener('pointerdown', (e) => { // click on the track: jump the nearer handle
      if (mode) return;
      const t = tOf(e.clientX), w = winNow();
      mode = Math.abs(t - w[0]) < Math.abs(t - w[1]) ? 'a' : 'b'; t0 = t; w0 = w.slice();
      st.win = clampWin(mode === 'a' ? [t, w[1]] : [w[0], t]);
      rs.setPointerCapture(e.pointerId); schedule();
    });
    rs.addEventListener('pointermove', (e) => {
      if (!mode) return;
      const t = tOf(e.clientX);
      if (mode === 'a') st.win = clampWin([Math.min(t, w0[1] - 60 * DAY), w0[1]]);
      else if (mode === 'b') st.win = clampWin([w0[0], Math.max(t, w0[0] + 60 * DAY)]);
      else { const dt = t - t0; st.win = clampWin([w0[0] + dt, w0[1] + dt]); }
      schedule();
    });
    const end = () => { if (mode) { mode = null; writeUrl(); } };
    rs.addEventListener('pointerup', end);
    rs.addEventListener('pointercancel', end);
    const key = (which) => (e) => {
      const stepM = e.shiftKey ? 6 : 1;
      const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      const w = winNow().slice(), d = new Date(w[which]);
      d.setUTCMonth(d.getUTCMonth() + dir * stepM);
      w[which] = d.getTime();
      if (w[1] - w[0] < 60 * DAY) return;
      st.win = clampWin(w); schedule(); writeUrl();
    };
    hA.addEventListener('keydown', key(0));
    hB.addEventListener('keydown', key(1));
    syncSlider();
  }
  function syncSlider() {
    if (!RS) return;
    const w = winNow(), f = (t) => ((t - FULL[0]) / (FULL[1] - FULL[0]) * 100);
    RS.hA.style.left = f(w[0]) + '%'; RS.hB.style.left = f(w[1]) + '%';
    RS.sel.style.left = f(w[0]) + '%'; RS.sel.style.width = (f(w[1]) - f(w[0])) + '%';
    RS.l0.textContent = monthLabel(w[0]); RS.l1.textContent = monthLabel(Math.min(w[1], SNAP));
    RS.hA.setAttribute('aria-valuetext', monthLabel(w[0])); RS.hB.setAttribute('aria-valuetext', monthLabel(w[1]));
    [[RS.hA, w[0]], [RS.hB, w[1]]].forEach(([n, v]) => { n.setAttribute('aria-valuemin', '0'); n.setAttribute('aria-valuemax', '100'); n.setAttribute('aria-valuenow', f(v).toFixed(0)); });
  }

  // ------------------------------------------------------------ settings popover
  function buildSettings() {
    const pop = $('tl-set');
    // picking an option rebuilds the popover: keep keyboard focus on the same control
    const ctl = () => [...pop.querySelectorAll('button, input')];
    const at = ctl().indexOf(document.activeElement);
    setTimeout(() => { const n = at >= 0 && !pop.contains(document.activeElement) && ctl()[at]; if (n) n.focus(); }, 0);
    pop.replaceChildren();
    const group = (title) => { const g = h('div', { class: 'set-group' }, pop); h('div', { class: 'set-title', text: title }, g); return g; };
    const chips = (g, opts, cur, pick) => {
      const c = h('div', { class: 'chips' }, g);
      opts.forEach(([k, l]) => { const b = h('button', { type: 'button', text: l, 'aria-pressed': String(k === cur) }, c); b.addEventListener('click', () => { pick(k); buildSettings(); render(); }); });
    };
    chips(group('Color by'), Object.entries(COLOR_BY).map(([k, v]) => [k, v.l]), st.colorBy, (k) => { st.colorBy = k; st.hidden = new Set(); });
    chips(group('Pareto frontier'), [['line', 'Dotted line'], ['step', 'Steps'], ['off', 'Off']], st.pareto, (k) => { st.pareto = k; });
    chips(group('Labels'), [['frontier', 'Frontier models'], ['leaders', 'Frontier + group leaders'], ['none', 'None']], st.labels, (k) => { st.labels = k; });
    const g = group('Also show');
    const check = (label, on, set, disabled) => {
      const lab = h('label', { class: 'opt' }, g);
      const cb = h('input', { type: 'checkbox' }, lab);
      cb.checked = on; cb.disabled = !!disabled;
      h('span', { text: label }, lab);
      cb.addEventListener('change', () => { set(cb.checked); render(); });
    };
    check('Open-weights frontier', st.openPareto, (v) => { st.openPareto = v; });
    check("Epoch's official frontier", st.epochFrontier, (v) => { st.epochFrontier = v; }, st.metric === 'official');
    check('90% intervals (Epoch CI or bootstrap)', st.ci, (v) => { st.ci = v; });
    const rg = group('Reset');
    const rb = h('button', { class: 'btn', type: 'button', text: 'Reset chart' }, rg);
    rb.addEventListener('click', () => {
      Object.assign(st, { view: 'scatter', metric: 'S4', colorBy: 'lab', pareto: 'line', openPareto: true, epochFrontier: false, labels: 'frontier', ci: false, win: null, hidden: new Set(), pin: null });
      buildSettings(); render();
    });
  }
  function wireTools() {
    const btn = $('tl-set-btn'), pop = $('tl-set');
    btn.addEventListener('click', () => {
      const open = pop.hidden;
      if (open) buildSettings();
      pop.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    $('tl-table').addEventListener('click', () => {
      const box = $('trend-table'), show = box.hidden;
      box.hidden = !show; $('tl-table').setAttribute('aria-pressed', String(show));
      if (show) TABLES.trend(box);
    });
    $('tl-share').addEventListener('click', async () => {
      writeUrl();
      try { await navigator.clipboard.writeText(location.href); toast('Link copied. It keeps your filters and chart settings.'); }
      catch (e) { toast('Copy failed. The address bar already holds the link.'); }
    });
    $('tl-png').addEventListener('click', exportPng);
  }
  function toast(msg) {
    const t = h('div', { class: 'toast', role: 'status', text: msg }, document.body);
    setTimeout(() => t.remove(), 2200);
  }

  // ------------------------------------------------------------ PNG export (styles inlined so it matches the screen)
  function exportPng() {
    if (!G) return;
    const src = G.svg, W = G.W, H = G.H;
    const clone = src.cloneNode(true);
    clone.classList.remove('dim');
    const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'display', 'font-variant-numeric'];
    const a = src.querySelectorAll('*'), b = clone.querySelectorAll('*');
    a.forEach((e, i) => {
      const cs = getComputedStyle(e);
      b[i].setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
      b[i].classList.remove('hot');
    });
    b.forEach((e) => { if (e.classList && e.classList.contains('pt')) e.style.opacity = ''; });
    clone.querySelectorAll('.hit').forEach((e) => e.remove());
    const root = getComputedStyle(document.documentElement);
    const bg = root.getPropertyValue('--surface-1').trim(), ink = root.getPropertyValue('--text-primary').trim(), ink2 = root.getPropertyValue('--text-secondary').trim();
    const head = 64, foot = 26;
    const out = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    out.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    out.setAttribute('width', W + 32); out.setAttribute('height', H + head + foot);
    const font = 'font-family:system-ui,-apple-system,Segoe UI,sans-serif';
    out.innerHTML = `<rect width="100%" height="100%" fill="${bg}"/>`;
    const add = (tag, attrs, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text) n.textContent = text; out.appendChild(n); return n; };
    add('text', { x: 16, y: 28, style: `${font};font-size:18px;font-weight:650;fill:${ink}` }, $('tl-title').textContent);
    add('text', { x: 16, y: 48, style: `${font};font-size:12.5px;fill:${ink2}` }, `${$('tl-count').textContent} · ${monthLabel(winNow()[0])} – ${monthLabel(winNow()[1])}`);
    const g = add('g', { transform: `translate(16 ${head})` });
    [...clone.childNodes].forEach((n) => g.appendChild(n));
    add('text', { x: W + 16, y: H + head + 16, 'text-anchor': 'end', style: `${font};font-size:11px;fill:${ink2}` }, 'Current Capabilities Index (CCI) · snapshot ' + D.snapshot);
    const xml = new XMLSerializer().serializeToString(out);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), sc = 2;
      c.width = (W + 32) * sc; c.height = (H + head + foot) * sc;
      const ctx = c.getContext('2d'); ctx.scale(sc, sc); ctx.drawImage(img, 0, 0);
      c.toBlob((blob) => {
        const a2 = document.createElement('a');
        a2.href = URL.createObjectURL(blob);
        a2.download = `cci-${st.view}-${st.metric}.png`;
        a2.click();
        setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
        toast('PNG downloaded');
      });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }

  // ------------------------------------------------------------ table
  TABLES.trend = (box) => {
    box.style.maxHeight = '420px'; box.style.overflowY = 'auto';
    const k = keyNow(), w = winNow();
    const pts = visible(k).filter((p) => p.t >= w[0] && p.t <= w[1]);
    const rec = new Set(records(visible(k), k).map((p) => p.m));
    makeTable(box, [
      { l: 'Model', f: (r) => r.m, sw: (r) => colorOfP(r) },
      { l: 'Organization', f: (r) => r.org },
      { l: 'Released', f: (r) => r.date },
      { l: 'Weights', f: (r) => (r.access || '').replace(' weights', '') },
      { l: metricOf(k).short, num: true, f: (r) => fmt(val(r, k)) },
      { l: 'Epoch', num: true, f: (r) => fmt(r.official) },
      { l: 'Δ vs Epoch', num: true, f: (r) => (r.official != null && k !== 'official') ? sgn(val(r, k) - r.official) : '—' },
      { l: 'Pareto', f: (r) => (rec.has(r.m) ? 'yes' : '') },
    ], pts.sort((a, b) => val(b, k) - val(a, k)), { rowClick: (r) => App.openProfileHook(r.m) });
  };

  // ------------------------------------------------------------ entry
  let wired = false;
  function render() {
    if (!wired) { wired = true; wireMain(); wireTools(); buildSlider(); }
    hotSet = null;
    renderControls();
    renderStats();
    drawMain();
    syncSlider();
    writeUrl();
    const box = $('trend-table');
    if (box && !box.hidden) TABLES.trend(box);
  }
  App.charts.push(render);
})();
