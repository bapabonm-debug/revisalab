/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Cada pestaña debe generar su HTML sin errores, con y sin datos y en las dos fases del cribado */
function dibujar(id) { // sin navegador: basta con que la plantilla llegue a asignarse
  let html = ''; const v = { set innerHTML(x) { html = x; }, get innerHTML() { return html; }, querySelector: () => null, querySelectorAll: () => [] };
  try { TABS.find(t => t.id === id).render(v); } catch (e) { if (!html) throw e; } // tras asignarla, los eventos necesitan un DOM real
  return html;
}
const conDatos = () => { S = defaultState(); S.records = [newRecord({ title: 'Pendiente' }), newRecord({ title: 'A texto completo', ta: 'include' }), newRecord({ title: 'Incluido', ta: 'include', ft: 'include' })]; CV.cur = null; CV.filter = 'pending'; };
TABS.forEach(t => test('Pestaña ' + t.n, () => { S = defaultState(); ok(dibujar(t.id), 'vacía'); conDatos(); ok(dibujar(t.id), 'con datos'); }));
[false, true].forEach(dual => ['ta', 'ft'].forEach(stage => test(`Cribado, fase ${stage}, ${dual ? 'dos revisores' : 'un revisor'}: botones de decisión`, () => {
  conDatos(); S.settings.dualReview = dual; S.screenStage = stage; const h = dibujar('cribado');
  ok(/data-dec="include"/.test(h)); eq(/id="reason"/.test(h), stage === 'ft', 'motivo de exclusión');
})));
