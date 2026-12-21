/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Entrena y puntúa en segundo plano para que la pantalla no se congele con proyectos grandes */
importScripts('priority.js');
let M = null, key = null;
onmessage = e => {
  const { id, type, k, texts, idx, y } = e.data;
  try {
    if (type === 'build') { M = PRIO.build(texts); key = k; postMessage({ id, ok: true }); return; }
    if (k !== key) throw new Error('Los registros han cambiado');
    postMessage({ id, scores: PRIO.score(M, PRIO.train(M, idx, y)) });
  } catch (err) { postMessage({ id, err: err.message }); }
};
