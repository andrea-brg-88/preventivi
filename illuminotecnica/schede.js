/* Le schede: per ognuna i campi da compilare, che cosa si può cercare e la risposta.
   Nessun riferimento alla pagina: ricevono valori, restituiscono testi e numeri pronti da mostrare.
   x = valori (set attivo più quelli della scheda), q = { c: che cosa cerchi, im: scala, a: attrezzatura }. */
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./motore.js') : root.Motore;
  const { L, nf, nomeN, nomeT, nomeI, nomeP, nomeS, nomeE, tacca } = M;

  /* ---------- Capitoli, nello stesso ordine del documento ---------- */
  const CAPITOLI = ['La luce come grandezza misurabile', 'Lo stop', 'L\'esposizione', 'Diaframma', 'Tempo di otturazione', 'ISO', 'Esposimetria',
    'Legge dell\'inverso del quadrato', 'Numero guida', 'Il sistema zonale, impianto originale', 'Il sistema zonale nel digitale'];

  /* ---------- Attrezzatura ---------- */
  const FLASH = {
    sb: { n: 'SB-700', z: [16, 17, 18, 20, 24, 28, 35, 50, 70, 85, 105, 120] },
    gx: { n: 'Godox TT685N', z: [20, 24, 28, 35, 50, 70, 80, 105, 135, 200] },
    ng: { n: 'Numero guida' }
  };
  const FOCALI = [18, 24, 35, 50, 70, 85, 105, 135, 200, 300];
  const LENTI = { a: '18-200', b: '50 mm', c: '70-300' };
  // W = larghezza in metri; telo = superficie che si accende tutta; per, mar = perdita di partenza e margine, in stop.
  const MOD = {
    nudo: { n: 'Testa nuda', da: 'dal tubo del flash', W: .07, per: 0, mar: 0 },
    s80: { n: 'Softbox 80×80', da: 'dal telo', W: .8, telo: 1, mar: 1 },
    s40: { n: 'Softbox 40×40', da: 'dal telo', W: .4, telo: 1, mar: 1 },
    pan: { n: 'Pannello Ø 80, telo diffusore', da: 'dal telo', W: .8, tondo: 1, telo: 1, per: 1.4, mar: 1 },
    omt: { n: 'Ombrello, luce attraverso', da: 'dall\'ombrello', W: .6, tondo: 1, telo: 1, per: 2.4, mar: 1 },
    omn: { n: 'Ombrello, esterno nero', da: 'dall\'ombrello', W: .6, tondo: 1, telo: 1, per: 2, mar: 1 },
    oma: { n: 'Ombrello, esterno argento', da: 'dall\'ombrello', W: .6, tondo: 1, telo: 1, per: 1.6, mar: 1 },
    par: { n: 'Parabola', da: 'dal tubo del flash', W: .18, per: 0, mar: .5 },
    g1: { n: 'Parabola con griglia', da: 'dal tubo del flash', W: .18, gr: 0, mar: .5 },
    g2: { n: 'Parabola con griglia', da: 'dal tubo del flash', W: .18, gr: 1, mar: .5 },
    g3: { n: 'Parabola con griglia', da: 'dal tubo del flash', W: .18, gr: 2, mar: .5 },
    con: { n: 'Cono', da: 'dal tubo del flash', W: .06, per: 1, mar: 1 }
  };
  const ATT0 = { gn: {}, gm: {}, per: {}, dove: {}, ar: {}, lato: {}, teli: { s80: 1, s40: 1 }, gr: [20, 30, 40], hss: null, inc: null, spot: null, ott: null };

  const nomeMod = (m, a) => MOD[m].n + (MOD[m].gr !== undefined ? ` ${a.gr[MOD[m].gr]}°` : '');
  const lato = (m, a) => a.lato[m] || MOD[m].W;
  const sorgente = (m, a) => a.ar[m] ? { ar: a.ar[m] } : MOD[m].telo ? { W: lato(m, a), tondo: MOD[m].tondo } : null;
  const perGriglia = g => g <= 10 ? .7 : g <= 20 ? .55 : .4;
  const perTipica = (m, a) => MOD[m].gr !== undefined ? perGriglia(a.gr[MOD[m].gr]) : a.teli[m] ? (a.teli[m] === 2 ? 2.2 : 1.7) : MOD[m].per;
  const elencoMod = (a, senza = []) => Object.keys(MOD).filter(m => !senza.includes(m)).map(m => [m, nomeMod(m, a)]);
  const zoom = x => x['z' + x.flash];
  const zRif = f => f === 'sb' ? 24 : 35; // zoom di riferimento, circa 35 mm su pieno formato
  const gnDich = (f, z) => f === 'sb' ? M.gnSB(z) : M.gnGX(z);
  // Una misura è una lettura fatta a una certa distanza, segnata in «dove». Qui passa alla scala di lontano, comune a tutti i conti.
  const scarto = (c, m, a) => a.dove[c] ? M.manca(a.dove[c], sorgente(m, a)) : 0;
  const gnNudo = (f, z, a) => { const k = f + '|' + z; return a.gn[k] ? a.gn[k] * 2 ** (scarto('gn|' + k, 'nudo', a) / 2) : gnDich(f, z); };
  // Resa del flash così com'è montato: g in stop, margine, da dove viene il numero.
  function resa(x, a) {
    const f = x.flash;
    if (f === 'ng') return { g: 2 * L(x.ng), m: .5, da: 'ng' };
    if (x.mod === 'nudo') {
      const z = zoom(x), mis = a.gn[f + '|' + z];
      return { g: 2 * L(gnNudo(f, z, a)), m: mis ? .25 : f === 'gx' && z !== 200 ? 1 : .5, da: mis ? 'mis' : f === 'gx' ? (z === 200 ? 'godox' : 'stima') : 'nikon' };
    }
    const k = f + '|' + x.mod;
    if (a.gm[k]) return { g: 2 * L(a.gm[k]) + scarto('gm|' + k, x.mod, a), m: .25, da: 'mis', dm: a.dove['gm|' + k] };
    const z = zRif(f), base = 2 * L(gnNudo(f, z, a)), mb = a.gn[f + '|' + z] ? .25 : f === 'gx' ? 1 : .5;
    if (a.per[k] !== undefined) return { g: base - a.per[k] + scarto('per|' + k, x.mod, a), m: Math.max(mb, .25), da: mb > .25 ? 'perdita' : 'mis', dm: a.dove['per|' + k] };
    return { g: base - perTipica(x.mod, a), m: mb + MOD[x.mod].mar, da: 'mod' };
  }

  /* ---------- Testi e numeri ---------- */
  const tr = t => t.replace(/,(\d*?)0+(?!\d)/, (m, a) => a ? ',' + a : '');
  const fd = m => !isFinite(m) ? 'infinito' : m >= 99.5 ? nf(m, 0) + ' m' : m >= .995 ? nf(m) + ' m' : m >= .0995 ? nf(m * 100, 0) + ' cm' : m >= .00995 ? tr(nf(m * 100, 1)) + ' cm' : m >= .00095 ? tr(nf(m * 1000, 1)) + ' mm' : nf(m * 1000) + ' mm';
  const mis2 = (a, b) => a >= .995 ? `${nf(a)} × ${nf(b)} m` : `${nf(a * 100, 0)} × ${nf(b * 100, 0)} cm`;
  const st = (x, d = 2) => tr(nf(Math.abs(x), d)) + ' stop';
  const sg = (x, d = 2) => Math.abs(x) < .005 ? '0 stop' : (x > 0 ? '+' : '−') + st(x, d);
  const lab = l => 'L* ' + tr(nf(l, 1));
  const ROM = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  // Zona con i terzi: V, V⅓, V⅔.
  function nomeZ(z) {
    if (z < -.17) return 'sotto la zona 0';
    if (z > 10.17) return 'oltre la zona X';
    const u = tacca(z, 'terzi'), k = Math.floor(u / 30), r = u - k * 30;
    return 'zona ' + ROM[k] + ({ 10: '⅓', 20: '⅔' }[r] || '');
  }
  const su = t => t[0].toUpperCase() + t.slice(1);
  const mar = m => `Margine ±${Math.floor(m) || ''}${{ .25: '¼', .5: '½', .75: '¾' }[m % 1] || ''} stop`;
  const piu = (n, uno, tanti) => n === 1 ? `1 ${uno}` : `${n} ${tanti}`;
  const cm = m => Math.max(.001, Math.round(m * 1000) / 1000); // le distanze del set non scendono sotto il millimetro
  // Misure da salvare: se la lettura non vale non si offre (null); se è solo improbabile si salva «lo stesso» (forse).
  const leggibile = l => l >= 6 && l < 99, illeggibile = rimedio => `Sotto L* 6 o sopra L* 99 il grigio non si legge: ${rimedio}.`;
  const misurato = (t, c, a) => `${t}, misurato${a.dove[c] ? ` a ${fd(a.dove[c])}` : ''}`;
  const daVicino = W => `Così vicino il valore vale per questa distanza. Perché valga anche alle altre, misura da almeno ${fd(2 * W)}.`;
  const fuoriZona = n => n ? `${piu(n, 'lettura fuori', 'letture fuori')} dalla zona leggibile: non conta${n > 1 ? 'no' : ''}. ` : '';

  const ENTRO = { N: [50, 300], T: [-150, 390], I: [0, 180], P: [-210, 0] };
  const ETIC = { N: 'Diaframma', T: 'Tempo', I: 'ISO', P: 'Potenza', d: 'Distanza della luce' };
  const NOME = { N: u => 'f/' + nomeN(u), T: nomeT, I: u => 'ISO ' + nomeI(u), P: nomeP };
  const scala = (k, s) => k === 'P' ? (s === 'interi' ? s : 'terzi') : (k === 'I' || k === 'T') && s === 'decimi' ? 'terzi' : s;
  // Resto fra valore esatto e tacca: positivo = immagine più chiara.
  const resto = x => Math.abs(x) < .015 ? 'cade esatto sulla scala' : `resta ${nf(Math.abs(x))} stop più ${x > 0 ? 'chiaro' : 'scuro'}`;

  /* Risposta su una scala dello strumento. Fuori dalla corsa restituisce { fuori, manca }. */
  function valore(k, pos, q, o = {}) {
    const [a, b] = ENTRO[k], v = pos * 30, dest = o.usa || k;
    if (k === 'T' && pos < -16.4) return { fuori: -1, manca: -16.4 - pos };
    if (k === 'T' && v < a - 5) return { u: Math.round(v), big: M.lunga(2 ** -pos), res: 'posa B, con il cronometro', usa: { [dest]: Math.round(v) } };
    if (v > b + 5 || v < a - 5) return { fuori: v > b ? 1 : -1, manca: v > b ? (v - b) / 30 : (a - v) / 30 };
    const s = scala(k, q.im), u = Math.min(b, Math.max(a, tacca(pos, s)));
    return { u, big: NOME[k](u), res: resto((k === 'N' || k === 'T' ? -1 : 1) * (u / 30 - pos)), sc: { k, pos, lo: o.lo, hi: o.hi, u, s }, usa: { [dest]: u } };
  }
  const FUORI = {
    N: [r => ['Troppa luce', `${st(r, 1)} oltre f/32`], r => ['Non basta', `${st(r, 1)} più aperto di f/1,8`]],
    T: [r => ['Troppa luce', `${st(r, 1)} oltre 1/8000`], () => ['Oltre 24 ore', 'una posa fuori portata']],
    I: [r => ['Non basta', `a ISO 6400 mancano ${st(r, 1)}`], r => ['Troppa luce', `a ISO 100 ce n'è ${st(r, 1)} di troppo`]],
    P: [r => ['Non basta', `a piena potenza mancano ${st(r, 1)}`], r => ['Troppa luce', `anche a 1/128 ce n'è ${st(r, 1)} di troppo`]]
  };
  const RIMEDIO = {
    N: ['Abbassa la potenza o allontana la luce.', 'Alza la potenza o gli ISO, oppure avvicina la luce.'],
    T: ['Chiudi il diaframma, abbassa gli ISO o monta un filtro ND.', 'Apri il diaframma, alza gli ISO o togli un filtro.'],
    I: ['Apri il diaframma o aggiungi luce.', 'Chiudi il diaframma o togli luce.'],
    P: ['Avvicina la luce, alza gli ISO o apri il diaframma.', 'Allontana la luce, abbassa gli ISO o chiudi il diaframma.']
  };
  const RIMEDIO_AMB = {
    N: ['Accorcia il tempo, abbassa gli ISO o monta un filtro ND.', 'Allunga il tempo o alza gli ISO.'],
    T: RIMEDIO.T,
    I: ['Apri il diaframma o allunga il tempo.', 'Chiudi il diaframma o accorcia il tempo.']
  };
  const oltre = (k, r, amb) => { const i = r.fuori > 0 ? 0 : 1, [big, res] = FUORI[k][i](r.manca); return { big, res, nt: (amb ? RIMEDIO_AMB : RIMEDIO)[k][i] }; };
  // Risposta completa: se il valore esiste usa la nota della scheda, altrimenti spiega come uscirne.
  const rispondi = (l, k, pos, q, nt, o) => { const r = valore(k, pos, q, o); return r.fuori ? { l, ...oltre(k, r, q.amb) } : { l, ...r, nt }; };

  // Risposta in stop, nella scala scelta.
  function inStop(v, q, o = {}) {
    const u = tacca(v, q.im), d = v - u / 30;
    return { big: (o.nudo ? nomeS(u).replace('+', '') : nomeS(u)) + ' stop', res: o.res || (Math.abs(d) < .015 ? (v > .015 ? 'più luce' : v < -.015 ? 'meno luce' : 'nessuna differenza') : `valore esatto ${sg(v)}`), sc: { k: 'S', pos: v, lo: o.lo, hi: o.hi, u, s: q.im } };
  }
  // Una riga «da … a …»: come recuperare v stop con un comando solo (positivo = serve più luce).
  function riga(k, x, v, q, nome) {
    const et = nome || ETIC[k];
    if (k === 'd') { const z = M.distanza(x.d, -v, sorgente(x.mod, q.a)); return [et, z ? `da ${fd(x.d)} a ${fd(z)}` : 'più vicino non sale']; }
    const r = valore(k, x[k] / 30 + (k === 'N' || k === 'T' ? -v : v), q);
    if (r.fuori) return [et, `da ${NOME[k](x[k])} non ci arriva`];
    return [et, r.u === x[k] ? `resta ${NOME[k](x[k])}` : `da ${NOME[k](x[k])} a ${r.big}`];
  }
  const righe = (ks, x, v, q) => ks.split('').map(k => riga(k, x, v, q));

  /* ---------- Campi ----------
     k = chiave: con il punto davanti appartiene alla scheda, senza punto al set.
     c = che cosa rappresenta quando la cerchi, se diverso da k; sta = resta visibile anche mentre la cerchi.
     g = scala della ghiera, da e a = estremi, tx = testo del valore, e = etichetta sulla tacca, da0 = valore di confronto, opz = si aggiunge a richiesta. */
  const R = (k, l, o) => ({ t: 'ghiera', k, l, ...o });
  const D = (k, l, passo = .1, o) => ({ t: 'dist', k, l, passo, ...o });
  const SEG = (k, l, v, o) => ({ t: 'seg', k, l, v, ...o });
  const SEL = (k, l, v, o) => ({ t: 'sel', k, l, v, ...o });
  const LAB = (k, l, o) => ({ t: 'lab', k, l, ...o });
  const LABS = (l, v) => ({ t: 'labs', l, v });
  const TIT = l => ({ t: 'tit', l });
  const sFlash = con => SEG('flash', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N'], ...(con ? [['ng', 'Numero guida']] : [])]);
  const sMod = (a, l = 'Luce', senza) => SEL('mod', l, elencoMod(a, senza));
  const rZoom = (x, o) => R('z' + x.flash, 'Zoom sul display', { g: 'z', ...o });
  const sCrit = SEG('cr', 'Deve reggere', [['intera', 'Immagine intera'], ['cento', 'Controllo al 100%']], { et: 1 });
  const dDa = (x, a, l = 'Distanza') => `${l} ${MOD[x.mod].da}`;

  const C = [];
  const scheda = (id, cap, n, p, o) => C.push({ id, cap, n, p, loc: {}, cerca: [], set: ['N', 'T', 'I'], ...o });

  /* ================= 1. La luce ================= */
  scheda('taglio', 1, 'Luce di taglio', '1.3', {
    set: ['N', 'P', 'd'], loc: { av: .5, la: .5, x: 30 }, cerca: ['.x', '.la'],
    campi: () => [D('.av', 'Quanto sta davanti alla superficie', .05), D('.la', 'Quanto sta di lato', .05), R('.x', 'Stop da perdere', { g: 'S', da: 0, a: 120 })],
    esito(x, q) {
      const regola = 'Vale sulle superfici opache. Lato uguale al davanti: mezzo stop. Lato 1,7 volte il davanti: uno stop intero.';
      if (q.c === 'la') { const v = M.latoPer(x.av, x.x / 30); return { l: 'Spostamento di lato', big: fd(v), res: `con la luce ${fd(x.av)} davanti`, sc: { k: 'd', pos: 2 * L(Math.max(v, .01)) }, nt: regola }; }
      const v = M.taglio(x.av, x.la);
      return { l: 'Rispetto alla luce frontale', ...inStop(v, q), nt: regola, tab: [...righe('NP', x, -v, q), ['Se l\'hai spostata senza riavvicinarla', sg(3 * v)]] };
    }
  });
  scheda('riflesso', 1, 'Riflesso pieno su una superficie lucida', '1.4', {
    set: ['s', 'd'], loc: { w: .1, W: .8, src: null }, segue: { src: m => m[0] === 'o' ? 'oma' : ['s40', 'pan'].includes(m) ? m : 's80' }, cerca: ['.W', 'd'],
    campi: (x, q) => [D('.w', 'Larghezza dell\'oggetto lucido', .01), D('s', 'Obiettivo–oggetto', .05), D('d', 'Luce o pannello–oggetto', .05),
      ...(q.c === 'd' ? [SEL('.src', 'Che cosa si riflette', [['s80', 'Softbox 80×80'], ['s40', 'Softbox 40×40'], ['pan', 'Pannello Ø 80'], ['oma', 'Ombrello Ø 60'], ['mis', 'Un\'altra misura']], { c: '.W' })] : []),
      ...(q.c !== 'd' || x.src === 'mis' ? [D('.W', 'Larghezza della luce o del pannello', .05)] : [])],
    esito(x, q) {
      const nt = 'Solo superfici piane, con obiettivo e pannello in asse. Su un flacone o un anello serve molto di più.';
      if (q.c === 'd') {
        const W = x.src === 'mis' ? x.W : lato(x.src, q.a), v = M.distPannello(x.w, x.s, W);
        if (v <= 0) return { l: 'Distanza massima', big: 'Troppo piccolo', res: 'non è più largo dell\'oggetto', nt: 'Serve una luce più larga di quello che deve riempire, a qualunque distanza.' };
        return { l: 'Distanza massima', big: fd(v), res: 'più lontano, il riflesso non arriva ai bordi', sc: { k: 'd', pos: 2 * L(v) }, nt, usa: { d: cm(v) } };
      }
      const W = M.pannello(x.w, x.s, x.d), si = m => { const v = M.distPannello(x.w, x.s, lato(m, q.a)); return v <= 0 ? 'troppo piccolo' : v >= x.d ? `basta, fino a ${fd(v)}` : `non basta, avvicinalo a ${fd(v)}`; };
      return { l: 'Larghezza minima della luce', big: fd(W), res: `per riempire ${fd(x.w)} di oggetto`, nt, tab: [['Softbox 40×40', si('s40')], ['Ombrello Ø 60', si('oma')], ['Softbox 80×80', si('s80')], ['Pannello Ø 80', si('pan')]] };
    }
  });
  scheda('lucido', 1, 'Luce più vicina su un oggetto lucido', '1.4', {
    set: ['N', 'P', 'd'], loc: { d2: '=d', x: 30 }, cerca: ['.x', '.d2'],
    campi: (x, q) => [sMod(q.a), D('d', 'Distanza adesso'), D('.d2', 'Distanza nuova'), R('.x', 'Riflesso e materiale', { g: 'S', da: -120, a: 120, tx: u => u ? `${st(u / 30)} più ${u > 0 ? 'tenue' : 'acceso'}` : 'uguale' })],
    esito(x, q) {
      const s = sorgente(x.mod, q.a), nt = 'La distanza regola il rapporto fra riflesso e colore del materiale. Il riflesso, da solo, non diventa mai più chiaro.';
      if (q.c === 'd2') { const v = M.distanza(x.d, -x.x / 30, s); return v ? { l: 'Distanza nuova', big: fd(v), res: `era ${fd(x.d)}`, sc: { k: 'd', pos: 2 * L(v) }, nt, usa: { d: cm(v) }, reset: 1, tab: righe('NP', x, -x.x / 30, q) } : { l: 'Distanza nuova', big: 'Non ci arrivi', res: 'da vicino una luce grande smette di salire', nt: 'Usa una luce più piccola, oppure accontentati di meno stacco.' }; }
      const v = -M.caduta(x.d, x.d2, s), r = v > .015 ? 'più tenue e più largo' : v < -.015 ? 'più acceso e più stretto' : 'come prima';
      return { l: 'Il materiale', ...inStop(v, q), nt, usa: { d: x.d2 }, reset: 1, tab: [['Riflesso, dopo la correzione', Math.abs(v) < .015 ? r : `${st(v)} ${r}`], ...righe('NP', x, -v, q)] };
    }
  });

  /* ================= 2. Lo stop ================= */
  const volteTxt = f => f >= 1 ? `${tr(nf(f, f < 10 ? 2 : f < 100 ? 1 : 0))} volte` : `${tr(nf(f * 100, f < .1 ? 1 : 0))}%`;
  scheda('stop', 2, 'Stop e quantità di luce', '2.1', {
    set: ['N', 'T', 'I', 'P', 'd'], loc: { x: 60, v: 4 }, cerca: ['.v', '.x'],
    campi: () => [R('.x', 'Stop', { g: 'S', da: -300, a: 300 }), { t: 'num', k: '.v', l: 'Quante volte la luce', passo: 1 }],
    esito(x, q) {
      const v = q.c === 'x' ? L(x.v) : x.x / 30, f = 2 ** v, tab = [...righe('NTIPd', x, v, q)];
      if (q.c === 'x') return { l: 'In stop', ...inStop(v, q), nt: 'Gli stop si sommano, le volte si moltiplicano: due stop più tre stop sono cinque stop, cioè 32 volte.', tab };
      return { l: 'Quantità di luce', big: volteTxt(f), res: f >= 1 ? 'la luce di partenza' : `della luce, ${volteTxt(1 / f)} meno`, sc: { k: 'S', pos: v, u: x.x, s: 'terzi' }, nt: 'Qui sotto lo stesso passo su ogni comando, partendo dal tuo set. Ne basta uno.', tab };
    }
  });
  const ND = [[2, '0,3'], [4, '0,6'], [8, '0,9'], [16, '1,2'], [64, '1,8'], [1000, '3,0']];
  scheda('filtri', 2, 'Filtri ND e polarizzatore', '2.2', {
    amb: 1,    loc: { nd: [64], pol: 0, T0: '=T', N0: '=N', I0: '=I' }, cerca: ['T', 'N', 'I'],
    campi: () => [{ t: 'chips', k: '.nd', l: 'Filtri montati', v: ND.map(([f, d]) => [f, 'ND' + f, d]) }, SEG('.pol', 'Polarizzatore', [[0, 'No'], [30, '1 stop'], [40, '1⅓'], [45, '1½']], { et: 1 }),
      TIT('Esposizione giusta senza filtri'), ...['T', 'N', 'I'].map(k => R(`.${k}0`, ETIC[k], { c: k, sta: 1 }))],
    esito(x, q) {
      const v = x.nd.reduce((a, f) => a + L(f), 0) + x.pol / 30, k = q.c, pos = x[k + '0'] / 30 + (k === 'I' ? v : -v);
      const nt = x.pol ? 'Quanto toglie il polarizzatore cambia da filtro a filtro: misura il tuo. Sui metalli nudi da solo fa poco.' : 'Con il flash il tempo non recupera niente: usa diaframma, ISO o potenza.';
      const r = rispondi(k === 'T' ? 'Tempo con i filtri' : k === 'N' ? 'Diaframma con i filtri' : 'ISO con i filtri', k, pos, q, nt);
      if (r.usa) r.res = k === 'T' && r.u < -150 ? r.res : v ? `${st(v)} in tutto, ${r.res.replace('cade ', '')}` : 'nessun filtro montato';
      if (r.usa) { r.usa = { T: x.T0, N: x.N0, I: x.I0, ...r.usa }; r.poi = { T0: x.T0, N0: x.N0, I0: x.I0 }; }
      return { ...r, tab: [['Tolgono in tutto', st(v)], ['Densità scritta sui filtri', nf(x.nd.reduce((a, f) => a + (ND.find(n => n[0] === f) ? +ND.find(n => n[0] === f)[1].replace(',', '.') : 0), 0), 1)], ['Se li lasci sul flash, servono', `${sg(v)} di potenza`]] };
    }
  });
  scheda('scale', 2, 'Da una scala all\'altra', '2.3', {
    met: 1, set: ['N'], loc: { Nx: 192 },
    campi: () => [R('.Nx', 'Valore letto', { g: 'N', da: 0, a: 390 })],
    esito(x, q) {
      const pos = x.Nx / 30, u = tacca(pos, q.im), una = s => { const w = tacca(pos, s); return [{ interi: 'In stop interi', mezzi: 'In mezzi stop', terzi: 'In terzi di stop', decimi: 'In decimi di stop' }[s], `f/${nomeN(w)}, ${Math.abs(w / 30 - pos) < .005 ? 'esatto' : sg(pos - w / 30)}`]; };
      return { l: 'Da impostare', big: 'f/' + nomeN(u), res: resto(pos - u / 30), sc: { k: 'N', pos, u, s: q.im }, usa: { N: Math.min(300, Math.max(50, u)) },
        nt: { interi: 'A stop interi lo scarto arriva a mezzo stop.', mezzi: 'A mezzi stop lo scarto arriva a un quarto di stop.', terzi: 'Fra decimi e terzi lo scarto arriva a un sesto di stop.', decimi: 'A decimi lo scarto è trascurabile, ma la macchina non li imposta.' }[q.im] + ' Quello che resta lo recuperi con il cursore Esposizione.',
        tab: ['interi', 'mezzi', 'terzi', 'decimi'].map(una) };
    }
  });

  /* ================= 3. L'esposizione ================= */
  const fase = [['prima', 'Lo scatto che funziona'], ['dopo', 'Che cosa cambio']];
  scheda('esposizione', 3, 'Da un\'esposizione a un\'altra', '3.3', {
    amb: 1,    loc: { fase: 'dopo', N2: '=N', T2: '=T', I2: '=I', ev: 0 }, cerca: ['.T2', '.N2', '.I2', '.ev'],
    campi: x => [SEG('.fase', 'Fase', fase), ...(x.fase === 'prima' ? [R('N', 'Diaframma'), R('T', 'Tempo'), R('I', 'ISO')]
      : [R('.N2', 'Diaframma', { da0: 'N' }), R('.T2', 'Tempo', { da0: 'T' }), R('.I2', 'ISO', { da0: 'I' }), R('.ev', 'Esposizione', { g: 'S', da: -90, a: 90, tx: evTxt })])],
    esito(x, q) {
      const dN = (x.N2 - x.N) / 30, dT = (x.T2 - x.T) / 30, dI = (x.I2 - x.I) / 30, e = x.ev / 30, nt = 'Vale per la luce continua. Con il flash il tempo non cambia il soggetto: usa Prima e dopo.';
      const nuovo = r => r.usa ? { ...r, usa: { N: x.N2, T: x.T2, I: x.I2, ...r.usa }, reset: 1, usaL: 'Nuovo set' } : r;
      if (q.c === 'ev') { const v = dI - dN - dT; return { l: 'Esposizione', ...inStop(v, q, { res: Math.abs(v) < .015 ? 'uguale a prima' : `esatti ${sg(v)}, più ${v > 0 ? 'chiaro' : 'scuro'}` }), nt, usa: { N: x.N2, T: x.T2, I: x.I2 }, reset: 1, usaL: 'Nuovo set' }; }
      if (q.c === 'T2') return nuovo(rispondi('Tempo', 'T', x.T / 30 + dI - dN - e, q, nt));
      if (q.c === 'N2') return nuovo(rispondi('Diaframma', 'N', x.N / 30 + dI - dT - e, q, nt));
      return nuovo(rispondi('ISO', 'I', x.I / 30 + dN + dT + e, q, nt));
    }
  });
  function evTxt(u) { return u ? `${nomeS(u)} stop` : 'uguale a prima'; }
  const SCENE = [[16, 'neve o sabbia al sole'], [15, 'sole pieno'], [14, 'sole velato'], [13, 'cielo coperto luminoso'], [12, 'ombra aperta'], [9, 'interno molto illuminato'], [7, 'interno domestico luminoso'], [5, 'interno di sera'], [3, 'strada di notte'], [0, 'una candela'], [-3, 'luna piena'], [-10, 'cielo stellato']];
  function cheLuce(e) {
    if (e > 16.5) return 'più del sole sulla neve';
    const v = SCENE.reduce((a, b) => Math.abs(b[0] - e) < Math.abs(a[0] - e) ? b : a);
    if (Math.abs(v[0] - e) <= .6) return v[1];
    const s = SCENE.filter(c => c[0] > e).pop(), g = SCENE.find(c => c[0] < e);
    return g ? `fra ${g[1]} e ${s[1]}` : 'meno del cielo stellato';
  }
  // Coppie equivalenti: diaframmi interi da f/2 a f/22, tempo che ne segue.
  const coppie = (ev, x, q) => [60, 90, 120, 150, 180, 210, 240, 270].map(N => { const r = valore('T', ev - N / 30, q); return r.fuori ? null : [`f/${nomeN(N)}`, r.big, { N, T: r.u }]; }).filter(Boolean);
  scheda('ev', 3, 'EV della scena', '3.5, 3.6', {
    amb: 1,    loc: { E: 390 }, cerca: ['.E', 'T', 'N'],
    campi: x => [R('.E', 'EV letto a ' + NOME.I(x.I), { g: 'E' }), R('N', 'Diaframma'), R('T', 'Tempo'), R('I', 'ISO')],
    esito(x, q) {
      const e = q.c === 'E' ? (x.N + x.T) / 30 : x.E / 30, e100 = e - x.I / 30, tab = coppie(e, x, q), tabL = 'Coppie equivalenti, tocca per usarle';
      const nt = `${su(cheLuce(e100))}. Più EV, più luce nella scena; a scena ferma, salire di EV scurisce la foto.`;
      if (q.c === 'E') { const u = tacca(e, q.im); return { l: 'Valore di esposizione', big: 'EV ' + nomeE(u), res: x.I ? `riportato a ISO 100: EV ${nomeE(tacca(e100, q.im))}` : 'a ISO 100', sc: { k: 'E', pos: e, u, s: q.im }, nt, tab, tabL }; }
      const r = q.c === 'T' ? rispondi('Tempo', 'T', e - x.N / 30, q, nt) : rispondi('Diaframma', 'N', e - x.T / 30, q, nt);
      return { ...r, tab, tabL };
    }
  });
  scheda('sedici', 3, 'Regola del 16', '3.5', {
    amb: 1,    loc: { lu: 15, co: 0 }, cerca: ['T', 'N', 'I'],
    campi: () => [SEL('.lu', 'Che luce c\'è', [[16, 'Neve o sabbia al sole'], [15, 'Sole pieno, ombre nette'], [14, 'Sole velato, ombre morbide'], [13, 'Coperto luminoso, senza ombre'], [12, 'Ombra aperta']]),
      { t: 'sw', k: '.co', l: 'Primo piano in controluce', s: '2 stop in più' }, R('N', 'Diaframma'), R('T', 'Tempo'), R('I', 'ISO')],
    esito(x, q) {
      const e = +x.lu - (x.co ? 2 : 0) + x.I / 30, nt = 'È un controllo, non una misura. Vale con il soggetto illuminato di fronte, da due ore dopo l\'alba a due ore prima del tramonto.';
      const r = q.c === 'T' ? rispondi('Tempo', 'T', e - x.N / 30, q, nt) : q.c === 'N' ? rispondi('Diaframma', 'N', e - x.T / 30, q, nt) : rispondi('ISO', 'I', (x.N + x.T) / 30 - (x.lu - (x.co ? 2 : 0)), q, nt);
      return { ...r, tab: coppie(q.c === 'I' && r.usa ? e - x.I / 30 + r.u / 30 : e, x, q), tabL: 'Coppie pronte, tocca per usarle' };
    }
  });

  /* ================= 4. Diaframma ================= */
  // Schede gemelle: due valori della stessa scala, oppure uno e gli stop.
  function passoSchede(k, v1, v2, seg, nt, ks, nome) {
    return {
      amb: k === 'T', set: ['N', 'T', 'I', 'P'], loc: { [k + '2']: '=' + k, x: 30 }, cerca: ['.x', `.${k}2`],
      campi: () => [R(k, v1), R(`.${k}2`, v2), R('.x', 'Stop', { g: 'S', da: -300, a: 300, tx: u => u ? `${nomeS(u)} stop, ${u > 0 ? 'più' : 'meno'} luce` : 'nessun cambio' })],
      esito(x, q) {
        if (q.c === 'x') { const v = seg * (x[k + '2'] - x[k]) / 30; return { l: 'Differenza', ...inStop(v, q, { res: Math.abs(v) < .015 ? 'nessuna differenza' : `${v > 0 ? 'più' : 'meno'} luce: ${volteTxt(2 ** v)}` }), nt, usa: { [k]: x[k + '2'] }, reset: 1, tab: righe(ks, x, -v, q), tabL: 'Per tenere la stessa esposizione, uno di questi' }; }
        const r = rispondi(nome, k, x[k] / 30 + seg * x.x / 30, q, nt);
        return { ...r, reset: 1, tab: righe(ks, x, -x.x / 30, q), tabL: 'Per tenere la stessa esposizione, uno di questi' };
      }
    };
  }
  scheda('diaframma', 4, 'Da un diaframma all\'altro', '4.2, 4.3', passoSchede('N', 'Diaframma di partenza', 'Diaframma di arrivo', -1, 'I numeri sulla ghiera sono arrotondati: qui il conto usa i valori veri.', 'TIP', 'Diaframma di arrivo'));

  const cdc = x => x.cr === 'cento' ? .01 : .02, notaCr = x => x.cr === 'cento' ? 'Criterio severo: rispetto all\'immagine intera la profondità si dimezza.' : 'Vale per l\'immagine guardata intera. Se ritagli o controlli al 100%, cambia voce.';
  scheda('pdc', 4, 'Profondità di campo', '4.9', {
    set: ['N', 'F', 's'], loc: { da: 2.4, a: 2.65 }, cerca: ['.fas', 'N'],
    campi: (x, q) => [sCrit, R('F', 'Focale', { g: 'F' }), ...(q.c === 'fas' ? [D('s', 'Obiettivo–soggetto'), R('N', 'Diaframma')] : [{ t: 'dist2', k: '.da', k2: '.a', c: '.fas', l: 'Fascia nitida, da e a' }])],
    esito(x, q) {
      const c = cdc(x), f = x.F, zoomNota = s => s < 1 && f >= 70 ? 'Da vicino lo zoom accorcia la focale vera: usa Profondità nello still life e misura quanto inquadri.' : notaCr(x);
      const apre = (u, F) => u < 110 && F !== 50 ? ' Con questa focale le tue ottiche non aprono così tanto.' : '';
      const corto = p => p < 4 * f ? { l: q.c === 'fas' ? 'Fascia nitida' : 'Diaframma', big: 'Troppo vicino', res: `a ${f} mm non metti a fuoco qui`, nt: 'Usa Profondità nello still life: parte da quanto inquadri, non dalla focale.' } : null;
      if (q.c === 'fas') {
        if (corto(x.s * 1000)) return corto(x.s * 1000);
        const s = x.s * 1000, N = 2 ** (x.N / 60), r = M.fascia(f, N, s, c), t = r.a - r.da, inf = !isFinite(r.a), h = r.h + f;
        return { l: 'Fascia nitida', big: inf ? 'Infinito' : fd(t / 1000), res: inf ? `nitido da ${fd(r.da / 1000)} in poi` : `da ${nf(r.da / 1000)} a ${nf(r.a / 1000)} m: ${fd((s - r.da) / 1000)} davanti, ${fd((r.a - s) / 1000)} dietro`,
          sc: { k: 'riga', c: s, lo: r.da, hi: r.a, m: 1 }, nt: apre(x.N, f).trim() || zoomNota(x.s), tab: [['Tutto nitido fino all\'infinito', `fuoco a ${fd(h / 1000)}, da ${fd(h / 2000)} in poi`]] };
      }
      const p = Math.min(x.da, x.a) * 1000, z = Math.max(x.da, x.a) * 1000;
      if (z - p < 1) return { l: 'Diaframma', big: '…', res: 'scrivi due distanze diverse', nt: notaCr(x) };
      if (corto(p)) return corto(p);
      const r = M.daEstremi(f, p, z, c), v = 2 * L(r.N), fu = `Metti a fuoco a ${nf(r.s / 1000)} m`, usa = { s: cm(r.s / 1000) };
      if (v > 10.17) return { l: 'Diaframma', big: 'Oltre f/32', res: fu, nt: 'Con questa focale non ci arrivi: allontanati, accorcia la focale o unisci più scatti.' };
      if (v < 1.67) return { l: 'Diaframma', big: 'f/1,8', res: fu, nt: 'Anche a tutta apertura la fascia è più larga di quella che chiedi.', usa: { N: 50, ...usa } };
      const y = valore('N', v, q);
      return { l: 'Diaframma', ...y, res: fu, usa: { ...y.usa, ...usa }, nt: v > 8.17 ? 'Oltre f/16 il dettaglio cala dappertutto: allontanati o accorcia la focale.' : apre(y.u, f).trim() || zoomNota(r.s / 1000) };
    }
  });
  scheda('still', 4, 'Profondità nello still life', '4.9', {
    set: ['N', 'W', 'D'], cerca: ['N', 'D', 'W'],
    campi: () => [sCrit, D('W', 'Lato lungo inquadrato', .01), D('D', 'Profondità nitida', .01), R('N', 'Diaframma')],
    esito(x, q) {
      const k = cdc(x), W = x.W * 1000, P = x.D * 1000, N = 2 ** (x.N / 60), m = q.c === 'W' ? M.mVicino(P, N, k) : M.LATO / W, cam = M.LATO / m / 1000, perd = M.vicino(m);
      const tab = perd >= .1 ? [['Luce persa da così vicino', `circa ${st(perd, 1)}`]] : [];
      const corto = cam < .0935 ? 'Le tue ottiche si fermano a circa 9,5 cm inquadrati: più vicino servono tubi di prolunga.' : '';
      const meta = 'Metti a fuoco a metà della profondità, non a un terzo: da vicino si divide quasi in parti uguali.';
      if (q.c === 'N') {
        const v = 2 * L(M.nVicino(P, m, k));
        if (v > 8.17) { const fe = M.profVicino(2 ** 3.5, m, k), n = M.scatti(P, fe, .3); return { l: 'Diaframma', big: v <= 10.17 ? 'f/' + nomeN(tacca(v, 'terzi')) : 'Oltre f/32', res: `Meglio ${n} scatti a f/11`, sc: v <= 10.17 ? { k: 'N', pos: v, u: tacca(v, 'terzi'), s: 'terzi' } : null, nt: corto || `Oltre f/16 il dettaglio cala dappertutto. Fra uno scatto e l'altro sposta il fuoco di ${fd(fe * .7 / 1000)}.`, tab }; }
        if (v < 1.67) return { l: 'Diaframma', big: 'f/1,8', res: 'anche a tutta apertura ne hai di più', nt: corto || 'La profondità che chiedi è più piccola di quella che ottieni: scegli il diaframma per la resa.', tab };
        const y = valore('N', v, q); return { l: 'Diaframma', ...y, res: `con questo valore ne hai ${fd(M.profVicino(2 ** (y.u / 60), m, k) / 1000)}`, nt: corto || meta, tab };
      }
      if (q.c === 'D') { const e = M.profVicino(N, m, k); return { l: 'Profondità nitida', big: fd(e / 1000), res: `circa ${fd(e / 2000)} davanti e ${fd(e / 2000)} dietro il fuoco`, sc: { k: 'riga', c: 0, lo: -e / 2, hi: e / 2, mm: 1 }, nt: corto || meta, tab, usa: { D: cm(e / 1000) } }; }
      return { l: 'Lato lungo inquadrato', big: fd(cam), res: 'più stretto di così perdi profondità', nt: corto || 'È il lato lungo del fotogramma, orizzontale o verticale secondo come tieni la macchina.', tab, usa: { W: cm(cam) } };
    }
  });
  scheda('stacking', 4, 'Focus stacking', '4.9', {
    set: ['N', 'W', 'D'], loc: { ov: .3 },
    campi: () => [sCrit, D('W', 'Lato lungo inquadrato', .01), D('D', 'Profondità dell\'oggetto', .01), R('N', 'Diaframma'), SEG('.ov', 'Sovrapposizione', [[.2, '20%'], [.3, '30%'], [.5, '50%']], { et: 1 })],
    esito(x, q) {
      const k = cdc(x), m = M.LATO / (x.W * 1000), P = x.D * 1000, ov = +x.ov, fa = u => { const e = M.profVicino(2 ** (u / 60), m, k); return [M.scatti(P, e, ov), e]; }, [n, e] = fa(x.N), passo = e * (1 - ov) / 1000;
      return { l: 'Scatti', big: String(n), res: n === 1 ? `ne basta uno: hai ${fd(e / 1000)} nitidi` : `sposta il fuoco di ${fd(passo)} ogni volta`, nt: n > 15 ? `Sono ${n} lampi: con l'SB-700 fermati 10 minuti ogni 15 ravvicinati, con il Godox ogni 30 a piena potenza.` : 'Parti dal punto più vicino e finisci appena oltre il più lontano. Luce, diaframma e bilanciamento restano fermi.',
        tab: [150, 180, 210, 240].map(u => { const [c, f] = fa(u); return [`f/${nomeN(u)}`, `${piu(c, 'scatto', 'scatti')}, fetta di ${fd(f / 1000)}`, { N: u }]; }), tabL: 'Con un altro diaframma' };
    }
  });
  scheda('vicino', 4, 'Luce persa da vicino', '4.5', {
    set: ['N', 'W'], loc: { ob: 'z' },
    campi: () => [SEG('.ob', 'Obiettivo', [['b', '50 mm'], ['z', '18-200 o 70-300']], { et: 1 }), D('W', 'Lato lungo inquadrato', .01), R('N', 'Diaframma letto dal Sekonic')],
    esito(x, q) {
      const m = M.LATO / (x.W * 1000), v = M.vicino(m), z = x.ob === 'z';
      return { l: 'Da recuperare', ...inStop(v, q, { lo: z ? -.4 * v : 0, hi: z ? .2 * v : 0, res: z ? `fra ${nf(.6 * v, 1)} e ${nf(1.2 * v, 1)}: sugli zoom è una stima` : `valore esatto ${st(v)}` }),
        nt: 'Prova a tutta apertura: se mettendo a fuoco da vicino il numero sul display sale, la macchina compensa già.', tab: [...righe('NP', x, v, q), ['Quando misura la D7000', 'già compensato']] };
    }
  });
  scheda('chiudere', 4, 'Fin dove chiudere', '4.6', {
    set: ['N', 'W'], loc: { uso: 'a3' },
    campi: () => [SEG('.uso', 'Dove finisce l\'immagine', [['web', 'Web'], ['a4', 'Stampa A4'], ['a3', 'A3 o 100%']], { et: 1 }), D('W', 'Lato lungo inquadrato', .01), R('N', 'Il tuo diaframma')],
    esito(x, q) {
      const lim = { web: 9, a4: 8, a3: 7 }, p = M.vicino(M.LATO / (x.W * 1000)), pos = lim[x.uso] - p, v = pos - x.N / 30;
      const giu = (y, s) => Math.max(0, Math.floor((y + .1) * 30 / M.PASSO[s]) * M.PASSO[s]), u = giu(pos, q.im), fino = k => `fino a f/${nomeN(giu(lim[k] - p, 'terzi'))}`;
      return { l: 'Diaframma da non superare', big: 'f/' + nomeN(u), res: v > -.17 ? `a f/${nomeN(x.N)} il dettaglio regge` : `a f/${nomeN(x.N)} la foto si ammorbidisce`, sc: { k: 'N', pos, u: x.N, s: 'terzi' }, usa: v > -.17 ? null : { N: Math.max(50, u) },
        nt: v > -.17 ? 'Più chiudi più guadagni profondità, ma oltre questo valore il dettaglio cala dappertutto, anche sul fuoco.' : 'Se ti serve quella profondità, unisci più scatti: guarda Focus stacking.',
        tab: [['Per il web', fino('web')], ['Stampa A4', fino('a4')], ['Stampa A3 o controllo al 100%', fino('a3')], ...(p >= .1 ? [['Da così vicino il limite si abbassa di', st(p, 1)]] : [])] };
    }
  });
  scheda('inquadratura', 4, 'Stessa inquadratura, altra focale', '4.9', {
    set: ['F', 's'], loc: { F2: 135, s2: '=s' }, cerca: ['.s2', '.F2'],
    campi: () => [R('F', 'Focale adesso', { g: 'F' }), D('s', 'Distanza adesso'), R('.F2', 'Focale nuova', { g: 'F' }), D('.s2', 'Distanza nuova')],
    esito(x, q) {
      const nt = 'La fascia nitida resta quasi uguale, a pari diaframma. Cambiano la prospettiva e quanto sfondo entra.';
      if (q.c === 's2') { const v = M.stessaInquadratura(x.F, x.s, x.F2); return { l: 'Mettiti a', big: fd(v), res: Math.abs(v - x.s) < .005 ? 'dove sei già' : `${fd(Math.abs(v - x.s))} più ${v > x.s ? 'lontano' : 'vicino'}`, sc: { k: 'd', pos: 2 * L(v) }, nt, usa: { s: cm(v), F: x.F2 } }; }
      const v = x.F * x.s2 / x.s, f = FOCALI.reduce((a, b) => Math.abs(L(b / v)) < Math.abs(L(a / v)) ? b : a);
      return v < 17 || v > 320 ? { l: 'Focale', big: nf(v, 0) + ' mm', res: v > 320 ? 'più lunga delle tue ottiche' : 'più corta delle tue ottiche', nt: 'Con le tue ottiche vai da 18 a 300 mm: cambia distanza o ritaglia.' } : { l: 'Focale', big: nf(v, 0) + ' mm', res: v > 200 ? 'con il 70-300' : v >= 70 ? 'con il 18-200 o il 70-300' : Math.abs(v - 50) < 2 ? 'con il 50 o il 18-200' : 'con il 18-200', nt, usa: { F: f, s: x.s2 } };
    }
  });
  scheda('ottiche', 4, 'Scarto fra le tue ottiche', '4.4', {
    met: 1, set: ['N', 'T', 'I'], loc: { La: null, Lb: null, Lc: null, rif: 'b' },
    campi: () => [LABS('L* dello stesso grigio, a pari diaframma', [['.La', '18-200'], ['.Lb', '50 mm'], ['.Lc', '70-300']]), SEG('.rif', 'Ottica di riferimento', Object.entries(LENTI), { et: 1 })],
    esito(x, q) {
      const ks = Object.keys(LENTI), letta = k => leggibile(x['L' + k]), v = k => letta(k) && letta(x.rif) ? M.stopLab(x['L' + x.rif], x['L' + k]) : null, altri = ks.filter(k => k !== x.rif && v(k) !== null), male = ks.some(k => x['L' + k] !== null && !letta(k));
      if (!altri.length) return { l: 'Scarto più grande', big: '…', res: ks.filter(letta).length > 1 ? `manca la lettura del ${LENTI[x.rif]}` : 'scrivi almeno due letture', nt: male ? illeggibile('cambia esposizione e rifai gli scatti') : 'Stessa luce, stesso grigio, stesso diaframma: cambia solo l\'obiettivo.' };
      const k = altri.reduce((a, b) => Math.abs(v(b)) > Math.abs(v(a)) ? b : a), d = v(k), forse = Math.abs(d) > 1 ? 1 : 0;
      return { l: `${LENTI[k]} rispetto al ${LENTI[x.rif]}`, ...inStop(d, q, { res: Math.abs(d) < .015 ? 'lasciano passare la stessa luce' : `${st(d)} più ${d > 0 ? 'chiaro' : 'scuro'}` }), salva: Math.abs(d) > 3 ? null : { k: 'ott', v: { rif: x.rif, a: v('a'), b: v('b'), c: v('c') }, forse },
        nt: male ? illeggibile('rifai quello scatto') : forse ? 'Fra due ottiche lo scarto di solito resta entro mezzo stop: ricontrolla che diaframma, tempo e ISO siano gli stessi.' : 'Stessa luce, stesso grigio, stesso diaframma: cambia solo l\'obiettivo. Correggi quando cambi ottica a metà lavoro.', tab: altri.map(j => [LENTI[j], Math.abs(v(j)) < .015 ? 'nessuna correzione' : `${v(j) > 0 ? 'chiudi' : 'apri'} di ${st(v(j))}`]) };
    }
  });
  scheda('focale', 4, 'Focale reale da vicino', '4.8', {
    spenta: 1, set: ['F', 'W'], loc: { sp: .5 },
    campi: () => [D('.sp', 'Sensore–soggetto', .05), D('W', 'Lato lungo inquadrato', .01)],
    esito(x) { const v = M.focaleReale(x.sp * 1000, M.LATO / (x.W * 1000)); return { l: 'Focale che lavora davvero', big: nf(v, 0) + ' mm', res: 'ordine di grandezza', nt: 'La distanza parte dal segno del sensore sul corpo macchina. Serve a capire, non a calcolare: per quello usa quanto inquadri.' }; }
  });

  /* ================= 5. Tempo ================= */
  scheda('tempo', 5, 'Da un tempo all\'altro', '5.3, 5.8', passoSchede('T', 'Tempo di partenza', 'Tempo di arrivo', -1, 'Il tempo dosa solo la luce continua. Con il flash, fino a 1/250, il soggetto non cambia.', 'NI', 'Tempo di arrivo'));
  const quotaTxt = d => `${nf(M.quota(d) * 100, 0)}%`;
  scheda('ambiente', 5, 'Flash e luce ambiente', '5.12, 7.7', {
    met: 1, set: ['N', 'T', 'P'], loc: { Nf: '=N', Na: 90, Tl: '=T', T2: '=T', bal: -60 }, cerca: ['.bal', '.T2'],
    campi: () => [R('.Nf', 'Lettura del solo flash', { g: 'N', da: 0, a: 390 }), R('.Na', 'Lettura del solo ambiente', { g: 'N', da: 0, a: 390 }), R('.Tl', 'Tempo usato per la lettura'), R('.T2', 'Tempo dello scatto', { da0: '.Tl' }), R('.bal', 'Ambiente rispetto al flash', { g: 'S', da: -180, a: 60 })],
    esito(x, q) {
      const base = (x.Na - x.Nf) / 30, tutto = b => { const p = M.somma([x.Nf / 30, x.Nf / 30 + b]), r = valore('N', p, q); return r.fuori ? 'fuori scala' : r.big; };
      const nt = 'Il tempo sposta solo l\'ambiente, potenza e distanza solo il flash. Diaframma e ISO spostano tutti e due.';
      if (q.c === 'bal') { const b = base + (x.Tl - x.T2) / 30; return { l: 'Ambiente rispetto al flash', ...inStop(b, q, { res: `ambiente: ${quotaTxt(b)} della luce totale` }), nt: b < -4.9 ? 'L\'ambiente non si vede più. Controlla con uno scatto a flash spento: deve uscire nero.' : nt, usa: { T: x.T2 }, poi: { Tl: x.Tl, Nf: x.Nf }, tab: [['Flash sul totale', quotaTxt(-b)], ['Diaframma con tutto acceso', tutto(b)]] }; }
      const pos = x.Tl / 30 + base - x.bal / 30;
      if (pos > 8.17) return { l: 'Tempo', big: 'Oltre 1/250', res: `${st(pos - 8, 1)} oltre il sincro`, nt: 'Per scurire ancora l\'ambiente dai più potenza al flash e chiudi il diaframma, o spegni le altre luci.' };
      return { ...rispondi('Tempo', 'T', pos, q, nt), poi: { Tl: x.Tl, Nf: x.Nf }, tab: [['Flash sul totale', quotaTxt(-x.bal / 30)], ['Ambiente sul totale', quotaTxt(x.bal / 30)], ['Diaframma con tutto acceso', tutto(x.bal / 30)]] };
    }
  });
  scheda('hss', 5, 'HSS o filtro ND', '5.13', {
    set: ['N', 'T', 'P', 'd'], loc: { fl: '=flash', Th: 330, L1: null, L2: null },
    campi: x => [SEG('.fl', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]), R('.Th', 'Tempo che vuoi usare', { g: 'T', da: 250, a: 390 }), R('P', 'Potenza che useresti a 1/250'),
      ...(x.fl === 'gx' ? [LABS('Per misurare il Godox: L* dello stesso grigio, al buio', [['.L1', 'A 1/250'], ['.L2', 'In HSS']])] : [])],
    esito(x, q) {
      const n = (x.Th - 240) / 30, gx = x.fl === 'gx', b = gx ? (q.a.hss === null ? 1.9 : q.a.hss) : 1.9, stima = gx && q.a.hss === null, v = M.hss(x.Th, b), r = valore('P', x.P / 30 + v, q);
      // Misura del Godox: due scatti allo stesso grigio. Vale solo se la perdita è credibile e la lettura scura si legge ancora.
      const lette = gx && x.L1 > 0 && x.L2 > 0, persa = lette ? M.stopLab(x.L2, x.L1) : 0, vale = lette && x.L1 < 99 && x.L2 >= 16 && persa - n > .2 && persa - n < 4;
      const no = !lette || vale ? '' : x.L1 >= 99 ? 'A 1/250 il grigio è bruciato: chiudi il diaframma e rifai i due scatti.' : persa <= .05 ? 'In HSS il grigio deve uscire più scuro che a 1/250: forse le due letture sono scambiate.'
        : x.L2 < 16 ? 'La lettura in HSS è troppo scura per fidarsi: rifai a 1/500, con il primo scatto fra L* 80 e 90.' : `Le due letture non tornano: qui di solito l'HSS toglie circa ${st(n + 1.9, 1)}, non ${st(persa, 1)}. Stessa potenza, stesso diaframma, senza luce ambiente.`;
      // Filtro intero subito sopra: quello che toglie in più si rende rallentando il tempo, che sotto 1/250 è libero.
      const k = Math.ceil(n - .05), filtro = 'ND' + 2 ** k, tf = nomeT(240 - (k - n) * 30), g = v - k;
      return { l: 'Il flash in HSS', ...inStop(-v, q, { lo: stima ? -1 : 0, hi: stima ? 1 : 0, res: r.fuori ? `a piena potenza mancano ${st(r.manca, 1)}` : `serve ${r.big} invece di ${nomeP(x.P)}` }),
        nt: no ? no : stima ? 'Godox non pubblica la perdita: questa è quella dell\'SB-700, margine ±1 stop. Misura la tua con due scatti, qui sotto.' : `Con un ${filtro} scatti a ${tf}, stesso diaframma aperto: il flash rende ${g > .05 ? st(g, 1) + ' in più che' : 'come'} in HSS.`,
        salva: vale ? { k: 'hss', v: Math.round((persa - n) * 100) / 100 } : null,
        tab: [...(vale ? [['Perdita dalle tue due letture', st(persa)]] : []), ['Filtro che fa lo stesso lavoro', `${filtro} a ${tf}`], ['Con il filtro il flash perde', st(k)], ['In HSS perde', st(v)], riga('d', x, v, q, 'Per recuperare con la distanza')] };
    }
  });
  const DURATE = [500, 1000, 2000, 3000, 4000, 5000, 8000, 10000, 15000, 20000, 25000, 30000, 40000];
  const dTxt = s => { const v = 1 / s, p = v >= 10000 ? 500 : v >= 1000 ? 50 : 10; return '1/' + Math.round(v / p) * p; };
  scheda('durata', 5, 'Durata del lampo', '5.14', {
    set: ['P'], loc: { fl: '=flash', dur: 10000 }, cerca: ['.dur', 'P'],
    campi: () => [SEG('.fl', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]), R('P', 'Potenza'), R('.dur', 'Durata che ti serve', { g: 'lista', v: DURATE, tx: v => '1/' + v })],
    esito(x, q) {
      const gx = x.fl === 'gx', cade = s => fd(Math.sqrt(2 * 9.81 * .3) * s), nt = gx ? 'Godox dichiara solo i due estremi: in mezzo è una stima. Se il movimento conta, fai una prova.' : 'Per congelare conta il lampo, non il tempo: abbassa la potenza e avvicina la luce.';
      if (q.c === 'P') {
        const ok = M.griglia(-210, 0, scala('P', q.im)).filter(u => M.durataVera(x.fl, u) <= 1.02 / x.dur).pop();
        if (ok === undefined) return { l: 'Potenza massima', big: 'Non ci arriva', res: `a 1/128 si ferma a ${dTxt(M.durataVera(x.fl, -210))}`, nt };
        return { l: 'Potenza massima', big: nomeP(ok), res: `il lampo dura ${dTxt(M.durataVera(x.fl, ok))}`, sc: { k: 'P', pos: ok / 30, u: ok, s: scala('P', q.im) }, nt, usa: { P: ok }, tab: [['Una goccia caduta da 30 cm si sposta di', cade(M.durataVera(x.fl, ok))]] };
      }
      const v = M.durataVera(x.fl, x.P), d = M.durata(x.fl, x.P);
      return { l: 'Il lampo congela come', big: dTxt(v), res: x.P > -30 ? `non ${dTxt(d)}: a piena potenza ha la coda lunga` : gx ? 'stimato' : 'dichiarato da Nikon', nt, tab: [['Una goccia caduta da 30 cm si sposta di', cade(v)], ...[0, -60, -120, -180].map(u => [`A ${nomeP(u)}`, dTxt(M.durataVera(x.fl, u)), { P: u }])] };
    }
  });

  /* ================= 6. ISO ================= */
  scheda('iso', 6, 'Da un ISO all\'altro', '6.8', passoSchede('I', 'ISO di partenza', 'ISO di arrivo', 1, 'In studio resta a ISO 100 e regola la potenza: ogni stop di ISO costa uno stop di margine sulle luci.', 'NTP', 'ISO di arrivo'));
  scheda('portata', 6, 'ISO e portata del flash', '6.9', {
    set: ['I', 'P', 'd'], loc: { I2: 60, d2: 4 }, cerca: ['.d2', '.I2'],
    campi: (x, q) => [sMod(q.a), R('I', 'ISO adesso'), D('d', dDa(x, q.a, 'Distanza adesso')), R('.I2', 'ISO nuovo'), D('.d2', 'Distanza nuova')],
    esito(x, q) {
      const s = sorgente(x.mod, q.a), nt = 'Per raddoppiare la distanza servono quattro volte gli ISO. Con il flash in manuale spegni ISO Auto.';
      if (q.c === 'd2') { const v = (x.I2 - x.I) / 30, d = M.distanza(x.d, v, s); return d ? { l: 'La luce può stare a', big: fd(d), res: Math.abs(v) < .015 ? 'stesso ISO, stessa distanza' : `era ${fd(x.d)}`, sc: { k: 'd', pos: 2 * L(d) }, nt, usa: { I: x.I2, d: cm(d) }, tab: righe('PN', x, -v, q), tabL: 'Se invece la luce resta dov\'è' } : { l: 'La luce può stare a', big: 'Non ci arrivi', res: 'da vicino una luce grande smette di salire', nt }; }
      const v = M.caduta(x.d, x.d2, s), r = rispondi('ISO nuovo', 'I', x.I / 30 + v, q, nt); if (r.usa) r.usa.d = x.d2; return r;
    }
  });

  /* ================= 7. Esposimetria ================= */
  const RESE = [[0, 'Piatta, da beauty'], [.5, 'Modellazione minima'], [1, 'Ritratto commerciale'], [1.5, 'Modellazione decisa'], [2, 'Ritratto drammatico'], [3, 'Chiaroscuro forte'], [4, 'Ombre quasi chiuse']];
  const resaDi = g => RESE.reduce((a, b) => Math.abs(b[0] - g) < Math.abs(a[0] - g) ? b : a)[1];
  const rap = r => `${tr(nf(r, r < 9.95 ? 1 : 0))}:1`;
  scheda('rapporto', 7, 'Rapporto key/fill', '7.5', {
    met: 1, set: ['N', 'I'], loc: { modo: 'let', Nk: '=N', Nf: 120, gap: 30, r: 3, con: 'sogg', Pf: -120 },
    campi: x => [SEG('.modo', 'Che cosa sai', [['let', 'Letture'], ['gap', 'Stop voluti'], ['rap', 'Rapporto voluto']]),
      ...(x.modo === 'gap' ? [R('.gap', 'Fill sotto la key di', { g: 'S', da: 0, a: 150, tx: u => u ? `${st(u / 30)}` : 'pari' })] : x.modo === 'rap' ? [R('.r', 'Rapporto richiesto', { g: 'lista', v: [2, 3, 4, 5, 6, 7, 8, 9, 12, 16], tx: v => v + ':1' }), SEG('.con', 'Come lo intende chi lo chiede', [['sogg', 'Sul soggetto'], ['sorg', 'Fra le due luci']], { et: 1 })] : []),
      R('.Nk', 'Lettura della key da sola', { g: 'N', da: 0, a: 390 }), R('.Nf', x.modo === 'let' ? 'Lettura del fill da solo' : 'Lettura del fill adesso', { g: 'N', da: 0, a: 390 }), ...(x.modo === 'let' ? [] : [R('.Pf', 'Potenza del fill adesso', { g: 'P' })])],
    esito(x, q) {
      const ora = (x.Nk - x.Nf) / 30;
      if (x.modo === 'let') {
        const g = Math.abs(ora), forte = Math.max(x.Nk, x.Nf) / 30, r = valore('N', M.somma([x.Nk / 30, x.Nf / 30]), q);
        return { l: ora < -.015 ? 'Il fill è più forte della key di' : 'Fra key e fill ci sono', ...inStop(g, q, { nudo: 1, res: Math.abs(g - tacca(g, q.im) / 30) < .015 ? resaDi(g).toLowerCase() : `${st(g)} esatti: ${resaDi(g).toLowerCase()}` }), usa: r.usa || null, poi: { Nk: x.Nk, Nf: x.Nf }, usaL: 'Usa il totale',
          nt: 'Una luce alla volta, le altre spente, con il disco piatto. L\'esposizione finale si legge con la cupola e tutto acceso.', tab: [['Sul soggetto, tutto acceso', rap(M.rSoggetto(g))], ['Fra le due luci', rap(M.rSorgenti(g))], ['Lato in luce e lato in ombra', st(M.latoLuce(g))], ['Diaframma con tutto acceso', r.fuori ? 'fuori scala' : `${r.big}, ${sg(M.somma([x.Nk / 30, x.Nf / 30]) - forte)}`]] };
      }
      const g = x.modo === 'gap' ? x.gap / 30 : x.con === 'sogg' ? M.daSoggetto(x.r) : M.daSorgenti(x.r), pos = x.Nk / 30 - g, u = tacca(pos, q.im), p = valore('P', (x.Pf + (x.Nk - x.Nf)) / 30 - g, q);
      const altro = x.modo === 'rap' ? ` Se invece lo intende ${x.con === 'sogg' ? 'fra le due luci' : 'sul soggetto'}, il fill va a ${sg(-(x.con === 'sogg' ? M.daSorgenti(x.r) : M.daSoggetto(x.r)))}.` : '';
      return { l: 'Il fill da solo deve leggere', big: 'f/' + nomeN(Math.max(0, u)), res: `${g < .015 ? 'pari alla key' : st(g) + ' sotto la key'}: ${resaDi(g).toLowerCase()}`, sc: { k: 'N', pos, u, s: q.im }, nt: `Parla in stop: «fill a ${g < .015 ? 'pari' : sg(-g, 1)}» ha un solo significato.` + altro,
        tab: [['Potenza del fill', p.fuori ? FUORI.P[p.fuori > 0 ? 0 : 1](p.manca).join(': ').toLowerCase() : p.u === x.Pf ? `resta ${nomeP(x.Pf)}` : `da ${nomeP(x.Pf)} a ${p.big}`], ['Sul soggetto, tutto acceso', rap(M.rSoggetto(g))], ['Fra le due luci', rap(M.rSorgenti(g))], ['Lato in luce e lato in ombra', st(M.latoLuce(g))]] };
    }
  });
  const GRIGI = { g: ['Cartoncino 18%', .18], cc: ['ColorChecker, grigio medio', .191] };
  scheda('taratura', 7, 'Taratura Sekonic e D7000', '7.8, 7.9', {
    loc: { rif: 'g', L1: null, L2: null, L3: null },
    campi: () => [SEG('.rif', 'Riferimento', [['g', 'Cartoncino 18%'], ['cc', 'ColorChecker']], { et: 1 }), LABS('L* del grigio, uno scatto per colonna', [['.L1', 'Scatto 1'], ['.L2', 'Scatto 2'], ['.L3', 'Scatto 3']]), R('N', 'Diaframma letto dal Sekonic')],
    esito(x, q) {
      const y = GRIGI[x.rif][1], lette = [x.L1, x.L2, x.L3].filter(l => l !== null), v = lette.filter(leggibile).map(l => L(y / M.daL(l))), perse = lette.length - v.length, lontano = 'Uno scarto così grande di solito è un comando sbagliato: ricontrolla ISO, tempo e diaframma, sul Sekonic e in macchina.', nt = 'Profilo lineare, cursori a zero, cupola verso l\'obiettivo. Correggi in un posto solo: o in Lightroom o sul Sekonic.';
      if (!v.length) return { l: 'Esposizione in Lightroom', big: '…', res: `${perse ? 'non si legge' : 'scrivi L*'}: il grigio giusto legge ${tr(nf(M.aL(y), 1))}`, nt: perse ? lontano : nt };
      const o = v.reduce((a, b) => a + b, 0) / v.length, am = Math.max(...v) - Math.min(...v), forse = Math.abs(o) > 1.5 || am > .15 ? 1 : 0;
      return { l: 'Esposizione in Lightroom', big: Math.abs(o) < .005 ? '0,00' : (o > 0 ? '+' : '−') + nf(Math.abs(o)), res: Math.abs(o) < .03 ? 'sono già allineati' : `il file esce ${o > 0 ? 'scuro' : 'chiaro'} di ${st(o)}`, sc: { k: 'S', pos: o, s: 'terzi' }, salva: am > 1 || Math.abs(o) > 3 ? null : { k: 'inc', v: Math.round(o * 100) / 100, forse },
        nt: Math.abs(o) > 1.5 ? lontano : perse ? fuoriZona(perse) + 'Ricontrolla ISO, tempo e diaframma, sul Sekonic e in macchina.' : v.length > 1 && am > .15 ? `Fra uno scatto e l'altro ballano ${st(am)}: cerca un riflesso sul cartoncino e ripeti.` : v.length < 2 ? 'Ripeti con altri due diaframmi, rileggendo ogni volta: lo scarto deve restare lo stesso.' : nt,
        tab: [['L* che dovresti leggere', tr(nf(M.aL(y), 1))], ['Se correggi sul Sekonic, deve far esporre', Math.abs(o) < .03 ? 'come adesso' : `${st(o, 1)} in ${o > 0 ? 'più' : 'meno'}`], riga('N', x, o, q, 'Il prossimo scatto, a pari luce')] };
    }
  });
  scheda('spot', 7, 'Spot sul cartoncino grigio', '7.3', {
    amb: 1,    loc: { col: 'cup', Ns: '=N', Ts: '=T' }, cerca: ['.N2', '.T2'],
    campi: (x, q) => [SEL('.col', 'Vuoi allinearti a', [['cup', 'Sekonic con la cupola'], ['dis', 'Sekonic con il disco piatto'], ['kod', 'Regola classica del cartoncino'], ...(q.a.spot !== null ? [['mio', 'Il mio scarto misurato']] : [])]), TIT('Che cosa dice lo spot della D7000'), R('.Ns', 'Diaframma', { c: '.N2', sta: 1 }), R('.Ts', 'Tempo', { c: '.T2', sta: 1 })],
    esito(x, q) {
      const v = { cup: .64, dis: .2, kod: .5, mio: q.a.spot || 0 }[x.col] || 0, k = q.c === 'T2' ? 'T' : 'N', nt = 'Lo spot porta tutto a un grigio più scuro del cartoncino: se lo segui alla lettera, il file esce scuro.';
      const r = rispondi(k === 'N' ? 'Diaframma da impostare' : 'Tempo da impostare', k, x[k + 's'] / 30 - v, q, nt); if (r.usa) { r.res = `${sg(v)} rispetto allo spot`; r.usa = { N: x.Ns, T: x.Ts, ...r.usa }; r.poi = { Ns: x.Ns, Ts: x.Ts }; } return r;
    }
  });

  /* ================= 8. Distanza ================= */
  scheda('sposta', 8, 'Spostare la luce', '8.2, 8.4', {
    set: ['N', 'I', 'P', 'd'], loc: { d2: '=d', x: 30 }, cerca: ['.x', '.d2'],
    campi: (x, q) => [sMod(q.a), D('d', dDa(x, q.a, 'Distanza adesso')), D('.d2', 'Distanza nuova'), R('.x', 'Luce sul soggetto', { g: 'S', da: -180, a: 180, tx: u => u ? `${nomeS(u)} stop` : 'uguale' })],
    esito(x, q) {
      const s = sorgente(x.mod, q.a), tabL = 'Per tenere la stessa esposizione, uno di questi';
      const nota = (a, b) => { const f = Math.abs(M.caduta(a, b, s)), f0 = Math.abs(M.caduta(a, b)); return f0 - f > .03 ? `Da vicino una luce grande cala meno della regola: qui ${st(f)} invece di ${st(f0)}. Quello vero sta fra i due.` : 'Moltiplicare la distanza per 1,4 costa uno stop, raddoppiarla ne costa due. Il soggetto deve vedere la stessa luce.'; };
      if (q.c === 'd2') { const v = M.distanza(x.d, -x.x / 30, s); return v ? { l: 'Sposta la luce a', big: fd(v), res: Math.abs(v - x.d) < .005 ? 'dove sta già' : `${fd(Math.abs(v - x.d))} più ${v < x.d ? 'vicino' : 'lontano'}`, sc: { k: 'd', pos: 2 * L(v) }, nt: nota(x.d, v), usa: { d: cm(v) }, reset: 1 } : { l: 'Sposta la luce a', big: 'Non ci arrivi', res: 'da vicino una luce grande smette di salire', nt: 'Alza la potenza o apri il diaframma.' }; }
      const v = -M.caduta(x.d, x.d2, s);
      return { l: 'Luce sul soggetto', ...inStop(v, q), nt: nota(x.d, x.d2), usa: { d: x.d2 }, reset: 1, tab: righe('NPI', x, -v, q), tabL };
    }
  });
  const FONDI = { b: ['Bianco', 88], g: ['Grigio medio', 49.5], s: ['Grigio scuro', 30], n: ['Nero opaco', 20] };
  scheda('sfondo', 8, 'Caduta sullo sfondo', '8.3', {
    set: ['P', 'd'], loc: { fo: 'g', Lf: 60, Ls: 25 }, cerca: ['.Ls', 'd', 'ds'],
    campi: (x, q) => [sMod(q.a), SEL('.fo', 'Fondale', [...Object.entries(FONDI).map(([k, v]) => [k, v[0]]), ['m', 'L* misurato']]), ...(x.fo === 'm' ? [LAB('.Lf', 'L* del fondale nella luce del soggetto')] : []),
      D('d', dDa(x, q.a, 'Luce–soggetto,')), D('ds', 'Soggetto–sfondo'), LAB('.Ls', 'Tono che vuoi sullo sfondo')],
    esito(x, q) {
      const s = sorgente(x.mod, q.a), L0 = x.fo === 'm' ? x.Lf : FONDI[x.fo][1], y0 = M.daL(L0 || 49.5), nt = 'Vale se allo sfondo arriva solo questa luce, da davanti. Pareti e soffitto chiari lo rialzano.';
      const tono = v => M.aL(y0 * 2 ** -v);
      if (q.c === 'Ls') {
        const v = M.caduta(x.d, x.d + x.ds, s), l = tono(v), nero = L(y0 / M.daL(10)), dn = nero > 0 ? M.distanza(x.d, nero, s) - x.d : 0;
        return { l: 'Lo sfondo cade a', big: lab(l), res: `${nomeZ(M.aZona(M.daL(l)))}, riceve ${st(v)} in meno`, sc: { k: 'L', pos: M.aZona(M.daL(l)) }, nt, tab: [['Con la stessa luce del soggetto sarebbe', lab(L0)], ['Quasi nero, L* 10', nero <= v ? 'ci sei già' : `sfondo a ${fd(dn)} dal soggetto`], ['Luce a metà distanza', lab(tono(M.caduta(x.d / 2, x.d / 2 + x.ds, s)))], ['Luce al doppio', lab(tono(M.caduta(x.d * 2, x.d * 2 + x.ds, s)))]] };
      }
      const serve = L(y0 / M.daL(Math.max(.5, x.Ls || 25)));
      if (serve <= .01) return { l: q.c === 'd' ? 'Luce–soggetto' : 'Soggetto–sfondo', big: 'Non con questa', res: 'il fondale non può essere più chiaro di così', nt: 'Allo sfondo arriva sempre meno luce che al soggetto: per schiarirlo serve una luce dedicata, o un fondale più chiaro.' };
      if (q.c === 'ds') { const v = M.distanza(x.d, serve, s) - x.d; return { l: 'Soggetto–sfondo', big: fd(v), res: `allo sfondo ${st(serve)} in meno`, sc: { k: 'd', pos: 2 * L(Math.max(v, .01)) }, nt, usa: { ds: cm(v) } }; }
      let lo = .02, hi = 60; const f = d => M.caduta(d, d + x.ds, s);
      if (f(lo) < serve) return { l: 'Luce–soggetto', big: 'Troppo vicina', res: 'nemmeno attaccata al soggetto', nt: 'Allontana il soggetto dallo sfondo, oppure scegli un fondale più scuro.' };
      if (f(hi) > serve) return { l: 'Luce–soggetto', big: 'Oltre 60 m', res: 'lo sfondo è già quasi come il soggetto', nt };
      for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (f(m) > serve) lo = m; else hi = m; }
      return { l: 'Luce–soggetto', big: fd(lo), res: `allo sfondo ${st(serve)} in meno`, sc: { k: 'd', pos: 2 * L(lo) }, nt, usa: { d: cm(lo) }, tab: righe('NP', x, M.caduta(x.d, lo, s), q), tabL: 'Per tenere l\'esposizione sul soggetto, uno di questi' };
    }
  });
  scheda('perdita', 8, 'Quanto toglie il modificatore', '8.5, 8.6', {
    met: 1, set: [], loc: { fl: '=flash', mo: null, Nn: 180, dn: 2, Nm: 129, dm: 2 }, segue: { mo: m => m === 'nudo' ? 's80' : m },
    campi: (x, q) => [SEG('.fl', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]), SEL('.mo', 'Modificatore', elencoMod(q.a, ['nudo'])), R('.Nn', `Testa nuda, zoom a ${zRif(x.fl)}`, { g: 'N', da: 0, a: 390 }), D('.dn', 'Distanza dal tubo del flash'), R('.Nm', 'Con il modificatore', { g: 'N', da: 0, a: 390 }), D('.dm', 'Distanza ' + MOD[x.mo].da)],
    esito(x, q) {
      const v = M.perditaMod(x.Nn / 30, x.dn, x.Nm / 30, x.dm), t = perTipica(x.mo, q.a) + M.manca(x.dm, sorgente(x.mo, q.a)), k = x.fl + '|' + x.mo, telo = MOD[x.mo].telo, vicina = telo && x.dm < 2 * lato(x.mo, q.a) - .001, strana = Math.abs(v - t) > .6 + MOD[x.mo].mar;
      if (telo && v < -.15) return { l: 'Il modificatore toglie', big: 'Non torna', res: `verrebbero ${st(v, 1)} in più`, nt: 'Un diffusore davanti al flash non aggiunge luce: ricontrolla distanze, letture e potenza.' };
      if (v < -2 || v > 7) return { l: 'Il modificatore toglie', big: 'Non torna', res: `verrebbero ${st(v, 1)} in ${v < 0 ? 'più' : 'meno'}`, nt: 'Ricontrolla distanze e letture. La potenza deve essere la stessa nelle due misure.' };
      return { l: 'Il modificatore ' + (v < -.05 && !telo ? 'aggiunge' : 'toglie'), big: st(Math.abs(v) < .05 || telo && v < 0 ? 0 : v), res: `${vicina ? `a ${fd(x.dm)} ` : ''}di solito circa ${st(t, 1)}`, sc: { k: 'S', pos: v, lo: -.15, hi: .15, s: 'terzi' }, salva: { k: 'per', d: k, v: Math.round((telo ? Math.max(0, v) : v) * 100) / 100, m: x.dm, forse: strana ? 1 : 0 },
        nt: strana ? 'È lontano dal valore atteso: prima di salvarlo ricontrolla distanze e letture, e che la potenza sia rimasta la stessa.' : vicina ? daVicino(lato(x.mo, q.a)) : 'Stessa potenza nelle due letture, al buio o lontano da pareti chiare. Ripeti a un\'altra distanza: il valore deve tornare.',
        tab: [['Valore che l\'app usa adesso', q.a.per[k] !== undefined ? misurato(st(q.a.per[k]), 'per|' + k, q.a) : 'quello di partenza'], ['Potenza da aggiungere', `${sg(Math.max(0, v))}`]] };
    }
  });
  const DAVANTI = { s80: 'Softbox 80×80', s40: 'Softbox 40×40', pan: 'Pannello Ø 80', oma: 'Ombrello Ø 60' };
  scheda('telo', 8, 'Quanto telo si accende', '8.6', {
    set: ['d'], loc: { fl: '=flash', dv: null, zs: 24, zg: 35, dt: .4, dc: '=d' }, segue: { dv: m => m[0] === 'o' ? 'oma' : m[0] === 'g' ? 'g' + (m[1] - 1) : ['s40', 'pan'].includes(m) ? m : 's80' }, cerca: x => 'g' === x.dv[0] ? [] : ['.zona', '.dt', '.z'],
    campi: (x, q) => [SEG('.fl', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]), SEL('.dv', 'Davanti al flash', [...Object.entries(DAVANTI), ...q.a.gr.map((g, i) => ['g' + i, `Griglia ${g}°`])]),
      ...(x.dv[0] === 'g' ? [D('.dc', 'Flash–soggetto')] : [...(q.c === 'zona' ? [] : [{ t: 'nota', c: '.zona', l: `Vuoi riempire tutto: ${DAVANTI[x.dv]}` }]), D('.dt', 'Flash–telo', .05), R(x.fl === 'sb' ? '.zs' : '.zg', 'Zoom sul display', { g: 'z', fl: x.fl, c: '.z' })])],
    esito(x, q) {
      if (x.dv[0] === 'g') { const g = q.a.gr[+x.dv[1]], c = M.cerchio(g, x.dc); return { l: `Cerchio di luce a ${fd(x.dc)}`, big: fd(c), res: `griglia da ${g}°`, nt: 'Al bordo la luce cala: conta su un cerchio un po\' più piccolo. Più lontano il cerchio cresce nella stessa proporzione.', tab: q.a.gr.map(h => [`Griglia ${h}°`, `${fd(M.cerchio(h, x.dc))}, toglie circa ${st(perGriglia(h), 1)}`]) }; }
      const sb = x.fl === 'sb', z = sb ? x.zs : x.zg, fx = m => sb ? m * 1.5 : m, W = lato(x.dv, q.a), lista = FLASH[x.fl].z, ombrello = x.dv === 'oma', nt = 'Ai bordi la luce è più debole che al centro. Più telo accendi, più l\'ombra si ammorbidisce, e paghi in potenza.';
      if (q.c === 'dt') { const v = M.distFascio(fx(z), W); return { l: 'Flash–telo', big: fd(v), res: `per accendere tutto, zoom a ${z}`, sc: { k: 'd', pos: 2 * L(v) }, nt }; }
      if (q.c === 'z') {
        const max = M.zoomPer(W, x.dt), ok = lista.filter(m => fx(m) <= max * 1.01).pop();
        if (!ok) return { l: 'Zoom', big: 'Non basta', res: `anche a ${lista[0]} restano bordi spenti`, nt: `Abbassa il diffusore grandangolare del flash, oppure allontanalo: a ${lista[0]} servono ${fd(M.distFascio(fx(lista[0]), W))}.` };
        return { l: 'Zoom sul display', big: ok + ' mm', res: 'o più largo', nt };
      }
      const [a, b] = M.fascio(fx(z), x.dt), tutto = b >= W * .99, quasi = a >= W * .99;
      return { l: 'Zona accesa', big: mis2(a, b), res: tutto ? `riempie ${ombrello ? 'l\'ombrello' : 'tutto il telo'}` : quasi ? 'riempie in larghezza, non in altezza' : `accende ${fd(b)} su ${fd(W)}`, nt: tutto ? 'La luce che esce dai bordi è persa: stringi lo zoom o avvicina il flash se ti serve potenza.' : nt,
        tab: [['Per riempirlo, il flash va a', fd(M.distFascio(fx(z), W))], ['Larghezza che conta per l\'ombra', fd(Math.min(a, W))]] };
    }
  });
  scheda('ombra', 8, 'Ombra dura o morbida', '8.7', {
    set: ['d'], loc: { b: .1, u: .05, La: .8 }, cerca: ['.u', 'd', '.b'],
    campi: (x, q) => [sMod(q.a, 'Luce'), D('d', 'Luce–oggetto'), D('.b', 'Oggetto–superficie dell\'ombra', .01), D('.u', 'Sfumatura del bordo', .005)],
    esito(x, q) {
      const W = lato(x.mod, q.a), nt = 'Avvicinare la luce ammorbidisce come ingrandirla. Quanto è scura l\'ombra lo decide il fill.';
      if (q.c === 'd') { const v = W * x.b / x.u; return { l: 'Metti la luce a', big: fd(v), res: `per una sfumatura di ${fd(x.u)}`, sc: { k: 'd', pos: 2 * L(Math.max(v, .01)) }, nt, usa: { d: cm(v) }, tab: righe('NP', { ...x, d: x.d }, M.caduta(x.d, v, sorgente(x.mod, q.a)), q), tabL: 'Per tenere la stessa esposizione, uno di questi' }; }
      if (q.c === 'b') { const v = x.u * x.d / W; return { l: 'Oggetto–superficie', big: fd(v), res: `per una sfumatura di ${fd(x.u)}`, nt }; }
      const u = M.sfumatura(W, x.b, x.d);
      return { l: 'Il bordo dell\'ombra sfuma in', big: fd(u), res: u < .015 ? 'bordo netto, luce dura' : u < .04 ? 'bordo appena sfumato' : 'bordo largo, luce morbida', nt, tab: ['nudo', 's40', 'omt', 's80'].filter(m => m !== x.mod).map(m => [nomeMod(m, q.a) + ', stessa distanza', fd(M.sfumatura(lato(m, q.a), x.b, x.d)), { mod: m }]) };
    }
  });
  const LAMPI = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
  scheda('somma', 8, 'Sommare più luci', '8.8', {
    met: 1, set: ['N', 'I'], loc: { modo: 'let', a1: 180, a2: 150, a3: null, a4: null, Pa: 0, Pb: 0, n: 4, x: 60 }, cerca: x => x.modo === 'lam' ? ['.x', '.n'] : [],
    campi: x => [SEG('.modo', 'Che cosa sommi', [['let', 'Letture'], ['due', 'Due flash vicini'], ['lam', 'Più lampi']]),
      ...(x.modo === 'let' ? [R('.a1', 'Prima luce da sola', { g: 'N', da: 0, a: 390 }), R('.a2', 'Seconda luce da sola', { g: 'N', da: 0, a: 390 }), R('.a3', 'Terza luce da sola', { g: 'N', da: 0, a: 390, opz: 'Aggiungi una terza luce' }), ...(x.a3 !== null ? [R('.a4', 'Quarta luce da sola', { g: 'N', da: 0, a: 390, opz: 'Aggiungi una quarta luce' })] : [])]
        : x.modo === 'due' ? [R('zsb', 'SB-700, zoom sul display', { g: 'z', fl: 'sb' }), R('.Pa', 'SB-700, potenza', { g: 'P' }), R('zgx', 'Godox, zoom sul display', { g: 'z', fl: 'gx' }), R('.Pb', 'Godox, potenza', { g: 'P' }), D('d', 'Distanza dai tubi'), R('I', 'ISO')]
          : [R('.n', 'Lampi sullo stesso scatto', { g: 'lista', v: LAMPI, tx: v => piu(v, 'lampo', 'lampi'), e: v => v }), R('.x', 'Stop che ti mancano', { g: 'S', da: 0, a: 150, tx: u => `${st(u / 30)}` })])],
    esito(x, q) {
      if (x.modo === 'lam') {
        const nt = 'Soggetto e macchina fermi, posa lunga. Fra un lampo e l\'altro si accumula anche la luce ambiente.', pause = n => [['SB-700, 15 lampi ravvicinati', 'poi 10 minuti di pausa'], ['Godox, 30 a piena potenza', 'poi 10 minuti di pausa']];
        if (q.c === 'n') { const n = Math.max(1, Math.ceil(2 ** (x.x / 30) - .03)); return { l: 'Lampi', big: String(n), res: `per ${sg(x.x / 30)}`, nt, tab: pause(n) }; }
        const v = L(x.n); return { l: 'Guadagni', ...inStop(v, q), nt, tab: pause(x.n) };
      }
      if (x.modo === 'due') {
        const a = gnNudo('sb', x.zsb, q.a), b = gnNudo('gx', x.zgx, q.a), g = [2 * L(a) + x.Pa / 30, 2 * L(b) + x.Pb / 30], una = Math.max(...g), tot = M.somma(g);
        return { ...rispondi('Diaframma con i due flash', 'N', tot + x.I / 30 - 2 * L(x.d), q, 'Teste nude, vicine e puntate nello stesso punto. È un punto di partenza: conferma con il Sekonic.'), tab: [['Numero guida in tutto', nf(2 ** (tot / 2), 1)], ['Il più debole aggiunge', sg(tot - una)]] };
      }
      const v = [x.a1, x.a2, x.a3, x.a4].filter(n => n !== null).map(n => n / 30), una = Math.max(...v), tot = M.somma(v), u = tacca(tot, q.im);
      return { l: 'Diaframma con tutto acceso', big: 'f/' + nomeN(u), res: resto(tot - u / 30).replace(/^resta/, 'resta'), sc: { k: 'N', pos: tot, u, s: q.im }, usa: { N: Math.min(300, Math.max(50, u)) }, nt: 'Vale dove le luci si sovrappongono. Quattro stop sotto la principale, una luce non sposta quasi più l\'esposizione.',
        tab: [['Rispetto alla luce più forte', sg(tot - una)], ...v.map((n, i) => [`${['Prima', 'Seconda', 'Terza', 'Quarta'][i]} luce, sul totale`, `${nf(2 ** (n - tot) * 100, 0)}%`])] };
    }
  });
  scheda('origine', 8, 'Dove nasce davvero la luce', '8.6', {
    met: 1, set: [], loc: { mo: null, d1: 1, n1: 180, d2: 2, n2: 129 }, segue: { mo: m => m },
    campi: (x, q) => [SEL('.mo', 'Luce', elencoMod(q.a)), D('.d1', 'Prima distanza'), R('.n1', 'Prima lettura', { g: 'N', da: 0, a: 390 }), D('.d2', 'Seconda distanza'), R('.n2', 'Seconda lettura', { g: 'N', da: 0, a: 390 })],
    esito(x, q) {
      const [a, b] = x.d1 <= x.d2 ? [[x.d1, x.n1], [x.d2, x.n2]] : [[x.d2, x.n2], [x.d1, x.n1]], dn = (a[1] - b[1]) / 30, l = 'La luce nasce più indietro di', W = MOD[x.mo].telo ? lato(x.mo, q.a) : 0;
      if (b[0] / a[0] < 1.3) return { l, big: '…', res: 'le due distanze sono troppo vicine', nt: 'Raddoppia la distanza fra una lettura e l\'altra: per esempio 1 e 2 metri.' };
      if (dn < .3) return { l, big: '…', res: 'la seconda lettura deve scendere', nt: 'Allontanandoti la luce cala sempre: ricontrolla le letture e tieni ferma la potenza.' };
      const f = e => M.arretra(a[0], b[0], a[1] / 30 + e, b[1] / 30), v = f(0), lo = Math.max(0, f(.1)), hi = dn > .15 ? f(-.1) : Infinity, nulla = v < .04 * a[0];
      const nt = W && a[0] < 2 * W - .001 ? `Con questa luce parti da almeno ${fd(2 * W)}: più vicino la misura non vale.` : 'Un decimo di errore pesa molto: leggi due volte. L\'app aggiungerà questa misura alle distanze di questa luce.';
      if (v < -.12 * a[0]) return { l, big: 'Non torna', res: 'cala più di quanto è possibile', nt: 'Una parete chiara vicina o una distanza presa male: ripeti lontano dalle pareti.' };
      return { l: nulla ? 'La luce nasce da dove misuri' : l, big: nulla ? '0 cm' : fd(v), res: nulla ? 'nessuna correzione' : `fra ${fd(Math.max(lo, 0))} e ${fd(hi)} con un decimo di errore`, sc: null, nt, salva: { k: 'ar', d: x.mo, v: nulla ? null : cm(v), forse: W && a[0] < 2 * W - .001 ? 1 : 0 }, tab: [['Fra le due letture ci sono', st(dn)], ['Una luce piccola perderebbe', st(2 * L(b[0] / a[0]))]] };
    }
  });

  /* ================= 9. Numero guida ================= */
  const notaResa = (r, x) => ({
    ng: `${mar(r.m)} se il numero viene da un manuale, molto meno se l'hai misurato tu.`,
    mis: `${mar(r.m)}: qui lavora la tua misura.`,
    nikon: `${mar(r.m)}: è il numero guida di Nikon, non il tuo misurato.`,
    godox: `${mar(r.m)}: è il numero dichiarato da Godox, non il tuo misurato.`,
    stima: `${mar(r.m)}: Godox dichiara solo il valore a 200 mm, gli altri zoom sono una stima.`,
    perdita: `${mar(r.m)}: la perdita è misurata, il numero guida del flash no.`,
    mod: `${mar(r.m)}: con ${x.mod[0] === 'o' ? 'un ombrello' : MOD[x.mod].telo ? 'un telo' : 'un accessorio'} davanti è solo un punto di partenza. Fai una lettura, poi lavora con Prima e dopo.`
  })[r.da];
  scheda('flash', 9, 'Flash', '9.1, 9.5', {
    set: ['N', 'I', 'P', 'd'], cerca: ['N', 'P', 'd', 'I'],
    campi: (x, q) => [sFlash(1), ...(x.flash === 'ng' ? [R('ng', 'Numero guida a ISO 100', { g: 'ng' })] : [sMod(q.a, 'Sul flash'), ...(x.mod === 'nudo' ? [rZoom(x)] : [])]), R('P', 'Potenza'), D('d', x.flash === 'ng' ? 'Distanza della luce' : dDa(x, q.a)), R('I', 'ISO'), R('N', 'Diaframma')],
    esito(x, q) {
      const r = resa(x, q.a), k = q.c, m = r.m, s = x.flash === 'ng' ? null : sorgente(x.mod, q.a), z = { g: r.g, N: x.N / 30, P: x.P / 30, I: x.I / 30, d: x.d, s }, v = M.flash(k, z), l = { N: 'Diaframma', P: 'Potenza', I: 'ISO', d: 'Distanza' }[k];
      // Da vicino un telo rende meno della regola. Quello vero, più acceso al centro, sta fra il conto e la regola: la fascia arriva fin lì.
      // Il punto fermo è la distanza della misura: più vicino può dare di più, più lontano di meno.
      const telo = s && s.W, qui = telo ? M.manca(k === 'd' ? v || .02 : x.d, s) : 0, rif = telo && r.dm ? M.manca(r.dm, s) : 0, piu = qui - rif, chi = x.mod[0] === 'o' ? 'un ombrello' : 'un telo', su = piu >= .1 ? piu : 0, giu = piu <= -.1 ? -piu : 0;
      const nt = r.da === 'mod' ? notaResa(r, x) : su ? `${mar(m)}. Così vicino ${chi} più acceso al centro può dare fino a ${st(su, 1)} in più: controlla con una lettura.` : giu ? `${mar(m)} a ${fd(r.dm)}, dove l'hai misurato. Da qui può dare fino a ${st(giu, 1)} in meno: controlla con una lettura.` : notaResa(r, x);
      const tab = qui >= .1 && (su || !r.dm) ? [[`Così vicino ${chi} rende`, `${st(qui, 1)} in meno, già contati`]] : [];
      if (k === 'd') {
        if (!(v > .02)) return { l, big: 'Non basta', res: 'nemmeno attaccata al soggetto', nt: RIMEDIO.N[1] };
        // I due estremi: il conto e la regola semplice, che partono dalla stessa misura.
        const due = e => [M.flash('d', { ...z, g: r.g + e }), M.flash('d', { ...z, g: r.g + e - rif, s: telo ? null : s })].map(d => Math.max(d || 0, .01)), a = Math.min(...due(-m)), b = Math.max(...due(m));
        return { l, big: fd(v), res: a > .02 ? `fra ${fd(a)} e ${fd(b)}` : `al massimo ${fd(b)}`, sc: { k: 'd', pos: 2 * L(v), lo: 2 * L(a / v), hi: 2 * L(b / v) }, nt, usa: { d: cm(v) }, tab };
      }
      const y = valore(k, v, q, k === 'N' ? { lo: -m - giu, hi: m + su } : { lo: -m - su, hi: m + giu });
      if (y.fuori) {
        const o = oltre(k, y); let t = o.nt;
        if (k === 'P' && y.fuori > 0) { const d = M.distanza(x.d, -v, s), i = Math.ceil((x.I / 30 + v) * 3 - .02) * 10; t = `${d > .05 ? `Avvicina la luce a ${fd(d)}` : 'Apri il diaframma'}${i <= 180 ? `, oppure sali a ISO ${nomeI(i)}` : ''}.`; }
        if (k === 'P' && y.fuori < 0) t = `Allontana la luce a ${fd(M.distanza(x.d, -7 - v, s))}, oppure chiudi il diaframma.`;
        if (k === 'I' && y.fuori < 0) t = `Abbassa la potenza a ${nomeP(Math.max(-210, tacca(x.P / 30 + v, 'terzi')))}.`;
        return { l, ...o, nt: t };
      }
      const nota = k !== 'P' ? '' : x.flash === 'sb' && y.u > -30 && y.u < 0 ? ' Fra 1/2 e 1/1 l\'SB-700 va a terzi solo se lo attivi nel suo menu.' : '';
      return { l, ...y, nt: nota && r.da !== 'mod' && !su && !giu ? nt.split(':')[0] + '.' + nota : nt, tab };
    }
  });
  scheda('primadopo', 9, 'Prima e dopo', '9.5', {
    set: ['N', 'I', 'P', 'd'], loc: { fase: 'dopo', N2: '=N', P2: '=P', I2: '=I', d2: '=d', ev: 0 }, cerca: ['.P2', '.d2', '.N2', '.I2', '.ev'],
    campi: (x, q) => [SEG('.fase', 'Fase', fase), sMod(q.a), ...(x.fase === 'prima' ? [D('d', dDa(x, q.a)), R('P', 'Potenza'), R('N', 'Diaframma'), R('I', 'ISO')]
      : [D('.d2', `Distanza, prima ${fd(x.d)}`), R('.P2', 'Potenza', { da0: 'P' }), R('.N2', 'Diaframma', { da0: 'N' }), R('.I2', 'ISO', { da0: 'I' }), R('.ev', 'Esposizione', { g: 'S', da: -90, a: 90, tx: evTxt })])],
    esito(x, q) {
      const s = sorgente(x.mod, q.a), k = q.c, dP = (x.P2 - x.P) / 30, dI = (x.I2 - x.I) / 30, dN = (x.N2 - x.N) / 30, e = x.ev / 30, tutto = { N: x.N2, P: x.P2, I: x.I2, d: x.d2 };
      const calc = w => { const f = k === 'd2' ? 0 : M.caduta(x.d, x.d2, w); return k === 'P2' ? x.P / 30 + e - dI + f + dN : k === 'I2' ? x.I / 30 + e - dP + f + dN : k === 'N2' ? x.N / 30 + dP + dI - f - e : k === 'ev' ? dP + dI - f - dN : M.distanza(x.d, dP + dI - dN - e, w); };
      const v = calc(s), v0 = calc(null), piu = { reset: 1, usaL: 'Nuovo set' };
      const l = { P2: 'Potenza', I2: 'ISO', N2: 'Diaframma', d2: 'Distanza della luce', ev: 'Esposizione' }[k];
      if (v === null) return { l, big: 'Non ci arrivi', res: 'da vicino una luce grande smette di salire', nt: 'Alza la potenza o apri il diaframma.' };
      const d2 = k === 'd2' ? v : x.d2, vic = Math.min(x.d, d2), f1 = Math.abs(M.caduta(x.d, d2, s)), f0 = Math.abs(M.caduta(x.d, d2));
      const nt = !s ? `Vale per questa luce, comunque sia montata. Qui 5 cm di errore sul metro pesano ${st(2 * L((vic + .05) / vic))}.` : f0 - f1 > .03 ? `Da vicino una luce grande cala meno della regola: qui ${st(f1)} invece di ${st(f0)}. Quello vero sta fra i due.` : 'A queste distanze la luce si comporta come una luce piccola: vale la regola normale.';
      if (k === 'd2') { const c = v - x.d, h = v0 ? 2 * L(v0 / v) : 0; return { l, big: fd(v), res: Math.abs(c) < .005 ? 'dove sta già' : `${fd(Math.abs(c))} più ${c < 0 ? 'vicino' : 'lontano'}`, sc: { k: 'd', pos: 2 * L(v), lo: Math.min(0, h), hi: Math.max(0, h) }, nt, usa: { ...tutto, d: cm(v) }, ...piu }; }
      const h = v0 - v, o = { lo: Math.min(0, h), hi: Math.max(0, h) };
      if (k === 'ev') return { l, ...inStop(v, q, { ...o, res: Math.abs(v) < .015 ? 'uguale a prima' : `esatti ${sg(v)}, più ${v > 0 ? 'chiaro' : 'scuro'}` }), nt, usa: tutto, ...piu };
      const b = k[0], y = valore(b, v, q, o); if (y.fuori) return { l, ...oltre(b, y) };
      const c = v - x[b] / 30; return { l, ...y, res: Math.abs(c) < .015 ? 'come prima' : `${st(c)} ${b === 'N' ? (c > 0 ? 'più chiuso' : 'più aperto') : c > 0 ? 'in più' : 'in meno'}, ${y.res}`, nt, usa: { ...tutto, [b]: y.u }, ...piu };
    }
  });
  scheda('zoom', 9, 'Zoom della testa', '9.6', {
    set: ['N', 'P', 'd'], loc: { fl: '=flash', z1: '=zsb', z2: 120, y1: '=zgx', y2: 105 },
    campi: x => { const k = x.fl === 'sb' ? 'z' : 'y'; return [SEG('.fl', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]), R(`.${k}1`, 'Zoom adesso', { g: 'z', fl: x.fl }), R(`.${k}2`, 'Zoom nuovo', { g: 'z', fl: x.fl }), D('d', 'Distanza dal tubo del flash')]; },
    esito(x, q) {
      const sb = x.fl === 'sb', a = sb ? x.z1 : x.y1, b = sb ? x.z2 : x.y2, g1 = gnNudo(x.fl, a, q.a), g2 = gnNudo(x.fl, b, q.a), v = 2 * L(g2 / g1), f = z => mis2(...M.fascio(sb ? z * 1.5 : z, x.d)), mis = z => q.a.gn[x.fl + '|' + z] ? ', misurato' : '';
      return { l: 'Al centro del fascio', ...inStop(v, q), nt: sb ? 'Solo a testa nuda: dietro un telo o un ombrello questo guadagno sparisce quasi tutto.' : 'Per il Godox è una stima finché non misuri i due zoom. Vale solo a testa nuda.', usa: { ['z' + x.fl]: b, flash: x.fl, mod: 'nudo' },
        tab: [[`Fascio a ${fd(x.d)}, zoom ${a}`, f(a)], [`Fascio a ${fd(x.d)}, zoom ${b}`, f(b)], [`Numero guida, zoom ${a}`, tr(nf(g1, 1)) + mis(a)], [`Numero guida, zoom ${b}`, tr(nf(g2, 1)) + mis(b)], ...righe('NP', x, -v, q)] };
    }
  });
  scheda('misura', 9, 'Misura il numero guida', '9.7', {
    met: 1, set: ['I', 'P'], loc: { con: 'sek', Nm: '=N', dm: 2, Lg: 49.5 },
    campi: (x, q) => [SEG('.con', 'Con che cosa misuri', [['sek', 'Sekonic'], ['gri', 'Scatto al grigio']]), x.flash === 'ng' ? SEG('flash', 'Flash', [['sb', 'SB-700'], ['gx', 'Godox TT685N']]) : sFlash(), sMod(q.a, 'Sul flash'), ...(x.mod === 'nudo' && x.flash !== 'ng' ? [rZoom(x)] : []),
      R('.Nm', x.con === 'sek' ? 'Diaframma letto' : 'Diaframma dello scatto', { g: 'N', da: 0, a: 390 }), ...(x.con === 'gri' ? [LAB('.Lg', 'L* del cartoncino grigio')] : []), D('.dm', dDa(x, q.a)), R('P', 'Potenza'), R('I', 'ISO')],
    esito(x, q) {
      const f = x.flash === 'ng' ? 'sb' : x.flash, nudo = x.mod === 'nudo', z = x['z' + f], extra = x.con === 'gri' ? M.stopLab(49.5, x.Lg > 0 ? x.Lg : 49.5) + (q.a.inc || 0) : 0, s = sorgente(x.mod, q.a), g = M.gnMisurato(x.Nm / 30 + extra, x.dm, x.P / 30, x.I / 30), qui = M.manca(x.dm, s);
      const atteso = (nudo ? gnDich(f, z) : gnDich(f, zRif(f)) * 2 ** (-perTipica(x.mod, q.a) / 2)) * 2 ** (-qui / 2), v = 2 * L(g / atteso), k = nudo ? f + '|' + z : f + '|' + x.mod, W = MOD[x.mod].telo ? lato(x.mod, q.a) : 0;
      const cieca = x.con === 'gri' && !leggibile(x.Lg), lontano = Math.abs(v) > 1.6 + MOD[x.mod].mar, vicino = W && x.dm < 2 * W - .001;
      return { l: 'Numero guida vero', big: nf(g, 1), res: Math.abs(v) < .03 ? 'come il valore di partenza' : `${st(v)} ${v > 0 ? 'più' : 'meno'} del valore di partenza`, sc: { k: 'S', pos: v, lo: -.25, hi: .25, s: 'terzi' }, salva: cieca || Math.abs(v) > 4 ? null : { k: nudo ? 'gn' : 'gm', d: k, v: Math.round(g * 100) / 100, m: x.dm, forse: lontano ? 1 : 0 },
        nt: cieca ? illeggibile('cambia diaframma e rifai lo scatto') : lontano ? `Troppo lontano dal valore atteso: ricontrolla ${nudo ? 'distanza, potenza e zoom' : 'distanza e potenza'}, poi rileggi.` : vicino ? daVicino(W) : `Meglio a 2 metri, al buio, lontano da pareti chiare, qualche secondo dopo la spia. Poi ripeti a ${W > .5 ? '3 metri' : '1 metro'}: deve tornare.`,
        tab: [[`Valore di partenza${qui >= .1 ? ` a ${fd(x.dm)}` : ''}`, tr(nf(atteso, 1))], ['Valore che l\'app usa adesso', (c => q.a[c][k] ? misurato(tr(nf(q.a[c][k], 1)), c + '|' + k, q.a) : 'quello di partenza')(nudo ? 'gn' : 'gm')], ['A 1 metro leggeresti', (p => p < 0 || p > 13 ? 'fuori scala' : 'f/' + nomeN(tacca(p, q.im)))(M.flash('N', { g: 2 * L(g) + qui, P: x.P / 30, I: x.I / 30, d: 1, s }))]] };
    }
  });

  /* ================= 10. Zone ================= */
  const ZONE = { 0: 'nero pieno', 1: 'quasi nero', 2: 'prima traccia di trama', 3: 'ombra con trama', 4: 'ombra aperta', 5: 'grigio medio', 6: 'incarnato chiaro', 7: 'bianco con trama', 8: 'trama appena accennata', 9: 'bianco senza trama', 10: 'bianco pieno' };
  const zL = z => { const l = M.aL(M.daZona(z)); return l > 100 ? 'oltre il bianco' : lab(l); };
  scheda('piazza', 10, 'Piazza un tono', '10.3', {
    met: 1, amb: 1, loc: { Ns: '=N', z: 90, Na: null, Nb: null }, cerca: ['.N2', '.z'],
    campi: (x, q) => [R('.Ns', 'Lettura spot del punto', { g: 'N', da: 0, a: 390 }), R('.z', 'Zona in cui lo vuoi', { g: 'Z' }), ...(q.c === 'z' ? [R('N', 'Diaframma che imposti', { c: '.N2' })] : []),
      R('.Na', 'Lettura di un altro punto', { g: 'N', da: 0, a: 390, opz: 'Aggiungi un altro punto' }), ...(x.Na !== null ? [R('.Nb', 'Lettura di un terzo punto', { g: 'N', da: 0, a: 390, opz: 'Aggiungi un terzo punto' })] : [])],
    esito(x, q) {
      const z = q.c === 'z' ? 5 + (x.Ns - x.N) / 30 : x.z / 30, altri = [['Altro punto', x.Na], ['Terzo punto', x.Nb]].filter(r => r[1] !== null).map(([l, n]) => { const w = z + (n - x.Ns) / 30; return [l, `${nomeZ(w)}, ${zL(w)}`]; });
      const nt = 'Chiudi per scurire, apri per schiarire. Per un punto piccolo usa lo spot della D7000: il Sekonic in riflessa legge troppo largo.';
      if (q.c === 'z') return { l: 'Quel punto cade in', big: su(nomeZ(z)), res: `${zL(z)}: ${ZONE[Math.min(10, Math.max(0, Math.round(z)))]}`, sc: { k: 'L', pos: z }, nt, tab: altri };
      const r = rispondi('Diaframma da impostare', 'N', x.Ns / 30 + 5 - z, q, nt); if (r.usa) { r.res = `${nomeZ(z)}, ${zL(z)}`; r.poi = { Ns: x.Ns }; }
      return { ...r, tab: [['Rispetto alla lettura', Math.abs(z - 5) < .015 ? 'nessuna correzione' : `${z > 5 ? 'apri' : 'chiudi'} di ${st(z - 5)}`], ...altri] };
    }
  });
  scheda('sviluppo', 10, 'Contrasto e sviluppo', '10.4', {
    spenta: 1, met: 1, set: [], loc: { No: 90, Na: 240 },
    campi: () => [R('.No', 'Lettura dell\'ombra, zona III', { g: 'N', da: 0, a: 390 }), R('.Na', 'Lettura dell\'alta luce, zona VIII', { g: 'N', da: 0, a: 390 })],
    esito(x) { const v = (x.Na - x.No) / 30, n = Math.round(5 - v); return { l: 'Sviluppo del negativo', big: n === 0 ? 'N' : n > 0 ? `N+${n}` : `N−${-n}`, res: `fra ombra e alta luce ${st(v)}, ne servono 5`, nt: 'Riguarda la pellicola. Nel digitale il contrasto si regola con le luci, prima dello scatto.' }; }
  });

  /* ================= 11. Digitale ================= */
  const AREE = [[20, 'ombre'], [40, 'tre quarti di tono'], [60, 'mezzitoni'], [80, 'quarti di tono'], [101, 'luci']];
  const areaDi = l => AREE.find(a => l < a[0])[1];
  scheda('zone', 11, 'Zone e contagocce', '11.4, 11.8', {
    set: [], loc: { z: 150, Lz: 66 }, cerca: ['.Lz', '.z'],
    campi: () => [R('.z', 'Zona', { g: 'Z', a: 224 }), LAB('.Lz', 'L* letto in Lightroom')],
    esito(x, q) {
      const z = q.c === 'z' ? M.aZona(M.daL(x.Lz > 0 ? x.Lz : .5)) : x.z / 30, l = q.c === 'z' ? x.Lz : Math.min(100, M.aL(M.daZona(z)));
      const nt = 'Con profilo lineare e il tuo scarto già applicato. Fra il grigio medio e il bianco pieno ci sono solo 2,5 stop.', tab = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [`Zona ${ROM[i]}, ${ZONE[i]}`, lab(M.aL(M.daZona(i)))]);
      const d = Math.abs(z - 5) < .015 ? 'il grigio medio' : `${st(z - 5)} ${z > 5 ? 'sopra' : 'sotto'} il grigio medio`;
      return { l: q.c === 'z' ? `L* ${tr(nf(l || 0, 1))} cade in` : `${su(nomeZ(z))} si legge`, big: q.c === 'z' ? su(nomeZ(z)) : lab(l), res: d, sc: { k: 'L', pos: z }, nt, tab: [['Area', areaDi(l || 0)], ...tab, ['Bianco pieno, 2,5 stop sopra il grigio', 'L* 100']] };
    }
  });
  const pieno = l => l >= 99.5;
  scheda('letture', 11, 'Stop fra due letture', '12.7', {
    set: [], loc: { a: 50, b: 66, che: 'due' },
    campi: () => [LAB('.a', 'Prima lettura, L*'), LAB('.b', 'Seconda lettura, L*'), SEG('.che', 'Che cosa stai confrontando', [['due', 'Due punti'], ['volto', 'Luce e ombra del viso']], { et: 1 })],
    esito(x, q) {
      if (!(x.a > 0 && x.b > 0)) return { l: 'Fra i due punti', big: '…', res: 'scrivi due letture', nt: 'Servono due valori maggiori di zero.' };
      const v = M.stopLab(x.a, x.b), g = Math.abs(v), nt = pieno(Math.max(x.a, x.b)) ? 'Uno dei due è bianco pieno: la differenza vera è più grande di così.' : Math.min(x.a, x.b) < 4 ? 'Uno dei due è quasi nero: lì il rumore e il punto di nero falsano la misura.' : 'Stesso materiale e stesso orientamento, altrimenti confronti anche le superfici. Profilo lineare.';
      const r = { l: 'Fra i due punti', ...inStop(v, q, { res: g < .015 ? 'stesso tono' : `il secondo è più ${v > 0 ? 'chiaro' : 'scuro'} di ${st(v)}` }), nt };
      if (x.che === 'volto') { const k = M.daLati(g); r.tab = g > 1.02 ? [['Rapporto sul soggetto', rap(2 ** g)], ['Key sopra il fill di', st(k)], ['Resa', resaDi(k)]] : [['Rapporto sul soggetto', rap(2 ** g)], ['Key e fill', 'il fill è forte quanto la key, o di più']]; } else r.tab = [['Primo punto', `${nomeZ(M.aZona(M.daL(x.a)))}, ${lab(x.a)}`], ['Secondo punto', `${nomeZ(M.aZona(M.daL(x.b)))}, ${lab(x.b)}`]];
      return r;
    }
  });
  scheda('margine', 11, 'Margine sulle alte luci', '11.3', {
    set: ['N', 'P'], loc: { a: 94 },
    campi: () => [LAB('.a', 'L* del punto più chiaro da salvare'), R('N', 'Diaframma'), R('P', 'Potenza')],
    esito(x, q) {
      const y = M.daL(x.a > 0 ? x.a : 50), v = -L(y), m = v - .4, ok = v >= .29 && v <= .52, t = [['Dove fermarti', 'fra L* 87 e L* 92'], ['Correzione', ok ? 'nessuna' : `${m < 0 ? 'chiudi' : 'apri'} di ${st(m, 1)}`], ...(ok ? [] : righe('NP', x, m, q))];
      if (pieno(x.a)) return { l: 'Prima del bianco pieno', big: 'Zero', res: 'è già bianco: quanto oltre, non si vede', nt: 'Togli uno stop, rifai lo scatto e rileggi. Con il profilo lineare il bianco arriva prima che nel raw.', tab: [['Dove fermarti', 'fra L* 87 e L* 92'], ...righe('NP', x, -1, q)] };
      return { l: 'Prima del bianco pieno', ...inStop(v, q, { nudo: 1, res: ok ? 'margine giusto' : v < .29 ? `troppo poco: ${st(v)}` : `puoi ancora aprire di ${st(m, 1)}` }), nt: 'Un colore saturo brucia prima del bianco: guarda l\'istogramma dei tre canali, non solo L*.', tab: t };
    }
  });
  scheda('scena', 11, 'La scena ci sta in uno scatto?', '11.5', {
    set: ['N', 'I'], loc: { modo: 'spot', To: 120, Ta: 330, La: 8, Lb: 97 },
    campi: x => [SEG('.modo', 'Come hai misurato', [['spot', 'Spot, a pari diaframma'], ['lab', 'L* da uno scatto']]), ...(x.modo === 'spot' ? [R('.To', 'Tempo letto nell\'ombra', { g: 'T' }), R('.Ta', 'Tempo letto nell\'alta luce', { g: 'T' })] : [LAB('.La', 'L* dell\'ombra'), LAB('.Lb', 'L* dell\'alta luce')]), R('I', 'ISO')],
    esito(x, q) {
      const spot = x.modo === 'spot', v = Math.abs(spot ? (x.Ta - x.To) / 30 : M.stopLab(x.La > 0 ? x.La : .5, x.Lb > 0 ? x.Lb : .5)), ut = 10 - x.I / 30, n = v <= ut ? 1 : 1 + Math.ceil((v - ut) / 2 - 1e-9), chiuso = !spot && (pieno(Math.max(x.La, x.Lb)) || Math.min(x.La, x.Lb) < 1);
      return { l: 'Fra ombra e alta luce', ...inStop(v, q, { nudo: 1, res: n === 1 ? 'ci sta in uno scatto' : `servono ${n} scatti a 2 stop` }), nt: chiuso ? 'Uno dei due estremi è già tagliato: la scena è più ampia di così. Misura con lo spot.' : n === 1 ? 'Se la vuoi più morbida, schiarisci le ombre con la luce, non in sviluppo.' : 'Prima di unire più scatti prova ad aprire le ombre con un fill: ogni stop di luce è uno stop di contrasto in meno.',
        tab: [[`Utili sulla D7000 a ISO ${nomeI(x.I)}`, `circa ${nf(ut, 0)} stop`], [v <= ut ? 'Ti avanzano' : 'Ti mancano', st(v - ut, 1)], ['Uno schermo ne mostra', 'circa 9'], ['Una stampa su carta patinata', 'circa 6']] };
    }
  });
  const PASSI = [-3, -2, -1, 0, 1, 2, 3];
  scheda('offset', 11, 'Offset del mio profilo', '11.7', {
    set: [], loc: Object.fromEntries(PASSI.map((p, i) => ['p' + i, null])),
    campi: () => [LABS('L* del cartoncino, un tempo per ogni stop', PASSI.map((p, i) => ['.p' + i, p ? (p > 0 ? '+' : '−') + Math.abs(p) : '0']))],
    esito(x) {
      const u = PASSI.map((p, i) => [p, x['p' + i]]).filter(r => r[1] >= 6 && r[1] < 95), scarti = PASSI.filter((p, i) => x['p' + i] !== null).length - u.length, l = 'Esposizione in Lightroom, per lo spot';
      if (u.length < 3) return { l, big: '…', res: u.length ? `ancora ${3 - u.length}, poi il conto parte` : 'scrivi almeno tre letture', nt: 'Lo 0 è lo scatto che lo spot dà per giusto. Cambia solo il tempo, luce continua, profilo lineare e cursori a zero.' };
      if (u.some((r, i) => i && r[1] <= u[i - 1][1])) return { l, big: 'Non torna', res: 'L* deve salire a ogni stop', nt: 'Da −3 a +3 il cartoncino esce sempre più chiaro: ricontrolla l\'ordine delle letture e che cambi solo il tempo.' };
      // Con pochi scatti il test statistico da solo assolve tutto: la catena è lineare se anche la deriva è piccola.
      const s = M.serie(u.map(r => r[0]), u.map(([p, a]) => L(.18 / M.daL(a)) + p)), o = s.media, dritta = s.ampiezza < .1 || s.lineare && Math.abs(s.pendenza) <= .1, tanto = Math.abs(o) > 1.5;
      return { l, big: Math.abs(o) < .005 ? '0,00' : (o > 0 ? '+' : '−') + nf(Math.abs(o)), res: dritta ? 'la catena è lineare' : `attenzione: cambia di ${st(s.pendenza)} a ogni stop`, sc: { k: 'S', pos: o, s: 'terzi' }, salva: Math.abs(o) > 3 ? null : { k: 'spot', v: Math.round(o * 100) / 100, forse: !dritta || tanto ? 1 : 0 },
        nt: fuoriZona(scarti) + (tanto ? 'Uno scarto così grande è raro: controlla che lo 0 sia lo scatto indicato dallo spot.' : dritta ? 'Mettilo come partenza del cursore Esposizione. Vale per lo spot, non per il Sekonic.' : 'Un valore solo non basta: controlla che il profilo sia davvero lineare.'), tab: u.map(([p, a]) => [`Scatto a ${p ? (p > 0 ? '+' : '−') + Math.abs(p) : '0'}`, sg(L(.18 / M.daL(a)) + p)]) };
    }
  });

  // Schede in cui la risposta non è in stop: il selettore «Imposto in» non serve.
  ['riflesso', 'stacking', 'inquadratura', 'focale', 'perdita', 'telo', 'origine', 'sviluppo', 'zone', 'offset'].forEach(id => { C.find(c => c.id === id).fissa = 1; });

  /* ---------- Valori di partenza del set ---------- */
  const SET0 = { N: 180, T: 210, I: 0, P: -60, d: 2, flash: 'sb', zsb: 50, zgx: 50, ng: 28, mod: 'nudo', F: 70, s: 2.5, W: .3, D: .08, ds: 1, cr: 'intera' };
  const STELLE = ['flash', 'primadopo', 'rapporto', 'sfondo', 'pdc', 'still'];

  /* Valori visti da una scheda: il set, più quelli suoi. Un valore di partenza come '=N' segue quello del set finché non lo tocchi. */
  function valori(sc, set, loc) {
    const x = { ...set }, l = loc || {};
    for (const k in sc.loc) { const b = sc.loc[k]; x[k] = l[k] !== undefined ? l[k] : typeof b === 'string' && b[0] === '=' ? set[b.slice(1)] : b; }
    if (x.fl === 'ng') x.fl = 'sb';
    if (sc.segue) for (const k in sc.segue) if (x[k] === null) x[k] = sc.segue[k](x.mod);
    return x;
  }
  const incognite = (sc, x) => typeof sc.cerca === 'function' ? sc.cerca(x) : sc.cerca;
  // Risposta di una scheda, pronta da mostrare.
  function calcola(sc, set, loc, cerca, im, a) {
    const x = valori(sc, set, loc), inc = incognite(sc, x), c = inc.includes(cerca) ? cerca : inc[0] || '', q = { c: c.replace('.', ''), im, a, amb: sc.amb };
    return { x, q, c, inc, r: sc.esito(x, q), campi: sc.campi(x, q) };
  }

  const Schede = { C, CAPITOLI, FLASH, FOCALI, LENTI, MOD, ATT0, SET0, STELLE, ENTRO, ROM, fd, st, sg, tr, lab, nomeZ, zL, nomeMod, lato, sorgente, misurato, perTipica, gnDich, gnNudo, scala, valori, calcola, incognite };
  if (typeof module !== 'undefined' && module.exports) module.exports = Schede;
  else root.Schede = Schede;
})(typeof self !== 'undefined' ? self : globalThis);
