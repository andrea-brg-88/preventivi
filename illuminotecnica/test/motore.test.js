/* Verifica del motore sulle tabelle del trattato, capitolo per capitolo.
   Uso: node illuminotecnica/test/motore.test.js */
const M = require('../motore.js');
let ok = 0, ko = 0;
const vicino = (nome, app, atteso, scarto) => { if (Math.abs(app - atteso) <= scarto) ok++; else { ko++; console.log('DIVERSO', nome, '| app', app, '| atteso', atteso); } };
const uguale = (nome, app, atteso) => { if (app === atteso) ok++; else { ko++; console.log('DIVERSO', nome, '| app', app, '| atteso', atteso); } };
const L = Math.log2, tan = g => Math.tan(g * Math.PI / 180);

/* 1.3 Luce di taglio */
for (const [g, x] of [[0, 0], [30, -.21], [45, -.5], [60, -1], [75, -1.95], [84.3, -3.32]]) vicino('taglio ' + g, M.taglio(1, tan(g)), x, .02);
vicino('di lato per 1 stop', M.latoPer(.5, 1), .5 * Math.sqrt(3), 1e-9);
/* 1.4 Riflesso su superficie piana */
vicino('pannello', M.pannello(10, 100, 50), 15, 1e-9);
vicino('pannello inverso', M.distPannello(10, 100, 15), 50, 1e-9);

/* 2.1, 2.2, A.2 Stop e volte */
for (const [s, f] of [[.1, 1.07177], [1 / 6, 1.12246], [.2, 1.1487], [.25, 1.18921], [1 / 3, 1.25992], [.5, 1.41421], [2 / 3, 1.5874], [1, 2], [2, 4], [3, 8], [5, 32], [10, 1024]]) vicino('volte ' + s, M.volte(s), f, 6e-4 * f);
/* 2.3 Decimi letti, terzi impostati */
for (const [d, x] of [[.1, -.1], [.2, .133], [.3, .033], [.4, -.067], [.6, .067], [.7, -.033], [.8, -.133], [.9, .1]]) vicino('decimo ' + d, M.tacca(d, 'terzi') / 30 - d, x, .001);
vicino('mezzo decimo', Math.abs(M.tacca(.5, 'terzi') / 30 - .5), .167, .001);

/* 3.5 EV: posizione del diaframma più posizione del tempo */
const pos = N => 2 * L(N), tv = t => -L(t);
vicino('f/8 1/125', pos(8) + tv(1 / 128), 13, 1e-9);
vicino('f/16 1/125', pos(16) + tv(1 / 128), 15, 1e-9);
vicino('f/1 1 s', pos(1) + tv(1), 0, 1e-9);

