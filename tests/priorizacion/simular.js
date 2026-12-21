/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Mide js/priority.js con revisiones reales ya cribadas: SYNERGY v1.0 (CC0, De Bruin et al., 2023, doi:10.34894/HE6NAQ).
   1) Descarga https://github.com/asreview/synergy-dataset/archive/refs/tags/v1.0.zip y descomprímelo.
   2) node tests/priorizacion/simular.js RUTA_A_LA_CARPETA prueba|ajuste [semillas] > resultados.csv
   Cada simulación parte de un registro relevante y uno no relevante elegidos al azar. */
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os'); const ROOT = path.join(__dirname, '../..');
// Revisiones de SYNERGY v1.0 que figuran en la lista oficial de prueba de SYNERGY+. No se usaron para ajustar el modelo.
const PRUEBA = ['Bos_2018', 'Donners_2021', 'Hall_2012', 'Menon_2022', 'Moran_2021', 'Walker_2018', 'van_der_Waal_2022'];

async function leer(dir) {
  const JSZip = require(path.join(ROOT, 'vendor/jszip.min.js')); const out = [];
  const lab = new Map(fs.readFileSync(path.join(dir, 'labels.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => { const c = l.split(','); return [c[0], +c[c.length - 1]]; }));
  for (const f of fs.readdirSync(dir).filter(x => /^works_.*\.zip$/.test(x)).sort()) {
    const z = await JSZip.loadAsync(fs.readFileSync(path.join(dir, f)));
    for (const n of Object.keys(z.files).filter(x => x.endsWith('.json'))) for (const w of [].concat(JSON.parse(await z.files[n].async('string')))) {
      if (!lab.has(w.id)) continue; const t = []; for (const [k, ps] of Object.entries(w.abstract_inverted_index || {})) for (const p of ps) t[p] = k;
      out.push([(w.title || '') + '. ' + t.join(' '), lab.get(w.id) ? 1 : 0]);
    }
  }
  return out;
}
function azar(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function simular(PRIO, M, y, seed) {
  const N = y.length, R = y.reduce((a, b) => a + b, 0), r = azar(seed); const elige = v => { let i; do i = Math.floor(r() * N); while (y[i] !== v); return i; };
  const idx = [elige(1), elige(0)], lab = [1, 0], visto = new Uint8Array(N); idx.forEach(i => visto[i] = 1); let found = 1, n95 = 0, r10 = 0; const stop = {};
  while (idx.length < N && !(n95 && stop[95] && stop[90])) {
    const s = PRIO.score(M, PRIO.train(M, idx, lab)); const c = []; for (let i = 0; i < N; i++) if (!visto[i]) c.push(i); c.sort((a, b) => s[b] - s[a]);
    for (const i of c.slice(0, Math.max(1, Math.floor(idx.length / 25)))) {
      visto[i] = 1; idx.push(i); lab.push(y[i]); found += y[i]; if (idx.length === Math.floor(N / 10)) r10 = found / R; if (!n95 && found >= Math.ceil(.95 * R)) n95 = idx.length;
    }
    for (const t of [95, 90]) if (!stop[t] && PRIO.stopP(lab, N, { target: t / 100, from: 2 }) < .05) stop[t] = [idx.length / N, found / R];
  }
  for (const t of [95, 90]) stop[t] = stop[t] || [1, 1];
  return [N, R, .95 - n95 / N, r10 || found / R, ...stop[95], ...stop[90]];
}
if (isMainThread) {
  const [dir, conjunto = 'prueba', n = '5'] = process.argv.slice(2);
  const ds = fs.readdirSync(dir).filter(d => fs.existsSync(path.join(dir, d, 'labels.csv')) && PRUEBA.includes(d) === (conjunto === 'prueba'));
  const peso = d => fs.statSync(path.join(dir, d, 'works_1.zip')).size; const jobs = ds.sort((a, b) => peso(b) - peso(a)).flatMap(d => Array.from({ length: +n }, (_, s) => [d, 100 + s])); const res = [];
  console.log('revision,semilla,registros,relevantes,WSS95,recall_al_10,parada95_cribado,parada95_recall,parada90_cribado,parada90_recall');
  let vivos = Math.max(1, Math.min(6, os.cpus().length - 2));
  for (let i = vivos; i > 0; i--) {
    const w = new Worker(__filename, { workerData: dir }); const sig = () => w.postMessage(jobs.shift() || null);
    w.on('message', m => { res.push(m); sig(); }); w.on('error', e => { throw e; });
    w.on('exit', () => { if (!--vivos) res.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).forEach(r => console.log(r.map(x => typeof x === 'number' && !Number.isInteger(x) ? x.toFixed(4) : x).join())); }); sig();
  }
} else {
  const PRIO = new Function(fs.readFileSync(path.join(ROOT, 'js/priority.js'), 'utf8') + ';return PRIO')(); const cache = {};
  parentPort.on('message', async j => {
    if (!j) return process.exit(0); const [d, s] = j;
    if (!cache[d]) { Object.keys(cache).forEach(k => delete cache[k]); const D = await leer(path.join(workerData, d)); cache[d] = [PRIO.build(D.map(x => x[0])), D.map(x => x[1])]; }
    parentPort.postMessage([d, s, ...simular(PRIO, ...cache[d], s)]);
  });
}
