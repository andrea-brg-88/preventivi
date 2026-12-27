const path = require('path');
const app = process.argv[2];
globalThis.Calc = require(path.resolve(app, 'calc.js'));
const D = require(path.resolve(app, 'defaults.js'));
const assert = require('assert');
const C = Calc;
const s = D.settingsIniziali();
const q = D.preventivoEsempio(s);
let R = C.calcola(q);
const eur = x => C.r2(x);
const atteso = {
  servizi: 175, shooting: 441.6, post: 996, subtotaleLavoro: 1612.6, compensoCreativo: 1437.6, licenza: 215.64,
  totaleNetto: 1828.24, lordo: 2574.42, totaleFattura: 2570, compenso: 2471.15, rivalsa: 98.85, bollo: 2,
  totaleCliente: 2572, ore: 28, immagini: 80
};
let ok = 0;
for (const [k, v] of Object.entries(atteso)) { assert.strictEqual(eur(R[k]), v, k + ': ' + R[k]); ok++; }
assert.deepStrictEqual(R.giornate.map(g => eur(g.subtotale)), [861, 353.4, 398.2]); ok++;
assert.strictEqual(R.moltiplicatore.toFixed(6), '0.710156'); ok++;
// Cliente: le righe sommano al compenso
const K = C.importiCliente(q, R);
const somma = C.r2(K.giornate.reduce((a, g) => a + g.importo, 0) + K.sconto + K.licenza);
assert.strictEqual(somma, 2471.15); ok++;
K.giornate.forEach(g => assert.strictEqual(C.r2(Object.values(g.righe).reduce((a, b) => a + b, 0)), g.importo)); ok++;
// Secondo test: + ADV stampa
q.licenza.canali.push('adv-stampa');
R = C.calcola(q);
assert.strictEqual(eur(R.licenza), 1293.84); ok++;
// Esclusione di una riga
q.licenza.canali = ['ecom', 'social'];
q.giornate[0].righe[0].includi = false;
assert.strictEqual(eur(C.calcola(q).servizi), 115); ok++;
// Tariffa manuale
q.giornate[0].righe[0].includi = true;
q.giornate[0].righe[4].manuale = 10;
assert.strictEqual(eur(C.calcola(q).post), 922); ok++;
console.log('OK: ' + ok + ' verifiche superate');
console.log('Cliente:', K);
