/* Valori iniziali: listino, licenze, fisco, preventivo di esempio. */
(function (root) {
  'use strict';

  const LISTINO = [
    ['gestione', 'Gestione progetto', 'Servizi', 'h', 15, 0, false],
    ['logistica', 'Logistica', 'Servizi', 'gg', 5, 0, false],
    ['montaggio', 'Montaggio set', 'Servizi', 'h', 10, 0, false],
    ['ore', 'Ore di shooting', 'Shooting', 'h', 12, 0, true],
    ['still-fb', 'Still fondo bianco', 'Shooting', 'h', null, 0.30, true],
    ['still-cr', 'Still creativo', 'Shooting', 'h', null, 0.50, true],
    ['ind-fb', 'On-model F.Bianco', 'Shooting', 'h', null, 0.40, true],
    ['ind-cr', 'On-model Creativo', 'Shooting', 'h', null, 0.45, true],
    ['post-base', 'Post base', 'Post', 'img', 12, 0, true],
    ['post-media', 'Post media', 'Post', 'img', 18, 0, true],
    ['post-avz', 'Post avanzata', 'Post', 'img', 25, 0, true],
    ['modella', 'Modella/o', 'Extra', 'forfait', 0, 0, false],
    ['mua', 'Make-up / Hair', 'Extra', 'forfait', 0, 0, false],
    ['stylist', 'Stylist', 'Extra', 'forfait', 0, 0, false],
    ['props', 'Props / fondali', 'Extra', 'forfait', 0, 0, false],
    ['location', 'Location / sala posa', 'Extra', 'forfait', 0, 0, false],
    ['noleggio', 'Noleggio attrezzatura', 'Extra', 'forfait', 0, 0, false],
    ['trasferta', 'Trasferta', 'Extra', 'forfait', 0, 0, false],
    ['altro', 'Altro', 'Extra', 'forfait', 0, 0, false]
  ].map(([id, nome, tipo, unita, base, magg, inLicenza]) => ({
    id, nome, tipo, unita, base: base === null ? 0 : base, baseDa: base === null ? 'ore' : null, magg, inLicenza, attiva: true
  }));

  const CANALI = [
    ['ecom', 'E-commerce (sito cliente / marketplace)', 0, true],
    ['web', 'Web istituzionale / newsletter / PR', 0.10, false],
    ['social', 'Social organico', 0.15, true],
    ['catalogo', 'Catalogo / lookbook / brochure stampa', 0.35, false],
    ['adv-dig', 'ADV digitale (Meta, Google, Amazon ads)', 0.75, false],
    ['adv-stampa', 'ADV stampa (riviste, quotidiani)', 0.75, false],
    ['ooh', 'OOH / affissioni / punto vendita', 1, false],
    ['packaging', 'Packaging', 1, false]
  ].map(([id, nome, perc, def]) => ({ id, nome, perc, def }));

  const DURATE = [['1a', '1 anno', 1], ['2a', '2 anni', 1.5], ['3a', '3 anni', 2], ['5a', '5 anni', 2.75], ['ill', 'Illimitata', 3.5]]
    .map(([id, nome, mult]) => ({ id, nome, mult }));
  const TERRITORI = [['it', 'Italia', 1], ['ue', 'Europa (UE)', 1.5], ['mondo', 'Mondo', 2]]
    .map(([id, nome, mult]) => ({ id, nome, mult }));

  function settingsIniziali() {
    return {
      listino: JSON.parse(JSON.stringify(LISTINO)),
      canali: JSON.parse(JSON.stringify(CANALI)),
      durate: JSON.parse(JSON.stringify(DURATE)),
      territori: JSON.parse(JSON.stringify(TERRITORI)),
      esclusiva: 0.5,
      fisc: { rivalsa: 0.04, coeff: 0.78, inps: 0.2607, tasse: 0.15, bollo: 2, sogliaBollo: 77.47 },
      studio: { nome: '', piva: '', cf: '', indirizzo: '', email: '', tel: '', iban: '', logo: null },
      note: 'Il preventivo comprende le giornate, le immagini post-prodotte e i diritti d\'uso indicati. Consegna dei file in alta risoluzione tramite link di download. Pagamento: 50% all\'accettazione, saldo a 30 giorni dalla consegna.',
      validita: 30,
      accento: '#000000',
      contatori: {}
    };
  }

  // Copia dei parametri dentro il preventivo: i preventivi salvati non cambiano se cambia il listino.
  function snapshotParams(s) {
    return JSON.parse(JSON.stringify({ canali: s.canali, durate: s.durate, territori: s.territori, esclusiva: s.esclusiva, fisc: s.fisc }));
  }

  let seq = 0;
  function uid() { return Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6); }

  function nuovaRiga(voce, listino, qta) {
    return {
      id: uid(), voceId: voce.id, nome: voce.nome, tipo: voce.tipo, unita: voce.unita,
      tariffa: root.Calc.tariffaFinale(voce, listino), inLicenza: voce.inLicenza,
      qta: qta === undefined ? (voce.tipo === 'Extra' ? 1 : 0) : qta, manuale: null, includi: true
    };
  }

  function nuovoPreventivo(s, numero) {
    return {
      id: uid(), numero, cliente: '', data: new Date().toISOString().slice(0, 10), titolo: '',
      validita: s.validita, note: s.note,
      giornate: [{ id: uid(), nome: 'Giornata 1', data: '', aperta: true, righe: [] }],
      licenza: { canali: s.canali.filter(c => c.def).map(c => c.id), durata: s.durate[0].id, territorio: s.territori[0].id, esclusiva: false },
      sconto: 0, params: snapshotParams(s), creato: Date.now(), modificato: Date.now()
    };
  }

  function preventivoEsempio(s) {
    const L = s.listino;
    const v = id => L.find(x => x.id === id);
    const g = (nome, data, righe) => ({ id: uid(), nome, data, aperta: true, righe: righe.map(([id, q]) => nuovaRiga(v(id), L, q)) });
    const q = nuovoPreventivo(s, 'ESEMPIO');
    Object.assign(q, {
      cliente: 'Elitter', data: '2026-11-01', titolo: 'Still e on-model scarpe-pochette-giacche',
      giornate: [
        g('Still scarpe-pochette', '', [['gestione', 4], ['logistica', 3], ['montaggio', 3], ['still-fb', 20], ['post-base', 37]]),
        g('Still giacche', '2026-12-11', [['logistica', 1], ['montaggio', 1], ['still-fb', 4], ['post-base', 14], ['post-media', 6]]),
        g('On-model scarpe-pochette', '2026-12-16', [['gestione', 2], ['logistica', 1], ['montaggio', 2], ['ind-fb', 4], ['post-base', 23]])
      ]
    });
    q.licenza = { canali: ['ecom', 'social'], durata: '1a', territorio: 'it', esclusiva: false };
    return q;
  }

  root.Defaults = { settingsIniziali, snapshotParams, nuovaRiga, nuovoPreventivo, preventivoEsempio, uid };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Defaults;
})(typeof self !== 'undefined' ? self : globalThis);
