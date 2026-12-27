/* Prove delle schede: esempi del trattato, andata e ritorno, valori a caso.
   Si lancia con: node illuminotecnica/test/schede.test.js */
'use strict';
const path = require('path');
const M = require(path.join(__dirname, '..', 'motore.js'));
const Z = require(path.join(__dirname, '..', 'schede.js'));
let ok = 0, ko = 0;
const dice = (nome, vero, extra) => { if (vero) ok++; else { ko++; if (ko < 60) console.log('SBAGLIATO', nome, extra === undefined ? '' : extra); } };
const uguale = (nome, a, b) => dice(nome, a === b, `\n   atteso  ${b}\n   trovato ${a}`);
const vicino = (nome, a, b, tol) => dice(nome, Math.abs(a - b) <= tol, `atteso ${b}, trovato ${a}`);
const copia = o => JSON.parse(JSON.stringify(o));
const sc = id => Z.C.find(c => c.id === id);
const fai = (id, set, loc, cerca, im = 'terzi', a = {}) => Z.calcola(sc(id), { ...Z.SET0, ...set }, loc, cerca, im, { ...copia(Z.ATT0), ...a }).r;
const voce = (r, t) => (r.tab.find(x => x[0].startsWith(t)) || [])[1];

/* ---------- Struttura ---------- */
uguale('schede', Z.C.length, 45);
uguale('per capitolo', Z.CAPITOLI.map((_, i) => Z.C.filter(c => c.cap === i + 1).length).join(' '), '3 3 3 9 4 2 3 7 4 2 5');
uguale('nomi diversi', new Set(Z.C.map(c => c.n)).size, 45);
uguale('spente in partenza', Z.C.filter(c => c.spenta).map(c => c.id).join(' '), 'focale sviluppo');
Z.STELLE.forEach(id => dice('scorciatoia ' + id, !!sc(id)));

