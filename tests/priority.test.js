/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Orden inteligente del cribado y regla de parada */
const corpus = () => Array.from({ length: 300 }, (_, i) => i % 15 === 0
  ? `Aerobic exercise training lowers blood pressure, trial ${i}. Hypertensive adults walking programme` : `Surgical management of fracture case ${i}. Orthopaedic plate fixation outcomes series ${i % 7}`);

test('El modelo coloca primero los registros parecidos a los incluidos', () => {
  const M = PRIO.build(corpus()); const s = PRIO.score(M, PRIO.train(M, [0, 1, 2], [1, 0, 0]));
  const top = [...s.keys()].sort((a, b) => s[b] - s[a]).slice(0, 20); ok(top.every(i => i % 15 === 0), 'los 20 relevantes, en cabeza');
  const s2 = PRIO.score(M, PRIO.train(M, [0, 1, 2], [1, 0, 0])); ok(s.every((x, i) => x === s2[i]), 'mismo resultado al repetir');
});
test('Textos vacíos, sin etiquetas o con una sola clase no rompen el modelo', () => {
  const M = PRIO.build(['', 'hola mundo', 'hola mundo', null]); ok(PRIO.score(M, PRIO.train(M, [1], [1])).every(x => x === 0)); ok(PRIO.score(M, PRIO.train(M, [0, 1], [0, 1])).every(Number.isFinite));
});
test('Acentos y palabras vacías en español', () => eq(PRIO.tokens('La presión arterial en niños').join('|'), 'presion|arterial|ninos|presion arterial|arterial ninos'));

test('Distribución hipergeométrica frente al cálculo exacto con enteros', () => {
  const C = (n, k) => { if (k < 0 || k > n) return 0n; let r = 1n; for (let i = 1n; i <= BigInt(k); i++) r = r * (BigInt(n) - i + 1n) / i; return r; };
  [[1, 50, 5, 10], [0, 1000, 12, 300], [3, 400, 40, 60], [2, 30, 25, 6]].forEach(([k, N, K, n]) => {
    let s = 0n; for (let x = 0; x <= k; x++) s += C(K, x) * C(N - K, n - x); near(PRIO.hyperCdf(k, N, K, n), Number(s * 10n ** 15n / C(N, n)) / 1e15, 1e-10, [k, N, K, n].join());
  });
});
test('Regla de parada: no se cumple sin relevantes ni con pocos registros; sí tras una racha larga', () => {
  eq(PRIO.stopP(Array(50).fill(0), 1000), 1); ok(PRIO.stopP([1, 0, 1, 1, 0], 1000) > 0.05);
  const seq = [...Array(100).fill(1), ...Array(600).fill(0)]; ok(PRIO.stopP(seq, 1000) < 0.05, 'racha de 600'); ok(PRIO.stopP(seq.slice(0, 120), 1000) > 0.05, 'racha de 20'); eq(PRIO.stopP([1, 0, 0], 3), 0, 'todo revisado');
});
test('Regla de parada: cribando al azar se equivoca como mucho en torno al 5 % de las veces por ventana', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let mal = 0; const T = 400;
  for (let t = 0; t < T; t++) { // 200 registros, 40 relevantes; ventana fija de 100, evaluada una sola vez
    const v = Array.from({ length: 200 }, (_, i) => i < 40 ? 1 : 0); for (let i = 199; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    const f = v.slice(0, 100).reduce((a, b) => a + b); const K = Math.floor(f / 0.95) + 1; if (PRIO.hyperCdf(f, 200, K, 100) < 0.05 && f / 40 < 0.95) mal++;
  }
  ok(mal / T <= 0.08, 'errores: ' + mal);
});

function proyecto(dual) {
  S = defaultState(); S.settings.dualReview = dual;
  S.records = Array.from({ length: 1000 }, (_, i) => newRecord({ title: 'Registro ' + i }));
  S.records.slice(0, 700).forEach((r, i) => (dual ? [0, 1] : [0]).forEach(s => { const d = i < 100 ? 'include' : 'exclude'; if (dual) setVote(r, 'ta', s, d); else r.ta = d; prioMark(r, s, true); }));
}
[false, true].forEach(dual => test(`Cerrar y reabrir el cribado, ${dual ? 'dos revisores' : 'un revisor'}: cuentas PRISMA`, () => {
  proyecto(dual); S.records.push(newRecord({ title: 'Por citas', origin: 'other' })); const pool = screenPool('ta');
  ok(prioStatus(pool, 0).met, 'regla cumplida'); eq(prioClose(pool), 300); const s = stats();
  eq(s.auto, 300); eq(s.screened, 700); eq(s.taExc, 600); eq(s.taPending, 0); eq(prismaNumbers().automation, 300); eq(s.screened - s.taExc, s.sought);
  ok(!S.records[1000].ta, 'los registros de otros métodos no se cierran'); ok(/300 registros sin evaluar/.test(prioMethodsText()));
  eq(prioLabels(pool, 0).y.length, 700, 'el modelo no aprende de los cerrados');
  prioReopen(); eq(stats().taPending, 300); eq(stats().auto, 0);
}));
test('Las decisiones tomadas fuera del orden del modelo no permiten parar', () => {
  proyecto(false); S.records.forEach(r => { if (r.sq) r.sq[0][1] = 0; }); const s = prioStatus(screenPool('ta'), 0); ok(!s.met); eq(prioClose(screenPool('ta')), 0);
});
test('Con dos revisores, basta con que uno no cumpla la regla para no poder cerrar', () => {
  proyecto(true); S.records.slice(300, 700).forEach(r => setVote(r, 'ta', 1, null)); eq(prioClose(screenPool('ta')), 0);
});
test('El orden de cribado viaja en el archivo de decisiones y no en el paquete del segundo revisor', () => {
  proyecto(true); const orig = download; let f; download = (n, d) => { f = d; }; const t0 = toast; toast = () => { }; const sv = save; save = () => { };
  try {
    reviewerPackage(); ok(!/"sq"|"auto"/.test(f), 'paquete limpio'); eq(JSON.parse(f).prio.seq.join(), '0,0');
    S.settings.activeReviewer = 1; exportDecisions(); const j = JSON.parse(f); S.records.forEach(r => { if (r.sq) delete r.sq[1]; }); ok(!prioStatus(screenPool('ta'), 1).met);
    importDecisions(j, 1); ok(prioStatus(screenPool('ta'), 1).met, 'regla del revisor 2 recuperada');
  } finally { download = orig; toast = t0; save = sv; }
});