/* 4.3, A.1 Scale dei diaframmi */
uguale('terzi', M.griglia(90, 270, 'terzi').map(M.nomeN).join(' '), '2,8 3,2 3,5 4 4,5 5 5,6 6,3 7,1 8 9 10 11 13 14 16 18 20 22');
uguale('mezzi', M.griglia(90, 300, 'mezzi').map(M.nomeN).join(' '), '2,8 3,3 4 4,8 5,6 6,7 8 9,5 11 13 16 19 22 27 32');
uguale('interi', M.griglia(30, 300, 'interi').map(M.nomeN).join(' '), '1,4 2 2,8 4 5,6 8 11 16 22 32');
uguale('decimi', M.nomeN(192), '8 e 4/10');
const num = t => parseFloat(t.replace(',', '.'));
for (const sc of ['terzi', 'mezzi']) M.griglia(30, 330, sc).forEach(u => vicino('nominale f/ ' + u, 2 * L(num(M.nomeN(u))), u / 30, .11));
/* 4.5 Luce persa da vicino */
for (const [m, x] of [[.1, .28], [.25, .64], [.5, 1.17], [.75, 1.61], [1, 2], [1.5, 2.64], [2, 3.17]]) vicino('vicino ' + m, M.vicino(m), x, .006);
/* 4.6 Diffrazione */
/* 4.8 Focale che lavora da vicino: 18-200 a 200 mm, 0,5 m, ingrandimento 0,22 */
vicino('focale reale 18-200', M.focaleReale(500, .22), 75, 2);
/* 4.9 Profondità di campo, tabelle in pieno formato */
const tot = (f, N, s) => { const r = M.fascia(f, N, s, .03); return (r.a - r.da) / 10; };
for (const [f, N, s, x, t] of [[85, 8, 2000, 25.5, .05], [85, 16, 2000, 51.7, .05], [85, 8, 4000, 105.8, .05], [170, 8, 2000, 6.1, .05], [50, 8, 1180, 25.8, .15], [200, 8, 4710, 25.5, .15]]) vicino(`pdc ${f} f/${N}`, tot(f, N, s), x, t);
const NN = [8, 2 ** 3.5, 16];
for (const [r, ...x] of [[20, 200, 290, 400], [10, 53, 75, 106], [5, 14, 20, 29], [3, 5.8, 8.1, 11.5], [2, 2.9, 4.1, 5.8], [1, 1, 1.4, 1.9]]) x.forEach((y, i) => vicino(`1:${r} f/${NN[i].toFixed(0)}`, M.profVicino(NN[i], 1 / r, .03), y, r >= 20 ? 6 : r >= 5 ? .6 : .06));
vicino('stessa inquadratura 50', M.stessaInquadratura(85, 2, 50), 1.18, .005);
vicino('stessa inquadratura 200', M.stessaInquadratura(85, 2, 200), 4.71, .005);
uguale('scatti senza sovrapposizione', M.scatti(60, 20.4, 0), 3);
uguale('scatti con il 30%', M.scatti(60, M.profVicino(2 ** 3.5, .2, .03), .3), 4);
{ const r = M.fascia(70, 11.3, 2500, .02), q = M.daEstremi(70, r.da, r.a, .02); vicino('estremi, diaframma', q.N, 11.3, 1e-6); vicino('estremi, fuoco', q.s, 2500, 1e-6); }
{ const m = .08, q = M.profVicino(8, m, .02); vicino('da vicino, diaframma', M.nVicino(q, m, .02), 8, 1e-9); vicino('da vicino, inquadratura', M.mVicino(q, 8, .02), m, 1e-9); }

/* 5.3-5.8 Tempi */
uguale('tempi interi', M.griglia(-150, 390, 'interi').map(M.nomeT).join(' '), '30″ 15″ 8″ 4″ 2″ 1″ 1/2 1/4 1/8 1/15 1/30 1/60 1/125 1/250 1/500 1/1000 1/2000 1/4000 1/8000');
const sec = t => t.includes('/') ? 1 / num(t.split('/')[1]) : num(t);
for (const sc of ['terzi', 'mezzi']) M.griglia(-150, 390, sc).forEach(u => vicino('nominale tempo ' + u, tv(sec(M.nomeT(u))), u / 30, sc === 'mezzi' ? .18 : .13));
uguale('posa lunga', M.nomeT(-240), '4 min 16 s');
/* 5.13 Sincro rapido SB-700 */
for (const [u, x] of [[240, 1.9], [270, 2.9], [300, 3.9], [330, 4.9], [360, 5.9], [390, 6.9]]) vicino('HSS ' + M.nomeT(u), M.hss(u, 1.9), x, 1e-9);
/* 5.14 Durata del lampo */
vicino('durata piena potenza', 1 / M.durata('sb', 0), 1042, 1e-6);
vicino('durata minima', 1 / M.durata('sb', -210), 40000, 1e-6);
vicino('da 1/2 a 1/4 si accorcia di due volte e mezza', M.durata('sb', -30) / M.durata('sb', -60), 2.5, .02);
vicino('congela a piena potenza', 1 / M.durataVera('sb', 0), 1042 / 3, 1e-6);
vicino('congela a 1/16', M.durataVera('sb', -120), M.durata('sb', -120), 1e-12);
vicino('Godox estremi', 1 / M.durata('gx', -210), 20000, 1e-6);

