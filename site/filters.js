/* Global filter bar: scopes every model chart, the timeline and the tables. State lives in the URL query. */
(function () {
  'use strict';
  const App = window.ECIApp;
  const { h, $, segmented } = App;
  const F = App.filter;
  const SNAPSHOT = App.D.snapshot; // relative date presets count back from the data snapshot, not today
  const ECI_MIN = +$('f-eci').min, ECI_MAX = +$('f-eci').max; // the slider's left end means "any"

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
    F.limited = p.get('limited') === '1'; // in the URL only when the "Public only" switch is off
    F.q = (p.get('q') || '').toLowerCase();
    F.orgs = p.get('labs') ? new Set(p.get('labs').split('~').filter((o) => orgCount[o])) : null;
    if (F.orgs && !F.orgs.size && p.get('labs') !== 'none') F.orgs = null;
    F.access = ['closed', 'open'].includes(p.get('weights')) ? p.get('weights') : 'all';
    F.from = /^\d{4}-\d{2}-\d{2}$/.test(p.get('from') || '') ? p.get('from') : null;
    F.to = /^\d{4}-\d{2}-\d{2}$/.test(p.get('to') || '') ? p.get('to') : null;
    const mn = Math.round(parseFloat(p.get('min')));
    F.minEci = mn > ECI_MIN ? Math.min(mn, ECI_MAX) : null; // same whole numbers and limits as the slider
    F.bench = ['epoch', 'swap', 'new'].includes(p.get('bench')) ? p.get('bench') : 'all';
  }
  function writeUrl() {
    // keep parameters owned by other parts of the page (the timeline's start with "t")
    const p = new URLSearchParams(location.search);
    ['limited', 'q', 'labs', 'weights', 'from', 'to', 'min', 'bench'].forEach((k) => p.delete(k));
    if (F.limited) p.set('limited', '1');
    if (F.q) p.set('q', F.q);
    if (F.orgs) p.set('labs', F.orgs.size ? [...F.orgs].join('~') : 'none');
    if (F.access !== 'all') p.set('weights', F.access);
    if (F.from) p.set('from', F.from);
    if (F.to) p.set('to', F.to);
    if (F.minEci != null) p.set('min', String(F.minEci));
    if (F.bench !== 'all') p.set('bench', F.bench);
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
  // Section links add history entries, and each entry keeps the query it had. Going back can therefore bring an older
  // query into the address bar: read it again so the page never disagrees with its own URL.
  const stateKey = () => JSON.stringify([F.limited, F.q, F.orgs && [...F.orgs].sort(), F.access, F.from, F.to, F.minEci, F.bench]);
  window.addEventListener('popstate', () => {
    const was = stateKey();
    readUrl();
    if (stateKey() === was) return;
    closePop();
    syncUi();
    App.renderAll();
  });
  const activeCount = () => [F.limited, F.q, F.orgs, F.access !== 'all', F.from || F.to, F.minEci != null, F.bench !== 'all'].filter(Boolean).length;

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
    const { btn, pop } = openPop;
    openPop = null;
    // hiding the popover would drop keyboard focus back to the top of the page: hand it to the button instead
    if (pop.contains(document.activeElement)) btn.focus();
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('pointerdown', (e) => {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
  });
  // tabbing out of an open popover closes it, so it never covers the control that has focus
  document.addEventListener('focusin', (e) => {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
  });
  const setPanel = (on) => { $('filterbar').classList.toggle('open', on); $('f-toggle').setAttribute('aria-expanded', String(on)); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePop();
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    // not while typing, and not while the profile drawer covers the page
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || !$('drawer').hidden) return;
    e.preventDefault();
    if (!$('f-q').offsetParent) setPanel(true); // the search field sits in the folded panel on small screens
    $('f-q').focus();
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
    presets.forEach(([l, set], i) => {
      const b = h('button', { class: 'fb-link', type: 'button', text: l }, acts);
      // the click rebuilds this list, so give focus back to the same shortcut
      b.addEventListener('click', () => { F.orgs = set && new Set(set); apply(); buildLabs(); pop.querySelectorAll('.fb-link')[i].focus(); });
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
    const btns = DATE_PRESETS.map((p) => {
      const b = h('button', { class: 'preset', type: 'button' }, pop);
      h('span', { class: 'chk', 'aria-hidden': 'true' }, b);
      h('span', { text: p.l }, b);
      b.addEventListener('click', () => { F.from = p.from; F.to = p.to; apply(); closePop(); });
      return b;
    });
    const mark = () => DATE_PRESETS.forEach((p, i) => {
      const on = isPreset(p);
      btns[i].setAttribute('aria-pressed', String(on));
      btns[i].firstChild.textContent = on ? '✓' : '';
    });
    mark();
    const c = h('div', { class: 'custom' }, pop);
    const dateField = (label, key) => {
      const lab = h('label', null, c);
      h('span', { text: label }, lab);
      const inp = h('input', { type: 'date', value: F[key] || '', min: '2023-01-01' }, lab);
      // a year typed digit by digit passes through values like 0002-01-01: wait for a real one
      inp.addEventListener('change', () => {
        if (inp.value && inp.value < '2000-01-01') return;
        F[key] = inp.value || null; apply(); mark();
      });
    };
    dateField('From', 'from');
    dateField('To', 'to');
  }
  const isPreset = (p) => F.from === p.from && F.to === p.to;

  // ------------------------------------------------------------ what the filters leave out, in words
  const listNames = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  // models that pass every filter except the one switched off by `patch`
  function passing(patch) {
    const keep = {};
    Object.keys(patch).forEach((k) => { keep[k] = F[k]; });
    Object.assign(F, patch);
    const out = App.D.leaderboard.filter((r) => App.passes(r.m));
    Object.assign(F, keep);
    return out;
  }
  function noteText() {
    const out = [];
    // a search that finds a hidden model says so, instead of just coming up short
    if (F.q && !F.limited) {
      const hid = passing({ limited: true }).filter((r) => App.LIMITED.has(r.m)).map((r) => r.m);
      if (hid.length) out.push(`${listNames(hid)} ${hid.length > 1 ? 'match' : 'matches'} but ${hid.length > 1 ? 'are' : 'is'} hidden, because access is by invitation only. Turn off "Public only" to include ${hid.length > 1 ? 'them' : 'it'}.`);
    }
    if (F.access !== 'all') {
      // Epoch lists the access of some older models as unknown, so they match neither Closed nor Open weights
      const gone = passing({ access: 'all' }).filter((r) => !App.weightsOf(r));
      if (gone.length) {
        const more = gone.length - 1, one = !more;
        out.push(`${gone[0].m}${more ? ` and ${more} other model${more > 1 ? 's' : ''}` : ''} ${one ? 'is' : 'are'} hidden: Epoch does not say whether ${one ? 'its' : 'their'} weights are closed or open.`);
      }
    }
    if (F.minEci != null) {
      const un = passing({ minEci: null }).filter((r) => r.official == null).map((r) => r.m);
      if (un.length) out.push(`${listNames(un)} ${un.length > 1 ? 'have' : 'has'} no Epoch score yet, so Min ECI uses ${un.length > 1 ? 'their' : 'its'} CCI (S4).`);
    }
    return out.join(' ');
  }

  // ------------------------------------------------------------ static controls
  const label = (btn, text) => { btn.replaceChildren(); h('span', { class: 'txt', text }, btn); };
  // "Jan 1 – Nov 30, 2026": two full ISO dates are too long for the button
  function rangeText(from, to) {
    const day = (iso, year) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: year ? 'numeric' : undefined, timeZone: 'UTC' });
    if (from && to) return `${day(from, from.slice(0, 4) !== to.slice(0, 4))} – ${day(to, true)}`;
    return from ? `From ${day(from, true)}` : `Until ${day(to, true)}`;
  }
  function showMin() {
    const r = $('f-eci'), t = +r.value <= ECI_MIN ? 'any' : r.value;
    $('f-eci-v').textContent = t;
    r.setAttribute('aria-valuetext', t);
  }
  // the bar's height changes with the note and the fold-out panel, and it only sticks on wide screens:
  // measure it, so section links always land just below it
  function syncSticky() {
    const bar = $('filterbar'), top = document.querySelector('.topbar');
    const px = top.offsetHeight + (getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0);
    document.documentElement.style.setProperty('--sticky-h', px + 'px');
  }
  function syncUi() {
    // compare the trimmed text, or a pause after a space ("claude ") would delete that space while typing
    if ($('f-q').value.trim().toLowerCase() !== F.q) $('f-q').value = F.q;
    const lb = $('f-labs-btn');
    // short labels keep the filter bar on one row; the full text is in the title when a label is cut
    label(lb, !F.orgs ? 'All labs' : F.orgs.size === 0 ? 'No labs' : F.orgs.size === 1 ? [...F.orgs][0] : `${F.orgs.size} labs`);
    lb.title = F.orgs && F.orgs.size ? [...F.orgs].join(', ') : lb.textContent;
    lb.classList.toggle('active', !!F.orgs);
    const dp = DATE_PRESETS.find(isPreset);
    const db = $('f-date-btn');
    label(db, dp ? (dp.k === 'any' ? 'Any ' : dp.l) : rangeText(F.from, F.to));
    if (dp && dp.k === 'any') { // ".word" text is dropped where the bar is tight
      h('span', { class: 'word', text: 'release ' }, db.firstChild);
      db.firstChild.appendChild(document.createTextNode('date'));
    }
    db.title = db.textContent;
    db.classList.toggle('active', !!(F.from || F.to));
    segmented($('f-access'), [{ k: 'all', l: 'All' }, { k: 'closed', l: 'Closed' }, { k: 'open', l: 'Open weights' }], F.access, (k) => { F.access = k; apply(); });
    $('f-public').checked = !F.limited;
    $('f-public').parentElement.classList.toggle('active', F.limited);
    $('f-bench').value = F.bench;
    $('f-bench').classList.toggle('active', F.bench !== 'all');
    $('f-eci').value = F.minEci == null ? ECI_MIN : F.minEci;
    showMin();
    const n = App.D.leaderboard.filter((x) => App.passes(x.m)).length;
    const cnt = $('f-count');
    cnt.replaceChildren();
    h('strong', { text: String(n) }, cnt);
    cnt.appendChild(document.createTextNode(` / ${App.D.leaderboard.filter((x) => App.inScope(x.m)).length}`));
    h('span', { class: 'word', text: ' models' }, cnt);
    const note = $('f-note'), msg = noteText();
    if (note.textContent !== msg) note.textContent = msg;
    note.hidden = !msg;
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
    r.addEventListener('input', showMin);
    r.addEventListener('change', () => { F.minEci = +r.value <= ECI_MIN ? null : +r.value; apply(); });
    $('f-public').addEventListener('change', (e) => { F.limited = !e.target.checked; apply(); });
    $('f-bench').addEventListener('change', (e) => { F.bench = e.target.value; apply(); });
    $('f-reset').addEventListener('click', () => {
      clearTimeout(qt); // a search still waiting to run would bring its text back
      $('f-q').value = '';
      Object.assign(F, { limited: false, q: '', orgs: null, access: 'all', from: null, to: null, minEci: null, bench: 'all' });
      apply();
      // Reset hides itself, so move focus to a control that is still there
      ($('f-toggle').offsetParent ? $('f-toggle') : $('f-q')).focus();
    });
    $('f-toggle').addEventListener('click', () => { closePop(); setPanel(!$('filterbar').classList.contains('open')); });
    syncUi();
    syncSticky();
    new ResizeObserver(syncSticky).observe($('filterbar'));
    window.addEventListener('resize', syncSticky);
  };
  App.setFilter = (patch) => { Object.assign(F, patch); apply(); };
})();
