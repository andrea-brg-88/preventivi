/* Interfaccia: pagine, ghiere, set, attrezzatura, salvataggio. I calcoli stanno in motore.js e schede.js. */
(() => {
  'use strict';
  const M = window.Motore, Z = window.Schede;
  const VERSIONE = '1.0.0', KEY = 'illuminotecnica-1';
  // Anteprima chiusa in un riquadro: lì il salvataggio su file non è permesso.
  const ANTEPRIMA = document.documentElement.hasAttribute('data-anteprima');
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Testo da mostrare: numero e unità restano sempre sulla stessa riga.
  const tx = t => esc(t).replace(/([\d⅓½⅔]) (?=(m|cm|mm|stop|°)(?![\p{L}]))/gu, '$1\u00a0').replace(/(L\*|EV|ISO) (?=\d)/g, '$1\u00a0');
  const copia = o => JSON.parse(JSON.stringify(o)), num = v => typeof v === 'number' && isFinite(v), tra = (v, a, b) => Math.max(a, Math.min(b, v));
  const scheda = id => Z.C.find(c => c.id === id);
  const largo = matchMedia('(min-width: 900px)');

  /* ---------- Stato ---------- */
  const nuovo = () => ({
    v: 1, x: { ...Z.SET0 }, da: null, l: {}, att: copia(Z.ATT0), set: [], ultimoBackup: null,
    ui: { cerca: {}, leggo: 'terzi', leggoM: 'decimi', imposto: 'terzi', u: {}, cap: [], stelle: [...Z.STELLE], spente: Z.C.filter(c => c.spenta).map(c => c.id), ultima: 'flash' }
  });
  let S = nuovo();

  // Un valore del set letto dal disco o da un backup entra solo se è del tipo giusto e dentro la scala.
  function pulisciSet(d) {
    const x = { ...Z.SET0 }; if (!d || typeof d !== 'object') return x;
    for (const k in x) {
      const v = d[k];
      if (k in Z.ENTRO) { if (num(v)) x[k] = Math.round(tra(v, k === 'T' ? -500 : Z.ENTRO[k][0], Z.ENTRO[k][1])); }
      else if ('d s W D ds'.split(' ').includes(k)) { if (num(v) && v > 0 && v < 1000) x[k] = v; }
      else if (k === 'ng') { if (num(v) && v > 0 && v < 500) x[k] = v; }
      else if ({ flash: Object.keys(Z.FLASH), zsb: Z.FLASH.sb.z, zgx: Z.FLASH.gx.z, mod: Object.keys(Z.MOD), F: Z.FOCALI, cr: ['intera', 'cento'] }[k].includes(v)) x[k] = v;
    }
    return x;
  }
  function pulisciSchede(d) {
    const l = {}; if (!d || typeof d !== 'object') return l;
    for (const c of Z.C) for (const k in c.loc) {
      const v = d[c.id] && d[c.id][k], b = c.loc[k]; if (v === undefined) continue;
      const t = typeof b === 'string' && b[0] === '=' ? typeof Z.SET0[b.slice(1)] : b === null ? null : Array.isArray(b) ? 'array' : typeof b;
      if (t === 'array' ? Array.isArray(v) && v.every(num) : t === null ? v === null || num(v) || typeof v === 'string' : typeof v === t && (t !== 'number' || num(v))) (l[c.id] = l[c.id] || {})[k] = v;
    }
    return l;
  }
  function pulisci(d) {
    const s = nuovo(); if (!d || typeof d !== 'object') return s;
    s.x = pulisciSet(d.x); s.l = pulisciSchede(d.l);
    if (d.att && typeof d.att === 'object') {
      const a = d.att, numeri = o => Object.fromEntries(Object.entries(o || {}).filter(e => num(e[1])));
      for (const k of ['gn', 'gm', 'per', 'dove', 'ar', 'lato']) s.att[k] = Object.fromEntries(Object.entries(numeri(a[k])).filter(e => k === 'per' || e[1] > 0));
      for (const k of ['s80', 's40']) if (a.teli && a.teli[k] === 2) s.att.teli[k] = 2;
      if (Array.isArray(a.gr) && a.gr.length === 3 && a.gr.every(g => num(g) && g >= 1 && g <= 90)) s.att.gr = [...a.gr];
      for (const k of ['hss', 'inc', 'spot']) if (num(a[k])) s.att[k] = a[k];
      if (a.ott && typeof a.ott === 'object' && a.ott.rif in Z.LENTI) s.att.ott = { rif: a.ott.rif, ...numeri({ a: a.ott.a, b: a.ott.b, c: a.ott.c }) };
    }
    if (Array.isArray(d.set)) s.set = d.set.filter(e => e && typeof e.nome === 'string').map((e, i) => ({ id: String(e.id || 's' + i), nome: e.nome.slice(0, 80), nota: String(e.nota || '').slice(0, 600), data: num(e.data) ? e.data : Date.now(), x: pulisciSet(e.x), l: pulisciSchede(e.l) }));
    if (s.set.some(e => e.id === d.da)) s.da = d.da;
    if (num(d.ultimoBackup)) s.ultimoBackup = d.ultimoBackup;
    const u = d.ui || {}, id = v => Array.isArray(v) ? v.filter(scheda) : null;
    for (const k of ['leggo', 'leggoM', 'imposto']) if (u[k] in M.PASSO) s.ui[k] = u[k];
    for (const k of ['cerca', 'u']) if (u[k] && typeof u[k] === 'object') s.ui[k] = { ...u[k] };
    s.ui.stelle = id(u.stelle) || s.ui.stelle; s.ui.spente = id(u.spente) || s.ui.spente;
    if (Array.isArray(u.cap)) s.ui.cap = u.cap.filter(num);
    if (scheda(u.ultima)) s.ui.ultima = u.ultima;
    return s;
  }
  const carica = () => { try { S = pulisci(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = nuovo(); } };
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* memoria piena o non disponibile: l'app continua a funzionare */ } };
  const accesa = c => !S.ui.spente.includes(c.id);

  /* ---------- Avvisi, fogli, annulla ---------- */
  let prima = null, tempoToast;
  function toast(t, conAnnulla) {
    $('.toast')?.remove(); clearTimeout(tempoToast);
    const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status');
    e.innerHTML = `<span>${esc(t)}</span>${conAnnulla ? '<button data-a="annulla">Annulla</button>' : ''}`;
    document.body.append(e); tempoToast = setTimeout(() => e.remove(), conAnnulla ? 6000 : 2600);
  }
  function conAnnulla(t, fn) { prima = JSON.stringify(S); fn(); salva(); disegna(); toast(t, true); }
  function foglio(html, fatto) {
    const da = document.activeElement; $('.toast')?.remove();
    $('#fogli').innerHTML = `<div class="foglio" data-a="fuori"><form role="dialog" aria-modal="true">${html}</form></div>`;
    const f = $('#fogli form'), via = () => { $('#fogli').innerHTML = ''; da && da.focus && da.focus({ preventScroll: true }); };
    // Pulsante e tasto Invio chiamano _ok, senza invio del modulo: il foglio funziona anche dove il browser lo blocca.
    f._via = via; f._ok = () => { if (fatto(f) !== false) via(); };
    f.addEventListener('submit', e => e.preventDefault());
    f.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches('input')) { e.preventDefault(); f._ok(); } });
    const p = f.querySelector('input'); if (p) { p.focus(); p.select(); }
  }

  /* ---------- Rotte: #flash, #set, #attrezzatura… ---------- */
  const rotta = () => { const r = location.hash.slice(1); return scheda(r) || Object.keys(PAGINE).includes(r) ? r : ''; };
  // Su schermo largo a destra c'è sempre qualcosa: all'inizio, l'ultima scheda usata.
  const qui = () => { if (rotta() || !largo.matches) return rotta(); const c = scheda(S.ui.ultima); return c && accesa(c) ? c.id : (Z.C.find(accesa) || { id: '' }).id; };
  const vaiA = r => { if (location.hash.slice(1) === r) disegna(); else location.hash = r; };

  /* ---------- Icone ---------- */
  const ICO = {
    indietro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5 7.5 12l7.5 7.5"/></svg>',
    stella: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'
  };

  /* ---------- Testi del set ---------- */
  const flashTxt = x => x.flash === 'ng' ? `Numero guida ${M.nf(x.ng, 0)} a ${M.nomeP(x.P)}` : `${Z.FLASH[x.flash].n} a ${M.nomeP(x.P)}, ${x.mod === 'nudo' ? 'zoom ' + x['z' + x.flash] : Z.nomeMod(x.mod, S.att).replace(/^./, c => c.toLowerCase())}`;
  const luceTxt = x => `${flashTxt(x)}, luce a ${Z.fd(x.d)}`;
  const espTxt = x => `f/${M.nomeN(x.N)} · ${M.nomeT(x.T)} · ISO ${M.nomeI(x.I)}`;
  const PEZZI = { N: x => 'f/' + M.nomeN(x.N), T: x => M.nomeT(x.T), I: x => 'ISO ' + M.nomeI(x.I), P: x => 'flash ' + M.nomeP(x.P), d: x => 'luce ' + Z.fd(x.d), F: x => x.F + ' mm', s: x => 'soggetto ' + Z.fd(x.s), W: x => 'inquadri ' + Z.fd(x.W), D: x => 'profondità ' + Z.fd(x.D) };
  const setTxt = ks => ks.map(k => PEZZI[k](S.x)).join(' · ');
  const aperto = () => S.set.find(e => e.id === S.da);
  const mosso = () => { const e = aperto(); return e && JSON.stringify(e.x) !== JSON.stringify(S.x); };

  /* ---------- Colonna delle schede: schermata iniziale su iPhone, sempre visibile su Mac ---------- */
  const risultato = id => { try { return Z.calcola(scheda(id), S.x, S.l[id], S.ui.cerca[id], S.ui.imposto, S.att).r; } catch (e) { return { l: '', big: '' }; } };
  const neroSet = () => { const e = aperto(); return `<p>${e ? `Set: ${esc(e.nome)}${mosso() ? ', modificato' : ''}` : 'Set attivo'}</p><p class="grande">${tx(espTxt(S.x))}</p><p>${tx(luceTxt(S.x))}</p>
    <div class="azioni"><a class="usa" href="#set">Modifica</a><button class="usa" data-a="salva-set">Salva</button><a class="usa" href="#salvati">Set salvati</a></div>`; };
  const scorciatoie = () => S.ui.stelle.map(scheda).filter(c => c && accesa(c));
  const voceScorciatoia = c => { const r = risultato(c.id); return `<b>${c.n}</b><span>${tx(r.l)}</span><em>${tx(r.big)}</em>`; };
  function casa() {
    const g = $('#casa'), sc = scorciatoie(), giorni = S.ultimoBackup ? Math.floor((Date.now() - S.ultimoBackup) / 864e5) : null;
    const dati = S.set.length || misure().length, promemoria = !ANTEPRIMA && dati && (giorni === null || giorni >= 14);
    g.innerHTML = `<h1>Illuminotecnica</h1>
<section class="attivo" id="attivo" aria-label="Set attivo">${neroSet()}</section>
${sc.length ? `<h2>Scorciatoie</h2>${sc.map(c => `<a class="voce" href="#${c.id}" data-sc="${c.id}">${voceScorciatoia(c)}</a>`).join('')}` : ''}
<h2 style="margin-bottom:12px">Capitoli</h2>
${Z.CAPITOLI.map((t, i) => { const v = Z.C.filter(c => c.cap === i + 1 && accesa(c)); return v.length ? `<details class="cap" data-cap="${i + 1}"${S.ui.cap.includes(i + 1) ? ' open' : ''}><summary><h3>${i + 1}. ${t}</h3><p class="nomi">${v.map(c => c.n).join(' · ')}</p></summary>${v.map(c => `<a href="#${c.id}">${c.n}</a>`).join('')}</details>` : ''; }).join('')}
<h2>Altro</h2>
<a class="voce" href="#attrezzatura"><b>Attrezzatura</b><span>Flash, modificatori e misure salvate</span></a>
<a class="voce" href="#preferenze"><b>Impostazioni</b><span>${promemoria ? (giorni === null ? 'Non hai ancora salvato un backup' : `Ultimo backup ${giorni} giorni fa`) : ANTEPRIMA ? 'Schede da tenere accese' : 'Schede da tenere accese, backup'}</span></a>`;
    segnaCorrente();
  }
  const segnaCorrente = () => { const r = qui(); $$('#casa a[href^="#"]').forEach(a => a.getAttribute('href') === '#' + r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); };
  // Mentre scorri una ghiera cambiano solo i valori, non la struttura.
  function aggCasa() {
    if (!largo.matches && rotta()) return;
    $('#attivo').innerHTML = neroSet();
    $$('#casa [data-sc]').forEach(a => { a.innerHTML = voceScorciatoia(scheda(a.dataset.sc)); });
  }

  /* ---------- Contesto della pagina aperta ---------- */
  // sc = scheda, oppure null nelle pagine; k = calcolo in corso (valori, campi, risposta).
  let ctx = null;
  function calcola() {
    if (!ctx.sc) { ctx.x = S.x; ctx.campi = ctx.fai(S.x); return; }
    const id = ctx.sc.id, una = im => Z.calcola(ctx.sc, S.x, S.l[id], S.ui.cerca[id], im, S.att);
    let k; try { k = una(S.ui.imposto); } catch (e) { delete S.l[id]; delete S.ui.cerca[id]; k = una(S.ui.imposto); }
    ctx.x = k.x; ctx.r = k.r; ctx.c = k.c; ctx.inc = k.inc;
    ctx.campi = k.campi.filter(f => f.sta || (f.c || f.k) !== k.c);
  }
  const leggi = k => k[0] === '.' ? ctx.x[k.slice(1)] : S.x[k];
  function scrivi(k, v) { if (k[0] === '.') (S.l[ctx.sc.id] = S.l[ctx.sc.id] || {})[k.slice(1)] = v; else S.x[k] = v; }

  /* ---------- Ghiere ---------- */
  const FR = { 10: '⅓', 15: '½', 20: '⅔' };
  function ghiera(f) {
    const n = f.k.replace('.', ''), g = f.t === 'lab' ? 'lab' : f.g || n[0], letta = ctx.sc && ctx.sc.met ? S.ui.leggoM : S.ui.leggo;
    const s = g === 'Z' && letta === 'decimi' ? 'terzi' : Z.scala(g, letta), dec = s === 'decimi', resto = u => ((u % 30) + 30) % 30;
    const [a, b] = f.da !== undefined ? [f.da, f.a] : g === 'E' ? [-180, 600] : g === 'Z' ? [0, f.a || 300] : Z.ENTRO[g] || [0, 0], v = () => M.griglia(a, b, s);
    switch (g) {
      case 'N': return { v: v(), t: u => 'f/' + M.nomeN(u), l: u => dec && u % 30 ? '' : M.nomeN(u), w: dec ? 15 : 56 };
      case 'T': return { v: v(), t: M.nomeT, l: M.nomeT, w: 66 };
      case 'I': return { v: v(), t: u => 'ISO ' + M.nomeI(u), l: M.nomeI, w: 60 };
      case 'P': return { v: v(), t: M.nomeP, l: u => resto(u) ? M.nomeP(u).split(' ')[1] : M.nomeP(u), w: 58 };
      case 'S': return { v: v(), t: f.tx || (u => M.nomeS(u) + ' stop'), l: u => dec && u % 30 ? '' : M.nomeS(u), w: dec ? 15 : 52 };
      case 'E': return { v: v(), t: u => 'EV ' + M.nomeE(u), l: u => u % 30 ? (dec ? '' : FR[Math.abs(u % 30)]) : M.nomeE(u), w: dec ? 15 : 44 };
      case 'Z': return { v: v(), t: u => Z.nomeZ(u / 30).replace(/^z/, 'Z') + ', ' + Z.zL(u / 30), l: u => u % 30 ? FR[u % 30] : Z.ROM[u / 30], w: 46 };
      case 'F': return { v: Z.FOCALI, t: x => x + ' mm', l: x => x, w: 60 };
      case 'ng': return { v: Array.from({ length: 76 }, (_, i) => i + 5), t: x => M.nf(x, 0), l: x => x % 5 ? '' : x, w: 15 };
      case 'z': { const fl = f.fl || (n === 'zgx' ? 'gx' : 'sb'); return { v: Z.FLASH[fl].z, t: x => x + ' mm', l: x => x, w: 58, piu: x => `numero guida ${gnTxt(fl, x)}` }; }
      case 'lab': return { v: Array.from({ length: 101 }, (_, i) => i), t: x => Z.lab(x), l: x => x % 10 ? '' : x, w: 12 };
      default: return { v: f.v, t: f.tx, l: f.e || f.tx, w: 66 };
    }
  }
  const gnTxt = (f, z) => { const g = Z.gnNudo(f, z, S.att), mis = S.att.gn[f + '|' + z]; return f === 'gx' && z !== 200 && !mis ? 'circa ' + Math.round(g) : Z.tr(M.nf(g, 1)); };
  const vicinoA = (v, x) => v.reduce((m, y, i) => Math.abs(y - x) < Math.abs(v[m] - x) ? i : m, 0);
  function testo(f, g) {
    const v = leggi(f.k);
    if (f.t === 'lab') return '';
    if (g.piu) return `<small class="piu">${g.piu(v)}</small> ${g.t(v)}`;
    if (f.da0) { const b = leggi(f.da0); return b === v ? `<small>resta</small> ${g.t(v)}` : `<small>da ${g.t(b)} a</small> ${g.t(v)}`; }
    return g.t(v);
  }

  /* ---------- Pezzi dell'interfaccia ---------- */
  const SCALE = [['interi', 'stop interi'], ['mezzi', 'mezzi stop'], ['terzi', 'terzi di stop'], ['decimi', 'decimi di stop']];
  const bCerca = f => { const c = f.c || f.k; return ctx.inc && ctx.inc.includes(c) && c !== ctx.c ? `<button class="cerca" data-a="cerca" data-v="${c}" aria-label="Cerca: ${esc(f.l)}">Cerca</button>` : ''; };
  const uK = f => (f.k[0] === '.' ? ctx.sc.id : '') + f.k, unita = f => S.ui.u[uK(f)] || (f.t === 'dist2' || f.passo >= .1 ? 'm' : 'cm');
  const val = (k, u) => { const v = leggi(k); return u === 'cm' ? Z.tr(M.nf(v * 100, 1)) : M.nf(v); };
  const mcm = (f, i) => `<div class="seg" role="group" aria-label="Unità">${['m', 'cm'].map(u => `<button data-a="unita" data-i="${i}" data-v="${u}" aria-pressed="${unita(f) === u}">${u}</button>`).join('')}</div>`;
  const inp = (i, k, v, l, altro = '') => `<input class="in" id="i-${i}${altro ? '-' + k.replace('.', '') : ''}" data-i="${i}" data-k="${k}" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${v}" aria-label="${esc(l)}"${altro}>`;
  function campo(f, i) {
    const testa = (extra = '') => { const b = bCerca(f); return `<div class="rh${b ? ' con' : ''}"><span class="et" data-l="${i}">${esc(f.l)}</span>${extra}${b}</div>`; };
    switch (f.t) {
      case 'tit': return `<p class="tit">${esc(f.l)}</p>`;
      case 'nota': return `<div class="row">${testa()}</div>`;
      case 'ghiera': case 'lab': {
        const v = leggi(f.k);
        if (f.opz && v === null) return `<button class="agg" data-a="aggiungi" data-i="${i}">${f.opz}</button>`;
        const g = ghiera(f), n = vicinoA(g.v, v); f.gh = g;
        const mostra = f.t === 'lab' ? inp(i, f.k, Z.tr(M.nf(v, 1)), f.l, ' ') : `<span class="rv" data-rv="${i}">${testo(f, g)}</span>`;
        return `<div class="row">${testa(mostra + (f.opz ? `<button class="cerca" data-a="togli" data-i="${i}">Togli</button>` : ''))}
<div class="rw" style="--w:${g.w}px"><div class="ring" data-i="${i}" role="slider" tabindex="0" aria-label="${esc(f.l)}" aria-valuemin="0" aria-valuemax="${g.v.length - 1}" aria-valuenow="${n}" aria-valuetext="${esc(g.t(v))}">${g.v.map((u, j) => `<button tabindex="-1" data-a="tacca"${j === n ? ' class="on"' : ''}>${g.l(u)}</button>`).join('')}</div></div></div>`;
      }
      case 'dist': return `<div class="row">${testa()}<div class="dist"><button data-a="passo" data-i="${i}" data-v="-1" aria-label="Meno">−</button>${inp(i, f.k, val(f.k, unita(f)), f.l)}<button data-a="passo" data-i="${i}" data-v="1" aria-label="Più">+</button>${mcm(f, i)}</div></div>`;
      case 'dist2': return `<div class="row">${testa()}<div class="dist">${inp(i, f.k, val(f.k, unita(f)), 'Nitido da', ' ')}<span>a</span>${inp(i, f.k2, val(f.k2, unita(f)), 'Nitido fino a', ' ')}${mcm(f, i)}</div></div>`;
      case 'num': return `<div class="row">${testa()}<div class="dist"><button data-a="passo" data-i="${i}" data-v="-1" aria-label="Meno">−</button>${inp(i, f.k, Z.tr(M.nf(leggi(f.k), 2)), f.l)}<button data-a="passo" data-i="${i}" data-v="1" aria-label="Più">+</button></div></div>`;
      case 'labs': return `<div class="row"><p class="et" style="font-size:15px">${esc(f.l)}</p><div class="serie">${f.v.map(([k, l]) => `<label>${l}${inp(i, k, leggi(k) === null ? '' : Z.tr(M.nf(leggi(k), 1)), 'L*, ' + l, ' placeholder="L*"')}</label>`).join('')}</div></div>`;
      case 'seg': return `<div class="blk">${f.et ? `<span class="lab">${esc(f.l)}</span>` : ''}<div class="seg" role="group" aria-label="${esc(f.l)}">${f.v.map(([v, t], j) => `<button data-a="scegli" data-i="${i}" data-v="${j}" aria-pressed="${leggi(f.k) === v}">${esc(t)}</button>`).join('')}</div></div>`;
      case 'sel': return `<div class="blk"><div class="rh"><label class="lab" for="s-${i}">${esc(f.l)}</label>${bCerca(f)}</div><select id="s-${i}" data-i="${i}">${f.v.map(([v, t], j) => `<option value="${j}"${leggi(f.k) === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
      case 'chips': return `<div class="blk"><span class="lab">${esc(f.l)}</span><div class="chips">${f.v.map(([v, t, d], j) => `<button data-a="filtro" data-i="${i}" data-v="${j}" aria-pressed="${leggi(f.k).includes(v)}">${t}<small>${d}</small></button>`).join('')}</div></div>`;
      case 'sw': return `<div class="riga-sw"><span>${esc(f.l)}<small>${esc(f.s)}</small></span><label class="sw"><input type="checkbox" data-i="${i}" aria-label="${esc(f.l)}"${leggi(f.k) ? ' checked' : ''}><span></span></label></div>`;
    }
    return '';
  }
  const selScala = (k, l) => `<div><label class="lab" for="${k}">${l}</label><select id="${k}" data-scala="${k}">${SCALE.map(([v, t]) => `<option value="${v}"${S.ui[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  function scale() {
    const legge = ctx.campi.some(f => f.t === 'ghiera' && 'NTIPSEZ'.includes(f.g || f.k.replace('.', '')[0]) && f.g !== 'z');
    const h = (legge ? selScala(ctx.sc && ctx.sc.met ? 'leggoM' : 'leggo', 'Leggo in') : '') + (ctx.sc && !ctx.sc.fissa ? selScala('imposto', 'Imposto in') : '');
    return h ? `<div class="blk"><div class="duo">${h}</div></div>` : '';
  }

  /* ---------- Scala della risposta: indice fermo al centro, fascia chiara = margine ---------- */
  const PX = 86, VIS = 4.4;
  const RIGHE_D = [.01, .02, .03, .05, .07, .1, .15, .2, .3, .4, .5, .6, .8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 50, 80].map(d => ({ p: 2 * M.L(d), l: d < 1 ? Math.round(d * 100) + ' cm' : String(d).replace('.', ',') + ' m' }));
  function tacche(sc) {
    if (sc.k === 'd') return RIGHE_D;
    const c = Math.round(sc.pos * 30), lim = { N: [0, 390], P: [-210, 0], I: [0, 180], T: [-150, 390], L: [0, 300] }[sc.k] || [-9000, 9000];
    const nome = { N: M.nomeN, P: M.nomeP, I: M.nomeI, T: M.nomeT, S: M.nomeS, E: M.nomeE, L: u => { const l = M.aL(M.daZona(u / 30)); return Z.ROM[u / 30] + (l > 100 ? '' : ` · ${Math.round(l)}`); } }[sc.k];
    const s = sc.k === 'L' ? 'terzi' : Z.scala(sc.k, sc.s || S.ui.imposto);
    return M.griglia(Math.max(lim[0], c - 140), Math.min(lim[1], c + 140), s).map(u => ({ p: u / 30, l: u % 30 && u !== sc.u ? '' : nome(u), s: u === sc.u }));
  }
  function disegnaScala(sc) {
    if (!sc) return '';
    if (sc.k === 'riga') return righello(sc);
    const x = p => `calc(50% + ${((p - sc.pos) * PX).toFixed(1)}px)`, lo = sc.lo || 0, hi = sc.hi || 0, tt = tacche(sc), scelta = tt.find(t => t.s);
    // Vicino alla tacca scelta le altre scritte si tolgono di mezzo.
    return `<div class="sc" aria-hidden="true">${hi > lo ? `<span class="bd" style="left:${x(sc.pos + lo)};width:${((hi - lo) * PX).toFixed(1)}px"></span>` : ''}${tt.filter(t => Math.abs(t.p - sc.pos) < VIS).map(t => {
      const muta = scelta && t !== scelta && Math.abs(t.p - scelta.p) * PX < 48;
      return `<i class="${t.s ? 's' : t.l ? 'f' : ''}" style="left:${x(t.p)}"></i>${t.l && !muta ? `<b class="${t.s ? 's' : ''}" style="left:${x(t.p)}">${t.l}</b>` : ''}`;
    }).join('')}<span class="ix"></span></div>`;
  }
  // Righello in millimetri: la fascia piena è quello che resta nitido.
  function righello({ c, lo, hi, m, mm }) {
    const mezza = Math.max(c - lo, isFinite(hi) ? hi - c : c - lo, 1e-6), px = 96 / mezza, p = [-3, -2, -1, 0, 1, 2, 3, 4].flatMap(e => [1, 2, 5].map(q => q * 10 ** e)).find(q => q * px >= 54) || 5e4;
    const et = v => { if (m) return M.nf(v / 1000, p < 10 ? 3 : p < 100 ? 2 : p < 1000 ? 1 : 0) + ' m'; const a = Math.abs(v); return a < p / 2 ? 'fuoco' : hi - lo < 20 ? M.nf(a, p < 1 ? (p < .1 ? 2 : 1) : 0) + ' mm' : M.nf(a / 10, p < 10 ? 1 : 0) + ' cm'; };
    const o = []; for (let i = -8; i <= 8; i++) { const v = mm ? c + i * p : (Math.round(c / p) + i) * p, x = (v - c) * px; if (Math.abs(x) < 420 && (mm || v >= 0)) o.push([x, et(v)]); }
    return `<div class="sc" aria-hidden="true"><span class="bd pieno" style="left:calc(50% - ${((c - lo) * px).toFixed(1)}px);width:${isFinite(hi) ? ((hi - lo) * px).toFixed(1) + 'px' : '100%'}"></span>${o.map(([x, t]) => `<i class="f" style="left:calc(50% + ${x.toFixed(1)}px)"></i><b style="left:calc(50% + ${x.toFixed(1)}px)">${t}</b>`).join('')}<span class="ix"></span></div>`;
  }

  /* ---------- Risposta ---------- */
  const pari = (a, b) => num(a) && num(b) ? Math.abs(a - b) < .0006 : a === b;
  const serve = u => u && Object.entries(u).some(([k, v]) => !pari(S.x[k], v));
  const giaSalvata = s => { const a = s.d ? S.att[s.k][s.d] : S.att[s.k]; return s.v === null ? a === undefined || a === null : typeof s.v === 'object' ? JSON.stringify(a) === JSON.stringify(s.v) : pari(a, s.v) && (!s.m || S.att.dove[s.k + '|' + s.d] === s.m); };
  function nero() {
    const r = ctx.r, b = r.salva ? (giaSalvata(r.salva) ? (r.salva.v === null ? '' : '<button class="usa" disabled>Misura salvata</button>') : `<button class="usa" data-a="misura">${r.salva.forse ? 'Salva lo stesso' : 'Salva la misura'}</button>`) : serve(r.usa) ? `<button class="usa" data-a="usa">${r.usaL || 'Usa nel set'}</button>` : '';
    return `<div class="cima"><span class="set">${ctx.sc.set.length ? 'Set ' + tx(setTxt(ctx.sc.set)) : ''}</span>${b}</div><p class="et">${tx(r.l)}</p><div class="vv"><p class="big${r.big.length > 8 ? ' lungo' : ''}">${tx(r.big)}</p><p class="res">${tx(r.res)}</p></div>${disegnaScala(r.sc)}<p class="nt">${tx(r.nt)}</p>`;
  }
  const tabella = () => { const r = ctx.r; return r.tab && r.tab.length ? `${r.tabL ? `<h2>${tx(r.tabL)}</h2>` : ''}${r.tab.map(([a, b, u], j) => u ? `<button class="tr" data-a="coppia" data-v="${j}"><span>${tx(a)}</span><span>${tx(b)}</span></button>` : `<div class="tr"><span>${tx(a)}</span><span>${tx(b)}</span></div>`).join('')}` : ''; };
  const toccata = () => ctx.sc && S.l[ctx.sc.id] && Object.keys(S.l[ctx.sc.id]).some(k => k !== 'fase' && k !== 'modo');
  const corpo = () => ctx.campi.map(campo).join('') + scale() + (ctx.sc ? `<button class="agg" data-a="riparti"${toccata() ? '' : ' hidden'}>Azzera questa scheda</button>` : '');

  function paginaScheda(sc) {
    ctx = { sc }; S.ui.ultima = sc.id; calcola();
    const altre = Z.C.filter(c => c.cap === sc.cap && c !== sc && accesa(c)), st = S.ui.stelle.includes(sc.id);
    $('#vista').innerHTML = `<header class="testa"><button class="ico indietro" data-a="indietro" aria-label="Tutte le schede">${ICO.indietro}</button><div><p>${sc.cap}. ${Z.CAPITOLI[sc.cap - 1]}, §${sc.p}</p><h1>${sc.n}</h1></div><button class="ico" data-a="stella" aria-pressed="${st}" aria-label="Fra le scorciatoie">${ICO.stella}</button></header>
<div class="sch"><div class="dx"><div class="ans" id="ans">${nero()}</div><div class="tab" id="tab">${tabella()}</div></div><div class="campi" id="campi">${corpo()}</div></div>
${altre.length ? `<nav class="altre" aria-label="Stesso capitolo"><h2>Nello stesso capitolo</h2>${altre.map(c => `<a href="#${c.id}">${c.n}</a>`).join('')}</nav>` : ''}`;
    posa();
  }

  /* ---------- Pagine ---------- */
  const testata = (t, sotto = '') => `<header class="testa"><button class="ico indietro" data-a="indietro" aria-label="Indietro">${ICO.indietro}</button><div>${sotto ? `<p>${sotto}</p>` : ''}<h1>${t}</h1></div></header>`;
  const R = (k, l, o) => ({ t: 'ghiera', k, l, ...o }), D = (k, l, passo) => ({ t: 'dist', k, l, passo }), T = l => ({ t: 'tit', l });
  const campiSet = x => [T('Esposizione'), R('N', 'Diaframma'), R('T', 'Tempo'), R('I', 'ISO'),
    T('Luce'), { t: 'seg', k: 'flash', l: 'Flash', v: [['sb', 'SB-700'], ['gx', 'Godox TT685N'], ['ng', 'Numero guida']] },
    ...(x.flash === 'ng' ? [R('ng', 'Numero guida a ISO 100', { g: 'ng' })] : [{ t: 'sel', k: 'mod', l: 'Sul flash', v: Object.keys(Z.MOD).map(m => [m, Z.nomeMod(m, S.att)]) }, ...(x.mod === 'nudo' ? [R('z' + x.flash, 'Zoom sul display', { g: 'z' })] : [])]),
    R('P', 'Potenza'), D('d', 'Luce–soggetto', .1), D('ds', 'Soggetto–sfondo', .1),
    T('Inquadratura'), R('F', 'Focale', { g: 'F' }), D('s', 'Obiettivo–soggetto', .1), D('W', 'Lato lungo inquadrato', .01), D('D', 'Profondità dell\'oggetto', .01), { t: 'seg', k: 'cr', l: 'Deve reggere', et: 1, v: [['intera', 'Immagine intera'], ['cento', 'Controllo al 100%']] }];
  const data = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  // Tutto quello che è stato misurato, in un elenco solo: serve a vederlo e a toglierlo.
  function misure() {
    const a = S.att, o = [], fl = k => Z.FLASH[k.split('|')[0]].n, md = m => Z.nomeMod(m, a), segno = v => (v > 0 ? '+' : v < 0 ? '−' : '') + M.nf(Math.abs(v));
    for (const k in a.gn) { const [f, z] = k.split('|'); o.push([`${fl(k)}, zoom ${z}`, `Numero guida ${Z.misurato(Z.tr(M.nf(a.gn[k], 1)), 'gn|' + k, a)}, di partenza ${Z.tr(M.nf(Z.gnDich(f, +z), 1))}`, ['gn', k]]); }
    for (const k in a.gm) o.push([`${fl(k)}, ${md(k.split('|')[1]).toLowerCase()}`, `Numero guida ${Z.misurato(Z.tr(M.nf(a.gm[k], 1)), 'gm|' + k, a)}`, ['gm', k]]);
    for (const k in a.per) o.push([`${md(k.split('|')[1])}, ${fl(k)}`, `Toglie ${Z.misurato(Z.st(a.per[k]), 'per|' + k, a)}`, ['per', k]]);
    for (const k in a.ar) o.push([md(k), `La luce nasce ${Z.fd(a.ar[k])} più indietro`, ['ar', k]]);
    if (a.hss !== null) o.push(['Godox in HSS', `Perde ${Z.st(a.hss)} a 1/250`, ['hss']]);
    if (a.inc !== null) o.push(['Sekonic e D7000', `Esposizione ${segno(a.inc)} in Lightroom`, ['inc']]);
    if (a.spot !== null) o.push(['Spot della D7000', `Esposizione ${segno(a.spot)} in Lightroom`, ['spot']]);
    if (a.ott) o.push(['Ottiche', Object.keys(Z.LENTI).filter(k => k !== a.ott.rif && num(a.ott[k])).map(k => `${Z.LENTI[k]} ${Math.abs(a.ott[k]) < .015 ? 'uguale' : Z.sg(a.ott[k])}`).join(', ') + ` rispetto al ${Z.LENTI[a.ott.rif]}`, ['ott']]);
    return o;
  }
  // Che cosa migliora ogni misura.
  const DA_MISURARE = [['misura', 'Toglie il mezzo stop di margine alla scheda Flash'], ['perdita', 'Luce mangiata da softbox, ombrello, parabola e cono'], ['origine', 'Precisione quando la luce è a meno di un metro'], ['hss', 'Quanto perde il Godox sopra 1/250'], ['taratura', 'Una correzione fissa di esposizione in Lightroom'], ['offset', 'La stessa correzione, per lo spot della D7000'], ['ottiche', 'Differenze di luce a pari diaframma']];
  const link = ([id, t]) => `<a class="voce" href="#${id}"><b>${scheda(id).n}</b><span>${t}</span></a>`;
  const PAGINE = {
    set() {
      ctx = { sc: null, fai: campiSet }; calcola();
      $('#vista').innerHTML = `${testata('Set attivo', 'I valori che ogni scheda riceve')}<div class="pag"><div id="campi">${corpo()}</div><button class="btn" data-a="salva-set">Salva il set</button><a class="btn sec" href="#salvati" style="text-decoration:none">Set salvati</a><button class="agg" data-a="set-zero" style="margin-top:8px">Torna ai valori di partenza</button></div>`;
      posa();
    },
    salvati() {
      ctx = null;
      $('#vista').innerHTML = `${testata('Set salvati')}<div class="pag">${S.set.length ? [...S.set].sort((a, b) => b.data - a.data).map(e => `<article class="salvato"><b>${esc(e.nome)}</b><button class="cerca" data-a="apri-set" data-v="${esc(e.id)}">${e.id === S.da && !mosso() ? 'Aperto' : 'Apri'}</button><p>${tx(espTxt(e.x))}<br>${tx(luceTxt(e.x))}${e.nota ? `<br>${esc(e.nota)}` : ''}<br>${data(e.data)}</p><div class="az"><button class="agg" data-a="rinomina" data-v="${esc(e.id)}">Nome e nota</button><button class="agg rosso" data-a="elimina-set" data-v="${esc(e.id)}">Elimina</button></div></article>`).join('') : '<p class="muto">Ancora nessuno. Salva il set attivo con un nome: ritrovi diaframma, tempo, ISO, luce, distanze e le letture scritte nelle schede.</p>'}<button class="btn" data-a="salva-set">Salva il set attivo</button></div>`;
    },
    attrezzatura() {
      ctx = null; const a = S.att, m = misure();
      const cmIn = (k, l, v, u) => `<div class="riga-sw"><span>${l}</span><input class="in" style="flex:0 0 84px" data-att="${k}" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${v}" aria-label="${l}"><span class="muto" style="flex:0 0 26px">${u}</span></div>`;
      $('#vista').innerHTML = `${testata('Attrezzatura', 'D7000, SB-700, TT685N, Sekonic L-308X')}<div class="pag">
<h2>Misure salvate</h2>${m.length ? m.map(([t, d, v]) => `<div class="mis"><b>${tx(t)}</b><p>${tx(d)}</p><button class="cerca" data-a="togli-misura" data-v="${esc(JSON.stringify(v))}" aria-label="Togli: ${esc(t)}">Togli</button></div>`).join('') : '<p class="muto">Per ora l\'app lavora con i numeri dichiarati e con perdite di partenza. Ogni misura che salvi prende il loro posto e stringe il margine.</p>'}
<h2>Da misurare</h2>${DA_MISURARE.map(link).join('')}
<h2>Griglie della parabola</h2><p class="muto piccolo">I gradi scritti sulla griglia. Servono per il cerchio di luce e per la perdita di partenza.</p>${a.gr.map((g, i) => cmIn('gr' + i, ['Prima', 'Seconda', 'Terza'][i] + ' griglia', Z.tr(M.nf(g, 1)), '°')).join('')}
<h2>Softbox</h2><p class="muto piccolo">Con il diffusore interno montato perdono circa mezzo stop in più.</p>${[['s80', 'Softbox 80×80'], ['s40', 'Softbox 40×40']].map(([k, l]) => `<div class="blk"><span class="lab">${l}</span><div class="seg" role="group" aria-label="${l}">${[[1, 'Un telo'], [2, 'Due teli']].map(([v, t]) => `<button data-a="teli" data-v="${k}:${v}" aria-pressed="${a.teli[k] === v}">${t}</button>`).join('')}</div></div>`).join('')}
<h2>Diametri</h2><p class="muto piccolo">Decidono la morbidezza dell'ombra. Questi due sono di partenza: misurali con il metro.</p>${cmIn('par', 'Parabola', Z.tr(M.nf(Z.lato('par', a) * 100, 1)), 'cm')}${cmIn('con', 'Cono, bocca', Z.tr(M.nf(Z.lato('con', a) * 100, 1)), 'cm')}</div>`;
    },
    preferenze() {
      ctx = null;
      const accese = Z.C.filter(accesa).length;
      $('#vista').innerHTML = `${testata('Impostazioni')}<div class="pag">
${ANTEPRIMA ? '<p class="muto piccolo">Questa è un\'anteprima. Backup su file e uso offline ci sono nell\'app installata.</p>' : `<h2>Backup</h2><p class="muto piccolo">I dati stanno solo su questo dispositivo: iPhone e Mac hanno archivi separati. ${S.ultimoBackup ? `Ultimo backup il ${data(S.ultimoBackup)}.` : 'Nessun backup ancora salvato.'}</p>
<button class="btn" data-a="backup">Salva backup</button><label class="btn sec">Ripristina da backup<input type="file" accept=".json,application/json,text/plain" hidden data-restore></label>`}
<h2>Schede accese</h2><p class="muto piccolo" id="accese">${accese} su ${Z.C.length}. Quelle spente spariscono dall'elenco, senza perdere niente.</p>
${Z.CAPITOLI.map((t, i) => `<h2 style="font-size:15px;margin:22px 0 0">${i + 1}. ${t}</h2>${Z.C.filter(c => c.cap === i + 1).map(c => `<div class="riga-sw"><span>${c.n}</span><label class="sw"><input type="checkbox" data-accesa="${c.id}" aria-label="${c.n}"${accesa(c) ? ' checked' : ''}><span></span></label></div>`).join('')}`).join('')}
<p class="muto piccolo" style="margin-top:28px">Versione ${VERSIONE}</p></div>`;
    }
  };

  /* ---------- Disegno ---------- */
  function pagina() { const r = qui(), sc = scheda(r); if (sc) paginaScheda(sc); else if (PAGINE[r]) PAGINE[r](); else { ctx = null; $('#vista').innerHTML = ''; } }
  function disegna() { $('#app').dataset.v = rotta() ? 'dentro' : 'casa'; casa(); pagina(); }
  // Rimette le ghiere sul loro valore. «attiva» distingue il dito dagli spostamenti fatti dal programma.
  function posa(tranne) {
    $$('#campi .ring').forEach(r => { if (r === tranne) return; const f = ctx.campi[r.dataset.i], i = vicinoA(f.gh.v, leggi(f.k)); r._attiva = false; r.scrollLeft = i * f.gh.w; segna(r, f, i); });
  }
  function segna(r, f, i) { const on = r.querySelector('.on'), n = r.children[i]; if (on !== n) { if (on) on.classList.remove('on'); if (n) n.classList.add('on'); } r.setAttribute('aria-valuenow', i); r.setAttribute('aria-valuetext', f.gh.t(leggi(f.k))); }
  const firma = () => ctx.campi.map(f => [f.t, f.k, f.k2, f.g, f.da, f.a, f.fl, (f.v || []).join(), f.opz ? leggi(f.k) === null : '', ['ghiera', 'lab', 'dist', 'dist2', 'num', 'nota'].includes(f.t) ? '' : f.l].join('|')).join('§') + [ctx.c, ...(ctx.inc || [])];
  // Dopo un cambio di valore: ridisegna la risposta e i testi; i campi solo se è cambiata la loro struttura.
  function aggiorna(ring, attivo) {
    const f0 = firma(); calcola();
    if (firma() !== f0) { $('#campi').innerHTML = corpo(); posa(); }
    else {
      ctx.campi.forEach((f, i) => {
        if (f.t === 'ghiera' || f.t === 'lab') f.gh = ghiera(f);
        const l = $(`#campi [data-l="${i}"]`); if (l && l.textContent !== f.l) l.textContent = f.l;
        const v = $(`#campi [data-rv="${i}"]`); if (v && f.gh) v.innerHTML = testo(f, f.gh);
        $$(`#campi input[data-i="${i}"][data-k]`).forEach(e => { if (e !== attivo) e.value = scritto(f, e.dataset.k); });
        if (f.t === 'seg') $$(`#campi [data-a="scegli"][data-i="${i}"]`).forEach((b, j) => b.setAttribute('aria-pressed', leggi(f.k) === f.v[j][0]));
      });
      posa(ring);
      const rip = $('[data-a="riparti"]'); if (rip) rip.hidden = !toccata();
    }
    if (ctx.sc) { $('#ans').innerHTML = nero(); $('#tab').innerHTML = tabella(); }
    aggCasa(); salva();
  }
  const scritto = (f, k) => { const v = leggi(k); return f.t === 'lab' || f.t === 'labs' ? (v === null ? '' : Z.tr(M.nf(v, 1))) : f.t === 'num' ? Z.tr(M.nf(v, 2)) : val(k, unita(f)); };
  function metti(r, i) {
    const f = ctx.campi[r.dataset.i], g = f.gh; i = tra(i, 0, g.v.length - 1);
    if (r.children[i] === r.querySelector('.on') && vicinoA(g.v, leggi(f.k)) === i) return;
    scrivi(f.k, g.v[i]); aggiorna(r); const r2 = $(`#campi .ring[data-i="${r.dataset.i}"]`); if (r2 && ctx.campi[r2.dataset.i].gh) segna(r2, ctx.campi[r2.dataset.i], i);
  }
  const dolce = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const vai = (r, i) => { const g = ctx.campi[r.dataset.i].gh; r._attiva = true; r.scrollTo({ left: tra(i, 0, g.v.length - 1) * g.w, behavior: dolce() }); };
  const indice = r => Math.round(r.scrollLeft / ctx.campi[r.dataset.i].gh.w);

  /* ---------- Set salvati ---------- */
  function chiediSet(e) {
    const o = e || aperto();
    foglio(`<h2>${e ? 'Nome e nota' : 'Salva il set'}</h2><div><label class="lab" for="f-nome">Nome</label><input id="f-nome" maxlength="80" autocomplete="off" enterkeyhint="done" value="${o ? esc(o.nome) : ''}" placeholder="Flacone, fondo nero"></div><div><label class="lab" for="f-nota">Nota</label><textarea id="f-nota" maxlength="600" placeholder="Bandiera a sinistra, pannello argento sotto">${o ? esc(o.nota) : ''}</textarea></div><button type="button" class="btn" data-a="fatto">${!e && o ? 'Salva come nuovo set' : 'Salva'}</button>${!e && o ? `<button type="button" class="btn sec" data-a="aggiorna-set">Aggiorna «${esc(o.nome)}»</button>` : ''}<button type="button" class="agg" data-a="chiudi" style="text-align:center">Chiudi</button>`, f => {
      const nome = f.querySelector('#f-nome').value.trim(), nota = f.querySelector('#f-nota').value.trim();
      if (!nome) { f.querySelector('#f-nome').focus(); return false; }
      if (e) conAnnulla('Set aggiornato', () => { e.nome = nome; e.nota = nota; });
      else conAnnulla('Set salvato', () => { const id = 's' + Date.now().toString(36); S.set.push({ id, nome, nota, data: Date.now(), x: copia(S.x), l: copia(S.l) }); S.da = id; });
    });
  }

  /* ---------- Backup ---------- */
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function scarica(blob, nome) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  // iPhone: foglio Condividi, poi Salva su File. Mac: finestra Salva con nome dove il browser la offre, altrimenti Download.
  async function salvaBackup() {
    const d = new Date(), p = n => String(n).padStart(2, '0'), nome = `Illuminotecnica_backup_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify({ app: 'illuminotecnica', ...S }, null, 1)], { type: 'application/json' });
    const fatto = t => { S.ultimoBackup = Date.now(); salva(); disegna(); toast(t); };
    if (isIOS) for (const type of ['application/json', 'text/plain']) {
      const file = new File([blob], nome, { type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); fatto('Backup salvato'); } catch (e) { if (e.name !== 'AbortError') toast('Salvataggio non riuscito'); } return; }
    }
    if (window.showSaveFilePicker) {
      try { const h = await window.showSaveFilePicker({ suggestedName: nome, types: [{ description: 'Backup Illuminotecnica', accept: { 'application/json': ['.json'] } }] }), w = await h.createWritable(); await w.write(blob); await w.close(); fatto('Backup salvato'); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    scarica(blob, nome); fatto('Backup salvato in Download');
  }
  function ripristina(file) {
    const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result); if (d.app !== 'illuminotecnica' || !d.x) throw 0; conAnnulla('Backup ripristinato', () => { S = pulisci(d); }); } catch (e) { toast('Questo file non è un backup di Illuminotecnica'); } };
    r.readAsText(file);
  }

  /* ---------- Comandi ---------- */
  // Applica valori al set. Le letture già fatte restano ferme, i valori «dopo» tornano a seguire il set.
  function applica(u, r = {}) {
    Object.assign(S.x, u); const id = ctx.sc && ctx.sc.id, l = S.l[id] = { ...S.l[id], ...(r.poi || {}) };
    if (r.reset) for (const k in ctx.sc.loc) { const b = ctx.sc.loc[k]; if (typeof b === 'string' && b[0] === '=' && !(r.poi && k in r.poi)) delete l[k]; else if (k === 'x' || k === 'ev') l[k] = 0; }
  }
  const fermaA = (el, a) => { const { i, v } = el.dataset; const n = $(`#campi [data-a="${a}"]${i !== undefined ? `[data-i="${i}"]` : ''}${v !== undefined ? `[data-v="${v}"]` : ''}`); if (n) n.focus({ preventScroll: true }); };
  const AZ = {
    annulla() { if (prima) { S = pulisci(JSON.parse(prima)); prima = null; salva(); disegna(); } $('.toast')?.remove(); },
    fuori(el, e) { if (e.target === el) $('#fogli form')._via(); }, chiudi() { $('#fogli form')._via(); }, fatto() { $('#fogli form')._ok(); },
    indietro() { if (daCasa) history.back(); else vaiA(''); },
    stella(el) { const id = ctx.sc.id, a = S.ui.stelle, si = !a.includes(id); S.ui.stelle = si ? [...a, id] : a.filter(x => x !== id); el.setAttribute('aria-pressed', si); salva(); casa(); toast(si ? 'Aggiunta alle scorciatoie' : 'Tolta dalle scorciatoie'); },
    cerca(el) { S.ui.cerca[ctx.sc.id] = el.dataset.v; calcola(); $('#campi').innerHTML = corpo(); posa(); $('#ans').innerHTML = nero(); $('#tab').innerHTML = tabella(); aggCasa(); salva(); },
    scegli(el) { const f = ctx.campi[el.dataset.i]; scrivi(f.k, f.v[el.dataset.v][0]); aggiorna(); fermaA(el, 'scegli'); },
    filtro(el) { const f = ctx.campi[el.dataset.i], v = f.v[el.dataset.v][0], a = leggi(f.k), n = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; scrivi(f.k, n); el.setAttribute('aria-pressed', n.includes(v)); aggiorna(); },
    unita(el) { const f = ctx.campi[el.dataset.i]; S.ui.u[uK(f)] = el.dataset.v; $$(`#campi [data-a="unita"][data-i="${el.dataset.i}"]`).forEach(b => b.setAttribute('aria-pressed', b === el)); $$(`#campi input[data-i="${el.dataset.i}"]`).forEach(e => { e.value = scritto(f, e.dataset.k); }); salva(); },
    passo(el) { const f = ctx.campi[el.dataset.i], q = f.passo, v = Math.round(Math.max(q, Math.round((leggi(f.k) + q * el.dataset.v) / q) * q) * 1000) / 1000; scrivi(f.k, v); aggiorna(); },
    tacca(el) { const r = el.parentElement; vai(r, [...r.children].indexOf(el)); },
    aggiungi(el) { const i = +el.dataset.i, f = ctx.campi[i], p = ctx.campi.slice(0, i).reverse().find(g => g.t === 'ghiera' && (g.g || g.k.replace('.', '')[0]) === f.g); scrivi(f.k, p ? leggi(p.k) : S.x.N); aggiorna(); },
    togli(el) { const f = ctx.campi[el.dataset.i]; scrivi(f.k, null); aggiorna(); },
    riparti() { const id = ctx.sc.id; conAnnulla('Scheda azzerata', () => { delete S.l[id]; }); },
    usa() { const r = ctx.r; conAnnulla('Set aggiornato', () => applica(r.usa, r)); },
    coppia(el) { const t = ctx.r.tab[el.dataset.v]; conAnnulla('Set aggiornato: ' + t[0] + (t[2].T !== undefined ? ', ' + t[1] : ''), () => applica(t[2])); },
    misura() { const s = ctx.r.salva; conAnnulla(s.v === null ? 'Nessuna correzione: misura tolta' : 'Misura salvata in Attrezzatura', () => { if (s.d) { if (s.v === null) delete S.att[s.k][s.d]; else S.att[s.k][s.d] = s.v; if (s.m) S.att.dove[s.k + '|' + s.d] = s.m; } else S.att[s.k] = s.v; }); },
    'togli-misura'(el) { const [k, d] = JSON.parse(el.dataset.v); conAnnulla('Misura tolta', () => { if (d) { delete S.att[k][d]; delete S.att.dove[k + '|' + d]; } else S.att[k] = null; }); },
    teli(el) { const [k, v] = el.dataset.v.split(':'); S.att.teli[k] = +v; salva(); PAGINE.attrezzatura(); aggCasa(); $(`[data-a="teli"][data-v="${k}:${v}"]`).focus({ preventScroll: true }); },
    'salva-set'() { chiediSet(); },
    'aggiorna-set'() { const e = aperto(), f = $('#fogli form'), nome = f.querySelector('#f-nome').value.trim() || e.nome, nota = f.querySelector('#f-nota').value.trim(); f._via(); conAnnulla('Set aggiornato', () => Object.assign(e, { nome, nota, data: Date.now(), x: copia(S.x), l: copia(S.l) })); },
    'apri-set'(el) { const e = S.set.find(s => s.id === el.dataset.v); conAnnulla(`Aperto: ${e.nome}`, () => { S.x = copia(e.x); S.l = copia(e.l); S.da = e.id; }); vaiA(''); },
    rinomina(el) { chiediSet(S.set.find(s => s.id === el.dataset.v)); },
    'elimina-set'(el) { const id = el.dataset.v; conAnnulla('Set eliminato', () => { S.set = S.set.filter(s => s.id !== id); if (S.da === id) S.da = null; }); },
    'set-zero'() { conAnnulla('Valori di partenza', () => { S.x = { ...Z.SET0 }; S.da = null; }); },
    backup: salvaBackup
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && AZ[el.dataset.a]) AZ[el.dataset.a](el, e); });
  const numero = t => { const x = parseFloat(String(t).trim().replace(',', '.')); return isFinite(x) ? x : null; };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.k && ctx) {
      const f = ctx.campi[t.dataset.i], x = numero(t.value);
      if (f.t === 'labs') { if (x === null ? t.value.trim() === '' : x >= 0 && x <= 100) { scrivi(t.dataset.k, x); aggiorna(null, t); } }
      else if (x !== null) { const v = f.t === 'lab' || f.t === 'num' ? x : unita(f) === 'cm' ? x / 100 : x; if (f.t === 'lab' ? v >= 0 && v <= 100 : v > 0 && v < (f.t === 'num' ? 1e6 : 1000)) { scrivi(t.dataset.k, v); aggiorna(null, t); } }
    }
  });
  document.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if (d.scala) { S.ui[d.scala] = t.value; calcola(); $('#campi').innerHTML = corpo(); posa(); if (ctx.sc) { $('#ans').innerHTML = nero(); $('#tab').innerHTML = tabella(); } aggCasa(); salva(); $('#' + d.scala).focus({ preventScroll: true }); }
    else if (d.k) t.value = scritto(ctx.campi[d.i], d.k);
    else if (t.tagName === 'SELECT') { const f = ctx.campi[d.i]; scrivi(f.k, f.v[t.value][0]); aggiorna(); }
    else if (d.accesa) { S.ui.spente = t.checked ? S.ui.spente.filter(i => i !== d.accesa) : [...S.ui.spente, d.accesa]; salva(); casa(); $('#accese').textContent = `${Z.C.filter(accesa).length} su ${Z.C.length}. Quelle spente spariscono dall'elenco, senza perdere niente.`; }
    else if (d.restore !== undefined && t.files[0]) { ripristina(t.files[0]); t.value = ''; }
    else if (d.att) {
      const v = numero(t.value), g = d.att.startsWith('gr');
      if (v !== null && v >= 1 && v <= (g ? 90 : 200)) { if (g) S.att.gr[+d.att[2]] = v; else S.att.lato[d.att] = v / 100; salva(); aggCasa(); }
      t.value = Z.tr(M.nf(g ? S.att.gr[+d.att[2]] : Z.lato(d.att, S.att) * 100, 1));
    }
    else if (t.type === 'checkbox' && ctx) { scrivi(ctx.campi[d.i].k, t.checked ? 1 : 0); aggiorna(); }
  });
  // Toccando un numero si seleziona tutto: si scrive sopra senza cancellare.
  document.addEventListener('focusin', e => { if (e.target.matches('input.in')) setTimeout(() => { try { e.target.setSelectionRange(0, 99); } catch (x) { /* non serve ovunque */ } }, 0); });
  document.addEventListener('toggle', e => { const c = e.target.dataset && +e.target.dataset.cap; if (!c) return; S.ui.cap = e.target.open ? [...new Set([...S.ui.cap, c])] : S.ui.cap.filter(x => x !== c); salva(); }, true);

  /* Ghiere: il valore cambia solo se a spostarle è la persona. */
  const attiva = e => { const r = e.target.closest && e.target.closest('.ring'); if (r) r._attiva = true; };
  for (const t of ['pointerdown', 'touchstart', 'wheel']) document.addEventListener(t, attiva, { passive: true });
  document.addEventListener('scroll', e => { const r = e.target; if (r.classList && r.classList.contains('ring') && r._attiva && ctx) metti(r, indice(r)); }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#fogli form')) { $('#fogli form')._via(); return; }
    if (e.key === 'Enter' && e.target.matches('input.in')) { e.target.blur(); return; }
    const r = e.target; if (!r.classList || !r.classList.contains('ring')) return;
    const n = ctx.campi[r.dataset.i].gh.v.length - 1, i = +r.getAttribute('aria-valuenow'), j = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: n, PageUp: i + 5, PageDown: i - 5 }[e.key];
    if (j === undefined) return; e.preventDefault(); vai(r, j);
  });
  // Sul Mac la ghiera si trascina anche con il mouse.
  let tr = null;
  document.addEventListener('pointerdown', e => { const r = e.pointerType === 'mouse' && e.button === 0 && e.target.closest('.ring'); if (r) tr = { r, x: e.clientX, s: r.scrollLeft, m: 0 }; });
  document.addEventListener('pointermove', e => { if (!tr) return; const d = tr.x - e.clientX; if (Math.abs(d) > 4) tr.m = 1; if (tr.m) { tr.r.style.scrollSnapType = 'none'; tr.r.scrollLeft = tr.s + d; } });
  document.addEventListener('pointerup', () => {
    if (!tr) return; const { r, m } = tr; tr = null; if (!m) return;
    const no = e => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', no, true);
    setTimeout(() => { window.removeEventListener('click', no, true); r.style.scrollSnapType = ''; if (r.isConnected) vai(r, indice(r)); });
  });
  // Se cambia la larghezza (rotazione, finestra) le ghiere tornano sul loro valore.
  let larga = 0; const guarda = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w === larga) return; larga = w; if (ctx && $('#campi')) posa(); }); guarda.observe($('#vista'));
  largo.addEventListener('change', disegna);

  // Con la tastiera aperta il foglio resta appoggiato sopra, non dietro.
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { const f = $('.foglio'); if (f) f.style.bottom = Math.max(0, Math.round(window.innerHeight - visualViewport.height - visualViewport.offsetTop)) + 'px'; });

  /* ---------- Avvio ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let daCasa = false, eraCasa = false, altezza = 0;
  window.addEventListener('hashchange', () => {
    const casaOra = !rotta(); daCasa = eraCasa && !casaOra; if (eraCasa && !casaOra) altezza = ultimaY; eraCasa = casaOra;
    if ($('#fogli form')) $('#fogli').innerHTML = '';
    disegna(); salva(); window.scrollTo(0, casaOra ? altezza : 0);
  });
  // Due finestre aperte sul Mac: quella ferma riprende quello che scrive l'altra.
  window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { carica(); disegna(); } });
  let ultimaY = 0; window.addEventListener('scroll', () => { if (eraCasa) ultimaY = window.scrollY; }, { passive: true });

  carica(); eraCasa = !rotta(); disegna();
  if (!ANTEPRIMA) {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      // Quando arriva una nuova versione la pagina si ricarica una volta da sola. La prima installazione non conta,
      // nemmeno se la pagina era già servita dall'app Preventivi, che sta nella cartella sopra.
      const mio = navigator.serviceWorker.controller, nostro = mio && mio.scriptURL === new URL('sw.js', location.href).href; let fatto = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (nostro && !fatto) { fatto = true; location.reload(); } });
      navigator.serviceWorker.register('sw.js').then(r => {
        r.update().catch(() => {});
        // Su iPhone l'app installata spesso riprende da dov'era: controllo gli aggiornamenti ogni volta che torna in primo piano.
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
      }).catch(() => {});
    }
  }
})();
