/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Priorización del cribado con aprendizaje activo y regla de parada =====
   Todo se calcula en el navegador. El modelo solo ORDENA los registros pendientes: nunca decide por el revisor.
   - Texto: TF-IDF de palabras y pares de palabras (título, resumen y palabras clave).
   - Clasificador: SVM lineal (pérdida L2), por descenso de coordenadas en el dual (Hsieh et al., 2008).
   - Regla de parada: contraste hipergeométrico de Callaghan y Müller-Hansen (2020), Syst Rev 9:273. */
const PRIO = (() => {
  const STOP = new Set(('the and for with was were are from that this these those which who whom has have had been being but not can may than then there their its our also into onto between among within after before during under over both each other such only more most less least very some any all few using used use based however therefore while when where how what why will would should could did does doing done about against because through out off per via ' +
    'los las del con por para una uno unos unas que como mas pero sus este esta estos estas ese esa esos esas fue fueron ser son era eran han hay sin sobre entre tambien desde hasta cuando donde segun muy todo todos toda todas otro otros otra otras ' +
    'dos das nos nas com uma umas uns mais mas seu sua seus suas foi foram sao tem pelo pela pelos pelas entre tambem quando onde muito ' +
    'abstract background objective objectives methods method results result conclusion conclusions introduction resumen objetivo objetivos metodos resultados conclusiones resumo conclusoes').split(' '));
  function tokens(text) {
    const w = (String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z][a-z0-9]{2,}/g) || []).filter(x => !STOP.has(x));
    const out = w.slice(); for (let i = 1; i < w.length; i++) out.push(w[i - 1] + ' ' + w[i]); return out;
  }
  // Matriz dispersa TF-IDF (filas normalizadas). Se descartan los términos que aparecen en un solo registro.
  function build(texts) {
    const n = texts.length, vocab = new Map(), df = []; const rows = new Array(n);
    for (let i = 0; i < n; i++) {
      const c = new Map(); for (const t of tokens(texts[i])) { let id = vocab.get(t); if (id === undefined) { id = vocab.size; vocab.set(t, id); df.push(0); } c.set(id, (c.get(id) || 0) + 1); }
      for (const id of c.keys()) df[id]++; rows[i] = c;
    }
    const map = new Int32Array(df.length).fill(-1); let d = 0; for (let j = 0; j < df.length; j++) if (df[j] >= 2) map[j] = d++;
    const idf = new Float64Array(d); for (let j = 0; j < df.length; j++) if (map[j] >= 0) idf[map[j]] = Math.log((1 + n) / (1 + df[j])) + 1;
    const ptr = new Int32Array(n + 1); let nnz = 0; for (let i = 0; i < n; i++) { for (const id of rows[i].keys()) if (map[id] >= 0) nnz++; ptr[i + 1] = nnz; }
    const col = new Int32Array(nnz), val = new Float32Array(nnz);
    for (let i = 0; i < n; i++) {
      let k = ptr[i], s = 0; for (const [id, tf] of rows[i]) { const j = map[id]; if (j < 0) continue; const v = (1 + Math.log(tf)) * idf[j]; col[k] = j; val[k++] = v; s += v * v; }
      s = Math.sqrt(s) || 1; for (let q = ptr[i]; q < k; q++) val[q] /= s; rows[i] = null;
    }
    return { n, d, ptr, col, val };
  }
  // idx: filas etiquetadas; y: 1 relevante, 0 no relevante
  function train(M, idx, y, { C = 0.1, ratio = 10, iters = 30 } = {}) {
    const m = idx.length; const np = y.reduce((a, b) => a + b, 0), nn = m - np; const w = new Float64Array(M.d + 1); if (!np || !nn) return w;
    // peso de clase: los relevantes, siempre escasos, suman tanto como «ratio» veces su proporción
    const cp = C * ratio * Math.sqrt(Math.max(1, nn / np) / 10), cn = C; const a = new Float64Array(m), ord = Array.from({ length: m }, (_, i) => i); let seed = 12345;
    for (let it = 0; it < iters; it++) {
      for (let i = m - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const j = seed % (i + 1); const t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
      let mx = 0;
      for (const i of ord) {
        const r = idx[i], yi = y[i] ? 1 : -1, D = 0.5 / (y[i] ? cp : cn); let g = w[M.d];
        for (let q = M.ptr[r]; q < M.ptr[r + 1]; q++) g += w[M.col[q]] * M.val[q];
        g = yi * g - 1 + D * a[i]; const na = Math.max(0, a[i] - g / (2 + D)), dl = na - a[i]; if (Math.abs(dl) < 1e-12) continue;
        a[i] = na; const s = dl * yi; for (let q = M.ptr[r]; q < M.ptr[r + 1]; q++) w[M.col[q]] += s * M.val[q]; w[M.d] += s; if (Math.abs(dl) > mx) mx = Math.abs(dl);
      }
      if (mx < 1e-3) break;
    }
    return w;
  }
  function score(M, w) {
    const out = new Float64Array(M.n);
    for (let i = 0; i < M.n; i++) { let s = w[M.d]; for (let q = M.ptr[i]; q < M.ptr[i + 1]; q++) s += w[M.col[q]] * M.val[q]; out[i] = s; } return out;
  }

  /* Regla de parada. seq: decisiones en orden (1 relevante, 0 no); from: índice desde el que se siguió el orden del modelo;
     N: total de registros. Hipótesis nula: se ha encontrado menos del «target» de los relevantes.
     Devuelve el menor valor p entre las ventanas finales de la secuencia (muestreo cuasialeatorio ordenado). */
  const LF = [0, 0]; const lf = n => { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; };
  const lc = (n, k) => k < 0 || k > n ? -Infinity : lf(n) - lf(k) - lf(n - k);
  function hyperCdf(k, N, K, n) { // P(X ≤ k) con N bolas, K marcadas y n extraídas
    if (K > N) return 0; let s = 0; const den = lc(N, n); for (let x = Math.max(0, n - (N - K)); x <= Math.min(k, n, K); x++) s += Math.exp(lc(K, x) + lc(N - K, n - x) - den); return Math.min(1, s);
  }
  function stopP(seq, N, { target = 0.95, from = 0 } = {}) {
    const n = seq.length; const cum = new Int32Array(n + 1); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + (seq[i] ? 1 : 0);
    const seen = cum[n]; if (!seen) return 1; if (n >= N) return 0; let p = 1; const step = Math.max(1, Math.floor((n - from) / 400));
    for (let i = from; i < n; i += step) { const K = Math.floor(seen / target - cum[i]) + 1; const v = hyperCdf(seen - cum[i], N - i, K, n - i); if (v < p) p = v; }
    return p;
  }
  return { tokens, build, train, score, hyperCdf, stopP };
})();