/* 6.8, 6.9 ISO */
M.griglia(0, 240, 'terzi').forEach(u => vicino('ISO ' + u, L(M.nomeI(u) / 100), u / 30, .025));
M.griglia(0, 240, 'mezzi').forEach(u => vicino('ISO mezzi ' + u, L(M.nomeI(u) / 100), u / 30, .05));
for (const [i, x] of [[200, 1.414], [250, 1.581], [320, 1.789], [400, 2], [800, 2.828], [1600, 4], [6400, 8]]) vicino('portata ISO ' + i, 2 ** (M.tacca(L(i / 100), 'terzi') / 60), x, .008);

/* 7.5 Rapporti di illuminazione */
for (const [g, a, b, c] of [[0, 1, 2, 1], [.5, 1.41, 2.41, 1.27], [1, 2, 3, 1.58], [1.5, 2.83, 3.83, 1.94], [2, 4, 5, 2.32], [3, 8, 9, 3.17], [4, 16, 17, 4.09]]) { vicino('sorgenti ' + g, M.rSorgenti(g), a, .005); vicino('soggetto ' + g, M.rSoggetto(g), b, .005); vicino('lato in luce ' + g, M.latoLuce(g), c, .006); vicino('ritorno ' + g, M.daLati(M.latoLuce(g)), g, 1e-9); }
for (const [r, a, b] of [[2, 1, 0], [3, 1.58, 1], [4, 2, 1.58], [5, 2.32, 2], [8, 3, 2.81], [9, 3.17, 3], [16, 4, 3.91]]) { vicino(r + ':1 sorgenti', M.daSorgenti(r), a, .006); vicino(r + ':1 soggetto', M.daSoggetto(r), b, .006); }
/* 7.7 Quota di flash */
for (const [q, d] of [[50, 0], [67, 1], [80, 2], [89, 3], [94, 4], [97, 5]]) vicino('quota ' + d, M.quota(d) * 100, q, .5);
/* 7.9 Scarto di taratura: in Lab lo stesso esempio (39% di sRGB = luce 0,126) */
vicino('scarto', L(.18 / .126), .51, .006);
vicino('scarto in L*', M.stopLab(M.aL(.126), M.aL(.18)), .51, .006);

