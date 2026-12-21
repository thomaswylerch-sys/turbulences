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
  // Pseudos retirés des classements (les scores restent en base, ils ne sont simplement plus affichés).
  const HIDDEN = new Set(['valentina', 'poigne de main ferme', 'cdp drag and drop', 'toto', 'thomas g', 'jai aime bee le brav', 'mc solar', 'monthey2027']);
  // Pseudos regroupés sous un prénom : pseudo -> prénom affiché.
  const ALIAS = { 'kim jong-un': 'Hugo' };
  const pk = n => { const k = key(n); return ALIAS[k] ? key(ALIAS[k]) : k };
  const pn = n => ALIAS[key(n)] || (n || '').trim();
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
  .race{background:rgba(0,0,0,.22);border-radius:12px;padding:10px 10px 6px;margin:8px 0}
  .race .rh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .race .rh b{font-size:15px}
  .race .seg{display:flex;background:rgba(0,0,0,.3);border-radius:9px;padding:3px}
  .race .seg button{font:inherit;font-size:13px;font-weight:700;padding:6px 10px;min-height:32px;border-radius:7px;background:transparent;color:var(--mute)}
  .race .seg button[aria-pressed=true]{background:var(--acc2);color:#04202b}
  .race svg{display:block;width:100%;height:240px;margin-top:6px;overflow:visible}
  .race .rnote{color:var(--mute);font-size:12px;margin:4px 2px 0}
  .race text{font-family:system-ui,sans-serif}
  .tot .rk{position:relative}
  .tot .rk.med{font-size:22px;line-height:1}
  .tot li.m1{box-shadow:inset 3px 0 #ffd166}.tot li.m2{box-shadow:inset 3px 0 #cfd8e6}.tot li.m3{box-shadow:inset 3px 0 #d08a4e}
  .tot li.m1 .sc{color:#ffd166}
  .tot .rk i{display:block;font-style:normal;font-size:10px;font-weight:800;line-height:1.1}
  .upc{color:#3ddc84}.dnc{color:#ff6b6b}.nw{color:#ffd166}.eq{color:var(--mute)}
  .tot li.glow{animation:glow 2.2s ease-out}
  @keyframes glow{0%{background:rgba(61,220,132,.45)}100%{background:transparent}}
  .goal{background:linear-gradient(135deg,rgba(255,159,67,.18),rgba(76,201,240,.12));border:1px solid rgba(255,159,67,.4);border-radius:12px;padding:10px 12px;margin:8px 0 4px;font-size:14px}
  .goal .g1{font-size:16px;font-weight:700}.goal .g1 b{color:#ff9f43;font-size:20px}
  .goal .g2{margin-top:4px}.goal .g3{margin-top:4px;color:#ffb3b3;font-weight:600}
  .moves{background:rgba(0,0,0,.22);border-radius:12px;padding:8px 12px;margin:0 0 8px;font-size:13px}
  .moves .mt{font-weight:700;margin-bottom:4px}.moves .mv{padding:2px 0;color:var(--mute)}.moves .mv b{color:var(--ink)}
  .toast{position:fixed;left:50%;top:14px;transform:translate(-50%,-160%);max-width:min(92vw,420px);background:#2a1500;color:#ffe2c4;border:2px solid #ff9f43;border-radius:14px;padding:12px 16px;font-weight:700;font-size:14px;box-shadow:0 12px 30px rgba(0,0,0,.5);transition:transform .35s;z-index:50}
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
  .annexe b{color:var(--ink)}
  .confetti{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
  .ov h2.rec{color:#ffd166;animation:pop .6s cubic-bezier(.2,1.6,.4,1)}
  .big.rec{color:#ffd166;text-shadow:0 0 18px rgba(255,209,102,.8);animation:pop .7s cubic-bezier(.2,1.6,.4,1)}
  @keyframes pop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
  .duel{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;max-width:330px}
  .duel span{width:100%;color:var(--mute);font-size:13px;font-weight:600}
  .duel a{display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:6px 11px;border-radius:999px;background:rgba(37,211,102,.14);border:1px solid #25d366;color:#d6ffe6;font-size:13.5px;font-weight:700;text-decoration:none;max-width:150px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .duel a small{font-weight:600;color:#9be8b8}
  #nearMsg{color:#ffb3b3;font-weight:700;font-size:15px;margin:0;max-width:320px}
  #nearMsg span{display:block}#nearMsg .good{color:#3ddc84}
  #ovOver{cursor:pointer;overflow-y:auto;justify-content:safe center;gap:8px}
  .skins{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:0 0 12px}
  .skins .sh{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--mute);margin-bottom:6px}
  .skins .sh b{color:var(--ink);font-size:14px}
  .skins .row{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
  .skins button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:58px;padding:6px 2px;border-radius:10px;background:rgba(0,0,0,.25);border:2px solid transparent;color:var(--mute);font-size:10.5px;font-weight:700;line-height:1.1}
  .skins button svg{width:26px;height:26px}
  .skins button[aria-pressed=true]{border-color:var(--acc);color:var(--ink);background:rgba(255,159,67,.12)}
  .skins button:disabled{opacity:.45;cursor:default}
  .skins button:focus-visible{outline:2px solid var(--acc2);outline-offset:2px}`;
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
  el.innerHTML = '<h3>Classements</h3><div class="goal" hidden></div><div class="race" hidden><div class="rh"><b>📈 La course au classement</b><div class="seg" role="group" aria-label="Vue du graphique"><button type="button" data-m="pts">Points</button><button type="button" data-m="rank">Places</button></div></div><svg role="img" aria-label="Évolution du classement général"></svg><p class="rnote"></p></div><div class="tabs" role="tablist"></div><p class="hint"></p><div class="moves" hidden></div><ol></ol><p class="st">Chargement…</p>';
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

  // ----- graphique « La course au classement » (historique des records) -----
  const race = el.querySelector('.race'), svg = race.querySelector('svg'), rnote = race.querySelector('.rnote');
  let hist = null, raceMode = 'pts', drawn = false;
  race.querySelectorAll('.seg button').forEach(b => b.onclick = () => { raceMode = b.dataset.m; drawn = false; drawRace() });
  const PAL = ['#4cc9f0', '#3ddc84', '#c77dff', '#ff6b9a', '#ffd166', '#e9edf5', '#90be6d', '#f4a261', '#b8c0ff'];
  const SVGNS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at, txt) => { const e = document.createElementNS(SVGNS, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e };
  const hh = d => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' ' + d.getHours() + 'h' + String(d.getMinutes()).padStart(2, '0');

  function series() {
    // rejoue l'historique : après chaque record, total et rang de chacun
    const st = new Map(), pts_ = new Map(), names = new Map();
    const ev = hist.map(h => ({ k: pk(h.name), g: h.game, b: h.best, at: Date.parse(h.at), name: pn(h.name) })).filter(e => e.k && e.at && !HIDDEN.has(e.k)).sort((a, b) => a.at - b.at);
    for (const e of ev) {
      const o = st.get(e.k) || { t: 0, rn: 0 }; o[e.g] = Math.max(o[e.g], e.b); st.set(e.k, o); names.set(e.k, e.name);
      const tot = [...st].map(([k, v]) => [k, v.t + pts(v.rn)]).sort((a, b) => b[1] - a[1]);
      tot.forEach(([k, v], i) => { const L = pts_.get(k) || []; const last = L[L.length - 1]; if (!last || last.v !== v || last.r !== i + 1) L.push({ at: e.at, v, r: i + 1, rec: k === e.k }); pts_.set(k, L) });
    }
    return { ev, pts_, names };
  }

  function drawRace() {
    if (!hist || view !== 'total' || hist.length < 2) { race.hidden = true; return }
    race.hidden = false;
    race.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === raceMode));
    const { ev, pts_, names } = series(), k = me(), now = Date.now();
    // joueurs affichés : les 6 premiers actuels + moi
    const cur = ranked.map(r => r.k).filter(x => pts_.has(x));
    const show = cur.slice(0, 6); if (k && pts_.has(k) && !show.includes(k)) show.push(k);
    const W = svg.clientWidth || 320; lastW = W; const H = 240, L = raceMode === 'pts' ? 40 : 24, R = 78, T = 10, B = 26;
    const t0 = ev[0].at, t1 = Math.max(now, ev[ev.length - 1].at + 60000);
    const X = t => L + (t - t0) / (t1 - t0) * (W - L - R);
    let Y, maxV = 1, nR = 1;
    if (raceMode === 'pts') { show.forEach(p => pts_.get(p).forEach(q => maxV = Math.max(maxV, q.v))); maxV *= 1.08; Y = v => T + (1 - v / maxV) * (H - T - B) }
    else { show.forEach(p => pts_.get(p).forEach(q => nR = Math.max(nR, q.r))); Y = r => T + (r - 1) / Math.max(1, nR - 1) * (H - T - B) }
    svg.textContent = ''; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    // grille
    const grid = raceMode === 'pts' ? [0, .25, .5, .75, 1].map(f => Math.round(maxV / 1.08 * f / 50) * 50) : Array.from({ length: nR }, (_, i) => i + 1).filter(r => nR <= 8 || r === 1 || r % 2 === 1 || r === nR);
    [...new Set(grid)].forEach(g => {
      const y = Y(g); svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: 'rgba(255,255,255,.08)' }));
      svg.append(sv('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#9db0d8' }, raceMode === 'pts' ? (g >= 1000 ? (g / 1000).toLocaleString('fr-FR') + 'k' : g) : g + 'e'));
    });
    [t0, (t0 + t1) / 2, t1].forEach((t, i) => svg.append(sv('text', { x: X(t), y: H - 6, 'text-anchor': ['start', 'middle', 'end'][i], 'font-size': 10, fill: '#9db0d8' }, i === 2 ? 'maintenant' : hh(new Date(t)))));
    // courbes (en escalier), moi par-dessus
    const ends = [];
    show.slice().sort((a, b) => (a === k) - (b === k)).forEach(p => {
      const list = pts_.get(p), col = p === k ? '#ff9f43' : PAL[cur.indexOf(p) % PAL.length], val = q => raceMode === 'pts' ? q.v : q.r;
      let d = 'M' + X(list[0].at).toFixed(1) + ' ' + Y(val(list[0])).toFixed(1);
      for (let i = 1; i < list.length; i++) d += 'H' + X(list[i].at).toFixed(1) + 'V' + Y(val(list[i])).toFixed(1);
      d += 'H' + X(t1).toFixed(1);
      const path = sv('path', { d, fill: 'none', stroke: col, 'stroke-width': p === k ? 3.5 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: p === k || !k ? 1 : .8 });
      svg.append(path);
      list.forEach((q, i) => { if (i && q.rec) svg.append(sv('circle', { cx: X(q.at), cy: Y(val(q)), r: p === k ? 3.2 : 2.2, fill: col })) });
      if (motionOK && !drawn) { const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len; path.getBoundingClientRect(); path.style.transition = 'stroke-dashoffset 1.4s ease-out'; path.style.strokeDashoffset = 0 }
      ends.push({ y: Y(val(list[list.length - 1])), col, name: p === k ? 'Toi' : names.get(p), me: p === k });
    });
    // étiquettes en bout de ligne, écartées pour ne pas se chevaucher
    ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 13);
    const over = ends.length ? ends[ends.length - 1].y - (H - B) : 0; if (over > 0) ends.forEach(e => e.y -= over);
    ends.forEach(e => { const n = e.name.length > 10 ? e.name.slice(0, 9) + '…' : e.name; svg.append(sv('text', { x: W - R + 6, y: e.y + 4, 'font-size': e.me ? 12 : 11, 'font-weight': e.me ? 800 : 600, fill: e.col }, n)) });
    drawn = true;
    rnote.textContent = raceMode === 'pts' ? 'Total général dans le temps : chaque marche est un nouveau record. 6 premiers' + (k && show.includes(k) && cur.indexOf(k) >= 6 ? ' + toi.' : '.') : 'Place au classement général dans le temps (1re place en haut).';
  }
  let lastW = 0;
  new ResizeObserver(() => { const w = svg.clientWidth; if (!race.hidden && lastW && Math.abs(w - lastW) > 4) { drawn = true; drawRace() } }).observe(race);

  const me = () => pk(nameEl && nameEl.value);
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
      if (view === 'total' && i < 3) { a.textContent = ['🥇', '🥈', '🥉'][i]; a.classList.add('med'); a.setAttribute('aria-label', (i + 1) + (i ? 'e' : 'er')); li.classList.add('m' + (i + 1)) }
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
    renderGoal(); renderMoves(); drawRace();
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
        const k = pk(x.name); if (!k || HIDDEN.has(k)) return;
        const o = m.get(k) || { k, name: pn(x.name), at: '', t: null, rn: null };
        o[field] = Math.max(o[field] ?? 0, x.best);
        if ((x.updated_at || '') > o.at) { o.at = x.updated_at || ''; o.name = pn(x.name) }
        m.set(k, o);
      });
      add(t, 't'); add(rn, 'rn');
      try { const hr = await fetch(URL_ + '/rest/v1/score_history?select=game,name,best,at&order=at.asc&limit=10000', { headers: H_, cache: 'no-store' }); hist = hr.ok ? await hr.json() : null } catch (e) { hist = null }
      if (fresh) { prevTotals = {}; prevRanks = {}; ranked.forEach((r, i) => { prevTotals[r.k] = r.total; prevRanks[r.k] = i + 1 }) }
      all = [...m.values()].map(o => ({ ...o, total: (o.t || 0) + pts(o.rn || 0) }));
      ranked = all.slice().sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
      fresh = true; render(); if (+ls.get('turb-unlocked')) renderSkins(); else checkUnlock();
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
    const p0 = overMsg();
    if (k && HIDDEN.has(k) && p0) { p0.textContent = '⚠️ Ton score est bien enregistré, mais le pseudo « ' + nameEl.value.trim() + ' » n\'apparaît pas au classement. Rejoue avec ton vrai prénom pour y figurer.'; return }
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

  // ----- fin de partie (appelé par les deux jeux) : envoi, record festif, défi -----
  const GAMES = { t: { rpc: 'submit_score', name: 'Turbulences' }, rn: { rpc: 'submit_score_rn', name: 'Rase-Nuages' } };
  const root = new URL(onRN ? '../' : './', location.href.split(/[?#]/)[0]).href;
  function confetti() {
    const stage = document.querySelector('.stage'); if (!stage || !motionOK) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; stage.append(c);
    const w = c.width = stage.clientWidth * 2, h = c.height = stage.clientHeight * 2, x = c.getContext('2d');
    const cols = ['#ffd166', '#ff9f43', '#4cc9f0', '#3ddc84', '#ff6b9a', '#fff'];
    const P = Array.from({ length: 140 }, () => ({ x: w / 2 + (Math.random() - .5) * w * .3, y: h * .45, vx: (Math.random() - .5) * w * 1.3, vy: -h * (.5 + Math.random() * .7), r: Math.random() * 6, s: 6 + Math.random() * 8, c: cols[Math.random() * cols.length | 0] }));
    let t0 = 0;
    const step = ts => {
      t0 = t0 || ts; const dt = 1 / 60, el_ = (ts - t0) / 1000;
      x.clearRect(0, 0, w, h); x.globalAlpha = Math.max(0, 1 - Math.max(0, el_ - 1.8));
      P.forEach(p => { p.vy += h * 1.1 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore() });
      if (el_ < 2.8) requestAnimationFrame(step); else c.remove();
    };
    requestAnimationFrame(step);
  }
  function duel(game, score, unit) {
    const ov = document.getElementById('ovOver'), k = me(), s = k && stat(k); if (!ov) return;
    let box = ov.querySelector('.duel'); if (box) box.remove();
    if (!s || ranked.length < 2) return;
    // cibles : les 2 juste devant, puis celui juste derrière
    const tg = [ranked[s.i - 1], ranked[s.i - 2], ranked[s.i + 1]].filter(Boolean).slice(0, 3);
    box = document.createElement('div'); box.className = 'duel';
    box.append(Object.assign(document.createElement('span'), { textContent: '⚔️ Défier sur WhatsApp :' }));
    const done = GAMES[game].name + ' : ' + nf(score) + ' ' + unit + ' à l\'instant.';
    tg.forEach(r => {
      const gap = Math.abs(r.total - s.r.total), ahead = r.total > s.r.total;
      const txt = ahead
        ? r.name + ', plus que ' + nf(gap + 1) + ' pts et je te passe devant au classement général 😏 (' + done + ') Défends ta place : ' + root
        : r.name + ', ' + nf(gap) + ' pts d\'avance sur toi au général 😎 (' + done + ') Viens me chercher : ' + root;
      const a = document.createElement('a'); a.href = 'https://wa.me/?text=' + encodeURIComponent(txt); a.target = '_blank'; a.rel = 'noopener';
      a.append(r.name + ' ', Object.assign(document.createElement('small'), { textContent: (ahead ? '▲' : '▼') + nf(gap) }));
      box.append(a);
    });
    const p = document.getElementById('rankMsg'); (p || document.getElementById('finalMsg')).after(box);
  }
  // ----- couleurs d'avion à débloquer (selon le total général) -----
  const SKINS = [
    { id: 'papier', name: 'Papier', min: 0, c: ['#ffffff', '#c9d6f2'] },
    { id: 'lagon', name: 'Lagon', min: 250, c: ['#8ef3ff', '#26b0d4'] },
    { id: 'menthe', name: 'Menthe', min: 500, c: ['#a6ffcf', '#30bf74'] },
    { id: 'corail', name: 'Corail', min: 800, c: ['#ffc1b0', '#ff6464'] },
    { id: 'orchidee', name: 'Orchidée', min: 1100, c: ['#e7c2ff', '#9b55ff'] },
    { id: 'or', name: 'Or', min: 1400, c: ['#fff0a8', '#e0a020'] },
    { id: 'aurore', name: 'Aurore', min: 1800, rainbow: true }
  ];
  const ls = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };
  const myTotal = () => { const m = all.find(r => r.k === me()); return Math.max(m?.t || 0, +ls.get('turb-best') || 0) + pts(Math.max(m?.rn || 0, +ls.get('rn-best') || 0)) };
  const unlocked = () => { const T = myTotal(); return SKINS.filter(x => T >= x.min) };
  const skinCols = (x, ts) => x.rainbow ? (h => ['hsl(' + h + ',95%,75%)', 'hsl(' + (h + 40) % 360 + ',85%,55%)'])(Math.round(ts * 70) % 360) : x.c;
  window.turbPlane = () => { const id = ls.get('turb-skin'), x = unlocked().find(s => s.id === id) || SKINS[0]; return skinCols(x, performance.now() / 1000) };
  const skinBox = document.createElement('div'); skinBox.className = 'skins';
  const stage = document.querySelector('.stage'); if (stage) stage.before(skinBox);
  function renderSkins() {
    const T = myTotal(), un = unlocked(), cur = (un.find(s => s.id === ls.get('turb-skin')) || SKINS[0]).id, nx = SKINS.find(x => x.min > T);
    skinBox.textContent = '';
    const h = document.createElement('div'); h.className = 'sh';
    h.append(Object.assign(document.createElement('b'), { textContent: '🎨 Ton avion' }), nx ? 'Encore ' + nf(nx.min - T) + ' pts au général pour « ' + nx.name + ' »' : 'Toutes les couleurs débloquées 👑');
    const row = document.createElement('div'); row.className = 'row';
    SKINS.forEach(x => {
      const ok = T >= x.min, b = document.createElement('button'); b.type = 'button'; b.disabled = !ok; b.setAttribute('aria-pressed', x.id === cur);
      b.title = ok ? x.name : x.name + ' : ' + nf(x.min) + ' pts au général';
      const c = x.rainbow ? ['url(#rb)', '#9b55ff'] : x.c;
      b.innerHTML = '<svg viewBox="-16 -18 32 34" aria-hidden="true">' + (x.rainbow ? '<defs><linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b9a"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#4cc9f0"/></linearGradient></defs>' : '') + '<path d="M0-16 12 13 0 7-12 13Z" fill="' + c[0] + '"/><path d="M0-16V7L-12 13Z" fill="' + c[1] + '" opacity=".85"/></svg>';
      b.append(ok ? x.name : '🔒 ' + (x.min >= 1000 ? (x.min / 1000).toLocaleString('fr-FR') + 'k' : x.min));
      b.onclick = () => { ls.set('turb-skin', x.id); renderSkins() };
      row.append(b);
    });
    skinBox.append(h, row);
  }
  function checkUnlock() {
    const n = unlocked().length, was = +ls.get('turb-unlocked') || 0;
    if (n > was) { ls.set('turb-unlocked', n); if (was) { const x = unlocked()[n - 1]; ls.set('turb-skin', x.id); toast('🎨 Nouvelle couleur débloquée : ' + x.name + ' ! Ton avion change de couleur.') } }
    renderSkins();
  }

  // ----- rival à battre pendant la partie -----
  let run = null;
  window.turbRunStart = game => {
    const k = me(), mine = all.find(r => r.k === k);
    const own = Math.max(+ls.get(game === 't' ? 'turb-best' : 'rn-best') || 0, (mine && mine[game]) || 0);
    const tg = all.filter(r => r.k !== k && r[game] != null && r[game] > 0).map(r => ({ name: r.name, v: r[game] }));
    if (own > 0) tg.push({ name: 'ton record', v: own, me: true });
    tg.sort((a, b) => a.v - b.v);
    run = { game, tg, passed: [], flash: null, fAt: 0 };
  };
  window.turbHud = (c, score, x, y, align) => {
    if (!run) return;
    let next = null, prevV = 0;
    for (const t of run.tg) { if (score > t.v) { prevV = t.v; if (!run.passed.includes(t)) { run.passed.push(t); run.flash = t; run.fAt = performance.now(); navigator.vibrate?.(25) } } else if (!next) next = t }
    const w = 132, h = 28, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const age = (performance.now() - run.fAt) / 1000, fl = run.flash && age < 1.4;
    c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = fl ? 'rgba(20,90,50,.75)' : 'rgba(8,14,36,.5)'; c.beginPath(); c.roundRect ? c.roundRect(x0, y, w, h, 8) : c.rect(x0, y, w, h); c.fill();
    c.font = '700 11px system-ui,sans-serif';
    const fit = t => { while (c.measureText(t).width > w - 12 && t.length > 4) t = t.slice(0, -2) + '…'; return t };
    if (fl) {
      // dépassement : message bref dans l'encadré, sans rien masquer au centre
      c.fillStyle = run.flash.me ? '#ffd166' : '#3ddc84';
      c.fillText(fit(run.flash.me ? '🏆 Record battu !' : '✅ Doublé : ' + run.flash.name), x0 + 6, y + 18);
    } else {
      const val = next ? ' ' + nf(next.v) : '';
      let lab = next ? (next.me ? '🏆 Record' : '🎯 ' + next.name) : '👑 Personne devant';
      while (c.measureText(lab + val).width > w - 12 && lab.length > 4) lab = lab.slice(0, -2) + '…';
      c.fillStyle = '#fff'; c.fillText(lab, x0 + 6, y + 13); c.fillStyle = '#ffd166'; c.fillText(val, x0 + 6 + c.measureText(lab).width, y + 13);
      if (next) {
        const f = Math.max(0, Math.min(1, (score - prevV) / Math.max(1, next.v + 1 - prevV)));
        c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x0 + 6, y + 19, w - 12, 4);
        c.fillStyle = f > .85 ? '#ff6b6b' : '#4cc9f0'; c.fillRect(x0 + 6, y + 19, (w - 12) * f, 4);
      }
    }
    c.restore();
  };
  function nearText(score, unit) {
    if (!run) return null;
    const next = run.tg.find(t => score <= t.v), beat = run.passed.filter(t => !t.me).map(t => t.name);
    const parts = [];
    if (beat.length) parts.push({ good: true, t: '💥 Doublé à ' + GAMES[run.game].name + ' pendant cette partie : ' + (beat.length > 3 ? beat.slice(-3).join(', ') + ' et ' + (beat.length - 3) + ' autres' : beat.join(', ')) + '.' });
    if (next) { const g = next.v - score + 1; parts.push({ good: false, t: next.me ? '😬 À ' + nf(g) + ' ' + unit + ' de ton record.' : '😬 ' + nf(g) + ' ' + unit + ' de plus et tu passais ' + next.name + '.' }) }
    return parts;
  }
  const ovEl = document.getElementById('ovOver'); let shownAt = 0;
  if (ovEl) ovEl.addEventListener('click', e => { if (e.target.closest('a,button') || performance.now() - shownAt < 700) return; document.getElementById('btnAgain')?.click() });

  window.turbEnd = async ({ game, score, name, prev, unit }) => {
    const ov = document.getElementById('ovOver'), h2 = ov && ov.querySelector('h2'), big = document.getElementById('finalScore'), msg = document.getElementById('finalMsg');
    const rm = document.getElementById('rankMsg'); if (rm) rm.textContent = '';
    shownAt = performance.now();
    let nm = document.getElementById('nearMsg'); if (!nm && big) { nm = document.createElement('p'); nm.id = 'nearMsg'; big.after(nm) }
    if (nm) { nm.textContent = ''; (nearText(score, unit) || []).forEach(x => nm.append(Object.assign(document.createElement('span'), { className: x.good ? 'good' : '', textContent: x.t }))) }
    run = null;
    ov && ov.querySelector('.duel')?.remove();
    // record perso : meilleur que tout ce qu'on connaît (ce téléphone + classement en ligne)
    const mine = all.find(r => r.k === me()), known = Math.max(prev || 0, (mine && mine[game]) || 0);
    const rec = score > 0 && score > known;
    if (h2) { h2.dataset.t = h2.dataset.t || h2.textContent; h2.textContent = rec ? '🏆 Nouveau record !' : h2.dataset.t; h2.classList.toggle('rec', rec) }
    if (big) { big.classList.remove('rec'); if (rec) { big.offsetWidth; big.classList.add('rec') } }
    if (rec) { confetti(); navigator.vibrate?.([60, 50, 60, 50, 180]) }
    if (!URL_ || !KEY) { msg.textContent = 'Classement pas encore configuré.'; return }
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(URL_ + '/rest/v1/rpc/' + GAMES[game].rpc, { method: 'POST', headers: { ...H_, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_name: name, p_score: score }) });
        if (!r.ok) throw 0;
        const best = await r.json();
        msg.textContent = rec ? (known ? 'Ancien record : ' + nf(known) + ' ' + unit + '. Score enregistré !' : 'Premier score enregistré !') : 'Score enregistré. Ton record : ' + nf(best) + ' ' + unit + '.';
        await window.turbSummaryRefresh();
        duel(game, score, unit); checkUnlock();
        return;
      } catch (e) { await new Promise(r => setTimeout(r, 1500 * (i + 1))) }
    }
    msg.textContent = 'Réseau indisponible : score non enregistré. Record sur ce téléphone : ' + nf(Math.max(score, prev || 0)) + '.';
  };
  if (nameEl) nameEl.addEventListener('input', () => { render(); renderSkins() });
  renderSkins();
  load();
  setInterval(() => { if (!document.hidden) load() }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load() });
})();
