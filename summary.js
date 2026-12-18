// Classement général : somme du meilleur score de chaque jeu, par prénom.
// Chargé par les deux jeux. Affiche dans <section id="total">.
(() => {
  // Coefficient appliqué au score Rase-Nuages avant addition (1 = somme brute).
  const RN_FACTOR = 1;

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
  .tot .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
  .tot .det{display:block;color:var(--mute);font-size:12px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tot .det b{color:#ff9f43;font-weight:700}
  .tot .sc{font-weight:800;color:var(--acc2);font-size:18px}
  .tot .st{color:var(--mute);font-size:13px;margin:8px 0 0}
  .namehint{color:var(--mute);font-size:12px;margin:-4px 2px 10px}`;
  document.head.append(css);
  if (nameEl && !document.querySelector('.namehint')) {
    const p = document.createElement('p'); p.className = 'namehint';
    p.textContent = 'Gardez le même prénom dans les deux jeux : vos meilleurs scores s\'additionnent au classement général.';
    nameEl.closest('.who').after(p);
  }

  el.className = 'tot';
  el.innerHTML = '<h3>Classement général</h3><p class="hint">Meilleur score Turbulences + meilleur score Rase-Nuages, par prénom.</p><ol></ol><p class="st">Chargement…</p>';
  const ol = el.querySelector('ol'), st = el.querySelector('.st');
  let rows = [];

  function render() {
    const me = key(nameEl && nameEl.value);
    ol.textContent = '';
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      if (me && r.k === me) li.className = 'me';
      else if (i === rows.length - 1 && rows.length > 2) li.className = 'low';
      const a = document.createElement('span'); a.className = 'rk'; a.textContent = i + 1;
      const b = document.createElement('span'); b.className = 'nm'; b.textContent = r.name;
      const d = document.createElement('span'); d.className = 'det';
      d.append('✈️ ' + (r.t ?? '–') + ' · ☁️ ' + (r.rn ?? '–'));
      if (r.t == null || r.rn == null) { const w = document.createElement('b'); w.textContent = ' · 1 jeu sur 2'; d.append(w) }
      if (i === rows.length - 1 && rows.length > 2) d.append(' · 🍻 paie sa tournée');
      b.append(d);
      const c = document.createElement('span'); c.className = 'sc'; c.textContent = r.total;
      li.append(a, b, c); ol.append(li);
    });
    st.textContent = rows.length ? 'Mis à jour à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Aucun score pour l\'instant.';
  }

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
      rows = [...m.values()].map(o => ({ ...o, total: (o.t || 0) + Math.round((o.rn || 0) * RN_FACTOR) }))
        .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
      render();
    } catch (e) { st.textContent = 'Classement général momentanément indisponible (' + (e.message || e) + ').' }
  }

  window.turbSummaryRefresh = load;
  if (nameEl) nameEl.addEventListener('input', render);
  load();
  setInterval(() => { if (!document.hidden) load() }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load() });
})();
