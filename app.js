/* Preventivi foto: interfaccia. Dati solo in locale (localStorage). */
(function () {
  'use strict';
  const C = window.Calc, D = window.Defaults, P = window.PDF;
  const KEY = 'preventivi-pwa-v1';
  const VERSION = '1.2.1';
  const TIPI = ['Servizi', 'Shooting', 'Post', 'Extra'];
  const UNITA = { h: 'ore', gg: 'giorni', img: 'immagini', forfait: 'forfait' };
  const $app = document.getElementById('app');
  const $sheets = document.getElementById('sheets');
  let S, undo = null, toastTimer = null;

  /* ---------- Dati ---------- */
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || !S.settings) {
      const st = D.settingsIniziali();
      S = { settings: st, quotes: [D.preventivoEsempio(st)] };
      save();
    }
    // Allineamento al foglio Numbers: "Indossato" diventa "On-model".
    if (!S.migr1) {
      const ren = t => typeof t === 'string' ? t.replace(/Indossato/g, 'On-model').replace(/indossato/g, 'on-model') : t;
      S.settings.listino.forEach(v => { v.nome = ren(v.nome); });
      S.quotes.forEach(q => { q.titolo = ren(q.titolo); q.giornate.forEach(g => { g.nome = ren(g.nome); g.righe.forEach(r => { r.nome = ren(r.nome); }); }); });
      S.migr1 = true; save();
    }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Spazio esaurito: esporta un backup'); } }
  const quote = id => S.quotes.find(q => q.id === id);
  function prossimoNumero(data) {
    const y = (data || new Date().toISOString()).slice(0, 4);
    const c = (S.settings.contatori[y] || 0) + 1;
    S.settings.contatori[y] = c;
    return y + '-' + String(c).padStart(3, '0');
  }

  /* ---------- Formati ---------- */
  const eur = P.eur;
  function nIn(x) { if (x === null || x === undefined || x === '') return ''; return String(C.r2(x)).replace('.', ','); }
  function pIn(x) { return nIn(C.r2(x * 100 * 100) / 100); }
  function parseNum(s) {
    s = String(s || '').trim().replace(/\s|€|%/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : null;
  }
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2l6 6-6 6"/></svg>'
  };

  /* ---------- Feedback ---------- */
  function haptic() { if (navigator.vibrate) navigator.vibrate(8); }
  function toast(msg, conUndo) {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = esc(msg) + (conUndo ? ' &nbsp;<button class="link" style="color:inherit;padding:0;text-decoration:underline" data-act="undo">Annulla</button>' : '');
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.remove(); if (conUndo) undo = null; }, conUndo ? 6000 : 2200);
  }
  function conAnnulla(msg, fn) { undo = JSON.stringify(S); fn(); save(); haptic(); toast(msg, true); }

  /* ---------- Accento ---------- */
  function applicaAccento() {
    const a = S.settings.accento || '#000000';
    const [r, g, b] = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16) / 255);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    const root = document.documentElement.style;
    if (dark && lum < 0.2) { root.setProperty('--accent', '#ffffff'); root.setProperty('--on-accent', '#000'); }
    else { root.setProperty('--accent', a); root.setProperty('--on-accent', lum > 0.6 ? '#000' : '#fff'); }
  }

  /* ---------- Router ---------- */
  function route() { const h = location.hash.replace(/^#\/?/, ''); return h.split('/'); }
  function go(h) { location.hash = h; }
  function render() {
    closeSheet();
    const [r, id] = route();
    if (r === 'q' && quote(id)) renderEditor(quote(id));
    else if (r === 'impostazioni') { sezAperte.clear(); window.scrollTo(0, 0); renderSettings(); }
    else renderList();
  }

  /* ---------- Lista ---------- */
  let filtro = '';
  function renderList() {
    document.title = 'Preventivi';
    $app.innerHTML = `
      <header class="top"><div class="wrap">
        <div class="side"><button class="btn-icon" data-act="go" data-h="#/impostazioni" aria-label="Impostazioni">${icon.gear}</button></div>
        <h1></h1>
        <div class="side r"><button class="btn-icon" data-act="new" aria-label="Nuovo preventivo">${icon.plus}</button></div>
      </div></header>
      <main class="wrap">
        <div class="large-title">Preventivi</div>
        <input class="search" type="search" placeholder="Cerca cliente o lavoro" value="${esc(filtro)}" data-act="search" autocomplete="off">
        ${(() => { const g = S.ultimoBackup ? Math.floor((Date.now() - S.ultimoBackup) / 864e5) : null; return (g === null || g >= 14) && S.quotes.length ? `<button class="link small" style="padding:4px 0 10px" data-act="backup">${g === null ? 'Nessun backup salvato' : 'Ultimo backup ' + g + ' giorni fa'} · Salva ora</button>` : ''; })()}
        <div id="list"></div>
        <div style="height:40px"></div>
      </main>`;
    renderCards();
  }
  function renderCards() {
    const f = filtro.trim().toLowerCase();
    const qs = S.quotes.slice().sort((a, b) => (b.data || '').localeCompare(a.data || '') || b.modificato - a.modificato)
      .filter(q => !f || (q.cliente + ' ' + q.titolo + ' ' + q.numero).toLowerCase().includes(f));
    const el = document.getElementById('list');
    if (!qs.length) { el.innerHTML = `<div class="empty">${S.quotes.length ? 'Nessun risultato' : 'Nessun preventivo.<br>Tocca + per crearne uno.'}</div>`; return; }
    el.innerHTML = qs.map(q => {
      const R = C.calcola(q);
      return `<a class="card" href="#/q/${q.id}">
        <div class="main"><div class="t1">${esc(q.cliente || 'Senza cliente')}</div><div class="t2">${esc(q.titolo || '—')}</div>
        <div class="t3">${esc(P.dfmt(q.data))} · ${esc(q.numero)}</div></div>
        <div class="amt num">${eur(R.totaleFattura)}</div></a>`;
    }).join('');
  }

  /* ---------- Editor ---------- */
  let cur = null;
  const sezAperte = new Set(); // sezioni aperte delle Impostazioni: tutte chiuse a ogni apertura
  function segBtns(list, sel, act) {
    return `<div class="seg">${list.map(x => `<button aria-pressed="${x.id === sel}" data-act="${act}" data-id="${x.id}">${esc(x.nome)}</button>`).join('')}</div>`;
  }
  function vociOptions() {
    return TIPI.map(t => `<optgroup label="${t}">${S.settings.listino.filter(v => v.tipo === t && v.attiva)
      .map(v => `<option value="${v.id}">${esc(v.nome)}</option>`).join('')}</optgroup>`).join('');
  }
  function rigaHTML(g, r) {
    const extra = r.tipo === 'Extra';
    const ctrl = extra
      ? `<input class="in n sm" inputmode="decimal" placeholder="Importo" value="${nIn(r.manuale)}" data-r="${r.id}" data-f="manuale" aria-label="Importo">`
      : `<div class="step"><button data-act="qta-" data-r="${r.id}" aria-label="Meno">−</button><input inputmode="decimal" value="${nIn(r.qta)}" data-r="${r.id}" data-f="qta" aria-label="Quantità"><button data-act="qta+" data-r="${r.id}" aria-label="Più">+</button></div>`;
    return `<div class="row ${r.includi ? '' : 'off'}" data-row="${r.id}">
      <div class="l1"><input type="checkbox" class="chk" ${r.includi ? 'checked' : ''} data-r="${r.id}" data-f="includi" aria-label="Includi">
        <span class="nm">${esc(r.nome)}</span><span class="st num" data-out="r-${r.id}"></span></div>
      <div class="l2"><span class="info num" data-out="ri-${r.id}"></span>${ctrl}<button class="btn-icon" data-act="row-more" aria-label="Opzioni riga">${icon.more}</button></div>
      <div class="more">
        ${extra ? '' : `<label class="small muted">Tariffa manuale €</label><input class="in n sm" inputmode="decimal" placeholder="listino" value="${nIn(r.manuale)}" data-r="${r.id}" data-f="manuale">`}
        <span style="flex:1"></span><button class="link" style="color:var(--danger)" data-act="row-del" data-r="${r.id}">Elimina riga</button>
      </div></div>`;
  }
  function giornataHTML(g, i, n) {
    return `<details class="day" ${g.aperta ? 'open' : ''} data-day="${g.id}">
      <summary data-act="toggle-day" data-g="${g.id}">${icon.chev}<span class="nm">${esc(g.nome || 'Giornata ' + (i + 1))}</span>
        <span class="meta num" data-out="gm-${g.id}"></span><span class="num" style="font-weight:600" data-out="g-${g.id}"></span></summary>
      <div class="day-body">
        <div class="day-head"><input class="in" value="${esc(g.nome)}" placeholder="Nome giornata / set" data-g="${g.id}" data-f="nome">
          <input class="in" type="date" value="${esc(g.data)}" data-g="${g.id}" data-f="data" aria-label="Data"></div>
        ${g.righe.map(r => rigaHTML(g, r)).join('')}
        <div class="add-row"><select class="in" data-act="add-row" data-g="${g.id}"><option value="">+ Aggiungi voce</option>${vociOptions()}</select></div>
        <div class="day-actions">
          <span><button class="link" data-act="day-up" data-g="${g.id}" ${i === 0 ? 'disabled' : ''}>Su</button> &nbsp; <button class="link" data-act="day-down" data-g="${g.id}" ${i === n - 1 ? 'disabled' : ''}>Giù</button></span>
          <span><button class="link" data-act="day-dup" data-g="${g.id}">Duplica</button> &nbsp; <button class="link" style="color:var(--danger)" data-act="day-del" data-g="${g.id}">Elimina</button></span>
        </div>
      </div></details>`;
  }
  function renderEditor(q) {
    cur = q;
    document.title = (q.cliente || 'Preventivo') + ' · ' + q.numero;
    const p = q.params, L = q.licenza;
    const sy = window.scrollY;
    $app.innerHTML = `
      <header class="top"><div class="wrap">
        <div class="side"><button class="btn-t" data-act="go" data-h="#/">‹ Preventivi</button></div>
        <h1>${esc(q.numero)}</h1>
        <div class="side r"><button class="btn-icon" data-act="export" aria-label="PDF">${icon.doc}</button><button class="btn-icon" data-act="q-menu" aria-label="Altre azioni">${icon.more}</button></div>
      </div></header>
      <main class="wrap">
        <div class="section"><h2>Intestazione</h2><div class="group">
          <div class="field"><label>Cliente</label><input class="in grow" value="${esc(q.cliente)}" data-q="cliente" placeholder="Nome cliente" autocapitalize="words"></div>
          <div class="field"><label>Lavoro</label><input class="in grow" value="${esc(q.titolo)}" data-q="titolo" placeholder="Titolo del lavoro"></div>
          <div class="field"><label>Data</label><input class="in grow" type="date" value="${esc(q.data)}" data-q="data"></div>
          <div class="field"><label>Numero</label><input class="in grow" value="${esc(q.numero)}" data-q="numero"></div>
          <div class="field"><label>Validità</label><input class="in n xs" inputmode="numeric" value="${esc(q.validita)}" data-q="validita"><span class="muted">giorni</span></div>
          <div class="field col"><label>Note per il cliente</label><textarea class="in" data-q="note">${esc(q.note)}</textarea></div>
        </div></div>

        <div class="section"><h2>Giornate / set</h2>
          ${q.giornate.map((g, i) => giornataHTML(g, i, q.giornate.length)).join('')}
          <button class="btn sec" data-act="day-add">+ Aggiungi giornata</button>
        </div>

        <div class="section"><h2>Diritti d'uso</h2><div class="group">
          <div class="chips">${p.canali.map(c => `<button class="chip" aria-pressed="${L.canali.includes(c.id)}" data-act="canale" data-id="${c.id}">${esc(c.nome)}<span class="p">${nIn(c.perc * 100)}%</span></button>`).join('')}</div>
          <div class="field col"><label class="small muted">Durata</label>${segBtns(p.durate, L.durata, 'durata')}</div>
          <div class="field col"><label class="small muted">Territorio</label>${segBtns(p.territori, L.territorio, 'territorio')}</div>
          <div class="field"><label class="grow">Esclusiva <span class="muted small">+${nIn(p.esclusiva * 100)}%</span></label><span class="sw"><input type="checkbox" ${L.esclusiva ? 'checked' : ''} data-act="esclusiva"><span></span></span></div>
          <div class="field"><label class="grow muted">Compenso creativo</label><span class="calc" data-out="cc"></span></div>
          <div class="field"><label class="grow muted">Somma canali</label><span class="calc" data-out="sc"></span></div>
          <div class="field"><label class="grow"><b>Licenza</b></label><span class="calc" style="font-weight:700" data-out="lic"></span></div>
        </div></div>

        <div class="section"><h2>Sconto</h2><div class="group">
          <div class="field"><label class="grow">Sconto sul lavoro</label><input class="in n xs" inputmode="decimal" value="${pIn(q.sconto)}" data-q="sconto" placeholder="0"><span class="muted">%</span></div>
          <div class="field"><label class="grow muted">Importo sconto</label><span class="calc" data-out="sconto"></span></div>
        </div></div>
        <div class="spacer"></div>
      </main>
      <div class="bar"><button data-act="summary">
        <div class="grow"><div class="k">Totale fattura</div><div class="v num" data-out="fatt"></div></div>
        <div style="text-align:right"><div class="k">Netto</div><div class="v2 num" data-out="netto"></div></div>
        ${icon.chev.replace('class="chev"', 'style="width:10px;transform:rotate(-90deg);color:var(--fg3)"')}
      </button></div>`;
    window.scrollTo(0, sy);
    refresh();
  }
  function refresh() {
    const q = cur; if (!q) return;
    const R = C.calcola(q);
    const out = { cc: eur(R.compensoCreativo), sc: nIn(R.sommaCanali * 100) + '%', lic: eur(R.licenza), sconto: eur(R.sconto), fatt: eur(R.totaleFattura), netto: eur(R.totaleNetto) };
    q.giornate.forEach((g, gi) => {
      const rg = R.giornate[gi];
      out['g-' + g.id] = eur(rg.subtotale);
      out['gm-' + g.id] = [rg.ore ? nIn(rg.ore) + ' h' : '', rg.immagini ? nIn(rg.immagini) + ' img' : ''].filter(Boolean).join(' · ');
      g.righe.forEach((r, ri) => {
        const rr = rg.righe[ri];
        out['r-' + r.id] = r.includi ? eur(rr.subtotale) : '—';
        const man = r.manuale !== null && r.manuale !== undefined && r.manuale !== '';
        out['ri-' + r.id] = r.tipo === 'Extra' ? 'Importo a corpo' : `${eur(rr.tariffa)}/${r.unita}${man ? ' · manuale' : ''}`;
      });
    });
    document.querySelectorAll('[data-out]').forEach(el => { const k = el.dataset.out; if (k in out) el.textContent = out[k]; });
    const sh = document.querySelector('[data-sheet="summary"]');
    if (sh) sh.innerHTML = summaryHTML(q, R);
  }
  function touch() { cur.modificato = Date.now(); save(); refresh(); }
  function findRow(id) { for (const g of cur.giornate) { const r = g.righe.find(x => x.id === id); if (r) return [g, r]; } return []; }
  const findDay = id => cur.giornate.find(g => g.id === id);

  /* ---------- Fogli ---------- */
  function openSheet(html, name) {
    $sheets.innerHTML = `<div class="sheet-bg" data-act="close-sheet"><div class="sheet" role="dialog"><div class="grab"></div><div data-sheet="${name || ''}">${html}</div></div></div>`;
  }
  function closeSheet() { $sheets.innerHTML = ''; }
  function kv(k, v, cls) { return `<div class="kv ${cls || ''}"><span>${k}</span><span class="num">${v}</span></div>`; }
  function summaryHTML(q, R) {
    const f = q.params.fisc;
    return `<div class="hd"><h3>Riepilogo</h3><button class="btn-t" data-act="close-sheet">Fine</button></div>
      <div class="section" style="margin-top:8px"><h2>Lavoro</h2><div class="group">
        ${kv('Servizi', eur(R.servizi))}${kv('Shooting', eur(R.shooting))}${kv('Post-produzione', eur(R.post))}${kv('Extra', eur(R.extra))}
        ${kv('Subtotale lavoro', eur(R.subtotaleLavoro), 'tot')}${kv('Sconto', eur(R.sconto))}</div></div>
      <div class="section"><h2>Licenza</h2><div class="group">${kv('Compenso creativo', eur(R.compensoCreativo))}${kv('Licenza', eur(R.licenza))}</div></div>
      <div class="section"><h2>Netto</h2><div class="group">${kv('Totale netto (cash)', eur(R.totaleNetto), 'tot')}${kv('Netto effettivo', eur(R.nettoEffettivo))}${kv('Moltiplicatore netto', R.moltiplicatore.toFixed(6).replace('.', ','), 'sub')}</div></div>
      <div class="section"><h2>Fattura</h2><div class="group">
        ${kv('Lordo calcolato', eur(R.lordo), 'sub')}${kv('Compenso', eur(R.compenso))}${kv('Rivalsa INPS ' + nIn(f.rivalsa * 100) + '%', eur(R.rivalsa))}
        ${kv('Totale fattura', eur(R.totaleFattura), 'tot')}${kv('Marca da bollo', eur(R.bollo))}${kv('Totale a carico del cliente', eur(R.totaleCliente), 'tot')}</div></div>
      <div class="section"><h2>Produzione</h2><div class="group">
        ${kv('Ore di shooting', nIn(R.ore))}${kv('Immagini consegnate', nIn(R.immagini))}${kv('Media netto per immagine', eur(R.mediaNettoImg))}${kv('Media fattura per immagine', eur(R.mediaFatturaImg))}</div></div>
      <div class="section"><h2>Per giornata</h2><div class="group">
        ${q.giornate.map((g, i) => { const r = R.giornate[i]; return kv(esc(g.nome || 'Giornata ' + (i + 1)) + `<div class="small muted">${nIn(r.ore)} h · ${nIn(r.immagini)} img</div>`, eur(r.subtotale)); }).join('')}</div></div>`;
  }
  let modoPDF = 'sintetico';
  function exportHTML() {
    return `<div class="hd"><h3>PDF per il cliente</h3><button class="btn-t" data-act="close-sheet">Chiudi</button></div>
      <div class="stack">
        <div class="seg"><button aria-pressed="${modoPDF === 'sintetico'}" data-act="modo" data-id="sintetico">Sintetico</button><button aria-pressed="${modoPDF === 'dettagliato'}" data-act="modo" data-id="dettagliato">Dettagliato</button></div>
        <p class="small muted" style="margin:6px 2px 10px">${modoPDF === 'sintetico' ? 'Una riga per giornata: data, ore, immagini e importo.' : 'Tutte le voci incluse con quantità e importo.'} Il PDF non mostra mai tariffe, maggiorazioni, netto o tasse.</p>
        <button class="btn" data-act="pdf-share">Condividi PDF</button>
        <button class="btn sec" data-act="pdf-open">Apri PDF</button>
        ${S.settings.studio.nome ? '' : '<p class="small muted" style="text-align:center">Aggiungi i dati dello studio nelle Impostazioni.</p>'}
      </div>`;
  }
  function pdfBlob() {
    const doc = P.crea(cur, S.settings, modoPDF);
    return { blob: doc.output('blob'), name: P.nomeFile(cur) };
  }
  async function condividi(blob, name, type) {
    const file = new File([blob], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return true; }
      catch (e) { if (e.name === 'AbortError') return true; }
    }
    return false;
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function backupFile() {
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const name = `Preventivi_backup_${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}.json`;
    return { blob: new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), name };
  }
  function segnaBackup() { S.ultimoBackup = Date.now(); save(); if (route()[0] === 'impostazioni') renderSettings(); }
  // Mac: finestra "Salva con nome" dove il browser la offre, altrimenti cartella Download. iPhone: foglio Condividi → Salva in File.
  async function salvaBackup() {
    const { blob, name } = backupFile();
    if (isIOS) {
      for (const type of ['application/json', 'text/plain']) {
        const file = new File([blob], name, { type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file] }); segnaBackup(); toast('Backup salvato'); }
          catch (e) { if (e.name !== 'AbortError') toast('Salvataggio non riuscito'); }
          return;
        }
      }
      scarica(blob, name); segnaBackup(); return;
    }
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Backup Preventivi', accept: { 'application/json': ['.json'] } }] });
        const w = await h.createWritable(); await w.write(blob); await w.close();
        segnaBackup(); toast('Backup salvato'); return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }
    scarica(blob, name); segnaBackup(); toast('Backup salvato in Download');
  }
  function scarica(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function apri(blob, name) {
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (!w) scarica(blob, name);
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  }

  /* ---------- Impostazioni ---------- */
  function sIn(path, val, opts) {
    opts = opts || {};
    const v = opts.pct ? pIn(val) : (opts.num ? nIn(val) : esc(val));
    return `<input class="in ${opts.num || opts.pct ? 'n' : ''} ${opts.cls || ''}" ${opts.num || opts.pct ? 'inputmode="decimal"' : ''} value="${v}" data-s="${path}" ${opts.pct ? 'data-k="pct"' : opts.num ? 'data-k="num"' : ''} ${opts.ph ? `placeholder="${opts.ph}"` : ''}>`;
  }
  function listinoHTML() {
    const L = S.settings.listino;
    return L.map(v => `<div class="lrow" data-voce="${v.id}">
      <div style="display:flex;gap:8px;align-items:center"><input class="in" value="${esc(v.nome)}" data-l="${v.id}" data-f="nome"><span class="calc num" style="min-width:96px" data-out="lf-${v.id}">${eur(C.tariffaFinale(v, L))}</span></div>
      <div class="g">
        <div><label>Tipo</label><select class="in" data-l="${v.id}" data-f="tipo">${TIPI.map(t => `<option ${t === v.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div><label>Unità</label><select class="in" data-l="${v.id}" data-f="unita">${Object.keys(UNITA).map(u => `<option value="${u}" ${u === v.unita ? 'selected' : ''}>${UNITA[u]}</option>`).join('')}</select></div>
        <div><label>${v.baseDa ? 'Base' : 'Tariffa base €'}</label>${v.baseDa ? `<div class="small muted" style="padding:9px 0">= ${esc((L.find(x => x.id === v.baseDa) || {}).nome)}</div>` : `<input class="in n" inputmode="decimal" value="${nIn(v.base)}" data-l="${v.id}" data-f="base" data-k="num">`}</div>
      </div>
      <div class="f"><label>Magg. <input class="in n xs" inputmode="decimal" value="${pIn(v.magg)}" data-l="${v.id}" data-f="magg" data-k="pct"> %</label>
        <label><input type="checkbox" class="chk" ${v.inLicenza ? 'checked' : ''} data-l="${v.id}" data-f="inLicenza"> Base licenza</label>
        <label><input type="checkbox" class="chk" ${v.attiva ? 'checked' : ''} data-l="${v.id}" data-f="attiva"> Attiva</label></div>
    </div>`).join('');
  }
  function renderSettings() {
    cur = null;
    document.title = 'Impostazioni';
    const st = S.settings, s = st.studio, f = st.fisc, y = new Date().getFullYear();
    const sy = window.scrollY;
    $app.innerHTML = `
      <header class="top"><div class="wrap"><div class="side"><button class="btn-t" data-act="go" data-h="#/">‹ Preventivi</button></div><h1>Impostazioni</h1><div class="side r"></div></div></header>
      <main class="wrap">
        <details class="section sset" data-sec="Studio" ${sezAperte.has("Studio") ? "open" : ""}><summary data-act="sez" data-sec="Studio"><h2>Studio</h2>${icon.chev}</summary><div class="sbody"><div class="group">
          <div class="field"><label>Nome</label>${sIn('studio.nome', s.nome, { cls: 'grow', ph: 'Nome e cognome / studio' })}</div>
          <div class="field"><label>P.IVA</label>${sIn('studio.piva', s.piva, { cls: 'grow' })}</div>
          <div class="field"><label>Cod. fiscale</label>${sIn('studio.cf', s.cf, { cls: 'grow' })}</div>
          <div class="field col"><label>Indirizzo</label><textarea class="in" style="min-height:60px" data-s="studio.indirizzo">${esc(s.indirizzo)}</textarea></div>
          <div class="field"><label>Email</label>${sIn('studio.email', s.email, { cls: 'grow' })}</div>
          <div class="field"><label>Telefono</label>${sIn('studio.tel', s.tel, { cls: 'grow' })}</div>
          <div class="field"><label>IBAN</label>${sIn('studio.iban', s.iban, { cls: 'grow' })}</div>
          <div class="field"><label>Logo</label><div class="grow">${s.logo ? `<img class="logo-prev" src="${s.logo}" alt="Logo">` : '<span class="muted small">Nessun logo</span>'}</div>
            <label class="link" style="cursor:pointer">Scegli<input type="file" accept="image/*" hidden data-act="logo"></label>
            ${s.logo ? '<button class="link" style="color:var(--danger)" data-act="logo-del">Rimuovi</button>' : ''}</div>
        </div></div></details>

        <details class="section sset" data-sec="Preventivo" ${sezAperte.has("Preventivo") ? "open" : ""}><summary data-act="sez" data-sec="Preventivo"><h2>Preventivo</h2>${icon.chev}</summary><div class="sbody"><div class="group">
          <div class="field col"><label>Note e condizioni standard</label><textarea class="in" data-s="note">${esc(st.note)}</textarea></div>
          <div class="field"><label class="grow">Validità predefinita</label>${sIn('validita', st.validita, { num: true, cls: 'xs' })}<span class="muted">giorni</span></div>
          <div class="field"><label class="grow">Ultimo numero ${y}</label>${sIn('contatori.' + y, st.contatori[y] || 0, { num: true, cls: 'xs' })}</div>
          <div class="field"><label class="grow">Colore d'accento</label><input type="color" value="${esc(st.accento)}" data-s="accento" style="width:44px;height:32px;border:0;background:none"></div>
        </div></div></details>

        <details class="section sset" data-sec="Listino" ${sezAperte.has("Listino") ? "open" : ""}><summary data-act="sez" data-sec="Listino"><h2>Listino</h2>${icon.chev}</summary><div class="sbody"><div class="group" id="listino">${listinoHTML()}</div>
          <button class="btn sec" style="margin-top:10px" data-act="voce-add">+ Aggiungi voce</button>
          <p class="small muted">Le tipologie di shooting partono sempre da “Ore di shooting”. I preventivi già salvati mantengono le tariffe del giorno in cui sono stati creati.</p></div></details>

        <details class="section sset" data-sec="Diritti d'uso" ${sezAperte.has("Diritti d'uso") ? "open" : ""}><summary data-act="sez" data-sec="Diritti d'uso"><h2>Diritti d'uso</h2>${icon.chev}</summary><div class="sbody"><div class="group">
          ${st.canali.map(c => `<div class="field"><input class="in grow" value="${esc(c.nome)}" data-c="${c.id}" data-f="nome"><input class="in n xs" inputmode="decimal" value="${pIn(c.perc)}" data-c="${c.id}" data-f="perc" data-k="pct"><span class="muted">%</span><input type="checkbox" class="chk" title="Predefinito" ${c.def ? 'checked' : ''} data-c="${c.id}" data-f="def"></div>`).join('')}
          <p class="small muted" style="margin:6px 0">Spunta = canale attivo di default nei nuovi preventivi.</p>
          ${st.durate.map(d => `<div class="field"><label class="grow">Durata ${esc(d.nome)}</label><span class="muted">×</span><input class="in n xs" inputmode="decimal" value="${nIn(d.mult)}" data-d="${d.id}" data-f="mult" data-k="num"></div>`).join('')}
          ${st.territori.map(t => `<div class="field"><label class="grow">Territorio ${esc(t.nome)}</label><span class="muted">×</span><input class="in n xs" inputmode="decimal" value="${nIn(t.mult)}" data-t="${t.id}" data-f="mult" data-k="num"></div>`).join('')}
          <div class="field"><label class="grow">Supplemento esclusiva</label>${sIn('esclusiva', st.esclusiva, { pct: true, cls: 'xs' })}<span class="muted">%</span></div>
        </div></div></details>

        <details class="section sset" data-sec="Fisco (forfettario)" ${sezAperte.has("Fisco (forfettario)") ? "open" : ""}><summary data-act="sez" data-sec="Fisco (forfettario)"><h2>Fisco (forfettario)</h2>${icon.chev}</summary><div class="sbody"><div class="group">
          <div class="field"><label class="grow">Rivalsa INPS</label>${sIn('fisc.rivalsa', f.rivalsa, { pct: true, cls: 'sm' })}<span class="muted">%</span></div>
          <div class="field"><label class="grow">Coefficiente di redditività</label>${sIn('fisc.coeff', f.coeff, { pct: true, cls: 'sm' })}<span class="muted">%</span></div>
          <div class="field"><label class="grow">Aliquota INPS</label>${sIn('fisc.inps', f.inps, { pct: true, cls: 'sm' })}<span class="muted">%</span></div>
          <div class="field"><label class="grow">Imposta sostitutiva</label>${sIn('fisc.tasse', f.tasse, { pct: true, cls: 'sm' })}<span class="muted">%</span></div>
          <div class="field"><label class="grow">Marca da bollo</label>${sIn('fisc.bollo', f.bollo, { num: true, cls: 'sm' })}<span class="muted">€</span></div>
          <div class="field"><label class="grow">Bollo oltre</label>${sIn('fisc.sogliaBollo', f.sogliaBollo, { num: true, cls: 'sm' })}<span class="muted">€</span></div>
          <div class="field"><label class="grow muted">Moltiplicatore netto</label><span class="calc" data-out="molt">${C.moltiplicatoreNetto(f).toFixed(6).replace('.', ',')}</span></div>
        </div><p class="small muted">Listino, licenze e fisco valgono per i nuovi preventivi. Per aggiornare un preventivo esistente: menu ⋯ → Aggiorna al listino attuale.</p></div></details>

        <details class="section sset" data-sec="Dati" ${sezAperte.has("Dati") ? "open" : ""}><summary data-act="sez" data-sec="Dati"><h2>Dati</h2>${icon.chev}</summary><div class="sbody"><div class="stack">
          <button class="btn" data-act="backup">Salva backup</button>
          <p class="small muted" style="margin:6px 2px">${isIOS ? 'Si apre il foglio Condividi: scegli “Salva in File” e la cartella (iPhone o iCloud Drive).' : 'Scegli dove salvare il file. Se il browser non lo chiede, lo trovi nella cartella Download.'}
            ${S.ultimoBackup ? '<br>Ultimo backup: ' + P.dfmt(new Date(S.ultimoBackup).toISOString().slice(0, 10)) + '.' : '<br>Nessun backup ancora salvato.'}</p>
          <label class="btn sec" style="display:block;text-align:center">Ripristina da backup<input type="file" accept=".json,application/json,text/plain" hidden data-act="restore"></label>
          <p class="small muted" style="margin:6px 2px">Il ripristino sostituisce preventivi e impostazioni di questo dispositivo. Puoi annullarlo subito dopo.</p>
          <button class="btn sec" data-act="esempio">Aggiungi preventivo di esempio</button>
          <p class="small muted">I dati restano solo su questo dispositivo. iPhone e Mac hanno archivi separati: usa il backup per spostarli. Se salvi su iCloud Drive, ritrovi il file anche sull'altro dispositivo.</p>
        </div></div></details>
        <p class="small muted" style="text-align:center;margin:30px 0 60px">Preventivi · v${VERSION}</p>
      </main>`;
    window.scrollTo(0, sy);
  }
  function setPath(obj, path, val) { const k = path.split('.'); const last = k.pop(); k.reduce((o, x) => (o[x] = o[x] || {}), obj)[last] = val; }
  function leggiLogo(file) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 800, sc = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      S.settings.studio.logo = c.toDataURL('image/png');
      URL.revokeObjectURL(url); save(); renderSettings(); toast('Logo salvato');
    };
    img.onerror = () => toast('Immagine non leggibile');
    img.src = url;
  }

  /* ---------- Eventi ---------- */
  function valore(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.k === 'num') { const n = parseNum(el.value); return n === null ? 0 : n; }
    if (el.dataset.k === 'pct') { const n = parseNum(el.value); return n === null ? 0 : C.r2(n * 100) / 10000; }
    return el.value;
  }
  function onInput(e) {
    const el = e.target;
    if (el.dataset.act === 'search') { filtro = el.value; renderCards(); return; }
    // Editor
    if (cur && el.dataset.q) {
      const f = el.dataset.q;
      if (f === 'sconto') { const n = parseNum(el.value); cur.sconto = n === null ? 0 : n / 100; }
      else if (f === 'validita') cur.validita = parseInt(el.value, 10) || 0;
      else cur[f] = el.value;
      if (f === 'numero') document.querySelector('.top h1').textContent = el.value;
      touch(); return;
    }
    if (cur && el.dataset.g && el.dataset.f) {
      const g = findDay(el.dataset.g); g[el.dataset.f] = el.value;
      if (el.dataset.f === 'nome') { const s = document.querySelector(`[data-day="${g.id}"] summary .nm`); if (s) s.textContent = el.value || 'Giornata'; }
      touch(); return;
    }
    if (cur && el.dataset.r) {
      const [, r] = findRow(el.dataset.r); if (!r) return;
      const f = el.dataset.f;
      if (f === 'includi') { r.includi = el.checked; el.closest('.row').classList.toggle('off', !r.includi); }
      else if (f === 'qta') { const n = parseNum(el.value); r.qta = n === null ? 0 : Math.max(0, n); }
      else if (f === 'manuale') r.manuale = parseNum(el.value);
      touch(); return;
    }
    // Impostazioni
    const st = S.settings;
    if (el.dataset.s) {
      if (el.dataset.s.startsWith('contatori.')) st.contatori[el.dataset.s.split('.')[1]] = Math.max(0, Math.round(valore(el)));
      else setPath(st, el.dataset.s, valore(el));
      if (el.dataset.s === 'accento') applicaAccento();
      const m = document.querySelector('[data-out="molt"]'); if (m) m.textContent = C.moltiplicatoreNetto(st.fisc).toFixed(6).replace('.', ',');
      save(); return;
    }
    if (el.dataset.l) {
      const v = st.listino.find(x => x.id === el.dataset.l);
      v[el.dataset.f] = valore(el);
      if (el.dataset.f === 'tipo' || el.dataset.f === 'unita') { save(); return; }
      st.listino.forEach(x => { const o = document.querySelector(`[data-out="lf-${x.id}"]`); if (o) o.textContent = eur(C.tariffaFinale(x, st.listino)); });
      save(); return;
    }
    const coll = el.dataset.c ? st.canali.find(x => x.id === el.dataset.c) : el.dataset.d ? st.durate.find(x => x.id === el.dataset.d) : el.dataset.t ? st.territori.find(x => x.id === el.dataset.t) : null;
    if (coll) { coll[el.dataset.f === 'perc' ? 'perc' : el.dataset.f] = valore(el); save(); }
  }
  function onChange(e) {
    const el = e.target, act = el.dataset.act;
    if (act === 'add-row' && el.value) {
      const g = findDay(el.dataset.g), v = S.settings.listino.find(x => x.id === el.value);
      g.righe.push(D.nuovaRiga(v, S.settings.listino, v.tipo === 'Extra' ? 1 : 1));
      haptic(); touch(); renderEditor(cur);
      const last = document.querySelector(`[data-day="${g.id}"] .row:last-of-type input[data-f="${v.tipo === 'Extra' ? 'manuale' : 'qta'}"]`);
      if (last) { last.focus(); last.select && last.select(); }
      return;
    }
    if (act === 'esclusiva') { cur.licenza.esclusiva = el.checked; haptic(); touch(); return; }
    if (act === 'logo' && el.files[0]) { leggiLogo(el.files[0]); return; }
    if (act === 'restore' && el.files[0]) {
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const d = JSON.parse(fr.result);
          if (!d.settings || !Array.isArray(d.quotes)) throw new Error();
          conAnnulla('Backup importato', () => { S = d; });
          applicaAccento(); renderSettings();
        } catch (err) { toast('File di backup non valido'); }
      };
      fr.readAsText(el.files[0]);
      return;
    }
    if (el.dataset.l && el.dataset.f === 'tipo') renderSettings();
    if (el.type === 'checkbox' && !act) onInput(e);
  }
  async function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    if (act === 'close-sheet') { if (e.target === el || el.tagName === 'BUTTON') closeSheet(); return; }
    if (act === 'sez') { e.preventDefault(); const k = el.dataset.sec, d = el.parentElement; if (sezAperte.has(k)) sezAperte.delete(k); else sezAperte.add(k); d.open = sezAperte.has(k); return; }
    if (act === 'toggle-day') { e.preventDefault(); const g = findDay(el.dataset.g); g.aperta = !g.aperta; el.parentElement.open = g.aperta; save(); return; }
    if (act !== 'go') e.preventDefault();
    switch (act) {
      case 'go': go(el.dataset.h); break;
      case 'undo': if (undo) { S = JSON.parse(undo); undo = null; save(); applicaAccento(); render(); toast('Ripristinato'); } break;
      case 'new': {
        const q = D.nuovoPreventivo(S.settings, prossimoNumero());
        S.quotes.push(q); save(); haptic(); go('#/q/' + q.id); break;
      }
      case 'summary': openSheet(summaryHTML(cur, C.calcola(cur)), 'summary'); break;
      case 'export': modoPDF = 'sintetico'; openSheet(exportHTML(), 'export'); break;
      case 'modo': modoPDF = el.dataset.id; document.querySelector('[data-sheet="export"]').innerHTML = exportHTML(); break;
      case 'pdf-share': { const { blob, name } = pdfBlob(); if (!(await condividi(blob, name, 'application/pdf'))) scarica(blob, name); break; }
      case 'pdf-open': { const { blob, name } = pdfBlob(); apri(blob, name); break; }
      case 'q-menu': openSheet(`<div class="hd"><h3>${esc(cur.cliente || 'Preventivo')}</h3><button class="btn-t" data-act="close-sheet">Chiudi</button></div>
        <div class="menu"><button data-act="export">Esporta PDF</button><button data-act="q-dup">Duplica preventivo</button><button data-act="q-update">Aggiorna al listino attuale</button><button class="danger" data-act="q-del">Elimina preventivo</button></div>`); break;
      case 'q-dup': {
        const c = JSON.parse(JSON.stringify(cur));
        c.id = D.uid(); c.data = new Date().toISOString().slice(0, 10); c.numero = prossimoNumero(c.data);
        c.titolo = (c.titolo || '') + ' (copia)'; c.creato = c.modificato = Date.now();
        c.giornate.forEach(g => { g.id = D.uid(); g.righe.forEach(r => { r.id = D.uid(); }); });
        S.quotes.push(c); save(); haptic(); toast('Preventivo duplicato'); go('#/q/' + c.id); break;
      }
      case 'q-update': {
        conAnnulla('Tariffe aggiornate al listino', () => {
          const L = S.settings.listino;
          cur.params = D.snapshotParams(S.settings);
          cur.giornate.forEach(g => g.righe.forEach(r => { const v = L.find(x => x.id === r.voceId); if (v) { r.tariffa = C.tariffaFinale(v, L); r.inLicenza = v.inLicenza; r.nome = v.nome; r.tipo = v.tipo; r.unita = v.unita; } }));
          cur.licenza.canali = cur.licenza.canali.filter(id => cur.params.canali.some(c => c.id === id));
        });
        closeSheet(); renderEditor(cur); break;
      }
      case 'q-del': { const id = cur.id; conAnnulla('Preventivo eliminato', () => { S.quotes = S.quotes.filter(q => q.id !== id); }); go('#/'); break; }
      case 'day-add': cur.giornate.push({ id: D.uid(), nome: 'Giornata ' + (cur.giornate.length + 1), data: '', aperta: true, righe: [] }); haptic(); touch(); renderEditor(cur); break;
      case 'day-up': case 'day-down': {
        const i = cur.giornate.findIndex(g => g.id === el.dataset.g), j = act === 'day-up' ? i - 1 : i + 1;
        if (j < 0 || j >= cur.giornate.length) break;
        [cur.giornate[i], cur.giornate[j]] = [cur.giornate[j], cur.giornate[i]]; touch(); renderEditor(cur); break;
      }
      case 'day-dup': {
        const i = cur.giornate.findIndex(g => g.id === el.dataset.g);
        const c = JSON.parse(JSON.stringify(cur.giornate[i])); c.id = D.uid(); c.nome += ' (copia)'; c.righe.forEach(r => { r.id = D.uid(); });
        cur.giornate.splice(i + 1, 0, c); haptic(); touch(); renderEditor(cur); break;
      }
      case 'day-del': { const id = el.dataset.g; conAnnulla('Giornata eliminata', () => { cur.giornate = cur.giornate.filter(g => g.id !== id); }); refreshCur(); break; }
      case 'row-more': el.closest('.row').classList.toggle('open'); break;
      case 'row-del': { const id = el.dataset.r; conAnnulla('Riga eliminata', () => { cur.giornate.forEach(g => { g.righe = g.righe.filter(r => r.id !== id); }); }); refreshCur(); break; }
      case 'qta-': case 'qta+': {
        const [, r] = findRow(el.dataset.r);
        r.qta = Math.max(0, C.r2((+r.qta || 0) + (act === 'qta+' ? 1 : -1)));
        el.parentElement.querySelector('input').value = nIn(r.qta); haptic(); touch(); break;
      }
      case 'canale': {
        const L = cur.licenza, id = el.dataset.id;
        L.canali = L.canali.includes(id) ? L.canali.filter(x => x !== id) : L.canali.concat(id);
        el.setAttribute('aria-pressed', L.canali.includes(id)); haptic(); touch(); break;
      }
      case 'durata': case 'territorio':
        cur.licenza[act] = el.dataset.id;
        el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); haptic(); touch(); break;
      case 'voce-add': {
        const v = { id: D.uid(), nome: 'Nuova voce', tipo: 'Extra', unita: 'forfait', base: 0, baseDa: null, magg: 0, inLicenza: false, attiva: true };
        S.settings.listino.push(v); save(); renderSettings();
        const inp = document.querySelector(`[data-l="${v.id}"][data-f="nome"]`); if (inp) { inp.focus(); inp.select(); }
        break;
      }
      case 'logo-del': S.settings.studio.logo = null; save(); renderSettings(); break;
      case 'backup': await salvaBackup(); break;
      case 'esempio': { const q = D.preventivoEsempio(S.settings); S.quotes.push(q); save(); toast('Preventivo di esempio aggiunto'); break; }
    }
  }
  function refreshCur() {
    // Dopo un'azione annullabile il riferimento al preventivo corrente va ricaricato.
    const [, id] = route();
    cur = quote(id); if (cur) renderEditor(cur); else go('#/');
  }
  // L'annullamento sostituisce S: l'editor deve puntare al nuovo oggetto.
  window.addEventListener('hashchange', render);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('click', onClick);
  document.addEventListener('focusin', e => { if (e.target.matches('.in.n, .step input')) setTimeout(() => e.target.select && e.target.select(), 0); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applicaAccento);

  load(); applicaAccento(); render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Quando arriva una nuova versione dell'app, la pagina si ricarica una volta da sola.
    const primaVolta = !navigator.serviceWorker.controller;
    let ricaricata = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!primaVolta && !ricaricata) { ricaricata = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(r => {
      r.update();
      // Su iPhone l'app installata spesso riprende da dove era invece di ripartire: controllo gli aggiornamenti ogni volta che torna in primo piano.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
    }).catch(() => {});
  }
  window.__app = { get S() { return S; }, C, P };
})();
