/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Validación del motor de metaanálisis frente a metafor (R).
   Datos: dat.bcg (13 ensayos de la vacuna BCG; Colditz et al., 1994), incluidos en metafor/metadat.
   Valores de referencia publicados en la documentación de metafor y en Viechtbauer (2010), J Stat Softw 36(3),
   redondeados a 4 decimales; por eso la tolerancia es 5e-5. */
const BCG = [[4, 119, 11, 128], [6, 300, 29, 274], [3, 228, 11, 209], [62, 13536, 248, 12619], [33, 5036, 47, 5761], [180, 1361, 372, 1079],
  [8, 2537, 10, 619], [505, 87886, 499, 87892], [29, 7470, 45, 7232], [17, 1699, 65, 1600], [186, 50448, 141, 27197], [5, 2493, 3, 2338], [27, 16886, 29, 17825]];
const bcg = (extra = {}) => Object.assign({ type: 'bin', measure: 'RR', model: 'random', method: 'REML',
  rows: BCG.map(([tp, tn, cp, cn], i) => ({ id: 'r' + i, study: 'Ensayo ' + (i + 1), e1: tp, n1: tp + tn, e2: cp, n2: cp + cn })) }, extra);
const T = 5e-5;

test('Tamaños del efecto log(RR) por estudio = escalc(measure="RR")', () => {
  const es = effectSizes(bcg());
  near(es[0].yi, -0.8893, T, 'yi estudio 1'); near(es[0].vi, 0.3256, T, 'vi estudio 1');
  near(es[3].yi, -1.4416, T, 'yi estudio 4'); near(es[7].yi, 0.0120, T, 'yi estudio 8');
});

test('Efectos aleatorios REML = rma(method="REML")', () => {
  const P = analyze(bcg()).P;
  near(P.mu, -0.7145, T, 'estimación'); near(P.se, 0.1798, T, 'EE'); near(P.lo, -1.0669, T, 'IC inferior'); near(P.hi, -0.3622, T, 'IC superior');
  near(P.z, -3.9744, T, 'z'); near(P.tau2, 0.3132, T, 'τ²'); near(P.Q, 152.2330, T, 'Q'); eq(P.df, 12, 'gl'); ok(P.p < 1e-4, 'p < 0,0001');
});

test('Efectos aleatorios DerSimonian-Laird = rma(method="DL")', () => {
  const P = analyze(bcg({ method: 'DL' })).P;
  near(P.mu, -0.7141, T, 'estimación'); near(P.se, 0.1787, T, 'EE'); near(P.tau2, 0.3088, T, 'τ²');
  near(P.lo, -1.0644, T, 'IC inferior'); near(P.hi, -0.3638, T, 'IC superior'); near(P.I2, 92.12, 0.005, 'I² (con DL coincide con metafor)');
});

test('Efecto fijo = rma(method="FE")', () => {
  const P = analyze(bcg({ model: 'fixed' })).P;
  near(P.mu, -0.4303, T, 'estimación'); near(P.se, 0.0405, T, 'EE'); near(P.lo, -0.5097, T, 'IC inferior'); near(P.hi, -0.3509, T, 'IC superior');
});

test('Hartung-Knapp-Sidik-Jonkman = rma(method="REML", test="knha")', () => {
  const P = analyze(bcg({ hk: true })).P;
  ok(P.hk, 'ajuste aplicado'); eq(P.tdf, 12, 'gl de t');
  // Referencia: README oficial de metafor (rma(yi, vi, data=dat, test="knha")): -0.7145, EE 0.1808, t -3.9522, p 0.0019, IC −1.1084 a −0.3206
  near(P.mu, -0.7145, T, 'estimación'); near(P.se, 0.1808, T, 'EE'); near(P.z, -3.9522, T, 't'); near(P.p, 0.0019, T, 'p');
  near(P.lo, -1.1084, T, 'IC inferior'); near(P.hi, -0.3206, T, 'IC superior');
});

