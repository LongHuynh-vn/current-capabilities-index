/* Global filter bar: scopes every model chart, the timeline and the tables. State lives in the URL query. */
(function () {
  'use strict';
  const App = window.ECIApp;
  const { h, $, segmented } = App;
  const F = App.filter;
  const SNAPSHOT = App.D.snapshot; // relative date presets count back from the data snapshot, not today

  const ALL = Object.keys(App.META);
  const orgCount = {};
  const orgCountry = {};
  ALL.forEach((m) => {
    const o = App.META[m].org || 'Unknown';
    orgCount[o] = (orgCount[o] || 0) + 1;
    (orgCountry[o] = orgCountry[o] || new Set()).add(App.META[m].country);
  });
  const ORG_LIST = Object.keys(orgCount).sort((a, b) => orgCount[b] - orgCount[a] || a.localeCompare(b));
  const BIG3 = ['OpenAI', 'Anthropic', 'Google DeepMind'];
  const CHINA = ORG_LIST.filter((o) => orgCountry[o].has('China'));

  function shiftDate(iso, months) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + months);
    return d.toISOString().slice(0, 10);
  }
  const DATE_PRESETS = [
    { k: 'any', l: 'Any time', from: null, to: null },
    { k: '6m', l: 'Last 6 months', from: shiftDate(SNAPSHOT, -6), to: null },
    { k: '12m', l: 'Last 12 months', from: shiftDate(SNAPSHOT, -12), to: null },
    { k: '2026', l: 'Released in 2026', from: '2026-01-01', to: '2026-12-31' },
    { k: '2025', l: 'Released in 2025', from: '2025-01-01', to: '2025-12-31' },
    { k: 'pre25', l: 'Before 2025', from: null, to: '2024-12-31' },
  ];

  // ------------------------------------------------------------ URL state
  function readUrl() {
    const p = new URLSearchParams(location.search);
    F.q = (p.get('q') || '').toLowerCase();
    F.orgs = p.get('labs') ? new Set(p.get('labs').split('~').filter((o) => orgCount[o])) : null;
    if (F.orgs && !F.orgs.size) F.orgs = null;
    F.access = ['closed', 'open'].includes(p.get('weights')) ? p.get('weights') : 'all';
    F.from = /^\d{4}-\d{2}-\d{2}$/.test(p.get('from') || '') ? p.get('from') : null;
    F.to = /^\d{4}-\d{2}-\d{2}$/.test(p.get('to') || '') ? p.get('to') : null;
    const mn = parseFloat(p.get('min'));
    F.minEci = isFinite(mn) && mn > 40 ? mn : null;
    F.bench = ['epoch', 'swap', 'new'].includes(p.get('bench')) ? p.get('bench') : 'all';
  }
  function writeUrl() {
    // keep parameters owned by other parts of the page (the timeline's tv/tm/tc/tw)
    const p = new URLSearchParams(location.search);
    ['q', 'labs', 'weights', 'from', 'to', 'min', 'bench'].forEach((k) => p.delete(k));
    if (F.q) p.set('q', F.q);
    if (F.orgs) p.set('labs', [...F.orgs].join('~'));
    if (F.access !== 'all') p.set('weights', F.access);
    if (F.from) p.set('from', F.from);
    if (F.to) p.set('to', F.to);
    if (F.minEci != null) p.set('min', String(F.minEci));
    if (F.bench !== 'all') p.set('bench', F.bench);
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
  const activeCount = () => [F.q, F.orgs, F.access !== 'all', F.from || F.to, F.minEci != null, F.bench !== 'all'].filter(Boolean).length;

  // ------------------------------------------------------------ apply
  let raf = 0;
  function apply() {
    writeUrl();
    syncUi();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => App.renderAll());
  }

  // ------------------------------------------------------------ popovers
  let openPop = null;
  function togglePop(btn, pop, build) {
    if (openPop && openPop.pop === pop) { closePop(); return; }
    closePop();
    build();
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    openPop = { btn, pop };
  }
  function closePop() {
    if (!openPop) return;
    openPop.pop.hidden = true;
    openPop.btn.setAttribute('aria-expanded', 'false');
    openPop = null;
  }
  document.addEventListener('pointerdown', (e) => {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePop();
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('f-q').focus(); }
  });

  function buildLabs() {
    const pop = $('f-labs-pop');
    pop.replaceChildren();
    const head = h('div', { class: 'pop-head' }, pop);
    h('span', { text: `${ORG_LIST.length} labs` }, head);
    const acts = h('div', null, head);
    const presets = [
      ['All', null],
      ['Big three', new Set(BIG3)],
      ['Chinese labs', new Set(CHINA)],
      ['None', new Set()],
    ];
    presets.forEach(([l, set]) => {
      const b = h('button', { class: 'fb-link', type: 'button', text: l }, acts);
      b.addEventListener('click', () => { F.orgs = set && set.size ? set : set ? new Set() : null; apply(); buildLabs(); });
    });
    ORG_LIST.forEach((o) => {
      const lab = h('label', { class: 'opt' }, pop);
      const cb = h('input', { type: 'checkbox' }, lab);
      cb.checked = !F.orgs || F.orgs.has(o);
      const sw = h('span', { class: 'swatch' }, lab);
      sw.style.background = App.orgColor(o);
      h('span', { text: o }, lab);
      h('span', { class: 'n', text: String(orgCount[o]) }, lab);
      cb.addEventListener('change', () => {
        const cur = F.orgs ? new Set(F.orgs) : new Set(ORG_LIST);
        if (cb.checked) cur.add(o); else cur.delete(o);
        F.orgs = cur.size === ORG_LIST.length ? null : cur;
        apply();
      });
    });
  }

  function buildDates() {
    const pop = $('f-date-pop');
    pop.replaceChildren();
    DATE_PRESETS.forEach((p) => {
      const on = (F.from || null) === p.from && (F.to || null) === p.to;
      const b = h('button', { class: 'preset', type: 'button' }, pop);
      h('span', { class: 'chk', text: on ? '✓' : '' }, b);
      h('span', { text: p.l }, b);
      b.addEventListener('click', () => { F.from = p.from; F.to = p.to; apply(); closePop(); });
    });
    const c = h('div', { class: 'custom' }, pop);
    h('span', { text: 'From' }, c);
    const fi = h('input', { type: 'date', value: F.from || '', min: '2023-01-01', max: SNAPSHOT }, c);
    h('span', { text: 'To' }, c);
    const ti = h('input', { type: 'date', value: F.to || '', min: '2023-01-01', max: SNAPSHOT }, c);
    fi.addEventListener('change', () => { F.from = fi.value || null; apply(); });
    ti.addEventListener('change', () => { F.to = ti.value || null; apply(); });
  }

  // ------------------------------------------------------------ static controls
  function syncUi() {
    if ($('f-q').value.toLowerCase() !== F.q) $('f-q').value = F.q;
    const lb = $('f-labs-btn');
    // keep the label short so the filter bar stays on one row
    lb.textContent = !F.orgs ? 'All labs' : F.orgs.size === 0 ? 'No labs' : F.orgs.size === 1 ? [...F.orgs][0] : `${F.orgs.size} labs`;
    lb.title = F.orgs ? [...F.orgs].join(', ') : 'All labs';
    lb.classList.toggle('active', !!F.orgs);
    const dp = DATE_PRESETS.find((p) => (F.from || null) === p.from && (F.to || null) === p.to);
    const db = $('f-date-btn');
    db.textContent = dp ? (dp.k === 'any' ? 'Any release date' : dp.l) : `${F.from || '…'} → ${F.to || '…'}`;
    db.classList.toggle('active', !!(F.from || F.to));
    segmented($('f-access'), [{ k: 'all', l: 'All' }, { k: 'closed', l: 'Closed' }, { k: 'open', l: 'Open weights' }], F.access, (k) => { F.access = k; apply(); });
    $('f-bench').value = F.bench;
    $('f-bench').classList.toggle('active', F.bench !== 'all');
    const r = $('f-eci');
    r.value = F.minEci == null ? 40 : F.minEci;
    $('f-eci-v').textContent = F.minEci == null ? 'any' : String(F.minEci);
    const n = App.D.leaderboard.filter((x) => App.passes(x.m)).length;
    const cnt = $('f-count');
    cnt.replaceChildren();
    h('strong', { text: String(n) }, cnt);
    cnt.appendChild(document.createTextNode(` / ${App.D.leaderboard.length} models`));
    const k = activeCount();
    $('f-reset').disabled = !k;
    $('f-reset').hidden = !k; // only offer Reset when there is something to reset
    const tg = $('f-toggle');
    tg.textContent = k ? `Filters (${k})` : 'Filters';
    tg.classList.toggle('active', !!k);
  }

  App.initFilters = function () {
    readUrl();
    let qt;
    $('f-q').addEventListener('input', (e) => {
      clearTimeout(qt);
      qt = setTimeout(() => { F.q = e.target.value.trim().toLowerCase(); apply(); }, 140);
    });
    $('f-labs-btn').addEventListener('click', () => togglePop($('f-labs-btn'), $('f-labs-pop'), buildLabs));
    $('f-date-btn').addEventListener('click', () => togglePop($('f-date-btn'), $('f-date-pop'), buildDates));
    const r = $('f-eci');
    r.addEventListener('input', () => { $('f-eci-v').textContent = r.value <= 40 ? 'any' : r.value; });
    r.addEventListener('change', () => { F.minEci = +r.value <= 40 ? null : +r.value; apply(); });
    $('f-bench').addEventListener('change', (e) => { F.bench = e.target.value; apply(); });
    $('f-reset').addEventListener('click', () => {
      Object.assign(F, { q: '', orgs: null, access: 'all', from: null, to: null, minEci: null, bench: 'all' });
      apply();
    });
    $('f-toggle').addEventListener('click', () => {
      const bar = $('filterbar');
      bar.classList.toggle('open');
      $('f-toggle').setAttribute('aria-expanded', String(bar.classList.contains('open')));
    });
    syncUi();
  };
  App.setFilter = (patch) => { Object.assign(F, patch); apply(); };
})();
