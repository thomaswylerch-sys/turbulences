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
  el.innerHTML = '<h3>Classements</h3><div class="tabs" role="tablist"></div><p class="hint"></p><ol></ol><p class="st">Chargement…</p>';
  const ol = el.querySelector('ol'), st = el.querySelector('.st'), hint = el.querySelector('.hint'), tabs = el.querySelector('.tabs');
  const VIEWS = [
    { id: 'total', label: 'Général', hint: 'Meilleur score Turbulences + ' + F + ' × meilleur score Rase-Nuages, par prénom.' },
    { id: 't', label: 'Turbulences', hint: 'Meilleur score de chacun à Turbulences.' },
    { id: 'rn', label: 'Rase-Nuages', hint: 'Meilleur score de chacun à Rase-Nuages (compte ' + F + ' fois dans le général).' }
  ];
  let view = 'total', all = [], fresh = false;
  VIEWS.forEach(v => {
    const bt = document.createElement('button'); bt.type = 'button'; bt.role = 'tab'; bt.textContent = v.label; bt.dataset.v = v.id;
    bt.onclick = () => { view = v.id; render() };
    tabs.append(bt);
  });

  function render() {
    const me = key(nameEl && nameEl.value);
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === view));
    hint.textContent = VIEWS.find(v => v.id === view).hint;
    const rows = view === 'total' ? all.slice().sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
      : all.filter(r => r[view] != null).sort((a, b) => b[view] - a[view] || a.name.localeCompare(b.name));
    ol.textContent = '';
    rows.forEach((r, i) => {
      const last = view === 'total' && i === rows.length - 1 && rows.length > 2;
      const li = document.createElement('li');
      if (me && r.k === me) li.className = 'me'; else if (last) li.className = 'low';
      const a = document.createElement('span'); a.className = 'rk'; a.textContent = i + 1;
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
    });
    st.textContent = rows.length ? (fresh ? 'Mis à jour à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') : (fresh ? 'Aucun score pour l\'instant.' : st.textContent);
  }
  render();

  async function get(table) {
    const r = await fetch(URL_ + '/rest/v1/' + table + '?select=name,best,updated_at&limit=1000', { headers: H_ });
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
      all = [...m.values()].map(o => ({ ...o, total: (o.t || 0) + pts(o.rn || 0) }));
      fresh = true; render();
    } catch (e) { st.textContent = 'Classement général momentanément indisponible (' + (e.message || e) + ').' }
  }

  window.turbSummaryRefresh = load;
  if (nameEl) nameEl.addEventListener('input', render);
  load();
  setInterval(() => { if (!document.hidden) load() }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load() });
})();
