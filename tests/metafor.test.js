/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Comparación con resultados calculados por metafor (R) a precisión completa: ver tests/metafor/generar.R.
   Tolerancia 1e-6 (absoluta, o relativa en valores mayores que 1). */
const MREF = JSON.parse(__metaforRef);
const cerca = (a, b, msg) => near(a, b, 1e-6 * Math.max(1, Math.abs(b)), msg);

test(`Referencia de metafor ${MREF.metafor} con todos los casos`, () => eq(MREF.casos.length, 10));

MREF.casos.forEach(c => {
  const an = extra => Object.assign({ type: c.type, measure: c.measure, model: 'random', method: 'REML',
    rows: c.rows.map((r, i) => Object.assign({ id: 'r' + i, study: 'E' + i }, r)) }, extra);

  test(c.nombre + ': efecto y varianza de cada estudio', () => effectSizes(an()).forEach((e, i) => {
    if (c.yi[i] == null) { ok(!e.ok, `estudio ${i + 1}: metafor lo excluye`); return; }
    ok(e.ok, `estudio ${i + 1}: excluido`); cerca(e.yi, c.yi[i], `yi ${i + 1}`); cerca(e.vi, c.vi[i], `vi ${i + 1}`);
  }));

  [['REML', {}], ['DL', { method: 'DL' }], ['HK', { hk: true }], ['FE', { model: 'fixed' }]].forEach(([m, extra]) =>
    test(`${c.nombre}: ${m}`, () => {
      const P = analyze(an(extra)).P, R = c.modelos[m]; eq(P.k, R.k, 'k');
      ['mu', 'se', 'z', 'p', 'lo', 'hi', 'Q', 'pQ'].concat(m === 'FE' ? [] : ['tau2'], R.pil == null ? [] : ['pil', 'pih']).forEach(x => cerca(P[x], R[x], x));
    }));

  if (c.egger) test(c.nombre + ': Egger y dejar uno fuera', () => {
    const A = analyze(an()); eq(A.eg.df, c.egger.df, 'gl'); cerca(A.eg.t, c.egger.t, 't'); cerca(A.eg.p, c.egger.p, 'p');
    eq(A.loo.length, c.loo.length, 'número de análisis');
    A.loo.forEach((l, i) => ['mu', 'se', 'tau2'].forEach(x => cerca(l.r[x], c.loo[i][x], `sin el estudio ${i + 1}: ${x}`)));
  });

  if (c.sub) test(c.nombre + ': subgrupos', () => {
    const s = analyze(an()).sub; eq(s.groups.map(g => g.g).join(), c.sub.grupos.join(), 'grupos');
    s.groups.forEach((g, i) => { cerca(g.r.mu, c.sub.mu[i], g.g + ' mu'); cerca(g.r.se, c.sub.se[i], g.g + ' EE'); });
    cerca(s.Qb, c.sub.Qb, 'Q entre'); cerca(s.p, c.sub.p, 'p');
  });
});
