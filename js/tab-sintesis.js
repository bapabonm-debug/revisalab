/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña: Síntesis (metaanálisis y SWiM) ===== */
const SY = { sub: 'ma' };
const COLS_BY_TYPE = {
  bin: [['e1', 'Eventos (I)'], ['n1', 'Total (I)'], ['e2', 'Eventos (C)'], ['n2', 'Total (C)']],
  cont: [['m1', 'Media (I)'], ['sd1', 'DE (I)'], ['n1', 'n (I)'], ['m2', 'Media (C)'], ['sd2', 'DE (C)'], ['n2', 'n (C)']],
  gen: [['est', 'Estimación'], ['lo', 'IC 95 % inf.'], ['hi', 'IC 95 % sup.'], ['n', 'n total']]
};
function newAnalysis() {
  return { id: uid(), outcome: 'Nuevo desenlace', type: 'cont', measure: 'MD', model: 'random', method: 'REML', labE: 'Intervención', labC: 'Control', favL: 'A favor de intervención', favR: 'A favor de control', rows: [] };
}
function curAnalysis() { const M = S.meta; return M.analyses.find(a => a.id === M.cur) || M.analyses[0]; }

function maResultsHTML(an) {
  const A = analyze(an); const P = A.P;
  if (!P) return `<div class="empty">${ic('calculator')}<div>Introduce los datos de al menos un estudio para calcular.</div></div>`;
  const ok = A.es.filter(e => e.ok).length;
  const i2lbl = P.I2 < 40 ? 'posiblemente no importante' : P.I2 < 60 ? 'moderada' : P.I2 < 75 ? 'sustancial' : 'considerable';
  return `<div class="grid g4" style="margin-bottom:12px">
      <div class="stat"><div class="ic c-pri">${ic('sigma')}</div><div><div class="v" style="font-size:17px">${nf(disp(an, P.mu))}</div><div class="l">${an.measure} combinado · IC 95 % ${nf(disp(an, P.lo))} a ${nf(disp(an, P.hi))}</div></div></div>
      <div class="stat"><div class="ic c-teal">${ic('percent')}</div><div><div class="v" style="font-size:17px">${pf(P.p)}</div><div class="l">Z = ${nf(P.z)} · ${P.k} estudios${P.n ? ' · n = ' + P.n : ''}</div></div></div>
      <div class="stat"><div class="ic ${P.I2 >= 50 ? 'c-warn' : 'c-ok'}">${ic('waves')}</div><div><div class="v" style="font-size:17px">I² = ${nf(P.I2, 0)} %</div><div class="l">Heterogeneidad ${i2lbl} · τ² = ${nf(P.tau2, 3)} · Q ${pf(P.pQ)}</div></div></div>
      <div class="stat"><div class="ic c-info">${ic('scan-line')}</div><div><div class="v" style="font-size:17px">${P.pil != null ? `${nf(disp(an, P.pil))} a ${nf(disp(an, P.pih))}` : '—'}</div><div class="l">Intervalo de predicción 95 %${P.pil == null ? ' (requiere ≥3 y efectos aleatorios)' : ''}</div></div></div></div>
    <div class="card" style="box-shadow:none;background:#f8f9fd"><div class="small"><b>Texto para Resultados:</b> ${esc(metaSummaryText(an, A))}</div></div>
    <div class="row" style="margin-bottom:8px"><button class="btn sm pri" data-mfig="forest">${ic('file-plus-2')} Forest plot al manuscrito</button><button class="btn sm" data-mfig="funnel">${ic('file-plus-2')} Funnel plot al manuscrito</button><button class="btn sm" id="maText">${ic('text-cursor-input')} Insertar texto en “Resultados de las síntesis”</button><button class="btn sm" data-mpng="forest">${ic('image-down')} PNG forest</button><button class="btn sm" data-mpng="funnel">${ic('image-down')} PNG funnel</button></div>
    <div class="prisma-wrap" style="margin-bottom:12px">${forestSVG(an)}</div>
    <div class="grid g2">
      <div class="prisma-wrap">${funnelSVG(an)}</div>
      <div class="card" style="margin:0"><h3>${ic('shield-question')} Sesgo de publicación y sensibilidad</h3>
        ${A.eg ? `<div class="small"><b>Prueba de Egger:</b> intercepto = ${nf(A.eg.b0)} (EE ${nf(A.eg.seb0)}), t(${A.eg.df}) = ${nf(A.eg.t)}, ${pf(A.eg.p)}. ${A.eg.n < 10 ? '<span class="tag warn">Menos de 10 estudios: la prueba tiene poca potencia (Cochrane recomienda ≥10).</span>' : ''}</div>` : '<div class="small muted">Egger requiere al menos 3 estudios.</div>'}
        ${A.sub ? `<hr class="sep"><div class="small"><b>Subgrupos:</b> ${A.sub.groups.map(g => `${esc(g.g)}: ${nf(disp(an, g.r.mu))} [${nf(disp(an, g.r.lo))}; ${nf(disp(an, g.r.hi))}], I² ${nf(g.r.I2, 0)} %`).join(' · ')}<br>Diferencia entre subgrupos: Q = ${nf(A.sub.Qb)}, gl = ${A.sub.df}, ${pf(A.sub.p)}</div>` : '<div class="small muted" style="margin-top:8px">Escribe un “Subgrupo” en las filas para hacer análisis de subgrupos.</div>'}
        ${A.loo.length ? `<hr class="sep"><div class="small" style="font-weight:600;margin-bottom:4px">Análisis de sensibilidad (excluyendo un estudio cada vez)</div>
          <div class="tbl-wrap" style="max-height:220px"><table class="tbl"><thead><tr><th>Excluido</th><th>${an.measure} [IC 95 %]</th><th>I²</th></tr></thead><tbody>${A.loo.map(l => `<tr><td>${esc(l.study)}</td><td>${effTxt(an, l.r.mu, l.r.lo, l.r.hi)}</td><td>${nf(l.r.I2, 0)} %</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${ok < A.es.length ? `<hr class="sep"><div class="small" style="color:var(--warn)">${A.es.length - ok} fila(s) no incluidas en el cálculo: ${A.es.filter(e => !e.ok).map(e => esc(e.row.study || '?') + ' (' + e.err + ')').join('; ')}</div>` : ''}
      </div></div>`;
}

function swimHTML() {
  const sw = S.swim; const inc = includedRecords();
  return `<div class="grid" style="grid-template-columns:minmax(0,1fr) 300px;align-items:start">
    <div class="card"><h3>${ic('arrow-up-down')} Gráfico de dirección del efecto (SWiM)</h3>
      <div class="small muted" style="margin-bottom:8px">Úsalo cuando los estudios no puedan combinarse estadísticamente. Para cada estudio y desenlace indica la dirección del efecto: ▲ beneficio, ▼ perjuicio, ◄► sin cambio o resultados mixtos. La prueba de signos evalúa si hay más beneficios que perjuicios.</div>
      <div class="chips" style="margin-bottom:8px">${sw.outcomes.map((o, i) => `<span class="chip">${esc(o.name)}<button data-sodel="${i}">×</button></span>`).join('')}</div>
      <div class="row nowrap" style="margin-bottom:10px"><input class="inp" id="soNew" placeholder="Nuevo desenlace (p. ej., Presión arterial sistólica)"><button class="btn" id="soAdd">${ic('plus')} Añadir desenlace</button></div>
      ${inc.length && sw.outcomes.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Estudio</th><th>Diseño</th><th>n</th><th>Sesgo</th>${sw.outcomes.map(o => `<th>${esc(o.name)}</th>`).join('')}</tr></thead><tbody>
        ${inc.map(r => `<tr><td><b>${esc(studyLabel(r))}</b></td><td class="small">${esc((r.extraction || {}).diseno || '')}</td><td><input class="cell" data-swn="${r.id}" value="${esc((sw.n || {})[r.id] || '')}" style="min-width:60px;width:70px"></td>
          <td>${r.rob && r.rob.overall ? `<span class="tag ${OVERALL_TAG[r.rob.overall]}">${OVERALL_LBL[r.rob.overall].split(' /')[0]}</span>` : '<span class="muted small">—</span>'}</td>
          ${sw.outcomes.map(o => { const v = ((sw.cells || {})[r.id] || {})[o.id] || ''; return `<td><select class="inp" data-swr="${r.id}" data-swo="${o.id}" style="min-width:120px"><option value="">—</option>${Object.entries(SWIM_LBL).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${SWIM_SYM[k]} ${l}</option>`).join('')}</select></td>`; }).join('')}</tr>`).join('')}
        <tr><td colspan="4"><b>Resumen</b></td>${swimRows().slice(-1)[0].slice(4).map(c => `<td class="small"><b>${esc(c)}</b></td>`).join('')}</tr></tbody></table></div>
        <div class="row" style="margin-top:10px"><button class="btn pri" id="swMs">${ic('file-plus-2')} Añadir tabla al manuscrito</button></div>`
      : `<div class="empty">${ic('arrow-up-down')}<div>${inc.length ? 'Añade al menos un desenlace.' : 'Aún no hay estudios incluidos.'}</div></div>`}</div>
    <div class="card"><h3>${ic('list-checks')} Guía SWiM (9 ítems)</h3><ol class="small" style="padding-left:18px;line-height:1.55;margin:0">
      <li>Agrupación de estudios para la síntesis y justificación.</li><li>Métrica estandarizada y método de transformación.</li><li>Método de síntesis (p. ej., conteo de votos por dirección del efecto, combinación de p).</li>
      <li>Criterios para priorizar resultados.</li><li>Investigación de la heterogeneidad.</li><li>Certeza de la evidencia.</li><li>Presentación de datos (tablas y gráficos).</li><li>Reporte de resultados.</li><li>Limitaciones de la síntesis.</li></ol>
      <div class="small muted" style="margin-top:8px">Campbell M, et al. BMJ 2020;368:l6890.</div></div></div>`;
}

TABS.push({
  id: 'sintesis', n: 'Síntesis y metaanálisis', icon: 'sigma', badge: () => S.meta.analyses.length || '',
  render(v) {
    v.innerHTML = `<div class="page-h"><h2>${ic('sigma')} Síntesis de la evidencia</h2><span class="sp"></span>
      <div class="seg"><button data-sy="ma" class="${SY.sub === 'ma' ? 'on' : ''}">${ic('bar-chart-horizontal')} Metaanálisis</button><button data-sy="swim" class="${SY.sub === 'swim' ? 'on' : ''}">${ic('arrow-up-down')} Síntesis sin metaanálisis (SWiM)</button></div></div><div id="sySub"></div>`;
    $$('[data-sy]', v).forEach(b => b.onclick = () => { SY.sub = b.dataset.sy; render(); });
    const sub = $('#sySub', v);
    if (SY.sub === 'swim') {
      sub.innerHTML = swimHTML(); const sw = S.swim;
      const add = () => { const n = $('#soNew', sub).value.trim(); if (!n) return; sw.outcomes.push({ id: uid(), name: n }); save(); render(); };
      $('#soAdd', sub).onclick = add; $('#soNew', sub).onkeydown = e => { if (e.key === 'Enter') add(); };
      $$('[data-sodel]', sub).forEach(b => b.onclick = () => { sw.outcomes.splice(+b.dataset.sodel, 1); save(); render(); });
      $$('[data-swn]', sub).forEach(i => i.oninput = () => { sw.n = sw.n || {}; sw.n[i.dataset.swn] = i.value; save(); });
      $$('[data-swr]', sub).forEach(s => s.onchange = () => { sw.cells = sw.cells || {}; (sw.cells[s.dataset.swr] = sw.cells[s.dataset.swr] || {})[s.dataset.swo] = s.value; save(); render(); });
      const ms = $('#swMs', sub); if (ms) ms.onclick = () => { if (!S.figures.find(f => f.type === 'swim')) addFigure('swim'); toast('Tabla SWiM disponible en el panel de figuras del manuscrito'); };
      return;
    }
    const M = S.meta; const an = curAnalysis();
    const cols = an ? COLS_BY_TYPE[an.type] : [];
    const sel = (id, opts, val) => `<select class="inp" data-mset="${id}">${opts.map(([k, l]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    sub.innerHTML = `<div class="grid" style="grid-template-columns:240px minmax(0,1fr);align-items:start">
      <div><div class="card study-list"><h3>${ic('list')} Análisis (${M.analyses.length})</h3>
        ${M.analyses.map(a => `<div class="st ${an && a.id === an.id ? 'on' : ''}" data-man="${a.id}"><div style="font-weight:600;font-size:13px">${esc(a.outcome)}</div><div class="small muted">${a.measure} · ${a.rows.length} estudios</div></div>`).join('')}
        <button class="btn pri" id="maNew" style="width:100%;margin-top:6px">${ic('plus')} Nuevo análisis</button></div>
        <div class="card"><h3>${ic('lightbulb')} Ayuda</h3><ul class="small" style="padding-left:18px;margin:0;line-height:1.55">
          <li><b>Efectos aleatorios</b> (recomendado) si esperas variación real entre estudios; <b>fijos</b> solo si son muy homogéneos.</li>
          <li><b>REML</b> es el estimador de τ² recomendado; DerSimonian-Laird es el clásico.</li>
          <li><b>I²</b>: 0–40 % poco importante; 30–60 % moderada; 50–90 % sustancial; 75–100 % considerable (Cochrane).</li>
          <li>Usa <b>DME</b> si los estudios miden el desenlace con escalas distintas.</li>
          <li>Con datos ya calculados (HR, OR ajustados) usa “Efecto + IC”.</li>
          <li>Si los estudios no son combinables, usa <b>SWiM</b>.</li></ul></div></div>
      <div>${!an ? `<div class="card empty">${ic('sigma')}<div>Crea un análisis por cada desenlace que quieras combinar.</div><button class="btn pri" id="maNew2" style="margin-top:10px">${ic('plus')} Crear el primer análisis</button></div>` : `
        <div class="card"><div class="row"><h3 style="margin:0">${ic('settings-2')} Configuración</h3><span class="sp"></span><button class="btn sm" id="maDel">${ic('trash-2')} Eliminar análisis</button></div>
          <div class="grid g4" style="gap:8px">
            <div style="grid-column:span 2"><label class="f">Desenlace</label><input class="inp" data-mset="outcome" value="${esc(an.outcome)}"></div>
            <div><label class="f">Tipo de datos</label>${sel('type', [['bin', 'Dicotómicos (eventos)'], ['cont', 'Continuos (media, DE)'], ['gen', 'Efecto + IC 95 %']], an.type)}</div>
            <div><label class="f">Medida del efecto</label>${sel('measure', MEASURES[an.type], an.measure)}</div>
            <div><label class="f">Modelo</label>${sel('model', [['random', 'Efectos aleatorios'], ['fixed', 'Efectos fijos']], an.model)}</div>
            <div><label class="f">Estimador de τ²</label>${sel('method', [['REML', 'REML'], ['DL', 'DerSimonian-Laird']], an.method)}</div>
            <div><label class="f" title="Hartung-Knapp-Sidik-Jonkman: intervalos más conservadores, recomendados con pocos estudios">Intervalo de confianza</label>${sel('hk', [['', 'Normal (z)'], ['1', 'Hartung-Knapp (t)']], an.hk ? '1' : '')}</div>
            <div><label class="f">Grupo intervención</label><input class="inp" data-mset="labE" value="${esc(an.labE)}"></div>
            <div><label class="f">Grupo control</label><input class="inp" data-mset="labC" value="${esc(an.labC)}"></div>
            <div style="grid-column:span 2"><label class="f">Etiqueta izquierda del eje</label><input class="inp" data-mset="favL" value="${esc(an.favL)}"></div>
            <div style="grid-column:span 2"><label class="f">Etiqueta derecha del eje</label><input class="inp" data-mset="favR" value="${esc(an.favR)}"></div>
          </div></div>
        <div class="card"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">${ic('table')} Datos por estudio</h3><span class="sp"></span>
          <button class="btn sm" id="maInc">${ic('list-plus')} Añadir estudios incluidos</button>${S.project.translational ? `<button class="btn sm" id="maSp" title="Rellena la columna Subgrupo con la especie o modelo de la extracción">${ic('rat')} Especie como subgrupo</button>` : ''}<button class="btn sm" id="maRow">${ic('plus')} Fila</button><button class="btn sm" id="maPaste">${ic('clipboard-paste')} Pegar desde Excel</button><button class="btn sm" id="maCsv">${ic('sheet')} CSV</button></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Estudio</th><th>Subgrupo</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th>${an.measure} [IC 95 %]</th><th></th></tr></thead><tbody>
          ${an.rows.map(r => `<tr><td><input class="cell" data-mr="${r.id}" data-mf="study" value="${esc(r.study || '')}" style="min-width:150px"></td><td><input class="cell" data-mr="${r.id}" data-mf="subgroup" value="${esc(r.subgroup || '')}" style="min-width:90px"></td>
            ${cols.map(c => `<td><input class="cell" data-mr="${r.id}" data-mf="${c[0]}" value="${esc(r[c[0]] ?? '')}" style="min-width:64px;width:76px" inputmode="decimal"></td>`).join('')}
            <td class="small" id="eff-${r.id}"></td><td><button class="icon-btn" data-mrdel="${r.id}">${ic('trash-2')}</button></td></tr>`).join('')}
          </tbody></table></div>
          <div class="small muted" style="margin-top:6px">${an.type === 'gen' ? 'Para medidas de razón (HR, RR, OR) introduce el valor tal cual (p. ej., 0,75; IC 0,60–0,93): el cálculo se hace en escala logarítmica.' : 'Se aplica corrección de continuidad (0,5) cuando hay celdas con cero eventos.'} Usa punto o coma decimal.</div></div>
        <div class="card"><h3>${ic('bar-chart-horizontal')} Resultados</h3><div id="maRes"></div></div>`}</div></div>`;
    const nw = () => { const a = newAnalysis(); M.analyses.push(a); M.cur = a.id; save(); render(); };
    const b1 = $('#maNew', sub); if (b1) b1.onclick = nw; const b2 = $('#maNew2', sub); if (b2) b2.onclick = nw;
    $$('[data-man]', sub).forEach(d => d.onclick = () => { M.cur = d.dataset.man; save(); render(); });
    if (!an) return;
    const upd = () => {
      const A = analyze(an);
      A.es.forEach(e => { const c = $('#eff-' + e.row.id, sub); if (c) c.innerHTML = e.ok ? effTxt(an, e.yi, e.lo, e.hi) + (e.cc ? ' <span class="tag warn" title="corrección de continuidad">cc</span>' : '') : `<span class="muted">${esc(e.err)}</span>`; });
      $('#maRes', sub).innerHTML = maResultsHTML(an); icons();
      $$('[data-mfig]', sub).forEach(b => b.onclick = () => { const t = b.dataset.mfig; if (!S.figures.find(f => f.type === t && f.analysis === an.id)) addFigure(t, { analysis: an.id, caption: t === 'forest' ? `Forest plot del efecto sobre ${an.outcome} (${an.measure}, modelo de efectos ${an.model === 'random' ? 'aleatorios' : 'fijos'}).` : `Gráfico de embudo para ${an.outcome}.` }); toast('Añadido a figuras del manuscrito'); });
      $$('[data-mpng]', sub).forEach(b => b.onclick = async () => { const svg = b.dataset.mpng === 'forest' ? forestSVG(an) : funnelSVG(an); const p = await svgToPng(svg, 3); download(`${slug(an.outcome)}_${b.dataset.mpng}.png`, new Blob([dataUrlToBytes(p.dataUrl)], { type: 'image/png' })); });
      const mt = $('#maText', sub); if (mt) mt.onclick = () => { const f = S.figures.find(x => x.type === 'forest' && x.analysis === an.id) || addFigure('forest', { analysis: an.id, caption: `Forest plot del efecto sobre ${an.outcome} (${an.measure}).` }); S.manuscript.res_sint = (S.manuscript.res_sint || '') + `<p>${esc(metaSummaryText(an, analyze(an)))}</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; save(); toast('Texto y forest plot insertados en “Resultados de las síntesis”'); };
    };
    upd();
    $$('[data-mset]', sub).forEach(i => {
      const isSel = i.tagName === 'SELECT';
      i[isSel ? 'onchange' : 'oninput'] = () => {
        an[i.dataset.mset] = i.value;
        if (i.dataset.mset === 'type') { an.measure = MEASURES[an.type][0][0]; render(); }
        else if (isSel) { save(); render(); } else { save(); }
      };
      if (!isSel) i.onchange = () => { renderNav(); upd(); };
    });
    $$('[data-mr]', sub).forEach(i => { i.oninput = () => { const r = an.rows.find(x => x.id === i.dataset.mr); r[i.dataset.mf] = i.value; save(); }; i.onchange = upd; });
    $$('[data-mrdel]', sub).forEach(b => b.onclick = () => { an.rows = an.rows.filter(r => r.id !== b.dataset.mrdel); save(); render(); });
    const msp = $('#maSp', sub); if (msp) msp.onclick = () => { let n = 0; an.rows.forEach(r => { const rec = r.recId && S.records.find(x => x.id === r.recId); if (rec) { r.subgroup = speciesOf(rec); n++; } }); save(); render(); toast(`Subgrupo asignado por especie en ${n} estudios`); };
    $('#maRow', sub).onclick = () => { an.rows.push({ id: uid(), study: '' }); save(); render(); };
    $('#maInc', sub).onclick = () => { let n = 0; includedRecords().forEach(r => { if (!an.rows.find(x => x.recId === r.id)) { an.rows.push({ id: uid(), recId: r.id, study: studyLabel(r) }); n++; } }); save(); render(); toast(`${n} estudios añadidos`); };
    $('#maPaste', sub).onclick = () => {
      const t = prompt(`Pega filas desde Excel (tabulador). Orden de columnas:\nEstudio, Subgrupo, ${cols.map(c => c[1]).join(', ')}`); if (!t) return;
      t.trim().split(/\r?\n/).forEach(l => { const c = l.split('\t'); const r = { id: uid(), study: c[0] || '', subgroup: c[1] || '' }; cols.forEach((k, j) => r[k[0]] = (c[j + 2] || '').trim()); an.rows.push(r); }); save(); render();
    };
    $('#maCsv', sub).onclick = () => download(`${slug(an.outcome)}_datos.csv`, '\ufeff' + Papa.unparse([['Estudio', 'Subgrupo', ...cols.map(c => c[1]), an.measure, 'IC inf', 'IC sup', 'Peso %'], ...(() => { const A = analyze(an); return A.es.map(e => { const i = A.P ? A.P.ids.indexOf(e.row.id) : -1; return [e.row.study, e.row.subgroup || '', ...cols.map(c => e.row[c[0]] ?? ''), e.ok ? nf(disp(an, e.yi), 3) : '', e.ok ? nf(disp(an, e.lo), 3) : '', e.ok ? nf(disp(an, e.hi), 3) : '', i > -1 ? nf(A.P.weights[i], 1) : '']; }); })()]), 'text/csv;charset=utf-8');
    $('#maDel', sub).onclick = () => confirmBox(`¿Eliminar el análisis "${esc(an.outcome)}"?`, () => { M.analyses = M.analyses.filter(a => a !== an); S.figures = S.figures.filter(f => f.analysis !== an.id); M.cur = null; save(); render(); });
  }
});