/* 8.2, A.3 Distanza e stop */
for (const [r, x] of [[1.05, -.14], [1.1, -.28], [1.15, -.4], [1.19, -.5], [1.25, -.64], [1.26, -.67], [1.3, -.76], [1.41, -1], [1.5, -1.17], [1.6, -1.36], [1.68, -1.5], [1.8, -1.7], [2, -2], [2.38, -2.5], [2.83, -3], [3, -3.17], [4, -4], [5.66, -5], [8, -6]]) vicino('distanza x' + r, -M.caduta(1, r), x, .011);
vicino('distanza per 1 stop', M.distanza(1, 1), Math.SQRT2, 1e-9);
/* 8.3 Sfondo 1 metro dietro */
for (const [a, x] of [[.5, 3.17], [1, 2], [1.5, 1.47], [2, 1.17], [3, .83], [4, .64], [6, .44]]) vicino('sfondo ' + a, M.caduta(a, a + 1), x, .006);
/* 8.4 Softbox: raddoppiando la distanza */
for (const [k, x, t] of [[.5, 1.2, .05], [1, 1.7, .05], [1.5, 1.85, .02], [2, 1.9, .03], [3, 1.96, .01], [5, 1.99, .01]]) vicino(`softbox a ${k} lati`, M.caduta(k, 2 * k, { W: 1 }), x, t);
/* 8.4 Terza colonna: luce che manca rispetto a una misura fatta lontano */
for (const [k, x, t] of [[.5, 1.2, .05], [1, .4, .05], [1.5, .2, .03], [2, .1, .03], [3, .05, .01], [5, .02, .01]]) vicino(`softbox a ${k} lati, luce che manca`, M.manca(k * .8, { W: .8 }), x, t);
for (const s of [{ W: .4 }, { W: .8 }, { W: .6, tondo: 1 }, { W: .8, tondo: 1 }]) vicino('lontano non manca niente ' + JSON.stringify(s), M.manca(60 * s.W, s), 0, .001);
/* 8.7 Stessa ombra, caduta diversa */
vicino('40 a 40, 20 cm oltre', M.caduta(.4, .6, { W: .4 }), .96, .02);
vicino('80 a 80, 20 cm oltre', M.caduta(.8, 1, { W: .8 }), .51, .02);
for (const [W, d, u] of [[7, 80, .9], [40, 40, 10], [80, 80, 10], [80, 160, 5]]) vicino(`ombra ${W} a ${d}`, M.sfumatura(W, 10, d), u, .03);
vicino('ombra figura 8.2', M.sfumatura(80, 20, 80), 20, 1e-9);
for (const s of [null, { W: .4 }, { W: .8 }, { W: .8, tondo: 1 }, { W: .6, tondo: 1 }, { ar: .3 }]) for (const x of [-.4, .3, 1, 2.5]) vicino(`distanza e ritorno ${JSON.stringify(s)} ${x}`, M.caduta(1.5, M.distanza(1.5, x, s), s), x, 1e-6);
uguale('softbox: più di così non sale', M.distanza(.8, -3, { W: .8 }), null);
uguale('tondo: più di così non sale', M.distanza(.8, -3, { W: .8, tondo: 1 }), null);
vicino('tondo lontano = regola', M.caduta(4, 8, { W: .6, tondo: 1 }), 2, .01);
/* 8.6 Telo acceso e griglie */
for (const [mm, W, H, d] of [[24, 162, 115, 104], [35, 115, 83, 145], [50, 85, 61, 196], [70, 65, 46, 260], [120, 44, 32, 379]]) { const [a, b] = M.fascio(mm, 1); vicino('telo largo ' + mm, a * 100, W, .6); vicino('telo alto ' + mm, b * 100, H, .6); vicino('riempire 120 cm ' + mm, M.distFascio(mm, 1.2) * 100, d, .6); vicino('zoom e ritorno ' + mm, M.zoomPer(b, 1), mm, 1e-6); }
for (const [g, c] of [[10, 17], [20, 35], [30, 54], [40, 73], [50, 93]]) vicino('griglia ' + g, M.cerchio(g, 1) * 100, c, .6);
vicino('arretramento: f/11 e f/5,6', M.arretra(1, 2, 7, 5), 0, 1e-9);
vicino('arretramento: f/8 e f/5', M.arretra(1, 2, pos(8), pos(5)), .67, .005);
vicino('perdita del telo', M.perditaMod(7, 1, 5, 1.41421356), 1, 1e-6);
/* 8.8 Somme */
for (const [d, x] of [[0, 1], [.5, .77], [1, .58], [1.5, .44], [2, .32], [3, .17], [4, .09]]) vicino('seconda luce ' + d, M.aggiunge(d), x, .006);
for (const [n, x] of [[2, 1], [3, 1.58], [4, 2], [6, 2.58], [8, 3]]) vicino(n + ' luci uguali', M.somma(Array(n).fill(6)) - 6, x, .006);
vicino('f/8 + f/5,6', 2 ** (M.somma([6, 5]) / 2), 9.8, .01);

