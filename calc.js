/* Motore di calcolo dei preventivi. Puro: nessuna dipendenza dal DOM. */
(function (root) {
  'use strict';

  // Arrotondamento al centesimo robusto contro gli errori di virgola mobile.
  function r2(x) {
    if (!isFinite(x)) return 0;
    return Math.round((x + Math.sign(x) * 1e-9) * 100) / 100;
  }

  // Moltiplicatore netto del regime forfettario.
  function moltiplicatoreNetto(f) {
    return 1 - f.coeff * f.inps - f.coeff * (1 - f.inps) * f.tasse;
  }

  // Tariffa finale di una voce di listino. Le voci con baseDa ereditano la tariffa base da un'altra voce.
  function tariffaFinale(voce, listino) {
    let base = voce.base;
    if (voce.baseDa) {
      const src = listino.find(v => v.id === voce.baseDa);
      if (src) base = src.base;
    }
    return base * (1 + (voce.magg || 0));
  }

  function num(x) {
    const n = typeof x === 'number' ? x : parseFloat(x);
    return isFinite(n) ? n : 0;
  }

  function tariffaApplicata(riga) {
    const m = riga.manuale;
    if (m !== null && m !== undefined && m !== '' && isFinite(m)) return num(m);
    return num(riga.tariffa);
  }

  function calcola(q) {
    const p = q.params;
    const f = p.fisc;
    const molt = moltiplicatoreNetto(f);
    const perTipo = { Servizi: 0, Shooting: 0, Post: 0, Extra: 0 };
    let compensoCreativo = 0, ore = 0, immagini = 0;

    const giornate = q.giornate.map(g => {
      let sub = 0, gOre = 0, gImg = 0;
      const righe = g.righe.map(r => {
        const t = tariffaApplicata(r);
        const qta = num(r.qta);
        const s = r.includi ? qta * t : 0;
        if (r.includi) {
          sub += s;
          perTipo[r.tipo] = (perTipo[r.tipo] || 0) + s;
          if (r.inLicenza) compensoCreativo += s;
          if (r.tipo === 'Shooting') gOre += qta;
          if (r.tipo === 'Post') gImg += qta;
        }
        return { id: r.id, tariffa: t, subtotale: s };
      });
      ore += gOre; immagini += gImg;
      return { id: g.id, subtotale: sub, ore: gOre, immagini: gImg, righe };
    });

    const subtotaleLavoro = perTipo.Servizi + perTipo.Shooting + perTipo.Post + perTipo.Extra;

    const L = q.licenza;
    const sommaCanali = p.canali.filter(c => L.canali.includes(c.id)).reduce((a, c) => a + c.perc, 0);
    const durata = p.durate.find(d => d.id === L.durata) || { mult: 1 };
    const territorio = p.territori.find(t => t.id === L.territorio) || { mult: 1 };
    const licenza = compensoCreativo * sommaCanali * durata.mult * territorio.mult * (1 + (L.esclusiva ? p.esclusiva : 0));

    const sconto = -subtotaleLavoro * num(q.sconto);
    const totaleNetto = subtotaleLavoro + sconto + licenza;
    const lordo = totaleNetto > 0 ? totaleNetto / molt : 0;
    const totaleFattura = Math.floor(lordo / 10 + 1e-9) * 10;   // ARROTONDA.PER.DIF(...; -1)
    const compenso = r2(totaleFattura / (1 + f.rivalsa));
    const rivalsa = r2(totaleFattura - compenso);
    const bollo = totaleFattura > f.sogliaBollo ? f.bollo : 0;

    return {
      moltiplicatore: molt,
      servizi: perTipo.Servizi, shooting: perTipo.Shooting, post: perTipo.Post, extra: perTipo.Extra,
      subtotaleLavoro, sconto, compensoCreativo, sommaCanali, licenza, totaleNetto,
      lordo, totaleFattura, compenso, rivalsa, bollo,
      totaleCliente: totaleFattura + bollo,
      nettoEffettivo: totaleFattura * molt,
      ore, immagini,
      mediaNettoImg: immagini ? totaleNetto / immagini : 0,
      mediaFatturaImg: immagini ? totaleFattura / immagini : 0,
      giornate
    };
  }

  // Ripartisce un totale su una lista di valori proporzionali, con somma esatta al centesimo.
  function ripartisci(valori, totale) {
    const somma = valori.reduce((a, b) => a + b, 0);
    if (!somma) return valori.map(() => 0);
    const out = valori.map(v => r2(v * totale / somma));
    const diff = r2(totale - out.reduce((a, b) => a + b, 0));
    if (diff) {
      let iMax = 0;
      valori.forEach((v, i) => { if (Math.abs(v) > Math.abs(valori[iMax])) iMax = i; });
      out[iMax] = r2(out[iMax] + diff);
    }
    return out;
  }

  /* Importi per il cliente: il netto viene riportato al Compenso fatturato, in proporzione,
     così le righe del PDF sommano esattamente al Compenso e nessun dato fiscale è ricavabile. */
  function importiCliente(q, R) {
    const voci = R.giornate.map(g => g.subtotale).concat([R.sconto, R.licenza]);
    const rip = ripartisci(voci, R.compenso);
    const n = R.giornate.length;
    const giornate = R.giornate.map((g, i) => {
      const inc = g.righe.filter(r => r.subtotale);
      const righe = ripartisci(inc.map(r => r.subtotale), rip[i]);
      const map = {};
      inc.forEach((r, j) => { map[r.id] = righe[j]; });
      return { id: g.id, importo: rip[i], righe: map };
    });
    return { giornate, sconto: rip[n], licenza: rip[n + 1], lavoro: r2(rip.slice(0, n).reduce((a, b) => a + b, 0)) };
  }

  const Calc = { r2, moltiplicatoreNetto, tariffaFinale, tariffaApplicata, calcola, importiCliente, ripartisci };
  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(typeof self !== 'undefined' ? self : this);
