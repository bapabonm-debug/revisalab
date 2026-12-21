/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Doble revisión en equipos separados: fusión de archivos de decisiones */
function setupTwo() {
  S = defaultState(); S.settings.dualReview = true;
  const a = newRecord({ title: 'Aerobic exercise for hypertension: randomized trial', doi: '10.1/aaa' });
  const b = newRecord({ title: 'Resistance training and blood pressure in older adults', pmid: '30111222' });
  const c = newRecord({ title: 'Diet and salt intake in hypertensive women: a cohort' });
  S.records.push(a, b, c);
  setVote(a, 'ta', 0, 'include'); setVote(b, 'ta', 0, 'exclude'); setVote(c, 'ta', 0, 'include');
  return { a, b, c };
}

test('Importar decisiones: empareja por id, DOI, PMID y título; calcula conflictos', () => {
  const { a, b, c } = setupTwo();
  const file = { type: 'revisalab-decisiones', version: 1, reviewer: 'Ana', decisions: [
    { id: 'otro-id', doi: '10.1/aaa', ta: 'include' },                    // por DOI → acuerdo
    { id: 'x2', pmid: '30111222', ta: 'include' },                         // por PMID → conflicto
    { id: 'x3', t: normTitle(c.title), ta: 'include' },                    // por título → acuerdo
    { id: 'x4', doi: '10.9/no-existe', ta: 'exclude' }] };                 // sin coincidencia
  const res = importDecisions(file, 1);
  eq(res.matched, 3); eq(res.unmatched, 1);
  eq(a.ta, 'include', 'acuerdo resuelto'); eq(b.ta, null, 'conflicto sin resolver'); ok(isConflict(b, 'ta'));
  const k = kappaStats('ta'); eq(k.n, 3); eq(k.conflicts, 1); eq(S.settings.reviewers[1], 'Ana');
});

test('Importar decisiones ignora valores no válidos y archivos ajenos', () => {
  const { a } = setupTwo();
  importDecisions({ type: 'revisalab-decisiones', decisions: [{ id: a.id, ta: '<script>' }] }, 1);
  eq(((a.votes.ta) || {})[1], undefined);
  let threw = false; try { importDecisions({ records: [] }, 1); } catch (e) { threw = true; } ok(threw, 'rechaza un proyecto normal');
});

test('Reimportar un archivo actualizado sustituye las decisiones de ese revisor', () => {
  const { b } = setupTwo();
  importDecisions({ type: 'revisalab-decisiones', decisions: [{ id: b.id, ta: 'include' }] }, 1); ok(isConflict(b, 'ta'));
  importDecisions({ type: 'revisalab-decisiones', decisions: [{ id: b.id, ta: 'exclude' }] }, 1); ok(!isConflict(b, 'ta')); eq(b.ta, 'exclude');
});
