// Classements : général (somme pondérée des meilleurs scores) et par jeu, par prénom.
// Chargé par les deux jeux. Affiche dans <section id="total">.
(() => {
  // Coefficient appliqué au score Rase-Nuages avant addition (1 = somme brute).
  const RN_FACTOR = 1.5;
  const F = String(RN_FACTOR).replace('.', ','); // affichage français : 1,5
  const pts = n => Math.round(n * RN_FACTOR);

  const C = window.TURB_CONFIG || {}, URL_ = (C.SUPABASE_URL || '').replace(/\/$/, ''), KEY = C.SUPABASE_KEY || '';
  const H_ = { apikey: KEY }; if (KEY.startsWith('eyJ')) H_.Authorization = 'Bearer ' + KEY;
  const el = document.getElementById('total');
  if (!el) return;
  // Même règle pour les deux jeux : sans accents, minuscules, espaces réduits.
  const key = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
  const nameEl = document.getElementById('name');

  const css = document.createElement('style');
  css.textContent = `
  .tot{margin-top:18px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px}
  .tot h3{margin:0 0 2px;font-size:18px}
  .tot .hint{color:var(--mute);font-size:13px;margin:0 0 8px}
  .tot ol{list-style:none;margin:0;padding:0}
  .tot li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:8px;padding:8px 6px;border-bottom:1px solid var(--line);align-items:center}
  .tot li:last-child{border-bottom:0}
  .tot li.me{background:rgba(255,159,67,.14);border-radius:8px}
  .tot li.low{background:rgba(217,79,79,.16);border-radius:8px}
  .tot .rk{color:var(--mute);font-weight:700}
  .tot .nm{overflow:hidden;text-overflow:ellipsis;font-weight:600}
  .tot .det{display:block;color:var(--mute);font-size:12px;font-weight:500;white-space:normal}
  .tot .det b{color:#ff9f43;font-weight:700}
  .tot .sc{font-weight:800;color:var(--acc2);font-size:18px}
  .tot .st{color:var(--mute);font-size:13px;margin:8px 0 0}
  .tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:rgba(0,0,0,.25);border-radius:12px;padding:4px;margin:8px 0 6px}
  .tabs button{font:inherit;font-size:13.5px;font-weight:700;min-height:40px;padding:6px 4px;border-radius:9px;background:transparent;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tabs button[aria-selected=true]{background:var(--acc);color:#2a1500}
  .tabs button:focus-visible{outline:2px solid var(--acc2);outline-offset:2px}
  .lb{display:none}
  .tot .rk{position:relative}
  .tot .rk i{display:block;font-style:normal;font-size:10px;font-weight:800;line-height:1.1}
  .upc{color:#3ddc84}.dnc{color:#ff6b6b}.nw{color:#ffd166}.eq{color:var(--mute)}
  .tot li.glow{animation:glow 2.2s ease-out}
  @keyframes glow{0%{background:rgba(61,220,132,.45)}100%{background:transparent}}
  .goal{background:linear-gradient(135deg,rgba(255,159,67,.18),rgba(76,201,240,.12));border:1px solid rgba(255,159,67,.4);border-radius:12px;padding:10px 12px;margin:8px 0 4px;font-size:14px}
  .goal .g1{font-size:16px;font-weight:700}.goal .g1 b{color:#ff9f43;font-size:20px}
  .goal .g2{margin-top:4px}.goal .g3{margin-top:4px;color:#ffb3b3;font-weight:600}
  .moves{background:rgba(0,0,0,.22);border-radius:12px;padding:8px 12px;margin:0 0 8px;font-size:13px}
  .moves .mt{font-weight:700;margin-bottom:4px}.moves .mv{padding:2px 0;color:var(--mute)}.moves .mv b{color:var(--ink)}
  .toast{position:fixed;left:50%;bottom:20px;transform:translate(-50%,140%);max-width:min(92vw,420px);background:#2a1500;color:#ffe2c4;border:2px solid #ff9f43;border-radius:14px;padding:12px 16px;font-weight:700;font-size:14px;box-shadow:0 12px 30px rgba(0,0,0,.5);transition:transform .35s;z-index:50}
  .toast.on{transform:translate(-50%,0)}
  #rankMsg{color:#ffd166;font-weight:700;font-size:15px;margin:0;max-width:320px}
  button.pulse{animation:pulse 1.2s ease-in-out infinite}
  @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,159,67,.7)}50%{box-shadow:0 0 0 10px rgba(255,159,67,0)}}
  .namehint{color:var(--mute);font-size:12px;margin:-4px 2px 10px}
  .games{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}
  .games a{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;border-radius:14px;text-decoration:none;color:var(--ink);background:var(--card);border:2px solid var(--line)}
  .games a .ic{font-size:26px;line-height:1}
  .games a b{display:block;font-size:15px}
  .games a small{display:block;color:var(--mute);font-size:12px;line-height:1.25}
  .games a.here{border-color:rgba(255,159,67,.55);background:rgba(255,159,67,.10)}
  .games a.here small{color:#ffb15c;font-weight:700}
  .games a.go{background:linear-gradient(135deg,#1f3a7a,#13224a);border-color:#4cc9f0;box-shadow:0 0 0 3px rgba(76,201,240,.15)}
  .games a.go small{color:#4cc9f0;font-weight:700}
  .games a.go:active{transform:scale(.98)}
  .games-t{color:var(--mute);font-size:13px;margin:-2px 2px 8px;font-weight:600}
  .annexe{margin-top:22px;border-top:1px solid var(--line);padding-top:14px;color:var(--mute);font-size:14px}
  .annexe h3{color:var(--ink);font-size:16px;margin:0 0 8px}
  .annexe ul{margin:0;padding-left:18px}
  .annexe li{margin:0 0 6px}
  .annexe b{color:var(--ink)}`;
  document.head.append(css);
  if (nameEl && !document.querySelector('.namehint')) {
    const p = document.createElement('p'); p.className = 'namehint';
    p.textContent = 'Gardez le même prénom dans les deux jeux : vos meilleurs scores s\'additionnent au classement général.';
    nameEl.closest('.who').after(p);
  }


  // ----- bandeau des deux jeux (haut de page) + annexe (bas de page) -----
  const onRN = /\/rase-nuages\//.test(location.pathname);
  const base = onRN ? '../' : '';
  const sub = document.querySelector('.sub');
  if (sub && !document.querySelector('.games')) {
    const t = document.createElement('p'); t.className = 'games-t'; t.textContent = '2 jeux · 1 classement général';
    const g = document.createElement('nav'); g.className = 'games'; g.setAttribute('aria-label', 'Les deux jeux');
    const card = (href, ic, name, here, txt) => {
      const a = document.createElement('a'); a.href = href; a.className = here ? 'here' : 'go';
      if (here) a.setAttribute('aria-current', 'page');
      const i = document.createElement('span'); i.className = 'ic'; i.textContent = ic;
      const d = document.createElement('span'); const b = document.createElement('b'); b.textContent = name;
      const m = document.createElement('small'); m.textContent = here ? 'Vous êtes ici' : txt;
      d.append(b, m); a.append(i, d); return a;
    };
    g.append(card(base, '✈️', 'Turbulences', !onRN, 'Jouer →'), card(base + 'rase-nuages/', '☁️', 'Rase-Nuages', onRN, 'Jouer →'));
    sub.after(t, g);
  }
  document.querySelectorAll('a.other').forEach(a => a.remove());
  const wrap = document.querySelector('.wrap');
  if (wrap && !document.querySelector('.annexe')) {
    const ax = document.createElement('section'); ax.className = 'annexe';
    ax.innerHTML = '<h3>Comment ça marche</h3><ul>'
      + '<li><b>Deux jeux</b> : Turbulences (esquiver les obstacles en glissant le doigt) et Rase-Nuages (toucher l\'écran pour voler entre les obstacles). Les deux cartes en haut de page permettent de passer de l\'un à l\'autre.</li>'
      + '<li><b>Rejouez autant que vous voulez</b> : seul votre meilleur score de chaque jeu est gardé. Il est enregistré automatiquement à la fin de chaque partie, sans compte ni inscription.</li>'
      + '<li><b>Classement général</b> : votre meilleur score Turbulences + ' + F + ' fois votre meilleur score Rase-Nuages. Les onglets du classement montrent aussi le classement de chaque jeu.</li>'
      + '<li><b>Même prénom dans les deux jeux</b>, sinon vos scores ne s\'additionnent pas. Il est rempli automatiquement d\'un jeu à l\'autre sur le même téléphone ; accents et majuscules sont ignorés. « 1 jeu sur 2 » signale qu\'il manque un des deux scores.</li>'
      + '<li><b>L\'enjeu</b> : le dernier du classement général le soir de l\'arrivée au Airbnb paie sa tournée 🍻. Ne pas jouer à un jeu, c\'est compter 0 pour ce jeu.</li>'
      + '<li><b>À savoir</b> : les deux jeux ne comptent pas à la même échelle. Une partie de Turbulences rapporte souvent des centaines de points, Rase-Nuages quelques dizaines : c\'est pourquoi chaque point de Rase-Nuages compte ' + F + ' fois dans le classement général.</li>'
      + '</ul>';
    wrap.append(ax);
  }

  el.className = 'tot';
  el.innerHTML = '<h3>Classements</h3><div class="goal" hidden></div><div class="tabs" role="tablist"></div><p class="hint"></p><div class="moves" hidden></div><ol></ol><p class="st">Chargement…</p>';
  const ol = el.querySelector('ol'), st = el.querySelector('.st'), hint = el.querySelector('.hint'), tabs = el.querySelector('.tabs');
  const goal = el.querySelector('.goal'), moves = el.querySelector('.moves');
  const VIEWS = [
    { id: 'total', label: 'Général', hint: 'Meilleur score Turbulences + ' + F + ' × meilleur score Rase-Nuages, par prénom.' },
    { id: 't', label: 'Turbulences', hint: 'Meilleur score de chacun à Turbulences.' },
    { id: 'rn', label: 'Rase-Nuages', hint: 'Meilleur score de chacun à Rase-Nuages (compte ' + F + ' fois dans le général).' }
  ];
  let view = 'total', all = [], fresh = false, ranked = [], prevTotals = null, prevRanks = null;
  VIEWS.forEach(v => {
    const bt = document.createElement('button'); bt.type = 'button'; bt.role = 'tab'; bt.textContent = v.label; bt.dataset.v = v.id;
    bt.onclick = () => { view = v.id; render() };
    tabs.append(bt);
  });
  const motionOK = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const me = () => key(nameEl && nameEl.value);
  const nf = n => n.toLocaleString('fr-FR');
  const ago = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' j' };

  // ----- mémoire de la dernière visite (sur ce téléphone) -----
  const SEEN = 'turb-seen';
  let seen = null; try { seen = JSON.parse(localStorage.getItem(SEEN) || 'null') } catch (e) {}
  function saveSeen() {
    if (!ranked.length) return;
    const r = {}; ranked.forEach((x, i) => r[x.k] = [i + 1, x.total]);
    try { localStorage.setItem(SEEN, JSON.stringify({ at: Date.now(), r })) } catch (e) {}
  }
  addEventListener('pagehide', saveSeen);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveSeen() });

  // ----- petites alertes -----
  const toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.append(toastEl);
  let toastT = 0;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 5000) }

  // ce qu'il faut pour gagner `gap` points au général
  const how = gap => '+' + nf(gap) + ' à Turbulences ou +' + nf(Math.ceil(gap / RN_FACTOR)) + ' obstacles à Rase-Nuages';
  function stat(k) { const i = ranked.findIndex(r => r.k === k); return i < 0 ? null : { i, rank: i + 1, r: ranked[i], up: ranked[i - 1], down: ranked[i + 1] } }

  function renderGoal() {
    const k = me(), s = k && stat(k);
    if (!k || !fresh) { goal.hidden = true; return }
    goal.hidden = false; goal.textContent = '';
    const h = document.createElement('div'); h.className = 'g1';
    if (!s) { h.textContent = '🎯 Joue une partie pour entrer au classement !'; goal.append(h); return }
    const n = ranked.length, last = s.rank === n && n > 2;
    h.append('Tu es ', Object.assign(document.createElement('b'), { textContent: s.rank + (s.rank === 1 ? 'er' : 'e') }), ' sur ' + n + ' · ' + nf(s.r.total) + ' pts');
    goal.append(h);
    const line = (cls, txt) => { const p = document.createElement('div'); p.className = cls; p.textContent = txt; goal.append(p) };
    if (s.up) { const gap = s.up.total - s.r.total + 1; line('g2', '🎯 ' + how(gap) + ' pour doubler ' + s.up.name + ' (' + (s.rank - 1) + 'e).') }
    else line('g2', '👑 Tu es en tête ! ' + (s.down ? s.down.name + ' est à ' + nf(s.r.total - s.down.total) + ' pts derrière.' : ''));
    if (last) line('g3', '🍻 Zone tournée : c\'est toi qui paies… pour l\'instant. Rejoue !');
    else if (s.down && s.r.total - s.down.total <= 60) line('g3', '⚠️ ' + s.down.name + ' te talonne : ' + nf(s.r.total - s.down.total) + ' pts d\'écart.');
    else if (n > 2 && s.rank >= n - 2) line('g3', '🍻 Attention, tu es à ' + (n - s.rank) + ' place' + (n - s.rank > 1 ? 's' : '') + ' de la zone tournée.');
  }

  function renderMoves() {
    if (view !== 'total' || !seen || !fresh) { moves.hidden = true; return }
    const k = me(), list = [];
    ranked.forEach((r, i) => {
      const b = seen.r[r.k]; if (!b) { list.push({ r, d: 0, g: r.total, nw: true }); return }
      const d = b[0] - (i + 1), g = r.total - b[1];
      if (d || g > 0) list.push({ r, d, g });
    });
    if (!list.length) { moves.hidden = true; return }
    list.sort((a, b) => (b.r.k === k) - (a.r.k === k) || Math.abs(b.d) - Math.abs(a.d) || b.g - a.g);
    moves.hidden = false; moves.textContent = '';
    const t = document.createElement('div'); t.className = 'mt'; t.textContent = '📈 Depuis ta dernière visite (il y a ' + ago(Date.now() - seen.at) + ')'; moves.append(t);
    list.slice(0, 5).forEach(x => {
      const p = document.createElement('div'); p.className = 'mv';
      const nm = document.createElement('b'); nm.textContent = x.r.k === k ? 'Toi' : x.r.name; p.append(nm, ' ');
      const tag = document.createElement('span');
      if (x.nw) { tag.className = 'nw'; tag.textContent = 'arrive au classement' }
      else if (x.d) { tag.className = x.d > 0 ? 'upc' : 'dnc'; tag.textContent = (x.d > 0 ? '▲' : '▼') + Math.abs(x.d) + (Math.abs(x.d) > 1 ? ' places' : ' place') }
      else { tag.className = 'eq'; tag.textContent = 'garde sa place' }
      p.append(tag); if (x.g > 0) p.append(' (+' + nf(x.g) + ' pts)');
      moves.append(p);
    });
  }

  function render() {
    const k = me();
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === view));
    hint.textContent = VIEWS.find(v => v.id === view).hint;
    const rows = view === 'total' ? ranked : all.filter(r => r[view] != null).sort((a, b) => b[view] - a[view] || a.name.localeCompare(b.name));
    // FLIP : on retient la position de chaque ligne avant de reconstruire
    const old = new Map(); ol.querySelectorAll('li').forEach(li => old.set(li.dataset.k, li.getBoundingClientRect().top));
    ol.textContent = '';
    rows.forEach((r, i) => {
      const last = view === 'total' && i === rows.length - 1 && rows.length > 2;
      const li = document.createElement('li'); li.dataset.k = r.k;
      if (k && r.k === k) li.className = 'me'; else if (last) li.className = 'low';
      const a = document.createElement('span'); a.className = 'rk'; a.textContent = i + 1;
      if (view === 'total' && seen) {
        const b = seen.r[r.k], ar = document.createElement('i');
        if (!b) { ar.className = 'nw'; ar.textContent = 'NEW' }
        else if (b[0] !== i + 1) { const d = b[0] - (i + 1); ar.className = d > 0 ? 'upc' : 'dnc'; ar.textContent = (d > 0 ? '▲' : '▼') + Math.abs(d) }
        if (ar.textContent) a.append(ar);
      }
      const b = document.createElement('span'); b.className = 'nm'; b.textContent = r.name;
      const d = document.createElement('span'); d.className = 'det';
      if (view === 'total') {
        d.append('✈️ ' + (r.t ?? '–') + ' · ☁️ ' + (r.rn == null ? '–' : r.rn + ' × ' + F));
        if (r.t == null || r.rn == null) { const w = document.createElement('b'); w.textContent = ' · 1 jeu sur 2'; d.append(w) }
        if (last) d.append(' · 🍻 paie sa tournée');
      } else if (view === 'rn') d.append('= ' + pts(r.rn) + ' pts au général');
      if (d.textContent) b.append(d);
      const c = document.createElement('span'); c.className = 'sc'; c.textContent = view === 'total' ? r.total : r[view];
      li.append(a, b, c); ol.append(li);
      if (view === 'total' && prevTotals && prevTotals[r.k] != null && r.total > prevTotals[r.k]) li.classList.add('glow');
    });
    if (motionOK) ol.querySelectorAll('li').forEach(li => {
      const o = old.get(li.dataset.k); if (o == null) return;
      const dy = o - li.getBoundingClientRect().top;
      if (Math.abs(dy) > 2) li.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    st.textContent = rows.length ? (fresh ? 'Mis à jour à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') : (fresh ? 'Aucun score pour l\'instant.' : st.textContent);
    renderGoal(); renderMoves();
  }
  render();

  async function get(table) {
    const r = await fetch(URL_ + '/rest/v1/' + table + '?select=name,best,updated_at&limit=1000', { headers: H_, cache: 'no-store' });
    if (!r.ok) throw new Error(table + ' : HTTP ' + r.status);
    return r.json();
  }

  async function load() {
    if (!URL_ || !KEY) { st.textContent = 'Classement pas encore configuré.'; return }
    try {
      const [t, rn] = await Promise.all([get('scores'), get('scores_rn')]);
      const m = new Map();
      const add = (list, field) => list.forEach(x => {
        const k = key(x.name); if (!k) return;
        const o = m.get(k) || { k, name: x.name, at: '', t: null, rn: null };
        o[field] = Math.max(o[field] ?? 0, x.best);
        if ((x.updated_at || '') > o.at) { o.at = x.updated_at || ''; o.name = x.name.trim() }
        m.set(k, o);
      });
      add(t, 't'); add(rn, 'rn');
      if (fresh) { prevTotals = {}; prevRanks = {}; ranked.forEach((r, i) => { prevTotals[r.k] = r.total; prevRanks[r.k] = i + 1 }) }
      all = [...m.values()].map(o => ({ ...o, total: (o.t || 0) + pts(o.rn || 0) }));
      ranked = all.slice().sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
      fresh = true; render();
      // alerte : quelqu'un vient de me doubler pendant que je suis sur la page
      const k = me(), s = k && stat(k);
      if (s && prevRanks && prevRanks[k] && s.rank > prevRanks[k]) {
        const by = ranked.slice(0, s.i).find(r => prevRanks[r.k] > prevRanks[k] || !prevRanks[r.k]);
        if (by) toast('⚠️ ' + by.name + ' vient de te doubler ! Rejoue pour reprendre ta ' + prevRanks[k] + 'e place.');
      }
    } catch (e) { st.textContent = 'Classement général momentanément indisponible (' + (e.message || e) + ').' }
  }

  // ----- retour immédiat sur le classement à la fin d'une partie -----
  function overMsg() {
    const ov = document.getElementById('ovOver'); if (!ov) return null;
    let p = document.getElementById('rankMsg');
    if (!p) { p = document.createElement('p'); p.id = 'rankMsg'; const f = document.getElementById('finalMsg'); (f || ov.lastChild).after(p) }
    return p;
  }
  window.turbSummaryRefresh = async () => {
    const k = me(), before = k && stat(k);
    const pv = before ? { rank: before.rank, total: before.r.total } : null;
    await load();
    const s = k && stat(k), p = overMsg(); if (!p || !s) return;
    const again = document.getElementById('btnAgain'); if (again) again.classList.add('pulse');
    const n = ranked.length, gapUp = s.up ? s.up.total - s.r.total + 1 : 0;
    let msg;
    if (!pv) msg = '🎉 Tu entres au classement général : ' + s.rank + 'e sur ' + n + ' !';
    else if (s.rank < pv.rank) msg = '🚀 +' + (pv.rank - s.rank) + ' place' + (pv.rank - s.rank > 1 ? 's' : '') + ' ! Tu passes ' + s.rank + (s.rank === 1 ? 'er' : 'e') + ' au général.';
    else if (s.r.total > pv.total) msg = '📈 +' + nf(s.r.total - pv.total) + ' pts au général, tu restes ' + s.rank + 'e.';
    else msg = 'Tu restes ' + s.rank + (s.rank === 1 ? 'er' : 'e') + ' au général.';
    if (s.up) msg += ' Encore ' + nf(gapUp) + ' pts pour doubler ' + s.up.name + '.';
    else msg += ' 👑 Tu es en tête !';
    if (s.rank === n && n > 2) msg += ' 🍻 Pour l\'instant, c\'est toi qui paies la tournée.';
    p.textContent = msg;
  };
  if (nameEl) nameEl.addEventListener('input', render);
  load();
  setInterval(() => { if (!document.hidden) load() }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load() });
})();