test('I² con REML: definición de Higgins-Thompson (Q − gl)/Q, documentada', () => {
  const P = analyze(bcg()).P; near(P.I2, (152.2330 - 12) / 152.2330 * 100, 0.01, 'I²');
});

test('Diferencia de medias y g de Hedges con corrección exacta', () => {
  const an = { type: 'cont', measure: 'SMD', model: 'random', method: 'REML', rows: [{ id: 'a', m1: 10, sd1: 2, n1: 6, m2: 8, sd2: 2, n2: 6 }] };
  const e = effectSizes(an)[0];
  near(e.yi, 0.92274, 1e-5, 'g = J(10)·d con J(10) = Γ(5)/(√5·Γ(4,5))');
  near(e.vi, 12 / 36 + e.yi * e.yi / 24, 1e-12, 'varianza (como escalc vtype="LS")');
  const md = effectSizes(Object.assign({}, an, { measure: 'MD' }))[0]; near(md.yi, 2, 1e-12); near(md.vi, 4 / 6 + 4 / 6, 1e-12);
});

test('Odds ratio con corrección de continuidad 0,5 en celdas con cero', () => {
  const e = effectSizes({ type: 'bin', measure: 'OR', rows: [{ id: 'a', e1: 0, n1: 10, e2: 3, n2: 10 }] })[0];
  ok(e.cc, 'marca de corrección'); near(e.yi, Math.log((0.5 * 7.5) / (10.5 * 3.5)), 1e-12); near(e.vi, 1 / 0.5 + 1 / 10.5 + 1 / 3.5 + 1 / 7.5, 1e-12);
});

test('Efecto + IC (HR) recupera el EE en escala logarítmica', () => {
  const e = effectSizes({ type: 'gen', measure: 'HR', rows: [{ id: 'a', est: 0.75, lo: 0.60, hi: 0.93 }] })[0];
  near(e.yi, Math.log(0.75), 1e-12); near(e.se, (Math.log(0.93) - Math.log(0.60)) / 3.919928, 1e-9);
});

test('Distribuciones: normal, t y chi² frente a valores de tablas', () => {
  near(MATH.normcdf(1.959964), 0.975, 1e-7); near(MATH.np2(3.9744), 7.056e-5, 2e-7, 'p bilateral de z = −3,9744');
  near(MATH.tinv(0.05, 12), 2.178813, 1e-5, 't(0,975; 12)'); near(MATH.chi2p(152.233, 12), 0, 1e-15); near(MATH.chi2p(21.026, 12), 0.05, 1e-4, 'chi²(0,95; 12)');
});

test('Prueba de Egger: regresión de y/EE sobre 1/EE (OLS independiente)', () => {
  const es = effectSizes(bcg()); const g = egger(es);
  const x = es.map(e => 1 / e.se), y = es.map(e => e.yi / e.se), n = x.length;
  const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
  const b1 = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0);
  near(g.b0, my - b1 * mx, 1e-10, 'intercepto'); eq(g.df, 11);
});

test('Subgrupos y "dejar uno fuera" se calculan sin errores', () => {
  const an = bcg(); an.rows.forEach((r, i) => r.subgroup = i < 7 ? 'A' : 'B');
  const A = analyze(an); eq(A.sub.groups.length, 2); eq(A.loo.length, 13); ok(A.sub.p >= 0 && A.sub.p <= 1);
});

test('Kappa de Cohen (ejemplo de manual: po = 0,70, pe = 0,50 → κ = 0,40)', () => {
  S = defaultState(); const add = (a, b, n) => { for (let i = 0; i < n; i++) S.records.push(newRecord({ title: 'r', votes: { ta: { 0: a, 1: b } } })); };
  add('include', 'include', 20); add('include', 'exclude', 5); add('exclude', 'include', 10); add('exclude', 'exclude', 15);
  const k = kappaStats('ta'); eq(k.n, 50); near(k.po, 0.7, 1e-12); near(k.pe, 0.5, 1e-12); near(k.kappa, 0.4, 1e-12); eq(k.conflicts, 15);
});