/* 9 Numero guida */
vicino('GN 28 a 3,5 m', 2 ** (M.flash('N', { g: 2 * L(28), P: 0, I: 0, d: 3.5 }) / 2), 8, 1e-9);
vicino('GN 28, ISO 400, 7 m', 2 ** (M.flash('N', { g: 2 * L(28), P: 0, I: 2, d: 7 }) / 2), 8, 1e-9);
for (const [mm, g] of [[24, 23], [35, 28], [36, 28], [50, 31], [70, 34], [75, 34.5], [120, 38]]) vicino('GN pieno formato ' + mm, M.gnFX(mm), g, 1e-9);
vicino('GN APS-C 24', M.gnSB(24), 28, 1e-9); vicino('GN APS-C 50', M.gnSB(50), 34.5, 1e-9); vicino('GN APS-C 16', M.gnSB(16), 23, 1e-9);
vicino('85 mm, APS-C su pieno formato', 2 * L(M.gnSB(85) / M.gnFX(85)), .2, .02);
vicino('Godox 200', M.gnGX(200), 60, 1e-9);
for (const s of [null, { ar: .3 }, { W: .4 }, { W: .8 }, { W: .6, tondo: 1 }]) for (const N of [5, 6, 8]) {
  const st = { g: 2 * L(31), N, P: -2, I: 1, s }, n = JSON.stringify(s) + ' f' + N; st.d = M.flash('d', st); if (st.d === null) { vicino('non ci arriva solo da attaccato ' + n, N > M.flash('N', { ...st, d: .001 }), true, 0); continue; }
  for (const k of ['N', 'P', 'I']) vicino('giro ' + k + n, M.flash(k, st), st[k], 1e-6); vicino('GN misurato' + n, M.gnMisurato(N, st.d, -2, 1) * 2 ** (M.manca(st.d, s) / 2), 31, 1e-5);
  vicino('perdita misurata' + n, M.perditaMod(9, 2, M.flash('N', { g: 9 + 2 * L(2) - 1.3, P: 0, I: 0, d: st.d, s }), st.d) - M.manca(st.d, s), 1.3, 1e-6);
}
uguale('potenza', M.griglia(-60, 0, 'terzi').map(M.nomeP).join(' | '), '1/4 | 1/4 +0,3 | 1/4 +0,7 | 1/2 | 1/2 +0,3 | 1/2 +0,7 | 1/1');
uguale('potenza minima', M.nomeP(-210), '1/128');

/* 11.4, 11.8 Zone e L* */
for (const [z, y, l] of [[0, .5625, 5.08], [1, 1.125, 9.99], [2, 2.25, 16.75], [3, 4.5, 25.26], [4, 9, 35.98], [5, 18, 49.5], [6, 36, 66.52], [7, 72, 87.97]]) { vicino('luce zona ' + z, M.daZona(z) * 100, y, 1e-9); vicino('L* zona ' + z, M.aL(M.daZona(z)), l, .01); vicino('zona da L* ' + z, M.aZona(M.daL(l)), z, .002); }
vicino('bianco', M.aZona(1), 7.47, .005);
vicino('fermarsi a 49 o a 50', Math.max(Math.abs(M.stopLab(49, 49.5)), Math.abs(M.stopLab(50, 49.5))), .033, .002);
for (const l of [0.5, 5, 8, 8.5, 30, 75, 100]) vicino('andata e ritorno L* ' + l, M.aL(M.daL(l)), l, .01);
/* 11.7 Sette scatti */
{ const xs = [-3, -2, -1, 0, 1, 2, 3], a = M.serie(xs, xs.map(x => .3 + (x % 2 ? .02 : -.02))), b = M.serie(xs, xs.map(x => .3 + .08 * x + (x % 2 ? .02 : -.02))); uguale('serie lineare', a.lineare, true); uguale('serie non lineare', b.lineare, false); vicino('media', a.media, .3, .01); vicino('soglia', a.soglia, 2.57, 1e-9); }

console.log(`motore: ${ok} giuste, ${ko} diverse`);
process.exitCode = ko ? 1 : 0;