/* ---------- Esempi del trattato, scheda per scheda ---------- */
uguale('1.3 mezzo stop', fai('taglio', {}, { av: .5, la: .5 }, '.x', 'mezzi').big, '−½ stop');
uguale('1.3 uno stop a 1,7 volte', fai('taglio', {}, { av: .5, x: 30 }, '.la').big, '87 cm');
uguale('1.4 pannello', fai('riflesso', { s: 1, d: .5 }, { w: .1 }, '.W').big, '15 cm');
uguale('1.4 distanza del pannello', fai('riflesso', { s: 1 }, { w: .1, W: .15, src: 'mis' }, 'd').big, '50 cm');
uguale('2.1 quattro volte', fai('stop', {}, { v: 4 }, '.x').big, '+2 stop');
uguale('2.2 ND1000 da 1/125', fai('filtri', { T: 210 }, { nd: [1000], pol: 0 }, 'T').big, '8″');
uguale('2.2 il set aggiornato non sposta il conto', fai('filtri', { T: -90 }, { nd: [1000], pol: 0, T0: 210 }, 'T').big, '8″');
uguale('2.2 ND8 e ND64', voce(fai('filtri', {}, { nd: [8, 64] }, 'T'), 'Densità'), '2,7');
uguale('3.5 EV 13', fai('ev', { N: 180, T: 210, I: 0 }, {}, '.E').big, 'EV 13');
uguale('3.5 regola del 16 a ISO 100', fai('sedici', { N: 240, I: 0 }, { lu: 15, co: 0 }, 'T').big, '1/125');
uguale('3.5 controluce, due stop', fai('sedici', { N: 240, I: 0 }, { lu: 15, co: 1 }, 'T').big, '1/30');
uguale('4.2 da f/8, uno stop in più', fai('diaframma', { N: 180 }, { x: 30 }, '.N2').big, 'f/5,6');
uguale('4.3 da f/4 a f/8', fai('diaframma', { N: 120 }, { N2: 180 }, '.x').big, '−2 stop');
uguale('6.9 quattro volte gli ISO, doppia distanza', fai('portata', { I: 0, d: 2, mod: 'nudo' }, { I2: 60 }, '.d2').big, '4,00 m');
uguale('7.5 due stop: 5:1 sul soggetto', voce(fai('rapporto', {}, { modo: 'let', Nk: 180, Nf: 120 }), 'Sul soggetto'), '5:1');
uguale('7.5 due stop: 4:1 fra le luci', voce(fai('rapporto', {}, { modo: 'let', Nk: 180, Nf: 120 }), 'Fra le due'), '4:1');
uguale('7.5 3:1 sul soggetto, un stop sotto', fai('rapporto', {}, { modo: 'rap', r: 3, con: 'sogg', Nk: 180 }).big, 'f/5,6');
uguale('7.8 il cartoncino legge 39%, mezzo stop', fai('taratura', {}, { L1: M.aL(.126) }).big, '+0,51');
uguale('8.2 da 1 a 2 metri', fai('sposta', { d: 1, mod: 'nudo' }, { d2: 2 }, '.x').big, '−2 stop');
uguale('8.2 uno stop in meno, per 1,41', fai('sposta', { d: 1, mod: 'nudo' }, { x: -30 }, '.d2').big, '1,41 m');
uguale('8.6 fascio a 35 mm da 1 metro', fai('telo', {}, { fl: 'gx', zg: 35, dt: 1 }, '.zona').big, '1,15 × 0,83 m');
uguale('8.6 origine: f/11 e f/5,6', fai('origine', {}, { mo: 'nudo', d1: 1, n1: 210, d2: 2, n2: 150 }).big, '0 cm');
uguale('8.7 softbox 80 a 80 cm, sfondo 10 cm dietro', fai('ombra', { d: .8, mod: 's80' }, { b: .1 }, '.u').big, '10 cm');
uguale('8.8 seconda luce a −2 stop', voce(fai('somma', {}, { modo: 'let', a1: 180, a2: 120 }), 'Rispetto'), '+0,32 stop');
uguale('8.8 f/8 e f/5,6', fai('somma', {}, { modo: 'let', a1: 180, a2: 150 }).big, 'f/10');
uguale('8.8 due flash da 28', voce(fai('somma', { zsb: 24, zgx: 35, I: 0 }, { modo: 'due', Pa: 0, Pb: 0 }, '', 'terzi', { gn: { 'sb|24': 28, 'gx|35': 28 } }), 'Numero guida'), '39,6');
uguale('8.8 quattro lampi, due stop', fai('somma', {}, { modo: 'lam', n: 4 }, '.x').big, '+2 stop');
uguale('9.1 numero guida 28 a 3,5 m', fai('flash', { flash: 'ng', ng: 28, d: 3.5, P: 0, I: 0 }, {}, 'N').big, 'f/8');
uguale('9.5 raddoppio la distanza, quattro volte la potenza', fai('primadopo', { d: 1, P: -60, mod: 'nudo' }, { d2: 2 }, '.P2').big, '1/1');
uguale('9.7 f/8 a 2 m, numero guida 16', fai('misura', { flash: 'sb', P: 0, I: 0 }, { Nm: 180, dm: 2, con: 'sek' }).big, '16,0');
uguale('10.3 zona III, due stop', fai('piazza', { N: 180 }, { Ns: 180, z: 90 }, '.N2').big, 'f/16');
uguale('10.4 sei stop, N−1', fai('sviluppo', {}, { No: 90, Na: 270 }).big, 'N−1');
uguale('11.4 zona III in Lab', fai('zone', {}, { z: 90 }, '.Lz').big, 'L* 25,3');
uguale('11.4 zona VII in Lab', fai('zone', {}, { z: 210 }, '.Lz').big, 'L* 88');
uguale('11.4 L* 49,5', fai('zone', {}, { Lz: 49.5 }, '.z').big, 'Zona V');
uguale('12.7 da zona V a zona VI', fai('letture', {}, { a: 49.5, b: 66.52 }).big, '+1 stop');
uguale('5.12 tre stop sotto, 11%', fai('ambiente', { N: 180, T: 210 }, { Nf: 180, Na: 90 }, '.bal').res, 'ambiente: 11% della luce totale');
uguale('5.13 SB-700 a 1/500 in HSS', fai('hss', {}, { fl: 'sb', Th: 270 }, '', 'decimi').big, '−2,9 stop');
uguale('6.9 HSS o ND8 a 1/2000', voce(fai('hss', {}, { fl: 'sb', Th: 330 }), 'Filtro che'), 'ND8 a 1/250');
{
  // Misura del Godox a 1/500, un stop oltre il sincro: 2,6 stop fra i due scatti vogliono dire 1,6 di perdita propria.
  const L2 = M.aL(M.daL(85) / 2 ** 2.6), h = (L1, L2, Th = 270) => fai('hss', {}, { fl: 'gx', Th, L1, L2 });
  vicino('Godox misurato', h(85, L2).salva.v, 1.6, .01); for (const [L1, L2, perche] of [[60, 60, /scambiate/], [60, 70, /scambiate/], [100, 60, /bruciato/], [50, 12, /troppo scura/], [85, 80, /non tornano/]]) dice(`Godox ${L1} e ${L2}: non si salva e dice perché`, !h(L1, L2).salva && perche.test(h(L1, L2).nt), h(L1, L2).nt);
}
// 1/1250 non è uno stop intero dal sincro: filtro intero sopra e tempo più lento della differenza.
uguale('HSS o filtro a 1/1250', voce(fai('hss', {}, { fl: 'sb', Th: 310 }), 'Filtro che'), 'ND8 a 1/160');
{
  // Sette scatti da −3 a +3, tutti scuri di mezzo stop: l'offset è +0,50 e la catena è lineare.
  const l = {}; for (let i = 0; i < 7; i++) l['p' + i] = Math.min(100, M.aL(.18 * 2 ** (i - 3 - .5)));
  const r = fai('offset', {}, l); uguale('11.7 offset', r.big, '+0,50'); uguale('11.7 lineare', r.res, 'la catena è lineare'); uguale('11.7 salva', r.salva.v, .5);
}

