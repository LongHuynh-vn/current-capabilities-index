/* Timeline of the Current Capabilities Index (CCI) by release date, modeled on Epoch's ECI explorer and Artificial Analysis's charts:
   light translucent dots, a stepped Pareto frontier, sparse halo labels with the newest strong models named at the right edge,
   hollow marks for provisional models, a score axis that zooms on the frontier, hover-to-focus, click-to-pin detail card,
   a two-handle date slider, a settings popover (color by / Pareto style / labels / axis), share link, PNG export, table. */
(function () {
  'use strict';
  const App = window.ECIApp;
  const { s, h, $, lin, niceTicks, fmt, sgn, bindTip, makeTable, TABLES, T, isNarrow, width, fitText } = App;
  const D = App.D;
  const DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (t) => { const d = new Date(t); return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

  // ------------------------------------------------------------ data
  // same closed / open split as the page's weights filter (an invitation-only model counts as closed)
  const accessOf = (r) => ({ open: 'Open weights', closed: 'Closed weights' }[App.weightsOf(r)] || 'Unknown weights');
  const PTS = D.leaderboard.filter((r) => r.date).map((r) => ({
    m: r.m, org: r.org, t: Date.parse(r.date), date: r.date, access: accessOf(r), country: r.country,
    official: r.official, S2: r.S2, S4: r.S4, S5: r.S5, noSpire: r.noSpire, prov: !!r.prov,
  }));
  const SNAP = Date.parse(D.snapshot);
  const FULL = [Date.UTC(2023, 0, 1), SNAP + 10 * DAY]; // nothing to show after the data snapshot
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
  const OTHER = 'var(--tl-other)';
  const COLOR_BY = {
    lab: {
      l: 'Lab',
      groups: LABS.map(([k, l], i) => ({ k, l, c: `var(--lab-${i + 1})` })).concat([{ k: 'Other', l: 'Other', c: OTHER }]),
      of: (p) => (LABS.some(([k]) => k === p.org) ? p.org : 'Other'),
    },
    weights: {
      l: 'Weights',
      groups: [{ k: 'Closed weights', l: 'Closed weights', sl: 'Closed', c: 'var(--lab-1)' }, { k: 'Open weights', l: 'Open weights', sl: 'Open', c: 'var(--lab-2)' }, { k: 'Other', l: 'Unknown', c: OTHER }],
      of: (p) => (p.access === 'Closed weights' || p.access === 'Open weights' ? p.access : 'Other'),
    },
    country: {
      l: 'Country',
      groups: [{ k: 'United States of America', l: 'United States', sl: 'US', c: 'var(--lab-1)' },{ k: 'China', l: 'China', c: 'var(--lab-2)' }, { k: 'Other', l: 'Elsewhere', c: OTHER }],
      of: (p) => (p.country === 'United States of America' || p.country === 'China' ? p.country : 'Other'),
    },
    none: { l: 'None', groups: [{ k: 'all', l: 'All models', c: 'var(--text-secondary)' }], of: () => 'all' },
  };

  const defaults = () => ({
    view: 'scatter', metric: 'S4', colorBy: 'lab', pareto: 'step', openPareto: true, epochFrontier: false,
    labels: 'frontier', ci: false, axis: 'focus', win: null, hidden: new Set(), pin: null,
  });
  const st = defaults();
  const CB = () => COLOR_BY[st.colorBy];
  const groupOf = (p) => CB().of(p);
  const groupColor = (g) => (CB().groups.find((x) => x.k === g) || { c: OTHER }).c;
  const colorOfP = (p) => groupColor(groupOf(p));
  const metricOf = (k) => METRICS.find((m) => m.k === k);
  const customKey = () => (st.metric === 'official' ? 'S4' : st.metric);
  const keyNow = () => (st.view === 'shift' ? customKey() : st.metric);
  const val = (p, k) => p[k || keyNow()];
  const isOpen = (p) => p.access === 'Open weights';
  const nick = (m) => { const q = App.short(m); return /^\d/.test(q) ? m : q; }; // "Opus 5.6", but "Claude 2" rather than "2"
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
    let [a, b] = w.map((t) => Math.round(t / DAY) * DAY); // whole days, so a shared link restores the exact window
    const span = Math.min(Math.max(b - a, 60 * DAY), FULL[1] - FULL[0]);
    if (b - a < span) { const c = (a + b) / 2; a = c - span / 2; b = c + span / 2; }
    if (a < FULL[0]) { b += FULL[0] - a; a = FULL[0]; }
    if (b > FULL[1]) { a -= b - FULL[1]; b = FULL[1]; }
    return [Math.max(a, FULL[0]), Math.min(b, FULL[1])];
  }
  // until the visitor moves the window, it follows the release-date filter at the top of the page
  function autoWin() {
    const f = App.filter, from = f.from && Date.parse(f.from), to = f.to && Date.parse(f.to), pad = 10 * DAY;
    const a = from ? from - pad : to && to <= DEFAULT_WIN[0] + 60 * DAY ? FULL[0] : DEFAULT_WIN[0];
    const b = to ? Math.min(to + pad, FULL[1]) : FULL[1];
    return from || to ? clampWin([Math.min(Math.max(a, FULL[0]), b - 60 * DAY), b]) : DEFAULT_WIN;
  }
  const winNow = () => st.win || autoWin();

  // ------------------------------------------------------------ URL state
  // tv view, tm score, tc color by, tw date window, tp frontier style, tl labels, th hidden groups, tn pinned model,
  // ts the switches that differ from the default. Everything the chart shows is in here, so a shared link looks the same.
  const SWITCHES = [ // [name in the URL, is it on, turn it on]
    ['noopen', () => !st.openPareto, () => { st.openPareto = false; }],
    ['epoch', () => st.epochFrontier, () => { st.epochFrontier = true; }],
    ['ci', () => st.ci, () => { st.ci = true; }],
    ['full', () => st.axis === 'full', () => { st.axis = 'full'; }],
  ];
  (function readUrl() {
    const p = new URLSearchParams(location.search), list = (k) => (p.get(k) || '').split('~').filter(Boolean);
    if (VIEWS.some((v) => v.k === p.get('tv'))) st.view = p.get('tv');
    if (METRICS.some((m) => m.k === p.get('tm'))) st.metric = p.get('tm');
    if (Object.keys(COLOR_BY).includes(p.get('tc'))) st.colorBy = p.get('tc');
    if (['step', 'line', 'off'].includes(p.get('tp'))) st.pareto = p.get('tp');
    if (['frontier', 'leaders', 'none'].includes(p.get('tl'))) st.labels = p.get('tl');
    SWITCHES.forEach(([name, , on]) => { if (list('ts').includes(name)) on(); });
    st.hidden = new Set(list('th').filter((g) => CB().groups.some((x) => x.k === g)));
    if (PTS.some((q) => q.m === p.get('tn'))) st.pin = p.get('tn');
    // days (2025-03-14~2026-11-20); links made before this were in months, where the end month counts in full
    const tw = /^(\d{4}-\d{2})(-\d{2})?~(\d{4}-\d{2})(-\d{2})?$/.exec(p.get('tw') || '');
    if (tw) {
      const a = Date.parse(tw[1] + (tw[2] || '-01'));
      let b = Date.parse(tw[3] + (tw[4] || '-01'));
      if (!tw[4]) { const d = new Date(b); b = d.setUTCMonth(d.getUTCMonth() + 1); }
      if (b > a) st.win = clampWin([Math.max(a, FULL[0]), Math.min(b, FULL[1])]);
    }
  })();
  const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
  function writeUrl() {
    const p = new URLSearchParams(location.search);
    const set = (k, v, def) => (v === def ? p.delete(k) : p.set(k, v));
    if (st.win && st.win.join() === autoWin().join()) st.win = null;
    set('tv', st.view, 'scatter'); set('tm', st.metric, 'S4'); set('tc', st.colorBy, 'lab');
    set('tp', st.pareto, 'step'); set('tl', st.labels, 'frontier');
    set('ts', SWITCHES.filter((x) => x[1]()).map((x) => x[0]).join('~'), '');
    set('th', [...st.hidden].join('~'), ''); set('tn', st.pin || '', '');
    set('tw', st.win ? st.win.map(isoDay).join('~') : '', '');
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
    const k = keyNow(), ml = metricOf(k).short;
    // the comparison view always puts a CCI score against Epoch's, so Epoch's own score cannot be picked there
    [...sel.options].forEach((o) => { o.disabled = o.value === 'official' && st.view === 'shift'; });
    sel.value = k;
    const frontier = {
      step: 'The stepped line is the Pareto frontier: the best score so far, which holds until a later model beats it.',
      line: 'The dotted line is the Pareto frontier: it joins the models that beat every model released before them.',
      off: 'Larger dots are models that beat every model released before them.',
    };
    const titles = {
      scatter: [`${ml} by release date`, `Each dot is a model. ${frontier[st.pareto]}`],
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
      keyMark(b, st.view === 'race' ? 'square' : 'dot', g.c);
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
    // what the lines and hollow marks mean: always its own row, so a single leftover item never wraps alone
    const row = h('span', { class: 'tl-keys' }, el);
    const add = (kind, c, l) => { const it = h('span', { class: 'item' }, row); keyMark(it, kind, c); h('span', { text: l }, it); return it; };
    const lineKey = st.pareto === 'line' ? 'dotted' : 'step', shift = st.view === 'shift';
    const shown = ptsAll.filter((p) => !st.hidden.has(groupOf(p)));
    if (st.pareto !== 'off' && st.view !== 'race') {
      add(lineKey, 'var(--text-primary)', shift ? `${metricOf(keyNow()).short} frontier` : 'Pareto frontier');
      if (!shift && st.openPareto && shown.some(isOpen)) add(lineKey, 'var(--muted)', 'Open-weights frontier');
      if (shift || (st.epochFrontier && st.metric !== 'official')) add('dashed', EPOCH_INK, 'Epoch frontier');
    }
    if (shift) add('ring', 'var(--muted)', 'Epoch score');
    if (shown.some((p) => p.prov)) {
      const it = add(st.view === 'race' ? 'hsquare' : 'hollow', 'var(--text-secondary)', 'Provisional: no Epoch score yet');
      it.addEventListener('pointerenter', () => setHot({ prov: true }));
      it.addEventListener('pointerleave', () => setHot(null));
    }
    if (!row.children.length) row.remove();
  }
  // legend keys are drawn with the chart's own marks (and the PNG export copies them)
  const EPOCH_INK = 'var(--text-secondary)';
  function keyMark(parent, kind, c) {
    const w = ['step', 'dotted', 'dashed'].includes(kind) ? 20 : 11;
    const g = s('svg', { width: w, height: 11, viewBox: `0 0 ${w} 11`, class: 'tl-key', 'aria-hidden': 'true' }, parent);
    if (kind === 'dot') s('circle', { cx: 5.5, cy: 5.5, r: 4.5, style: `fill:${c}` }, g);
    else if (kind === 'ring') s('circle', { cx: 5.5, cy: 5.5, r: 3.8, style: `fill:none;stroke:${c};stroke-width:1.3` }, g);
    else if (kind === 'hollow') s('circle', { cx: 5.5, cy: 5.5, r: 3.8, style: `fill:none;stroke:${c};stroke-width:2` }, g);
    else if (kind === 'square') s('rect', { x: 1, y: 1, width: 9, height: 9, rx: 2, style: `fill:${c}` }, g);
    else if (kind === 'hsquare') s('rect', { x: 2, y: 2, width: 7, height: 7, rx: 1.2, style: `fill:none;stroke:${c};stroke-width:2` }, g);
    else if (kind === 'step') s('path', { d: 'M1,8.5H10V2.5H19', style: `fill:none;stroke:${c};stroke-width:2;stroke-linejoin:round;stroke-linecap:round` }, g);
    else if (kind === 'dotted') s('path', { d: 'M1.5,5.5H19', style: `fill:none;stroke:${c};stroke-width:2.25;stroke-dasharray:0.5 4.5;stroke-linecap:round` }, g);
    else s('path', { d: 'M0,5.5H20', style: `fill:none;stroke:${c};stroke-width:1.5;stroke-dasharray:6 4` }, g);
    return g;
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
  // y range. "Focus" (the default) lets up to 8% of the models fall below the axis when that frees at least a quarter
  // of the height, which happens when a few old small models sit far under everything else. They are not dropped: they
  // are drawn as triangles in a strip under the axis. Values in `keep` (the frontier lines) always stay on the axis.
  function fitAxis(lows, hi, keep, n) {
    let lo = Math.min(...lows);
    if (hi - lo < 4) { lo -= 2; hi += 2; }
    const stepOf = (a, b) => { const t = niceTicks(a, b, n); return t.length > 1 ? t[1] - t[0] : 5; };
    const full = { step: stepOf(lo, hi) };
    full.lo = Math.floor((lo - full.step * 0.2) / full.step) * full.step;
    full.hi = Math.ceil((hi + full.step * 0.2) / full.step) * full.step;
    const floor = Math.min(lows.slice().sort((a, b) => a - b)[Math.floor(lows.length * 0.08)], ...keep);
    const step = stepOf(floor, hi);
    const focus = { step, lo: Math.floor(floor / step) * step, hi: Math.ceil((hi + step * 0.2) / step) * step };
    const zooms = lows.some((v) => v < focus.lo) && focus.lo - full.lo >= 0.25 * (full.hi - full.lo);
    return Object.assign({ zooms }, zooms && st.axis === 'focus' ? focus : full);
  }
  // Spread sorted positions at least `gap` apart inside [lo, hi], each group staying centred on where it wants to be.
  function spread(want, gap, lo, hi) {
    const runs = [];
    const settle = (r) => { r.at = Math.max(lo, Math.min(hi - (r.w.length - 1) * gap, r.w.reduce((a, v, i) => a + v - i * gap, 0) / r.w.length)); return r; };
    want.forEach((v) => {
      runs.push(settle({ w: [v] }));
      while (runs.length > 1) {
        const b = runs[runs.length - 1], a = runs[runs.length - 2];
        if (a.at + a.w.length * gap <= b.at) break;
        runs.splice(-2, 2, settle({ w: a.w.concat(b.w) }));
      }
    });
    return runs.flatMap((r) => r.w.map((_, i) => r.at + i * gap));
  }
  // The models people come to find: strong ones released in the three weeks before the snapshot. They pile up on the
  // right edge, so they are named in the margin there, whether or not they set a record.
  const FRESH_DAYS = 21;
  const freshTop = (pts, k) => pts.slice().sort((a, b) => val(b, k) - val(a, k)).slice(0, 15).filter((p) => p.t >= SNAP - FRESH_DAYS * DAY).slice(0, 6);

  let G = null; // geometry + nodes of the last draw
  function drawMain() {
    const el = $('trend-chart'), W = width(el), nar = isNarrow(), race = st.view === 'race', shift = st.view === 'shift';
    const k = keyNow();
    const H = nar ? 400 : 540, L = nar ? 46 : 60, B = 50, top = 14;
    const ptsAll = visible(k, true);
    renderLegend(ptsAll);
    const pts = visible(k);
    el.querySelectorAll('.pin-card').forEach((n) => n.remove());
    if (!pts.length) { App.emptyIn(el, ptsAll.length ? 'Every group is hidden. Click one in the legend to show it.' : undefined); G = null; $('tl-count').textContent = ''; return; }
    const win = winNow();
    const inWin = (p) => p.t >= win[0] && p.t <= win[1];
    const inw = pts.filter(inWin);
    // provisional models have no Epoch score, so they cannot appear when Epoch's score is on the chart: say so
    const noEpoch = shift || k === 'official' ? PTS.filter((p) => p.prov && App.passes(p.m) && !st.hidden.has(groupOf(p))).length : 0;
    $('tl-count').textContent = `${inw.length} of ${pts.length} models in view` + (noEpoch ? ` · ${noEpoch} provisional not shown` : '');

    const rec = records(pts, k);
    const recSet = new Set(rec.map((p) => p.m));
    const lined = !race && !shift && st.pareto !== 'off'; // scatter view with frontier lines on
    const openRec = lined && st.openPareto ? records(pts.filter(isOpen), k) : [];
    const epochRec = lined && st.epochFrontier && k !== 'official' ? records(pts.filter((p) => p.official != null), 'official') : [];
    const lanes = race ? CB().groups.filter((gr) => !st.hidden.has(gr.k)).map((gr) => ({ gr, r: records(pts.filter((p) => groupOf(p) === gr.k), k) })).filter((o) => o.r.length) : [];

    // y fits what is drawn in the window, rounded to a clean step
    const drawn = race ? lanes.flatMap((o) => o.r).filter(inWin) : inw;
    const lowOf = (p) => (shift ? Math.min(val(p, k), p.official) : val(p, k));
    const lows = [], highs = [];
    (drawn.length ? drawn : pts).forEach((p) => {
      lows.push(lowOf(p));
      highs.push(shift ? Math.max(val(p, k), p.official) : val(p, k));
      if (st.ci && !race && !shift) { const c = ci(p, k); if (c) { lows[lows.length - 1] = c[0]; highs.push(c[1]); } }
    });
    const keep = [rec, openRec].flatMap((r) => [frontierAt(r, win[0], k), ...r.filter(inWin).map((p) => val(p, k))]).filter((v) => v != null);
    [frontierAt(epochRec, win[0], 'official'), ...epochRec.filter(inWin).map((p) => p.official)].forEach((v) => { if (v != null) { keep.push(v); highs.push(v); } });
    const Y = fitAxis(lows, Math.max(...highs), keep, nar ? 5 : 7);
    const low = drawn.filter((p) => lowOf(p) < Y.lo), lowSet = new Set(low.map((p) => p.m));
    const strip = low.length ? 26 : 0, yb = H - B - strip; // yb: bottom of the plot, above the strip of off-axis models

    const svg = App.svgIn(el, W, H, `${metricOf(k).l} by release date`);
    // right margin: race end labels, or the names of the newest strong models (measured, so it is never wider than needed)
    const named = !race && st.labels !== 'none' ? freshTop(pts, k).sort((a, b) => val(b, k) - val(a, k)) : [];
    const nameOf = (p) => nick(p.m);
    const valOf = (p) => (nar ? '' : shift ? sgn(p[k] - p.official, 1) : fmt(val(p, k), 1));
    let R = race ? (nar ? 112 : 170) : (nar ? 14 : 28);
    if (named.length) {
      const probe = s('text', { class: 'tl-lbl strong' }, svg);
      const wide = named.map((p) => { probe.textContent = `${nameOf(p)} ${valOf(p)}`; return probe.getComputedTextLength ? probe.getComputedTextLength() : 90; });
      probe.remove();
      R = Math.ceil(Math.max(...wide)) + (nar ? 14 : 26);
    }
    const x = lin(win[0], win[1], L, W - R), y = lin(Y.lo, Y.hi, yb, top);

    const defs = s('defs', null, svg);
    const clip = (id, x0, y0, x1, y1) => s('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, s('clipPath', { id }, defs));
    clip('tl-clip', L - 8, top - 8, W - R + 8, H - B + 8); // dots may overhang the frame
    clip('tl-clip-ln', L, top - 8, W - R, strip ? yb : H - B + 2); // lines may not run over the axis labels or the strip
    // grid
    const ax = s('g', { class: 'ax' }, svg);
    for (let t = Y.lo; t <= Y.hi + 1e-9; t += Y.step) {
      s('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: 'gridline' }, ax);
      s('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end', text: +t.toFixed(10) }, ax);
    }
    const snapIn = SNAP >= win[0] && SNAP <= win[1];
    const months = (win[1] - win[0]) / (30.4 * DAY);
    const mstep = [1, 2, 3, 6, 12].find((q) => months / q <= (nar ? 4 : 9)) || 12;
    for (let yv = new Date(win[0]).getUTCFullYear(); yv <= new Date(win[1]).getUTCFullYear(); yv++) {
      for (let mo = 0; mo < 12; mo += mstep) {
        const t = Date.UTC(yv, mo, 1);
        if (t < win[0] || t > win[1] || t > SNAP) continue; // the snapshot line is the last thing on the axis
        s('line', { x1: x(t), x2: x(t), y1: top, y2: H - B, class: 'gridline' }, ax);
        if (snapIn && x(SNAP) - x(t) < 46) continue; // its label needs the room
        s('text', { x: x(t), y: H - B + 17, 'text-anchor': 'middle', text: mo === 0 ? String(yv) : MON[mo], style: mo === 0 ? 'font-weight:600;fill:var(--text-secondary)' : '' }, ax);
      }
    }
    if (strip) s('rect', { x: L, y: yb, width: W - R - L, height: strip, style: 'fill:var(--surface-2);opacity:0.7' }, svg);
    s('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'baseline' }, svg);
    s('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'ax-title', text: 'Release date' }, svg);
    s('text', { x: 0, y: 0, 'text-anchor': 'middle', class: 'ax-title', transform: `translate(13 ${(top + yb) / 2}) rotate(-90)`, text: metricOf(k).l }, svg);
    if (snapIn) {
      s('line', { x1: x(SNAP), x2: x(SNAP), y1: top, y2: H - B + 4, style: 'stroke:var(--axis);stroke-width:1' }, svg);
      s('text', { x: x(SNAP), y: H - B + 17, class: 'lbl', 'text-anchor': 'middle', text: 'snapshot' }, svg);
    }

    const lines = s('g', { 'clip-path': 'url(#tl-clip-ln)' }, svg);
    const leads = s('g', null, svg);
    const dots = s('g', { 'clip-path': 'url(#tl-clip)' }, svg);
    const labels = [];
    const nodes = []; // {p, n, g}
    const hitPts = [];
    const R0 = nar ? 3.6 : 4.6, R1 = R0 + 1.2; // ordinary dots, frontier dots
    const dotted = (c, w) => `fill:none;stroke:${c};stroke-width:${w || 2};stroke-dasharray:0.5 4.5;stroke-linecap:round;stroke-linejoin:round`;
    // frontier lines are built as point lists so the label placer can test candidate boxes against them
    const obs = { dots: [], segs: [], soft: [], boxes: [], leads: [] };
    const xy = (p, kk) => [x(p.t), y(val(p, kk))];
    const polyPts = (arr, kk) => arr.map((p) => xy(p, kk));
    const stepPts = (arr, kk) => { // a record holds until the next one, and the last one until the snapshot
      const out = [];
      arr.forEach((p, i) => { const q = xy(p, kk); if (i) out.push([q[0], out[out.length - 1][1]]); out.push(q); });
      if (out.length) out.push([Math.max(out[out.length - 1][0], x(SNAP)), out[out.length - 1][1]]);
      return out;
    };
    const dOf = (pp) => pp.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('');
    const block = (pp) => { for (let i = 1; i < pp.length; i++) obs.segs.push([pp[i - 1][0], pp[i - 1][1], pp[i][0], pp[i][1]]); return pp; };
    const frontierLine = (arr, kk, color, width, dash) => {
      if (st.pareto === 'off' || arr.length < 1) return;
      const d = dOf(block(st.pareto === 'line' ? polyPts(arr, kk) : stepPts(arr, kk)));
      s('path', { d, style: st.pareto === 'line' && !dash ? dotted(color, width + 0.25) : `fill:none;stroke:${color};stroke-width:${width};stroke-linejoin:round${dash ? ';stroke-dasharray:6 4' : ''}` }, lines);
    };

    // ---- where each dot goes. Models released days apart with nearly the same score land on one spot, so the less
    // important one slides sideways by up to 6px until both show. The height, which is the score, is always exact.
    const pos = new Map();
    const place = (list, r) => list.forEach((p) => {
      if (pos.has(p.m)) return;
      const x0 = x(p.t), y0 = y(val(p, k)), stay = recSet.has(p.m);
      let best = null;
      for (const dx of stay ? [0] : [0, -3, 3, -6, 6]) {
        if (dx > 0 && x0 + dx > x(SNAP)) continue;
        let gap = Infinity;
        pos.forEach((q) => { gap = Math.min(gap, Math.hypot(q.x - x0 - dx, q.y - y0)); });
        if (!best || gap > best.gap + 0.5) best = { gap, dx };
        if (gap >= r * 1.8) break;
      }
      pos.set(p.m, { x: x0 + best.dx, y: y0 });
    });
    const byScore = inw.slice().sort((a, b) => val(b, k) - val(a, k));
    const onAxis = (p) => !lowSet.has(p.m);
    if (race) lanes.forEach((o) => o.r.forEach((p) => pos.set(p.m, { x: x(p.t), y: y(val(p, k)) })));
    else { place(inw.filter((p) => recSet.has(p.m)), R0); place(byScore.filter(onAxis), R0); }
    // off-axis models: triangles in the strip, packed in two rows as close to their dates as they fit
    const packed = [], tri = nar ? 3 : 4;
    low.slice().sort((a, b) => a.t - b.t).forEach((p) => {
      const x0 = Math.max(L + 5, x(p.t));
      for (let i = 0; i < 40; i++) {
        const q = { x: x0 + (i >> 2) * 2 * tri * ((i >> 1) % 2 ? -1 : 1), y: yb + (i % 2 ? 19 : 8) };
        if (q.x < L + tri || q.x > W - R - tri || packed.some((o) => o.y === q.y && Math.abs(o.x - q.x) < 2 * tri - 0.1)) continue;
        packed.push(q); pos.set(p.m, q);
        return;
      }
      pos.set(p.m, { x: x0, y: yb + 13 });
    });
    const at = (p) => pos.get(p.m);

    // lighter dots are mixed with the surface instead of see-through, so the frontier line does not show inside them
    const tint = (c, a) => (a < 1 ? `color-mix(in srgb, ${c} ${a * 100}%, var(--surface-1))` : c);
    const addDot = (p, r, op) => {
      const g = groupOf(p), c = groupColor(g), q = at(p);
      // provisional: hollow, on a disc of the surface color so it stays readable over other dots
      if (p.prov) nodes.push({ p, g, n: s('circle', { cx: q.x, cy: q.y, r: r + 0.8, class: 'pt', style: 'fill:var(--surface-1)' }, dots) });
      const n = s('circle', { cx: q.x, cy: q.y, r: p.prov ? r - 0.9 : r, class: 'pt', style: p.prov ? `fill:none;stroke:${c};stroke-width:2` : `fill:${tint(c, op)};stroke:var(--surface-1);stroke-width:1.2` }, dots);
      nodes.push({ p, n, g });
      hitPts.push({ p, x: q.x, y: q.y });
      obs.dots.push({ x: q.x, y: q.y, r, m: p.m });
    };
    low.forEach((p) => {
      const q = at(p), g = groupOf(p);
      nodes.push({ p, g, n: s('path', { d: `M${q.x - tri},${q.y - tri * 0.75}h${2 * tri}l${-tri},${tri * 1.6}Z`, class: 'pt', style: `fill:${groupColor(g)};fill-opacity:0.85;stroke:var(--surface-1);stroke-width:0.8;stroke-linejoin:round` }, dots) });
      hitPts.push({ p, x: q.x, y: q.y });
    });

    if (!race && !shift) {
      if (epochRec.length) frontierLine(epochRec, 'official', EPOCH_INK, 1.5, true);
      if (openRec.length) frontierLine(openRec, k, 'var(--muted)', 1.5);
      frontierLine(rec, k, 'var(--text-primary)', 2);
      if (st.ci) inw.filter(onAxis).forEach((p) => {
        const c = ci(p, k);
        if (!c) return;
        const cx = at(p).x;
        const n = s('line', { x1: cx, x2: cx, y1: y(c[0]), y2: y(c[1]), class: 'pt', style: `stroke:${colorOfP(p)};stroke-width:1.5;stroke-opacity:0.4;stroke-linecap:round` }, lines);
        nodes.push({ p, n, g: groupOf(p) });
        obs.soft.push([cx, y(c[0]), cx, y(c[1])]);
      });
      // weakest underneath, "Other" below the named groups, Pareto points on top at full strength
      const rest = byScore.filter((p) => onAxis(p) && !recSet.has(p.m)).reverse();
      rest.filter((p) => groupOf(p) === 'Other').concat(rest.filter((p) => groupOf(p) !== 'Other')).forEach((p) => addDot(p, R0, App.isDark() ? 0.85 : 0.75));
      inw.filter((p) => recSet.has(p.m)).forEach((p) => addDot(p, R1, 1));
      if (st.labels !== 'none') {
        // the strongest models in view come first, record or not, then the records, newest first
        byScore.slice(0, snapIn ? 5 : 3).forEach((p, i) => labels.push({ p, text: p.m, pri: 300 - i, strong: true }));
        rec.filter(inWin).forEach((p, i, arr) => labels.push({ p, text: p.m, pri: 200 + i - arr.length, strong: i >= arr.length - 2 }));
        if (st.openPareto) { const lastOpen = records(inw.filter(isOpen), k).slice(-1)[0]; if (lastOpen) labels.push({ p: lastOpen, text: lastOpen.m, pri: 120 }); }
        if (st.labels === 'leaders') {
          const best = {};
          inw.forEach((p) => { const g = groupOf(p); if (!best[g] || val(p, k) > val(best[g], k)) best[g] = p; });
          Object.values(best).forEach((p) => labels.push({ p, text: p.m, pri: 150 }));
        }
      }
    } else if (race) {
      lanes.forEach(({ gr, r }) => {
        const ln = s('path', { d: dOf(block(stepPts(r, k))), class: 'ln', 'data-g': gr.k, style: `fill:none;stroke:${gr.c};stroke-width:1.75;stroke-linejoin:round` }, lines);
        nodes.push({ p: null, n: ln, g: gr.k });
        r.filter((p) => inWin(p) && onAxis(p)).forEach((p) => {
          const sz = nar ? 5.5 : 7, q = at(p);
          const sq = (w, style) => nodes.push({ p, g: gr.k, n: s('rect', { x: q.x - w / 2, y: q.y - w / 2, width: w, height: w, rx: 1.2, class: 'pt', style }, dots) });
          if (p.prov) { sq(sz + 2.5, 'fill:var(--surface-1)'); sq(sz - 0.5, `fill:none;stroke:${gr.c};stroke-width:2`); }
          else sq(sz, `fill:${gr.c};stroke:var(--surface-1);stroke-width:1`);
          obs.dots.push({ x: q.x, y: q.y, r: sz * 0.6, m: p.m });
          hitPts.push({ p, x: q.x, y: q.y });
        });
      });
      const ends = lanes.map(({ gr, r }) => ({ gr, p: r[r.length - 1] })).map((e) => Object.assign(e, { v: val(e.p, k), y: Math.min(yb, y(val(e.p, k))) })).sort((a, b) => a.y - b.y);
      const lx = W - R + (nar ? 12 : 18), xEnd = Math.min(W - R, x(SNAP));
      spread(ends.map((e) => e.y - 5), 29, top + 2, H - B - 16).forEach((ly, i) => {
        const e = ends[i];
        const g = s('g', { class: 'tl-lbl-g' }, svg);
        const ln = s('path', { d: `M${xEnd + 1},${e.y}C${lx - 8},${e.y} ${lx - 14},${ly} ${lx - 4},${ly}`, class: 'ln', style: `fill:none;stroke:${e.gr.c};stroke-width:1` }, g);
        const t1 = s('text', { x: lx, y: ly + 4, class: 'tl-lbl strong', style: 'font-size:12px', text: `${nar && e.gr.sl ? e.gr.sl : e.gr.l} ${fmt(e.v, 1)}` }, g);
        const t2 = s('text', { x: lx, y: ly + 17, class: 'tl-lbl', style: 'font-size:11px', text: nick(e.p.m) + (e.p.prov ? (nar ? ', prov.' : ', provisional') : '') }, g);
        fitText(t1, W - lx - 1); fitText(t2, W - lx - 1); // end labels stay inside the chart's right margin
        [ln, t1, t2].forEach((n) => nodes.push({ p: null, n, g: e.gr.k }));
        if (inWin(e.p)) obs.boxes.push({ p: e.p, x: lx - 6, y: ly - 9, w: W - lx + 6, h: 29 });
      });
    } else { // shift
      frontierLine(records(pts, 'official'), 'official', EPOCH_INK, 1.5, true);
      frontierLine(rec, k, 'var(--text-primary)', 2);
      byScore.filter(onAxis).reverse().forEach((p) => {
        const c = colorOfP(p), g = groupOf(p), cx = at(p).x;
        const ln = s('line', { x1: cx, x2: cx, y1: y(p.official), y2: y(p[k]), class: 'pt', style: `stroke:${c};stroke-width:2;stroke-opacity:0.45;stroke-linecap:round` }, lines);
        const ring = s('circle', { cx, cy: y(p.official), r: R0 - 1, class: 'pt', style: 'fill:var(--surface-1);stroke:var(--muted);stroke-width:1.3' }, dots);
        nodes.push({ p, n: ln, g }, { p, n: ring, g });
        obs.dots.push({ x: cx, y: y(p.official), r: R0 - 1, m: p.m, ring: true });
        obs.soft.push([cx, y(p.official), cx, y(p[k])]);
      });
      byScore.filter(onAxis).reverse().forEach((p) => addDot(p, R0, 0.95));
      if (st.labels !== 'none') {
        // biggest movers among the 40 strongest models in view (small models move a lot and matter little)
        byScore.slice(0, 40)
          .sort((a, b) => Math.abs(b[k] - b.official) - Math.abs(a[k] - a.official)).slice(0, 7)
          .forEach((p, i) => labels.push({ p, text: `${p.m} ${sgn(p[k] - p.official, 1)}`, pri: 150 - i }));
        rec.filter(inWin).slice(-2).forEach((p, i) => labels.push({ p, text: `${p.m} ${sgn(p[k] - p.official, 1)}`, pri: 200 + i, strong: true }));
      }
    }

    // ---- the newest strong models, named in the right margin next to their dots
    const margin = named.filter((p) => inWin(p) && onAxis(p) && x(SNAP) - x(p.t) < 40);
    const mx = W - R + (nar ? 10 : 18);
    spread(margin.map((p) => at(p).y), 17, top, yb - 6).forEach((ly, i) => {
      const p = margin[i], q = at(p), g = groupOf(p), r = recSet.has(p.m) ? R1 : R0;
      const ln = s('path', { d: `M${q.x + r},${q.y}L${Math.max(q.x + r, x(SNAP) + 3)},${q.y}L${mx - 4},${ly}`, class: 'tl-lead', style: 'fill:none' }, leads);
      const tn = s('text', { x: mx, y: ly + 4, class: 'tl-lbl strong' }, svg);
      s('tspan', { text: nameOf(p) }, tn);
      if (valOf(p)) s('tspan', { dx: 5, class: 'v', text: valOf(p) }, tn);
      nodes.push({ p, n: ln, g }, { p, n: tn, g });
      obs.boxes.push({ p, x: mx - 6, y: ly - 8.5, w: W - mx + 6, h: 17 });
      obs.leads.push([q.x + r, q.y, mx - 4, ly]);
    });
    const inMargin = new Set(margin.map((p) => p.m));

    if (st.pin) {
      const pp = drawn.find((p) => p.m === st.pin);
      if (pp) {
        if (!inMargin.has(pp.m)) labels.push({ p: pp, text: pp.m, pri: 999, strong: true, pin: true });
        // keep the pinned label out from under its detail card
        const spot = cardSpot(at(pp).x, at(pp).y, W, H, CARD_H);
        if (spot) obs.card = { x: spot.left, y: spot.top, w: CARD_W, h: CARD_H };
      }
    }
    // with nothing named in the margin (window ends before the snapshot), other labels may use that room
    const x1 = race || margin.length ? W - R : W - 4;
    const lblNodes = placeLabels(svg, labels.filter((lb) => !inMargin.has(lb.p.m)), at, { x0: L, x1, y0: top, y1: yb, r: R0, reach: shift ? (nar ? 64 : 121) : (nar ? 49 : 81) }, obs);
    lblNodes.forEach((o) => nodes.push(o));

    const ring = s('circle', { r: R0 + 5, style: 'fill:none;stroke:var(--text-primary);stroke-width:1.5;opacity:0;pointer-events:none' }, svg);
    const pinRing = s('circle', { r: R0 + 5, style: 'fill:none;stroke:var(--text-primary);stroke-width:2;opacity:0;pointer-events:none' }, svg);
    const ov = s('rect', { x: L, y: 0, width: W - L, height: H - B, class: 'hit', style: 'cursor:crosshair' }, svg);
    if (Y.zooms) axisSwitch(svg, low.length, Y.lo, low.map(at), { x0: L, x1: Math.min(W - R, x(SNAP)), xm: W - R + 10, y: strip ? yb + strip / 2 + 4 : H - B - 8 });
    G = { svg, x, y, k, L, R, W, H, B, top, nodes, hitPts, boxes: obs.boxes, ring, pinRing, ov, el, pts };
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

  // The note in the strip ("15 models below 110") doubles as the switch between the two axis ranges.
  function axisSwitch(svg, count, lo, low, box) {
    const full = st.axis === 'full', nar = isNarrow();
    const g = s('g', { class: 'tl-switch', role: 'button', tabindex: 0 }, svg);
    const t = s('text', { y: box.y }, g);
    if (!full) s('tspan', { text: nar ? `${count} below ${lo}` : `${count} model${count === 1 ? '' : 's'} below ${lo}` }, t);
    s('tspan', { class: 'act', dx: full ? 0 : 8, text: full ? 'Zoom in on the frontier' : nar ? 'Show all' : 'Show full range' }, t);
    const w = t.getComputedTextLength ? t.getComputedTextLength() : 180;
    // right-aligned in the rightmost gap between triangles that is wide enough, or on two lines in the right margin
    const xs = [box.x0, ...low.map((q) => q.x).sort((a, b) => a - b), box.x1];
    let hit = null;
    for (let i = xs.length - 1; i > 0 && !hit; i--) if (xs[i] - xs[i - 1] > w + 22) hit = { x: xs[i] - 10 - w, y: box.y - 16, w, h: 24 };
    if (!hit) {
      const lx = box.xm, [a, b] = t.children;
      hit = { x: lx, y: box.y - 19, w: a.getComputedTextLength ? a.getComputedTextLength() : 70, h: 32 };
      a.setAttribute('y', box.y - 6);
      b.setAttribute('x', lx); b.setAttribute('dx', 0); b.setAttribute('y', box.y + 8);
    }
    t.setAttribute('x', hit.x.toFixed(1));
    const flip = () => { st.axis = full ? 'focus' : 'full'; render(); const n = $('trend-chart').querySelector('.tl-switch'); if (n) n.focus({ preventScroll: true }); };
    s('rect', { x: hit.x - 8, y: hit.y, width: hit.w + 16, height: hit.h, rx: 5, class: 'hit', style: 'cursor:pointer' }, g);
    g.addEventListener('click', flip);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  }

  function nearest(ev) {
    if (!G) return null;
    const r = G.svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    const box = G.boxes.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h); // names in the margin
    if (box) return G.hitPts.find((q) => q.p.m === box.p.m) || null;
    let best = null, bd = 22 * 22;
    G.hitPts.forEach((q) => { const d = (q.x - px) ** 2 + (q.y - py) ** 2; if (d < bd) { bd = d; best = q; } });
    return best;
  }

  // hover focus: fade everything except a model or a group
  function setHot(sel) {
    if (!G) return;
    const key = sel ? (sel.m ? 'm:' + sel.m : sel.prov ? 'prov' : 'g:' + sel.g) : null;
    if (key === hotSet) return;
    hotSet = key;
    G.svg.classList.toggle('dim', !!sel);
    const lane = sel && sel.m ? groupOf(PTS.find((p) => p.m === sel.m)) : null; // race view: the model's own line and end label stay lit
    G.nodes.forEach((o) => {
      const on = sel && (sel.m ? (o.p ? o.p.m === sel.m : o.g === lane) :sel.prov ? (o.p && o.p.prov) : o.g === sel.g);
      o.n.classList.toggle('hot', !!on);
    });
  }

  const benchNote = (p) => (T[p.m] && T[p.m].n ? `, ${T[p.m].n} benchmarks` : '');
  function tipFor(p) {
    const k = G.k, rows = [];
    const c = ci(p, k);
    rows.push({ v: fmt(val(p, k)) + (c ? `  [${fmt(c[0], 1)}–${fmt(c[1], 1)}]` : ''), l: metricOf(k).short, c: colorOfP(p) });
    if (p.prov) rows.push({ v: 'Provisional', l: `no Epoch score yet${benchNote(p)}` });
    else if (k !== 'official') rows.push({ v: p.official != null ? `${fmt(p.official)}  (${sgn(val(p, k) - p.official)})` : 'none', l: 'Epoch ECI' });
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
  function placeLabels(svg, labels, at, box, obs) {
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
      const { x: px, y: py } = at(lb.p); // where the dot was drawn
      const own = dots.find((d) => d.m === lb.p.m && !d.ring);
      const tn = s('text', { class: 'tl-lbl' + (lb.strong ? ' strong' : ''), text: lb.text }, g);
      const tw = (tn.getComputedTextLength && tn.getComputedTextLength()) || lb.text.length * (lb.strong ? 6.6 : 6.1);
      // the strip just above the dot: another label covering it would leave this one no way out
      items.push({ lb, tn, px, py, own, r: own ? own.r : box.r, w: tw + 8, exit: { x: px - 6, y: py - 48, w: 12, h: 44 } });
    });

    function layout(order) {
      const placed = obs.boxes.slice(), leaders = obs.leads.slice(), res = new Map(); // names in the margin come first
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
  const CARD_W = 250, CARD_H = 352; // CARD_H is the tallest the card gets (all rows present)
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
    if (k === 'S4' && App.rankOf(p.m)) row('Rank', `#${App.rankOf(p.m)} of ${App.scopeText().replace('all ', '')}`);
    row('Epoch ECI', p.official != null ? fmt(p.official) : p.prov ? 'not yet' : 'not scored');
    if (p.prov) row('Provisional', T[p.m] && T[p.m].n ? `on ${T[p.m].n} benchmarks` : 'yes');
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
  function setPin(m) { st.pin = m; hotSet = null; drawMain(); writeUrl(); }
  let drag = null, wheelT = 0;
  // the date window has stopped moving: save it in the URL and bring an open table up to date
  function settled() {
    writeUrl();
    const box = $('trend-table');
    if (box && !box.hidden) TABLES.trend(box);
  }
  function wireMain() {
    const el = $('trend-chart');
    el.addEventListener('wheel', (e) => {
      if (!G || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), win = winNow(), tp = G.x.inv(e.clientX - r.left);
      const f = Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * 0.01)));
      st.win = clampWin([tp - (tp - win[0]) * f, tp + (win[1] - tp) * f]);
      schedule();
      clearTimeout(wheelT); wheelT = setTimeout(settled, 250);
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
      if (!click) { settled(); return; }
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
    for (let yv = 2023; Date.UTC(yv, 0, 1) < SNAP; yv++) { // each year's name sits in the middle of its stretch of track
      const f = (t) => (Math.min(t, FULL[1]) - FULL[0]) / (FULL[1] - FULL[0]) * 100;
      h('span', { class: 'tk' }, ticks).style.left = f(Date.UTC(yv, 0, 1)) + '%';
      h('span', { class: 'yr', text: String(yv) }, ticks).style.left = (f(Date.UTC(yv, 0, 1)) + f(Date.UTC(yv + 1, 0, 1))) / 2 + '%';
    }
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
    const end = () => { if (mode) { mode = null; settled(); } };
    rs.addEventListener('pointerup', end);
    rs.addEventListener('pointercancel', end);
    const key = (which) => (e) => {
      const stepM = e.shiftKey ? 6 : 1;
      const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      const w = winNow().slice(), d = new Date(w[which]);
      d.setUTCMonth(d.getUTCMonth() + dir * stepM);
      // stop at the ends of the track: a key press on one handle never moves the other
      w[which] = Math.max(FULL[0], Math.min(FULL[1], d.getTime()));
      if (w[1] - w[0] < 60 * DAY) return;
      st.win = clampWin(w); schedule(); settled();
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
    RS.hA.setAttribute('aria-valuetext', monthLabel(w[0])); RS.hB.setAttribute('aria-valuetext', monthLabel(Math.min(w[1], SNAP)));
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
      opts.forEach(([k, l]) => { const b = h('button', { type: 'button', text: l, 'aria-pressed': String(k === cur) }, c); b.addEventListener('click', () => { pick(k); render(); }); });
    };
    // only the settings that change the current view are listed
    const scatter = st.view === 'scatter', race = st.view === 'race';
    chips(group(race ? 'Group by' : 'Color by'), Object.entries(COLOR_BY).map(([k, v]) => [k, v.l]), st.colorBy, (k) => { st.colorBy = k; st.hidden = new Set(); });
    if (!race) {
      chips(group(scatter ? 'Pareto frontier' : 'Frontier lines'), [['step', 'Steps'], ['line', 'Dotted line'], ['off', 'Off']], st.pareto, (k) => { st.pareto = k; });
      if (scatter) chips(group('Labels'), [['frontier', 'Frontier + newest'], ['leaders', '+ Group leaders'], ['none', 'None']], st.labels, (k) => { st.labels = k; });
      else chips(group('Labels'), [['frontier', 'Biggest moves + newest'], ['none', 'None']], st.labels === 'none' ? 'none' : 'frontier', (k) => { st.labels = k; });
    }
    chips(group('Score axis'), [['focus', 'Focus on the frontier'], ['full', 'Full range']], st.axis, (k) => { st.axis = k; });
    if (scatter) {
      const g = group('Also show');
      const check = (label, on, set, disabled) => {
        const lab = h('label', { class: 'opt' + (disabled ? ' off' : '') }, g);
        const cb = h('input', { type: 'checkbox' }, lab);
        cb.checked = on && !disabled; cb.disabled = !!disabled;
        h('span', { text: label }, lab);
        cb.addEventListener('change', () => { set(cb.checked); render(); });
      };
      const noLines = st.pareto === 'off', hasCi = ['S4', 'S5', 'official'].includes(st.metric);
      check('Open-weights frontier', st.openPareto, (v) => { st.openPareto = v; }, noLines);
      check("Epoch's official frontier", st.epochFrontier, (v) => { st.epochFrontier = v; }, noLines || st.metric === 'official');
      check(hasCi ? '90% intervals (Epoch CI or bootstrap)' : '90% intervals (none for this score)', st.ci, (v) => { st.ci = v; }, !hasCi);
    }
    const rg = group('Reset');
    const rb = h('button', { class: 'btn', type: 'button', text: 'Reset chart' }, rg);
    rb.addEventListener('click', () => { Object.assign(st, defaults()); render(); });
  }
  function wireTools() {
    const btn = $('tl-set-btn'), pop = $('tl-set');
    btn.addEventListener('click', () => {
      const open = pop.hidden;
      if (open) buildSettings();
      pop.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); } });
    if (window.matchMedia('(hover: none)').matches) $('tl-hint').textContent = 'Tap a model to pin its details. Tap a group in the legend to hide it. Drag the slider, or drag the chart sideways, to change the dates.';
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
    const W = G.W, H = G.H;
    const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'display', 'font-variant-numeric', 'shape-rendering'];
    const freeze = (src) => { // a copy with every computed style written in, so it needs no stylesheet
      const copy = src.cloneNode(true), a = src.querySelectorAll('*'), b = copy.querySelectorAll('*');
      a.forEach((e, i) => { const cs = getComputedStyle(e); b[i].setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';')); });
      copy.querySelectorAll('.hit, .act').forEach((e) => e.remove()); // hover layer and buttons
      return copy;
    };
    const clone = freeze(G.svg);
    const root = getComputedStyle(document.documentElement);
    const bg = root.getPropertyValue('--surface-1').trim(), ink = root.getPropertyValue('--text-primary').trim(), ink2 = root.getPropertyValue('--text-secondary').trim();
    const leg = $('tl-legend'), head = 60 + leg.offsetHeight + 8, foot = 26;
    const out = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    out.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    out.setAttribute('width', W + 32); out.setAttribute('height', H + head + foot);
    const font = 'font-family:system-ui,-apple-system,Segoe UI,sans-serif';
    out.innerHTML = `<rect width="100%" height="100%" fill="${bg}"/>`;
    const add = (tag, attrs, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text) n.textContent = text; out.appendChild(n); return n; };
    add('text', { x: 16, y: 28, style: `${font};font-size:18px;font-weight:650;fill:${ink}` }, $('tl-title').textContent);
    add('text', { x: 16, y: 48, style: `${font};font-size:12.5px;fill:${ink2}` }, `${$('tl-count').textContent} · ${monthLabel(winNow()[0])} – ${monthLabel(Math.min(winNow()[1], SNAP))}`);
    // the legend, copied key by key from where it sits on screen
    const lr = leg.getBoundingClientRect();
    leg.querySelectorAll('.item').forEach((it) => {
      const op = getComputedStyle(it).opacity;
      [...it.children].forEach((c) => {
        const r = c.getBoundingClientRect(), cs = getComputedStyle(c), lx = 16 + r.left - lr.left, ly = 60 + r.top - lr.top;
        if (c.tagName.toLowerCase() === 'svg') {
          const kg = add('g', { transform: `translate(${lx} ${ly})`, opacity: op });
          [...freeze(c).childNodes].forEach((n) => kg.appendChild(n));
        } else add('text', { x: lx, y: ly + r.height / 2 + 4.5, opacity: op, style: `${font};font-size:${cs.fontSize};fill:${cs.color}` }, c.textContent);
      });
    });
    const g = add('g', { transform: `translate(16 ${head})` });
    [...clone.childNodes].forEach((n) => g.appendChild(n));
    add('text', { x: W + 16, y: H + head + 16, 'text-anchor': 'end', style: `${font};font-size:11px;fill:${ink2}` }, 'Current Capabilities Index (CCI) · snapshot ' + D.snapshot);
    const xml = new XMLSerializer().serializeToString(out);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), sc = Math.max(2, Math.min(4, Math.ceil(1400 / (W + 32)))); // phones get a sharper file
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
      { l: 'Model', key: true, f: (r) => r.m, m: (r) => r.m, sw: (r) => colorOfP(r) },
      { l: 'Organization', f: (r) => r.org },
      { l: 'Released', f: (r) => r.date },
      { l: 'Weights', f: (r) => (r.access || '').replace(' weights', '') },
      { l: metricOf(k).short, num: true, f: (r) => fmt(val(r, k)) },
      ...(k === 'official' ? [] : [ // on Epoch's own score these two would repeat the column before them
        { l: 'Epoch', num: true, f: (r) => (r.prov ? 'not yet' : fmt(r.official)) },
        { l: 'Δ vs Epoch', num: true, f: (r) => (r.prov ? 'provisional' : r.official != null ? sgn(val(r, k) - r.official) : '—') },
      ]),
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
    settled();
    if (!$('tl-set').hidden) buildSettings(); // which settings apply depends on the view and score
  }
  App.charts.push(render);
})();
