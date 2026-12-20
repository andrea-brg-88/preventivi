/* PDF per il cliente. Mai tariffe, maggiorazioni, netto o tasse: gli importi sono riportati al Compenso fatturato. */
(function (root) {
  'use strict';
  const C = root.Calc;

  function eur(x) {
    x = C.r2(x); if (Object.is(x, -0) || Math.abs(x) < 0.005) x = 0;
    const neg = x < 0;
    let [i, d] = Math.abs(x).toFixed(2).split('.');
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '- ' : '') + i + ',' + d + ' €';
  }
  function nfmt(x) { x = C.r2(x); return String(x).replace('.', ','); }
  function dfmt(s) { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; }
  function addDays(s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function hex(h) { h = (h || '#000000').replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0); }
  const UNITA = { h: 'ore', gg: 'gg', img: 'immagini', forfait: '' };

  function crea(q, st, modo) {
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    const W = 595.28, H = 841.89, M = 56, R_ = W - M, BOTTOM = H - 66;
    const R = C.calcola(q), K = C.importiCliente(q, R);
    const INK = [29, 29, 31], GREY = [110, 110, 115], LINE = [214, 214, 219], ACC = hex(st.accento);
    let y = M;

    const font = (sz, bold, col) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || INK)); };
    const text = (t, x, yy, opt) => doc.text(Array.isArray(t) ? t : String(t), x, yy, opt || {});
    const rtext = (t, x, yy) => doc.text(String(t), x, yy, { align: 'right' });
    const hr = (yy, col, w) => { doc.setDrawColor(...(col || LINE)); doc.setLineWidth(w || 0.5); doc.line(M, yy, R_, yy); };
    const label = (t, x, yy, align) => {
      font(7.5, false, GREY); t = t.toUpperCase();
      const cs = 0.9, w = doc.getTextWidth(t) + cs * (t.length - 1);
      doc.setCharSpace(cs); doc.text(t, align === 'right' ? x - w : x, yy); doc.setCharSpace(0);
    };

    // Intestazione
    const s = st.studio || {};
    let yl = y;
    if (s.logo) {
      try {
        const p = doc.getImageProperties(s.logo);
        let h = 38, w = p.width * h / p.height;
        if (w > 160) { w = 160; h = p.height * w / p.width; }
        doc.addImage(s.logo, p.fileType || 'PNG', M, yl, w, h);
        yl += h + 14;
      } catch (e) { /* logo non valido: si ignora */ }
    }
    if (s.nome) { font(11, true); text(s.nome, M, yl + 9); yl += 15; }
    font(8.5, false, GREY);
    const info = [];
    (s.indirizzo || '').split('\n').filter(Boolean).forEach(l => info.push(l));
    const fiscali = [s.piva && 'P.IVA ' + s.piva, s.cf && 'C.F. ' + s.cf].filter(Boolean).join('  ·  ');
    if (fiscali) info.push(fiscali);
    const contatti = [s.email, s.tel].filter(Boolean).join('  ·  ');
    if (contatti) info.push(contatti);
    info.forEach(l => { text(l, M, yl + 8); yl += 12; });

    let yr = y;
    label('Preventivo', R_, yr + 7, 'right');
    font(16, true); rtext(q.numero || '', R_, yr + 26);
    font(8.5, false, GREY);
    rtext('Data  ' + dfmt(q.data), R_, yr + 42);
    const scad = q.data ? dfmt(addDays(q.data, +q.validita || 0)) : '';
    if (scad) rtext('Valido fino al  ' + scad, R_, yr + 54);
    yr += 58;

    y = Math.max(yl, yr) + 22;
    hr(y); y += 26;

    // Cliente e progetto
    label('Cliente', M, y); label('Progetto', M + 200, y);
    font(12, true); text(q.cliente || '', M, y + 17, { maxWidth: 185 });
    font(12, false);
    const tit = doc.splitTextToSize(q.titolo || '', R_ - (M + 200));
    text(tit, M + 200, y + 17);
    y += 17 + Math.max(1, tit.length) * 15 + 22;

    // Tabella
    const sintetico = modo !== 'dettagliato';
    const cols = sintetico
      ? [['Giornata / set', M], ['Data', M + 250], ['Ore', M + 345, 'right'], ['Immagini', M + 412, 'right'], ['Importo', R_, 'right']]
      : [['Voce', M], ['Quantità', M + 345, 'right'], ['', M + 352], ['Importo', R_, 'right']];
    const testataTabella = () => {
      cols.forEach(([t, x, a]) => t && label(t, x, y, a));
      y += 8; hr(y, INK, 0.6); y += 4;
    };
    const ensure = (h, inTabella) => {
      if (y + h > BOTTOM) { doc.addPage(); y = M; if (inTabella) testataTabella(); return true; }
      return false;
    };

    testataTabella();
    const ROW = 22;
    q.giornate.forEach((g, gi) => {
      const kg = K.giornate[gi], rg = R.giornate[gi];
      if (!kg.importo) return;
      if (sintetico) {
        ensure(ROW, true);
        const nm = doc.splitTextToSize(g.nome || ('Giornata ' + (gi + 1)), 240);
        const h = ROW + (nm.length - 1) * 12;
        font(10, false); text(nm, M, y + 14);
        font(10, false, GREY); text(dfmt(g.data) || '—', M + 250, y + 14);
        font(10, false); rtext(rg.ore ? nfmt(rg.ore) : '—', M + 345, y + 14); rtext(rg.immagini ? nfmt(rg.immagini) : '—', M + 412, y + 14);
        font(10, true); rtext(eur(kg.importo), R_, y + 14);
        y += h; hr(y);
      } else {
        const righe = g.righe.filter(r => r.includi && kg.righe[r.id]);
        ensure(ROW * 2 + 4, true);
        y += 6;
        font(10, true); text(g.nome || ('Giornata ' + (gi + 1)), M, y + 14);
        if (g.data) { const w = doc.getTextWidth(g.nome || ''); font(9, false, GREY); text(dfmt(g.data), M + w + 10, y + 14); }
        y += ROW;
        righe.forEach(r => {
          ensure(ROW, true);
          font(9.5, false); text(r.nome, M + 12, y + 14, { maxWidth: 260 });
          if (r.tipo !== 'Extra') { rtext(nfmt(r.qta), M + 345, y + 14); font(9.5, false, GREY); text(UNITA[r.unita] !== undefined ? UNITA[r.unita] : r.unita, M + 352, y + 14); }
          font(9.5, false); rtext(eur(kg.righe[r.id]), R_, y + 14);
          y += ROW - 4;
        });
        ensure(ROW, true);
        y += 2; doc.setDrawColor(...LINE); doc.setLineWidth(0.5); doc.line(M + 345, y, R_, y);
        font(9.5, true); rtext(eur(kg.importo), R_, y + 14); font(8.5, false, GREY); rtext('Totale giornata', M + 345, y + 14);
        y += ROW; hr(y);
      }
    });

    // Diritti d'uso
    const P = q.params, L = q.licenza;
    const canali = P.canali.filter(c => L.canali.includes(c.id)).map(c => c.nome);
    const durata = (P.durate.find(d => d.id === L.durata) || {}).nome || '';
    const terr = (P.territori.find(t => t.id === L.territorio) || {}).nome || '';
    const voci = [['Canali', canali.length ? canali.join(', ') : '—'], ['Durata', durata], ['Territorio', terr], ['Esclusiva', L.esclusiva ? 'Sì' : 'No']];
    font(9.5, false);
    const righeLic = voci.map(([k, v]) => [k, doc.splitTextToSize(v, 175)]);
    righeLic.push(['Importo', [K.licenza ? eur(K.licenza) : 'Inclusi']]);
    const hLic = 18 + righeLic.reduce((a, [, v]) => a + v.length * 12.5 + 5, 0);
    const tot = [['Giornate e post-produzione', eur(K.lavoro)]];
    if (K.sconto && Math.abs(K.sconto) >= 0.005) tot.push(['Sconto ' + nfmt(q.sconto * 100) + '%', eur(K.sconto)]);
    tot.push(['Diritti d\'uso', K.licenza ? eur(K.licenza) : 'Inclusi']);
    const f = [['Compenso', R.compenso], ['Rivalsa INPS ' + nfmt(P.fisc.rivalsa * 100) + '%', R.rivalsa], ['Totale fattura', R.totaleFattura]];
    if (R.bollo) f.push(['Marca da bollo', R.bollo]);
    const hTot = (tot.length + f.length) * 18 + 40;
    y += 26; ensure(Math.max(hLic, hTot));
    const yTop = y;

    // Colonna sinistra: diritti d'uso
    label('Diritti d\'uso', M, y); y += 16;
    righeLic.forEach(([k, v], i) => {
      const last = i === righeLic.length - 1;
      font(9, false, GREY); text(k, M, y); font(9, last, INK); text(v, M + 62, y); y += v.length * 12.5 + 5;
    });
    const yLic = y;

    // Colonna destra: totali
    y = yTop + 2;
    const xL = R_ - 230;
    tot.forEach(([k, v]) => { font(9.5, false, GREY); text(k, xL, y); font(9.5, false); rtext(v, R_, y); y += 18; });
    doc.setDrawColor(...LINE); doc.setLineWidth(0.5); doc.line(xL, y - 8, R_, y - 8); y += 6;
    f.forEach(([k, v]) => { font(9.5, false, GREY); text(k, xL, y); font(9.5, false); rtext(eur(v), R_, y); y += 18; });
    doc.setDrawColor(...ACC); doc.setLineWidth(1.2); doc.line(xL, y - 6, R_, y - 6);
    y += 14;
    font(13, true); text('Totale', xL, y); rtext(eur(R.totaleCliente), R_, y);
    y = Math.max(y + 18, yLic) + 8;
    hr(y); y += 22;

    // Note, condizioni e firma
    const blocco = (titolo, corpo, size) => {
      if (!corpo) return;
      font(size || 9, false);
      const ls = doc.splitTextToSize(corpo, R_ - M);
      ensure(16 + ls.length * 12.5);
      if (titolo) { label(titolo, M, y); y += 14; }
      font(size || 9, false, size ? GREY : INK); text(ls, M, y); y += ls.length * (size ? 11 : 12.5) + 10;
    };
    blocco('Note e condizioni', q.note);
    blocco('Validità', 'Offerta valida ' + (q.validita || 0) + ' giorni dalla data del preventivo' + (scad ? ', fino al ' + scad + '.' : '.'));
    if (s.iban) blocco('Pagamento', 'Bonifico bancario  ·  IBAN ' + s.iban + (s.nome ? '  ·  Intestato a ' + s.nome : ''));
    blocco('', 'Operazione in franchigia da IVA ai sensi dell\'art. 1, commi 54-89, L. 190/2014. Prestazione non soggetta a ritenuta d\'acconto.', 8);

    ensure(62);
    y += 4;
    label('Per accettazione', M, y); y += 40;
    doc.setDrawColor(...INK); doc.setLineWidth(0.5);
    doc.line(M, y, M + 150, y); doc.line(M + 200, y, R_, y);
    font(8, false, GREY); text('Data', M, y + 12); text('Timbro e firma del cliente', M + 200, y + 12);

    // Numeri di pagina
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      font(7.5, false, GREY);
      text([s.nome, 'Preventivo ' + (q.numero || '')].filter(Boolean).join('  ·  '), M, H - M + 18);
      if (n > 1) rtext('Pagina ' + i + ' di ' + n, R_, H - M + 18);
    }
    return doc;
  }

  function nomeFile(q) {
    const c = (q.cliente || 'Cliente').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `Preventivo_${c}_${(q.numero || '').replace(/[^A-Za-z0-9-]/g, '')}.pdf`;
  }

  root.PDF = { crea, nomeFile, eur, nfmt, dfmt, addDays };
})(typeof self !== 'undefined' ? self : this);