/* ---------- Misure: quelle impossibili non si salvano, quelle strane si salvano «lo stesso», sempre con il motivo ---------- */
{
  const S8 = { mod: 's80' }, serie = o => Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['p' + i, Math.min(100, M.aL(.18 * 2 ** o(i - 3)))]));
  for (const [id, set, loc, esito, perche] of [
    ['misura', {}, {}, 'sì', /al buio/], ['misura', {}, { Nm: 90 }, 'forse', /lontano/], ['misura', {}, { Nm: 360 }, 'no', /lontano/], ['misura', {}, { con: 'gri', Lg: 100 }, 'no', /non si legge/], ['misura', {}, { con: 'gri', Lg: 3 }, 'no', /non si legge/], ['misura', S8, { Nm: 180, dm: 1 }, 'sì', /almeno 1,60 m/],
    ['perdita', S8, {}, 'sì', /Stessa potenza/], ['perdita', S8, { Nm: 180 }, 'forse', /lontano/], ['perdita', S8, { Nn: 240, Nm: 0 }, 'no', /Ricontrolla/], ['perdita', S8, { Nm: 0 }, 'forse', /lontano/], ['perdita', S8, { Nm: 240 }, 'no', /non aggiunge/], ['perdita', S8, { dm: 1.2 }, 'sì', /almeno 1,60 m/], ['perdita', { mod: 'par' }, { Nm: 195 }, 'sì', /Stessa potenza/],
    ['origine', S8, { d1: 1.6, d2: 3.2 }, 'sì', /decimo/], ['origine', S8, {}, 'forse', /non vale/], ['origine', S8, { n2: 180 }, 'no', /cala sempre/], ['origine', S8, { d2: 1.1 }, 'no', /Raddoppia/],
    ['taratura', {}, { L1: 47, L2: 47.3, L3: 46.8 }, 'sì', /Profilo lineare/], ['taratura', {}, { L1: 25 }, 'forse', /comando sbagliato/], ['taratura', {}, { L1: 100 }, 'no', /comando sbagliato/], ['taratura', {}, { L1: 47, L2: 51 }, 'forse', /ballano/], ['taratura', {}, { L1: 30, L2: 50, L3: 70 }, 'no', /ballano/], ['taratura', {}, { L1: 47, L2: 100 }, 'sì', /1 lettura fuori/],
    ['offset', {}, serie(p => p - .5), 'sì', /punto di partenza|partenza del cursore/], ['offset', {}, serie(p => p * .8), 'forse', /non basta/], ['offset', {}, serie(p => p - 2), 'forse', /raro/], ['offset', {}, { p0: 50, p1: 50, p2: 50 }, 'no', /più chiaro/], ['offset', {}, { p0: 80, p1: 50, p2: 20 }, 'no', /più chiaro/],
    ['ottiche', {}, { La: 47, Lb: 49.5 }, 'sì', /cambia solo/], ['ottiche', {}, { La: 30, Lb: 49.5 }, 'forse', /mezzo stop/], ['ottiche', {}, { La: 10, Lb: 90 }, 'no', /mezzo stop/], ['ottiche', {}, { La: 100, Lb: 100 }, 'no', /non si legge/]
  ]) {
    const r = fai(id, set, loc), e = r.salva ? (r.salva.forse ? 'forse' : 'sì') : 'no';
    uguale(`misura ${id} ${JSON.stringify(loc)}`, e, esito); dice(`motivo ${id} ${JSON.stringify(loc)}`, perche.test(r.nt), r.nt);
  }
  // Quello che misuri a una distanza deve tornare identico quando usi la luce a quella distanza, qualunque accessorio sia montato.
  // Vale anche se dopo correggi le misure del telo, o scopri che la luce nasce più indietro: la lettura resta quella.
  const salvata = r => ({ [r.salva.k]: { [r.salva.d]: r.salva.v }, dove: { [`${r.salva.k}|${r.salva.d}`]: r.salva.m } });
  for (const fl of ['sb', 'gx']) for (const mod of Object.keys(Z.MOD)) for (const d of [.4, .6, 1, 2.5]) for (const poi of [{}, { ar: { [mod]: .3 } }, { lato: { [mod]: 1 } }]) for (const prima of [{}, poi]) {
    const z = fl === 'sb' ? { zsb: 24 } : { zgx: 35 }, set = { flash: fl, mod, d, P: -30, I: 0, ...z }, letta = 171, n = `${fl} ${mod} ${d} ${JSON.stringify(poi)}`, m = fai('misura', set, { Nm: letta, dm: d }, '', 'terzi', prima);
    if (m.salva) { const u = fai('flash', set, {}, 'N', 'terzi', { ...poi, ...salvata(m) }); vicino('misura e usa ' + n, u.sc.pos * 30, letta, .3); dice('dove hai misurato non chiede altro ' + n, /qui lavora la tua misura/.test(u.nt), u.nt); vicino('numero guida = diaframma per distanza ' + n, m.salva.v, 2 ** (letta / 60) * d * Math.SQRT2, .006); }
    if (mod === 'nudo') continue;
    const p = fai('perdita', set, { Nn: 240, dn: 1, Nm: letta, dm: d }, '', 'terzi', prima); if (!p.salva || !p.salva.v) continue;
    const gn = `${fl}|${fl === 'sb' ? 24 : 35}`, s = salvata(p), con = fai('flash', { ...set, P: 0 }, {}, 'N', 'terzi', { ...poi, ...s, gn: { [gn]: 16 }, dove: { ...s.dove, ['gn|' + gn]: 1 } });
    if (con.sc) vicino('perdita e usa ' + n, con.sc.pos * 30, letta, .4);
  }
  // Lontano da dove hai misurato il margine cresce dalla parte giusta.
  const mis = m => ({ gm: { 'sb|s80': 17 }, dove: { 'gm|sb|s80': m } }), da = (m, d, c = 'N', o = {}) => fai('flash', { mod: 's80', d, P: -30, I: 0, ...o }, {}, c, 'terzi', mis(m));
  for (const [m, d, c, su, giu, testo] of [[1.6, .6, 'N', 1, 0, /0,5 stop in più/], [1.6, .6, 'P', 0, 1, /0,5 stop in più/], [.6, 2.5, 'N', 0, 1, /a 60 cm, dove l'hai misurato.*0,6 stop in meno/], [.6, 2.5, 'I', 1, 0, /0,6 stop in meno/], [.6, .6, 'N', 0, 0, /qui lavora/], [2, 3, 'N', 0, 0, /qui lavora/]]) {
    const r = da(m, d, c, c === 'I' ? { N: 150 } : {}), n = `misurato a ${m}, usato a ${d}, ${c}`; if (!r.sc) { dice(n, false, r.big); continue; }
    uguale(n + ' sopra', r.sc.hi > .3, !!su); uguale(n + ' sotto', r.sc.lo < -.3, !!giu); dice(n, testo.test(r.nt), r.nt);
  }
  // Misurato a 60 cm, numero guida 17: con la regola semplice f/11 a un quarto di potenza cade a 75 cm, meno un quarto di stop fa 69.
  uguale('fascia delle distanze da una misura vicina', da(.6, 1, 'd', { N: 210, P: -60 }).res, 'fra 69 cm e 92 cm');
  for (const [m, N] of [[.6, 120], [1.6, 240], [2, 150]]) { const r = da(m, 1, 'd', { N }), v = 2 ** (r.sc.pos / 2); dice(`distanza dentro la fascia, misurato a ${m}`, r.sc.lo < 0 && r.sc.hi > 0 && r.sc.hi < 3, `${v} ${r.sc.lo} ${r.sc.hi} ${r.res}`); }
  dice('Flash dice quanto manca da vicino', /0,7 stop in meno/.test(voce(fai('flash', { mod: 's80', d: .6 }, {}, 'N'), 'Così vicino')), voce(fai('flash', { mod: 's80', d: .6 }, {}, 'N'), 'Così vicino'));
  uguale('Flash da lontano non dice niente', (fai('flash', { mod: 's80', d: 3 }, {}, 'N').tab || []).length, 0);
  uguale('ottiche senza riferimento', fai('ottiche', {}, { La: 47, Lc: 50 }).res, 'manca la lettura del 50 mm');
}

/* ---------- Andata e ritorno: quello che trovo da una parte deve tornare dall'altra ---------- */
const pos = r => r.sc && r.sc.pos;
for (const mod of Object.keys(Z.MOD)) for (const x of [-60, -30, 30, 45]) for (const d of [.6, 1.2, 2.5]) {
  const r = fai('sposta', { d, mod }, { x }, '.d2'); if (!r.sc) continue;
  vicino(`sposta ${mod} ${x} ${d}`, pos(fai('sposta', { d, mod }, { d2: 2 ** (pos(r) / 2) }, '.x')), x / 30, .001);
  const q = fai('primadopo', { d, mod }, { ev: 0, P2: -60 - x }, '.d2'); if (q.sc) vicino(`primadopo ${mod}`, pos(fai('primadopo', { d, mod }, { d2: 2 ** (pos(q) / 2), P2: -60 - x }, '.ev')), 0, .001);
}
for (const fl of ['sb', 'gx', 'ng']) for (const mod of ['nudo', 's80', 'omt', 'g2']) for (const d of [.5, 2, 4]) {
  const N = pos(fai('flash', { flash: fl, mod, d, P: -30, I: 30 }, {}, 'N')); if (N === undefined || N === null) continue;
  const u = Math.round(N * 30); if (u < 50 || u > 300) continue;
  vicino(`flash ${fl} ${mod} P`, pos(fai('flash', { flash: fl, mod, d, N: u, I: 30 }, {}, 'P')), -1, .02);
  vicino(`flash ${fl} ${mod} d`, 2 ** (pos(fai('flash', { flash: fl, mod, N: u, P: -30, I: 30 }, {}, 'd')) / 2) / d, 1, .012);
}
for (const W of [.12, .3, .8]) for (const N of [150, 210]) for (const cr of ['intera', 'cento']) {
  const m = M.LATO / (W * 1000), D = M.profVicino(2 ** (N / 60), m, cr === 'cento' ? .01 : .02) / 1000;
  vicino('still N', pos(fai('still', { W, D, cr }, {}, 'N')), N / 30, .001);
}
for (const s of [1.5, 3]) for (const F of [50, 85, 135]) {
  const r = fai('pdc', { s, F, N: 150 }, {}, '.fas'), q = fai('pdc', { F }, { da: r.sc.lo / 1000, a: r.sc.hi / 1000 }, 'N');
  vicino('pdc andata e ritorno', q.sc ? q.sc.pos : NaN, 5, .001);
}
for (const mod of ['nudo', 's80', 'omn']) for (const ds of [.5, 2]) {
  const l = M.aL(2 ** (pos(fai('sfondo', { d: 1.4, ds, mod }, {}, '.Ls')) - 5) * .18);
  vicino('sfondo, luce', 2 ** (pos(fai('sfondo', { ds, mod }, { Ls: l }, 'd')) / 2), 1.4, .01);
  vicino('sfondo, distanza', 2 ** (pos(fai('sfondo', { d: 1.4, mod }, { Ls: l }, 'ds')) / 2), ds, .01);
}

/* ---------- La stessa domanda fatta a due schede deve avere la stessa risposta ---------- */
let confronti = 0;
for (const fl of ['sb', 'gx']) for (const mod of Object.keys(Z.MOD)) for (const ar of [{}, { [mod]: .3 }]) for (const [a, b] of [[.5, 1], [1.2, .6], [1, 2], [.3, .5]]) {
  const set = { flash: fl, mod, P: -60, I: 60 }, con = (id, s, loc, cerca) => pos(fai(id, { ...set, ...s }, loc, cerca, 'terzi', { ar })), va = con('flash', { d: a }, {}, 'N'), vb = con('flash', { d: b }, {}, 'N');
  if (va === undefined || vb === undefined) continue;
  const n = `${fl} ${mod} ${a}→${b}`, k = Math.round(va * 30), I2 = con('portata', { d: a }, { d2: b }, '.I2'), P2 = con('primadopo', { d: a, N: k }, { d2: b, N2: k }, '.P2'); confronti++;
  vicino('Flash e Spostare la luce ' + n, con('sposta', { d: a }, { d2: b }, '.x'), vb - va, 1e-6);
  vicino('Flash e Prima e dopo ' + n, con('primadopo', { d: a, N: k }, { d2: b }, '.N2') - k / 30, vb - va, 1e-6);
  if (I2 !== undefined) vicino('Flash e ISO e portata ' + n, I2 - 2, va - vb, 1e-6);
  if (P2 !== undefined) vicino('Flash e Prima e dopo, potenza ' + n, P2 + 2, va - vb, 1e-6);
}
dice('confronti fra schede', confronti > 100, String(confronti));

/* ---------- Valori a caso ---------- */
let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const uno = v => v[Math.floor(caso() * v.length)];
const VIETATE = /coseno|seno\b|\blog\b|log2|logaritm|π|pi greco|\blux\b|candel[ae]\b(?!$)|riflettanza|luminanza|formula|radice quadrata|secondo me/i, ROTTE = /NaN|undefined|Infinity|null|\[object/;
const lunghi = {};
function controlla(id, r, dove) {
  const testi = [r.l, r.big, r.res, r.nt, r.tabL, r.usaL, ...(r.tab || []).flatMap(t => t.slice(0, 2))].filter(t => t !== undefined);
  for (const t of testi) dice(`${dove}: testo`, typeof t === 'string' && t.length > 0 && !ROTTE.test(t) && !VIETATE.test(t.replace(/una candela/i, '')), JSON.stringify(t));
  for (const k of ['l', 'big', 'res', 'nt']) { const n = (r[k] || '').length, m = lunghi[k + ' ' + id]; if (!m || n > m[0]) lunghi[k + ' ' + id] = [n, r[k]]; }
  (r.tab || []).forEach(t => { const n = t[0].length + t[1].length, m = lunghi['tab ' + id]; if (!m || n > m[0]) lunghi['tab ' + id] = [n, t[0] + ': ' + t[1]]; });
  if (r.usa) for (const k in r.usa) { dice(`${dove}: usa ${k}`, k in Z.SET0, k); const v = r.usa[k]; dice(`${dove}: valore usa ${k}`, typeof v === typeof Z.SET0[k] && v === v && v !== Infinity && !(k in Z.ENTRO && k !== 'T' && (v < Z.ENTRO[k][0] || v > Z.ENTRO[k][1])) && !('dsWD'.includes(k[0]) && k !== 's' && k.length === 1 && v <= 0), k + ' = ' + v); }
  if (r.salva) dice(`${dove}: salva`, r.salva.k in Z.ATT0 && (r.salva.v === null || typeof r.salva.v === 'object' || isFinite(r.salva.v)), JSON.stringify(r.salva));
  if (r.sc) for (const k of ['pos', 'lo', 'hi', 'c', 'u']) if (r.sc[k] !== undefined) dice(`${dove}: scala ${k}`, typeof r.sc[k] === 'number' && !isNaN(r.sc[k]), r.sc[k]);
}
const SC = ['interi', 'mezzi', 'terzi', 'decimi'], di = (a, b, p = 10) => Math.round((a + caso() * (b - a)) / p) * p, metri = () => Math.round(10 ** (-2 + caso() * 3.2) * 1000) / 1000, tono = () => uno([null, 0, .4, 3, 100, 99.6, ...Array(8).fill(0).map(() => Math.round(caso() * 1000) / 10)]);
function insieme() {
  const f = uno(['sb', 'gx', 'ng']);
  return { N: di(50, 300), T: di(-150, 390), I: di(0, 180), P: di(-210, 0), d: metri(), flash: f, zsb: uno(Z.FLASH.sb.z), zgx: uno(Z.FLASH.gx.z), ng: di(5, 60, 1), mod: uno(Object.keys(Z.MOD)), F: uno(Z.FOCALI), s: metri(), W: Math.max(.02, metri()), D: metri(), ds: metri(), cr: uno(['intera', 'cento']) };
}
function attrezzi() {
  const a = copia(Z.ATT0);
  if (caso() < .5) { a.gn['sb|24'] = 26; a.gn['gx|200'] = 55; a.gn['sb|50'] = 30; } if (caso() < .4) a.gm['sb|s80'] = 17; if (caso() < .4) a.per['gx|omn'] = 2.3; if (caso() < .4) a.ar.par = .3;
  if (caso() < .4) a.teli = { s80: 2, s40: 1 }; if (caso() < .4) a.gr = [10, 25, 50]; if (caso() < .4) a.hss = 2.2; if (caso() < .4) a.inc = -.3; if (caso() < .4) a.spot = .55; if (caso() < .4) a.lato.par = .22;
  return a;
}
// Un valore plausibile per ogni campo della scheda, scelto dal campo stesso.
function tocca(f, set, loc) {
  const metti = (k, v) => { if (k[0] === '.') loc[k.slice(1)] = v; else set[k] = v; };
  const n = f.k && f.k.replace('.', ''), g = f.g || (n && n[0]);
  if (f.t === 'ghiera') {
    if (f.opz && caso() < .4) return metti(f.k, null);
    if (g === 'lista') return metti(f.k, uno(f.v)); if (g === 'F') return metti(f.k, uno(Z.FOCALI)); if (g === 'ng') return metti(f.k, di(5, 60, 1)); if (g === 'z') return metti(f.k, uno(Z.FLASH[f.fl || (n === 'zgx' ? 'gx' : 'sb')].z));
    const [a, b] = f.da !== undefined ? [f.da, f.a] : { S: [-300, 300], E: [-300, 600], Z: [0, f.a || 300], ...Z.ENTRO }[g]; return metti(f.k, Math.min(b, Math.max(a, di(a, b, uno([3, 10, 15])))));
  }
  if (f.t === 'dist') return metti(f.k, metri());
  if (f.t === 'dist2') { metti(f.k, metri()); return metti(f.k2, metri()); }
  if (f.t === 'seg' || f.t === 'sel') return metti(f.k, uno(f.v)[0]);
  if (f.t === 'lab') return metti(f.k, tono() || 0);
  if (f.t === 'labs') return f.v.forEach(([k]) => metti(k, tono()));
  if (f.t === 'num') return metti(f.k, uno([.01, .5, 1, 3, 100, 5000]));
  if (f.t === 'sw') return metti(f.k, uno([0, 1]));
  if (f.t === 'chips') return metti(f.k, f.v.map(v => v[0]).filter(() => caso() < .4));
}
for (const c of Z.C) for (let i = 0; i < 700; i++) {
  const set = insieme(), loc = {}, a = attrezzi(), im = uno(SC); let cerca, k;
  try {
    for (let g = 0; g < 3; g++) { k = Z.calcola(c, set, loc, cerca, im, a); k.campi.forEach(f => { if (caso() < .8) tocca(f, set, loc); }); cerca = uno(k.inc.length ? k.inc : ['']); }
    k = Z.calcola(c, set, loc, cerca, im, a);
    controlla(c.id, k.r, `${c.id} [${cerca}] ${JSON.stringify(loc)} ${JSON.stringify(set)}`);
    if (!i) k.campi.forEach(f => { for (const q of [f.k, f.k2, ...(f.t === 'labs' ? f.v.map(v => v[0]) : [])]) if (q) dice(`${c.id}: campo ${q}`, q[0] === '.' ? q.slice(1) in c.loc : q in Z.SET0, q); });
  } catch (e) { dice(`${c.id} si ferma`, false, e.stack.split('\n').slice(0, 3).join(' ') + JSON.stringify({ set, loc, cerca })); }
}
for (const c of Z.C) {
  const utili = new Map(), visti = new Map();
  for (let i = 0; i < 160; i++) {
    const set = insieme(), loc = {}, a = attrezzi(); let k = Z.calcola(c, set, loc, undefined, 'decimi', a);
    k.campi.forEach(f => tocca(f, set, loc)); k = Z.calcola(c, set, loc, uno(Z.incognite(c, Z.valori(c, set, loc)).concat('')), 'decimi', a); k.campi.forEach(f => tocca(f, set, loc)); k = Z.calcola(c, set, loc, k.c, 'decimi', a);
    const nascosto = f => (f.c || f.k) === k.c && !f.sta, tutto = r => JSON.stringify([r.big, r.res, r.nt, r.tab, r.sc, r.usa, r.salva]);
    if (k.x.fase !== 'prima') for (const altro of k.inc) if (altro !== k.c) dice(`${c.id}: da ${k.c} si passa a ${altro}`, k.campi.some(f => (f.c || f.k) === altro), '');
    for (const f of k.campi) {
      if (!f.k) continue; const s2 = copia(set), l2 = copia(loc); tocca(f, s2, l2);
      const n = Z.calcola(c, s2, l2, k.c, 'decimi', a); if (n.c !== k.c) { utili.set(f.k, 1); continue; }
      if (nascosto(f)) { if (!'dsN'.includes(f.k) && f.k !== 'ds') dice(`${c.id} [${k.c}] non dipende da ${f.k}`, n.r.big === k.r.big, `${k.r.big} → ${n.r.big}`); }
      else { visti.set(f.k, f.l); if (tutto(n.r) !== tutto(k.r) || n.campi.length !== k.campi.length) utili.set(f.k, 1); }
    }
  }
  let conta = false;
  for (let i = 0; i < 160 && !conta; i++) {
    const set = insieme(), loc = {}, a = attrezzi(), k = Z.calcola(c, set, loc, undefined, 'terzi', a); k.campi.forEach(f => tocca(f, set, loc));
    const im = uno(Z.incognite(c, Z.valori(c, set, loc)).concat('')); conta = new Set(SC.map(s => JSON.stringify(Z.calcola(c, set, loc, im, s, a).r))).size > 1;
  }
  uguale(`${c.id}: «Imposto in» lavora`, conta, !c.fissa);
  for (const [k, l] of visti) dice(`${c.id}: il campo ${k} «${l}» serve a qualcosa`, utili.has(k), '');
}
if (process.argv.includes('--lunghi')) for (const k of ['l', 'big', 'res', 'nt', 'tab']) console.log('\n' + k + '\n' + Object.entries(lunghi).filter(e => e[0].startsWith(k + ' ')).sort((a, b) => b[1][0] - a[1][0]).slice(0, k === 'nt' ? 14 : 10).map(e => `  ${String(e[1][0]).padStart(3)} ${e[0].slice(k.length + 1)}: ${e[1][1]}`).join('\n'));
console.log(`schede: ${ok} giuste, ${ko} sbagliate`);
process.exit(ko ? 1 : 0);
