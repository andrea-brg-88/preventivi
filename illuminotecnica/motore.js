/* Motore di calcolo di Illuminotecnica. Puro: nessuna dipendenza dalla pagina.
   Diaframma, tempo, ISO e potenza sono posizioni su una scala, in trentesimi di stop:
   uno stop vale 30, un mezzo 15, un terzo 10, un decimo 3.
   I calcoli usano sempre i valori esatti; i nomi (f/11, 1/125) sono solo etichette. */
(function (root) {
  'use strict';
  const L = Math.log2;

  /* ---------- Scale ---------- */
  const PASSO = { interi: 30, mezzi: 15, terzi: 10, decimi: 3 };
  const p = t => t.split(' ');
  const N1 = p('1 1,4 2 2,8 4 5,6 8 11 16 22 32 45 64 90');
  const N2 = p('1 1,2 1,4 1,7 2 2,4 2,8 3,3 4 4,8 5,6 6,7 8 9,5 11 13 16 19 22 27 32 38 45 54 64 76 90');
  const N3 = p('1 1,1 1,2 1,4 1,6 1,8 2 2,2 2,5 2,8 3,2 3,5 4 4,5 5 5,6 6,3 7,1 8 9 10 11 13 14 16 18 20 22 25 29 32 36 40 45 51 57 64 72 80 90');
  // Tempi: il primo valore è 30 secondi, cinque stop più lungo di 1 secondo.
  const T2 = p('30″ 20″ 15″ 10″ 8″ 6″ 4″ 3″ 2″ 1,5″ 1″ 1/1,5 1/2 1/3 1/4 1/6 1/8 1/10 1/15 1/20 1/30 1/45 1/60 1/90 1/125 1/180 1/250 1/350 1/500 1/750 1/1000 1/1500 1/2000 1/3000 1/4000 1/6000 1/8000');
  const T3 = p('30″ 25″ 20″ 15″ 13″ 10″ 8″ 6″ 5″ 4″ 3″ 2,5″ 2″ 1,6″ 1,3″ 1″ 1/1,3 1/1,6 1/2 1/2,5 1/3 1/4 1/5 1/6 1/8 1/10 1/13 1/15 1/20 1/25 1/30 1/40 1/50 1/60 1/80 1/100 1/125 1/160 1/200 1/250 1/320 1/400 1/500 1/640 1/800 1/1000 1/1250 1/1600 1/2000 1/2500 1/3200 1/4000 1/5000 1/6400 1/8000');
  const I2 = p('100 140 200 280 400 560 800 1100 1600 2200 3200 4500 6400 9000 12800 18000 25600');
  const I3 = p('100 125 160 200 250 320 400 500 640 800 1000 1250 1600 2000 2500 3200 4000 5000 6400 8000 10000 12800 16000 20000 25600');
  const FRAZ = { 10: '⅓', 15: '½', 20: '⅔' };

  const nf = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
  // Parte intera e resto, sempre positivo: −10 diventa −1 stop più 20 trentesimi.
  const parti = u => { const k = Math.floor(u / 30); return [k, u - k * 30]; };

  function nomeN(u) {
    const [k, r] = parti(u);
    if (!r) return N1[k] || nf(2 ** (u / 60), 1);
    if (r === 15) return N2[2 * k + 1] || nf(2 ** (u / 60), 1);
    if (r % 10 === 0) return N3[3 * k + r / 10] || nf(2 ** (u / 60), 1);
    if (r % 3 === 0) return `${N1[k] || nf(2 ** (k / 2), 1)} e ${r / 3}/10`;
    return nomeN(Math.round(u / 10) * 10);
  }
  // Oltre i 30 secondi non ci sono etichette: si lavora in posa B, con i secondi veri.
  function lunga(s) {
    const t = Math.round(s);
    if (t < 60) return t + '″';
    if (t < 600) return Math.floor(t / 60) + ' min' + (t % 60 ? ' ' + t % 60 + ' s' : '');
    const m = Math.round(s / 60);
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
  }
  function nomeT(u) {
    if (u < -150) return lunga(2 ** (-u / 30));
    if (u % 15 === 0 && u % 30) return T2[(u + 150) / 15] || '1/' + Math.round(2 ** (u / 30));
    return T3[Math.round((u + 150) / 10)] || '1/' + Math.round(2 ** (u / 30));
  }
  const nomeI = u => (u % 15 === 0 && u % 30 ? I2[u / 15] : I3[Math.round(u / 10)]) || String(Math.round(100 * 2 ** (u / 30)));
  function nomeP(u) {
    const [k, r] = parti(u);
    return `1/${2 ** -k}` + (r ? ` +0,${{ 10: 3, 15: 5, 20: 7 }[r] || Math.round(r / 3)}` : '');
  }
  // Numero di stop scritto sulla scala: 40 diventa 1⅓, 12 diventa 0,4.
  function frazione(u) {
    const [k, r] = parti(Math.abs(u));
    if (!r) return String(k);
    return FRAZ[r] ? (k || '') + FRAZ[r] : nf(Math.abs(u) / 30, 1);
  }
  const nomeS = u => u ? (u > 0 ? '+' : '−') + frazione(u) : '0';
  const nomeE = u => (u < 0 ? '−' : '') + (Math.abs(u) % 30 && Math.abs(u) > 30 && FRAZ[Math.abs(u) % 30] ? Math.floor(Math.abs(u) / 30) + ' ' + FRAZ[Math.abs(u) % 30] : frazione(u));

  const griglia = (a, b, sc) => { const q = PASSO[sc], o = []; for (let u = Math.ceil(a / q) * q; u <= b; u += q) o.push(u); return o; };
  // Dalla posizione esatta in stop alla tacca più vicina, in trentesimi.
  const tacca = (stop, sc) => { const q = PASSO[sc], x = stop * 30 / q; return Math.sign(x) * Math.round(Math.abs(x) - 1e-9) * q || 0; };

  /* ---------- Stop ---------- */
  const volte = x => 2 ** x;

  /* ---------- Angolo e riflesso ---------- */
  // Quanto cambia la luce perché arriva di lato: davanti e lato sono le due misure sul piano.
  const taglio = (davanti, lato) => L(davanti / Math.hypot(davanti, lato));
  const latoPer = (davanti, persi) => davanti * Math.sqrt(4 ** persi - 1);
  const pannello = (w, s, d) => w * (s + d) / s;
  const distPannello = (w, s, W) => s * (W / w - 1);

  /* ---------- Come cala la luce ----------
     Sorgente: {W, tondo} per un telo largo W, {ar} per una luce che nasce ar metri più indietro. */
  const quadro = (W, d) => { const x = W / 2 / d, q = x / Math.hypot(1, x); return q * Math.atan(q); };
  const luce = (d, s) => {
    if (s && s.ar) return -2 * L(d + s.ar);
    if (!s || !s.W) return -2 * L(d);
    return s.tondo ? -L(1 + (2 * d / s.W) ** 2) : L(quadro(s.W, d));
  };
  // La stessa luce sulla scala della regola: da lontano vale −2·log2(d). Da vicino una luce grande, o arretrata, rende meno: «manca» dice quanto.
  const livello = (d, s) => s && s.W && !s.ar ? luce(d, s) - 2 * L(s.W / 2) : luce(d, s);
  const manca = (d, s) => -2 * L(d) - livello(d, s);
  // Stop persi passando dalla distanza a alla distanza b (positivo = meno luce).
  const caduta = (a, b, s) => luce(a, s) - luce(b, s);
  // Distanza a cui si perdono tot stop. Nulla se la luce non può salire così tanto.
  function distanza(a, persi, s) {
    if (!s || (!s.W && !s.ar)) return a * 2 ** (persi / 2);
    if (s.ar) { const d = (a + s.ar) * 2 ** (persi / 2) - s.ar; return d > 0 ? d : null; }
    const massimo = s.tondo ? 0 : L(Math.PI / 4);
    if (luce(a, s) - persi >= massimo - 1e-9) return null;
    let lo = a / 4096, hi = a * 4096;
    for (let i = 0; i < 90; i++) { const m = Math.sqrt(lo * hi); if (caduta(a, m, s) < persi) lo = m; else hi = m; }
    return lo;
  }
  // Di quanto la sorgente è arretrata, da due letture alle distanze d1 < d2 (posizioni in stop).
  const arretra = (d1, d2, n1, n2) => { const k = 2 ** ((n1 - n2) / 2); return (d2 - k * d1) / (k - 1); };
  const sfumatura = (W, b, d) => W * b / d;

  /* ---------- Flash ---------- */
  const PSB = [[24, 23], [35, 28], [36, 28], [50, 31], [70, 34], [75, 34.5], [120, 38]];
  function gnFX(mm) {
    if (mm <= 24) return 23;
    if (mm >= 120) return 38;
    for (let i = 1; i < PSB.length; i++) {
      const [a, x] = PSB[i - 1], [b, y] = PSB[i];
      if (mm <= b) return x * (mm / a) ** (Math.log(y / x) / Math.log(b / a));
    }
  }
  // Sulla D7000 il display dell'SB-700 segna la focale APS-C.
  const gnSB = mm => gnFX(mm * 1.5);
  const gnGX = mm => 60 * (mm / 200) ** 0.3;
  // g = 2·log2(numero guida), già al netto del modificatore; N, P, I in stop; d in metri; s = luce grande o arretrata, se c'è.
  // Cercando la distanza può non esserci risposta (null): da vicino una luce grande smette di salire.
  function flash(cerco, { g, N, P, I, d, s }) {
    if (cerco === 'N') return g + P + I + livello(d, s);
    if (cerco === 'P') return N - livello(d, s) - g - I;
    if (cerco === 'I') return N - livello(d, s) - g - P;
    const serve = N - g - P - I, lontano = s && s.W && !s.ar ? 60 * s.W : 60;
    return distanza(lontano, livello(lontano, s) - serve, s);
  }
  const gnMisurato = (N, d, P, I) => 2 ** ((N + 2 * L(d) - P - I) / 2);
  const perditaMod = (nNuda, dNuda, nMod, dMod) => nNuda - nMod - 2 * L(dMod / dNuda);

  // Fascio: angoli Nikon in formato pieno, orizzontale e verticale, come mezza apertura a 1 metro.
  const ANG = [[24, 78, 60], [35, 60, 45], [50, 46, 34], [70, 36, 26], [120, 25, 18]].map(([m, h, v]) => [m, Math.tan(h * Math.PI / 360), Math.tan(v * Math.PI / 360)]);
  function apertura(mm, i) {
    let k = 1;
    while (k < ANG.length - 1 && mm > ANG[k][0]) k++;
    const a = ANG[k - 1], b = ANG[k];
    return a[i] * (mm / a[0]) ** (Math.log(b[i] / a[i]) / Math.log(b[0] / a[0]));
  }
  const fascio = (mm, d) => [2 * d * apertura(mm, 1), 2 * d * apertura(mm, 2)];
  const distFascio = (mm, lato) => lato / (2 * apertura(mm, 2));
  function zoomPer(lato, d) {
    let lo = 1, hi = 2000;
    for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (fascio(m, d)[1] >= lato) lo = m; else hi = m; }
    return lo;
  }
  const cerchio = (gradi, d) => 2 * d * Math.tan(gradi * Math.PI / 360);

  // Durata del lampo in secondi, dai valori dichiarati. Fra uno e l'altro si interpola.
  const DUR = { sb: [1042, 1136, 2857, 5714, 10000, 18182, 25000, 40000], gx: [300, 20000] };
  function durata(f, u) {
    const t = DUR[f], x = -u / 30 / 7 * (t.length - 1), i = Math.min(Math.floor(x), t.length - 2);
    return 1 / (t[i] * (t[i + 1] / t[i]) ** (x - i));
  }
  // Durata che conta per congelare: a piena potenza la coda triplica il tempo, a potenza ridotta sparisce.
  const durataVera = (f, u) => durata(f, u) * 3 ** Math.max(0, 1 + u / 30);
  // Sincro rapido: quanto perde il flash a un tempo oltre 1/250, data la perdita a 1/250.
  const hss = (t, base) => base + (t - 240) / 30;

  /* ---------- Somme e rapporti ---------- */
  const somma = pos => L(pos.reduce((a, n) => a + 2 ** n, 0));
  const aggiunge = d => L(1 + 2 ** -d);
  const rSorgenti = g => 2 ** g;
  const rSoggetto = g => 1 + 2 ** g;
  const daSorgenti = r => L(r);
  const daSoggetto = r => r > 1 ? L(r - 1) : -Infinity;
  const latoLuce = g => L(1 + 2 ** g);
  const daLati = x => x > 0 ? L(2 ** x - 1) : -Infinity;
  const quota = d => 1 / (1 + 2 ** -d);

  /* ---------- Obiettivo: lunghezze in mm ---------- */
  const LATO = 23.6;
  const vicino = m => 2 * L(1 + m);
  const fascia = (f, N, s, c) => { const h = f * f / (N * c), a = s - f; return { h, da: h * s / (h + a), a: a < h ? h * s / (h - a) : Infinity }; };
  const daEstremi = (f, p, q, c) => { const s = 2 / (1 / p + 1 / q); return { s, N: f * f * s * (1 / p - 1 / q) / (2 * c * (s - f)) }; };
  const profVicino = (N, m, c) => 2 * N * c * (1 + m) / (m * m);
  const nVicino = (p, m, c) => p * m * m / (2 * c * (1 + m));
  const mVicino = (p, N, c) => { const A = 2 * N * c; return (A + Math.sqrt(A * A + 4 * p * A)) / (2 * p); };
  const scatti = (prof, fetta, sovr) => prof <= fetta ? 1 : 1 + Math.ceil((prof - fetta) / (fetta * (1 - sovr)) - 1e-9);
  const stessaInquadratura = (f1, s1, f2) => s1 * f2 / f1;
  const focaleReale = (D, m) => D * m / (1 + m) ** 2;

  /* ---------- Toni: L* di Lab, luce riflessa da 0 a 1 ---------- */
  const daL = l => l > 8 ? ((l + 16) / 116) ** 3 : l / 903.3;
  const aL = y => y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
  const daZona = z => 0.18 * 2 ** (z - 5);
  const aZona = y => 5 + L(y / 0.18);
  const stopLab = (l1, l2) => L(daL(l2) / daL(l1));

  // Media, pendenza e controllo di linearità di una serie di scarti.
  const T95 = { 1: 12.71, 2: 4.3, 3: 3.18, 4: 2.78, 5: 2.57 };
  function serie(xs, ys) {
    const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0), sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
    const b = sxx ? sxy / sxx : 0, scarti = ys.map((y, i) => y - my - b * (xs[i] - mx));
    const es = n > 2 ? Math.sqrt(scarti.reduce((a, r) => a + r * r, 0) / (n - 2) / sxx) : 0;
    const soglia = T95[Math.min(n - 2, 5)] || Infinity, t = es ? Math.abs(b) / es : Math.abs(b) < 1e-9 ? 0 : Infinity;
    return { n, media: my, pendenza: b, t, soglia, ampiezza: Math.max(...ys) - Math.min(...ys), lineare: t <= soglia };
  }

  const M = {
    L, PASSO, N1, nf, parti, nomeN, nomeT, nomeI, nomeP, nomeS, nomeE, frazione, lunga, griglia, tacca, volte,
    taglio, latoPer, pannello, distPannello, livello, manca, caduta, distanza, arretra, sfumatura,
    gnFX, gnSB, gnGX, flash, gnMisurato, perditaMod, fascio, distFascio, zoomPer, cerchio, durata, durataVera, hss,
    somma, aggiunge, rSorgenti, rSoggetto, daSorgenti, daSoggetto, latoLuce, daLati, quota,
    LATO, vicino, fascia, daEstremi, profVicino, nVicino, mVicino, scatti, stessaInquadratura, focaleReale,
    daL, aL, daZona, aZona, stopLab, serie
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.Motore = M;
})(typeof self !== 'undefined' ? self : this);
