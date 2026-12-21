/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 6: Extracción / charting de datos ===== */
const TRANS_FIELDS = [{ id: 'especie', name: 'Especie / modelo (humano, rata, ratón…)' }, { id: 'modelo', name: 'Modelo o inducción de la condición' }, { id: 'sexo_edad', name: 'Sexo y edad / etapa' }];
const isHuman = r => { const s = String((r.extraction || {}).especie || '').toLowerCase(); return !s || /human|humano|person|paciente|adult|niñ|mujer|hombre/.test(s); };
function speciesOf(r) { const s = String((r.extraction || {}).especie || '').trim(); return s || (isHuman(r) ? 'Humano' : 'Sin especificar'); }
function translationalRows() {
  const inc = includedRecords();
  const F = id => S.extractionFields.find(f => f.id === id) ? id : null;
  const cols = [['Estudio'], ['Especie / modelo'], ['Modelo / inducción', 'modelo'], ['Intervención / exposición', 'intervencion'], ['Desenlaces', 'desenlaces'], ['Hallazgos principales', 'hallazgos']].filter(c => !c[1] || F(c[1]));
  const sorted = [...inc].sort((a, b) => (isHuman(b) - isHuman(a)) || speciesOf(a).localeCompare(speciesOf(b)));
  return [cols.map(c => c[0]), ...sorted.map(r => cols.map((c, i) => i === 0 ? studyLabel(r) : i === 1 ? speciesOf(r) : String((r.extraction || {})[c[1]] || '')))];
}
TABS.push({
  id: 'extraccion', n: 'Extracción de datos', icon: 'table-2',
  render(v) {
    const inc = includedRecords(); const F = S.extractionFields;
    const scr = S.project.type === 'scr'; const tr = S.project.translational;
    v.innerHTML = `<div class="page-h"><h2>${ic('table-2')} ${scr ? 'Representación (charting) de datos' : 'Extracción de datos'}</h2><span class="sp"></span>
      <label class="row small nowrap" title="Añade especie/modelo, sugiere SYRCLE para estudios en animales y genera la tabla comparativa humano ↔ animal"><input type="checkbox" id="trOn" ${tr ? 'checked' : ''}> ${ic('rat')} <b>Modo traslacional</b></label>
      <button class="btn" id="addF">${ic('columns-3')} Añadir variable</button>
      <button class="btn" id="expX">${ic('sheet')} Exportar CSV</button>
      ${tr ? `<button class="btn teal" id="trMs">${ic('arrow-left-right')} Tabla humano ↔ animal</button>` : ''}
      <button class="btn pri" id="toMs">${ic('file-plus-2')} Tabla de características al manuscrito</button></div>
    ${tr ? (() => { const g = {}; inc.forEach(r => { const k = speciesOf(r); g[k] = (g[k] || 0) + 1; }); return `<div class="card" style="padding:12px"><div class="row"><b>${ic('arrow-left-right')} Evidencia por especie</b>${Object.entries(g).map(([k, n]) => `<span class="tag ${/humano/i.test(k) ? 'pri' : 'teal'}">${esc(k)}: ${n}</span>`).join('') || '<span class="small muted">Completa la columna “Especie / modelo”.</span>'}
      <span class="sp"></span><span class="small muted">Riesgo de sesgo: SYRCLE para animales, RoB 2/ROBINS-I para humanos. En Síntesis puedes usar la especie como subgrupo.</span></div></div>`; })() : ''}
    <div class="card" style="padding:12px"><div class="small muted" style="margin-bottom:8px">${ic('info')} Las celdas se guardan automáticamente. Abre el PDF con ${ic('file-text')} y <b>selecciona texto</b> para copiarlo en una variable con su número de página. Las variables definidas aquí forman la tabla de características y se describen en Métodos (ítems de datos).</div>
      <div class="chips" style="margin-bottom:10px">${F.map((f, i) => `<span class="chip">${esc(f.name)}<button data-fren="${i}" title="Renombrar">✎</button><button data-fdel="${i}" title="Eliminar">×</button></span>`).join('')}</div>
      ${inc.length ? `<div class="tbl-wrap" style="max-height:70vh"><table class="tbl"><thead><tr><th>Estudio</th>${F.map(f => `<th>${esc(f.name)}</th>`).join('')}</tr></thead><tbody>
      ${inc.map(r => `<tr><td style="min-width:170px"><b>${esc(studyLabel(r))}</b><div class="small muted">${esc(r.title.slice(0, 90))}</div>${r.pdf ? `<button class="btn sm" data-pdf="${r.id}" style="margin-top:4px">${ic('file-text')} PDF${(r.quotes || []).length ? ` · ${r.quotes.length} citas` : ''}</button>` : ''}</td>
        ${F.map(f => `<td><textarea class="cell" data-r="${r.id}" data-f="${f.id}" rows="2">${esc((r.extraction || {})[f.id] || '')}</textarea></td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<div class="empty">${ic('table-2')}<div>Sin estudios incluidos todavía.</div></div>`}</div>`;
    $$('textarea[data-r]', v).forEach(t => t.oninput = () => { const r = S.records.find(x => x.id === t.dataset.r); r.extraction = r.extraction || {}; r.extraction[t.dataset.f] = t.value; save(); });
    $$('[data-pdf]', v).forEach(b => b.onclick = () => openPdf(S.records.find(r => r.id === b.dataset.pdf)));
    $('#trOn', v).onchange = e => {
      S.project.translational = e.target.checked;
      if (S.project.translational) { TRANS_FIELDS.slice().reverse().forEach(tf => { if (!F.find(f => f.id === tf.id)) F.unshift(tf); }); toast('Modo traslacional activo: se añadieron Especie/modelo, Modelo e inducción, y Sexo y edad. SYRCLE disponible en Sesgo.', 'info'); }
      save(); render();
    };
    const tm = $('#trMs', v); if (tm) tm.onclick = () => { if (!S.figures.find(f => f.type === 'translational')) addFigure('translational'); toast('Tabla comparativa humano ↔ animal disponible en las figuras del manuscrito'); };
    $('#addF', v).onclick = () => { const n = prompt('Nombre de la nueva variable (p. ej., Duración del seguimiento):'); if (n) { F.push({ id: slug(n) + '_' + uid().slice(0, 3), name: n }); save(); render(); } };
    $$('[data-fdel]', v).forEach(b => b.onclick = () => { const f = F[+b.dataset.fdel]; confirmBox(`¿Eliminar la variable "${esc(f.name)}"? Los datos de esa columna se perderán.`, () => { F.splice(+b.dataset.fdel, 1); save(); render(); }); });
    $$('[data-fren]', v).forEach(b => b.onclick = () => { const f = F[+b.dataset.fren]; const n = prompt('Nuevo nombre:', f.name); if (n) { f.name = n; save(); render(); } });
    $('#expX', v).onclick = () => download('extraccion_datos.csv', '\ufeff' + Papa.unparse(characteristicsRows()), 'text/csv;charset=utf-8');
    $('#toMs', v).onclick = () => { if (!S.figures.find(f => f.type === 'characteristics')) addFigure('characteristics'); toast('Tabla disponible en el panel de figuras del manuscrito'); go('manuscrito'); };
  }
});
