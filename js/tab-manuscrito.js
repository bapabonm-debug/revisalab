/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 7: Redacción del manuscrito ===== */
const MV = { side: 'check', hints: false, last: null, range: null, focus: null };
const plainLen = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim().length;
const wordCount = h => (String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim().match(/\S+/g) || []).length;

function serializeEditor(ed) {
  const c = ed.cloneNode(true);
  $$('.figblock', c).forEach(f => { f.innerHTML = ''; f.removeAttribute('contenteditable'); });
  $$('.cite', c).forEach(s => { s.textContent = ''; s.removeAttribute('contenteditable'); });
  return c.innerHTML.replace(/^<br>$/, '');
}
function hydrateEditor(ed, nums, order) {
  $$('.figblock', ed).forEach(b => {
    const f = S.figures.find(x => x.id === b.dataset.fig);
    if (!f) { b.remove(); return; }
    b.setAttribute('contenteditable', 'false');
    b.innerHTML = figPreviewHTML(f, nums[f.id]) + `<button class="icon-btn del" title="Quitar del texto">${ic('x')}</button>`;
  });
  $$('.cite', ed).forEach(s => { s.setAttribute('contenteditable', 'false'); s.textContent = inText(s.dataset.ids.split(','), S.settings.citeStyle, order); });
}
function refreshAll() {
  const nums = figureNumbers(); const order = citationOrder();
  $$('.editor').forEach(ed => hydrateEditor(ed, nums, order)); icons();
}
function persist(ed) { S.manuscript[ed.dataset.sec] = serializeEditor(ed); save(); const wc = $(`[data-wc="${ed.dataset.sec}"]`); if (wc) wc.textContent = wordCount(S.manuscript[ed.dataset.sec]) + ' palabras'; }

function saveRange(ed) { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) { MV.range = s.getRangeAt(0).cloneRange(); MV.last = ed; } }
function insertInline(node) {
  const ed = MV.last; if (!ed) return toast('Haz clic primero en el lugar del texto donde quieres insertar', 'info');
  let r = MV.range && ed.contains(MV.range.startContainer) ? MV.range : null;
  if (!r) { r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); }
  r.deleteContents(); r.insertNode(node); r.setStartAfter(node); r.collapse(true);
  const sp = document.createTextNode('\u00a0'); r.insertNode(sp);
  persist(ed); refreshAll();
}
function insertBlock(node, ed) {
  ed = ed || MV.last; if (!ed) return toast('Haz clic primero en la sección donde quieres insertar', 'info');
  let anchor = MV.range && ed.contains(MV.range.startContainer) ? MV.range.startContainer : null;
  while (anchor && anchor.parentNode !== ed) anchor = anchor.parentNode;
  if (anchor) anchor.after(node); else ed.appendChild(node);
  if (!node.nextSibling) node.after(el('<p><br></p>'));
  persist(ed); refreshAll();
}
function figBlock(id) { return el(`<div class="figblock" data-fig="${id}"></div>`); }

/* ---------- Selector de citas ---------- */
function citePicker(existing) {
  const sel = new Set(existing ? existing.dataset.ids.split(',') : []);
  let showAll = false;
  modal({ title: 'Insertar cita', icon: 'quote', wide: true, body: `<div class="row nowrap"><input class="inp" id="cpq" placeholder="Buscar por autor, título, año…"><label class="small row nowrap" style="white-space:nowrap"><input type="checkbox" id="cpAll"> Mostrar todos los registros únicos</label></div><div id="cpList" style="margin-top:10px;max-height:55vh;overflow:auto"></div>`,
    foot: `${existing ? `<button class="btn bad" id="cpDel">${ic('trash-2')} Quitar cita</button>` : ''}<button class="btn" id="cpNew">${ic('plus')} Nueva referencia manual</button><span class="sp"></span><button class="btn" data-x>Cancelar</button><button class="btn pri" id="cpOk">${ic('check')} ${existing ? 'Actualizar' : 'Insertar'} cita</button>`,
    onMount: (m, close) => {
      const draw = () => {
        const q = $('#cpq', m).value.toLowerCase();
        let pool = refPool(); if (showAll) uniqueRecords().forEach(r => { if (!pool.find(p => p.id === r.id)) pool.push({ ...r, _kind: 'record' }); });
        pool = pool.filter(r => !q || (r.title + ' ' + r.authors.join(' ') + ' ' + r.year).toLowerCase().includes(q));
        $('#cpList', m).innerHTML = pool.length ? pool.slice(0, 300).map(r => `<label class="ref-item" style="cursor:pointer"><input type="checkbox" value="${r.id}" ${sel.has(r.id) ? 'checked' : ''}><div class="rx"><div class="small">${refHTML(r)}</div><span class="tag ${r._kind === 'study' ? 'ok' : r._kind === 'manual' ? 'pri' : ''}">${r._kind === 'study' ? 'Estudio incluido' : r._kind === 'manual' ? 'Referencia manual' : 'Registro'}</span></div></label>`).join('')
          : `<div class="empty">${ic('book-x')}<div>No hay referencias. Incluye estudios o añade referencias manuales.</div></div>`;
        $$('input[type=checkbox][value]', m).forEach(c => c.onchange = () => c.checked ? sel.add(c.value) : sel.delete(c.value));
      };
      $('#cpq', m).oninput = draw; $('#cpAll', m).onchange = e => { showAll = e.target.checked; draw(); }; draw();
      $('#cpOk', m).onclick = () => {
        if (!sel.size) return toast('Selecciona al menos una referencia', 'err');
        const ids = [...sel];
        // si se citan registros que no están en el pool, agregarlos como referencias manuales
        ids.forEach(id => { if (!refPool().find(p => p.id === id)) { const r = S.records.find(x => x.id === id); if (r && !S.refs.find(x => x.id === id)) S.refs.push(JSON.parse(JSON.stringify(r))); } });
        if (existing) { existing.dataset.ids = ids.join(','); persist(existing.closest('.editor')); refreshAll(); }
        else insertInline(el(`<span class="cite" data-ids="${ids.join(',')}"></span>`));
        close();
      };
      const d = $('#cpDel', m); if (d) d.onclick = () => { const ed = existing.closest('.editor'); existing.remove(); persist(ed); refreshAll(); close(); };
      $('#cpNew', m).onclick = () => { close(); const r = newRecord({ source: 'Manual', origin: 'other' }); editRecord(r, false, rr => { S.refs.push(rr); save(); toast('Referencia añadida'); citePicker(existing); }); };
    } });
}

/* ---------- Borradores automáticos ---------- */
function listHTML(a) { return a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; }
function ensureFigFor(type, an) { return S.figures.find(f => f.type === type && f.analysis === an.id) || addFigure(type, { analysis: an.id, caption: type === 'forest' ? `Forest plot del efecto sobre ${an.outcome} (${an.measure}, modelo de efectos ${an.model === 'random' ? 'aleatorios' : 'fijos'}).` : `Gráfico de embudo para ${an.outcome}.` }); }
function ensureFig(type, tool) { return S.figures.find(f => f.type === type && (!tool || f.tool === tool)) || addFigure(type, tool ? { tool } : {}); }
function draft(id) {
  const p = S.project, T = REVIEW_TYPES[p.type], st = stats(), inc = includedRecords();
  const dbs = [...new Set([...S.imports.filter(i => i.origin !== 'other').map(i => i.db), ...p.searches.map(s => s.db)])];
  const lastDate = [...p.searches.map(s => s.date), ...S.imports.map(i => i.date)].filter(Boolean).sort().pop() || '[fecha]';
  const tools = [...new Set(inc.filter(r => r.rob && r.rob.tool).map(r => r.rob.tool))];
  const fwTxt = (FRAMEWORKS[p.framework] || []).filter(([k]) => p.fw[k]).map(([k, n]) => `${n}: ${p.fw[k]}`);
  const years = inc.map(r => +r.year).filter(Boolean);
  const count = f => { const m = {}; inc.forEach(r => { const v = ((r.extraction || {})[f] || '').trim(); if (v) v.split(/[,;/]/).map(x => x.trim()).filter(Boolean).forEach(x => m[x] = (m[x] || 0) + 1); }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (n = ${n})`).join(', '); };
  const tipo = { sr: 'revisión sistemática', scr: 'revisión de alcance', nr: 'revisión narrativa' }[p.type];
  switch (id) {
    case 'titulo': return `<p>${esc(p.title || '[Tema de la revisión]')}: una ${tipo}</p>`;
    case 'autores': return (p.authors || '[Nombre Apellido¹, Nombre Apellido²]').split('\n').filter(Boolean).map(a => `<p>${esc(a)}</p>`).join('') + '<p>Autor de correspondencia: [nombre, correo electrónico]</p>';
    case 'palabras': return `<p>${esc(p.keywords || '[palabra clave 1]; [palabra clave 2]; ' + tipo)}</p>`;
    case 'resumen': return `<p><b>Antecedentes:</b> [Contexto y vacío de conocimiento en 1–2 frases].</p>
      <p><b>Objetivo:</b> ${esc(p.question || '[objetivo]')}</p>
      <p><b>Métodos:</b> Se realizó una ${tipo} siguiendo ${T.guide}${p.registration ? ` (registro ${esc(p.registration)})` : ''}. Se realizaron búsquedas en ${esc(dbs.join(', ') || '[bases de datos]')} hasta ${esc(lastDate)}.${tools.length ? ` El riesgo de sesgo se evaluó con ${tools.map(t => TOOLS[t].name).join(', ')}.` : ''} [Método de síntesis].</p>
      <p><b>Resultados:</b> Se identificaron ${st.dbN + st.regN + st.other.n} registros; tras eliminar ${st.dups} duplicados se cribaron ${st.screened} y se incluyeron ${st.included} estudios${years.length ? ` publicados entre ${Math.min(...years)} y ${Math.max(...years)}` : ''}. [Hallazgos principales].</p>
      <p><b>Conclusiones:</b> [Conclusión principal e implicaciones].</p>`;
    case 'intro_obj': return `<p>El objetivo de esta ${tipo} fue ${p.question ? esc(p.question.replace(/^¿|\?$/g, '').toLowerCase().replace(/^(cuál|cuáles|qué|en)/, m => 'responder a la pregunta: ' + m)) : '[objetivo]'}.</p>${fwTxt.length ? `<p>La pregunta se estructuró según el marco ${esc(p.framework)}:</p>${listHTML(fwTxt)}` : ''}`;
    case 'met_prot': return p.registration ? `<p>Esta ${tipo} se realizó y se informa de acuerdo con la declaración ${T.guide}. El protocolo se registró prospectivamente en ${/^CRD/i.test(p.registration) ? 'PROSPERO' : '[PROSPERO/OSF/INPLASY]'} (${esc(p.registration)})${p.protocolDate ? ` el ${esc(p.protocolDate)}` : ''}. [Describir cualquier modificación respecto al protocolo].</p>` : `<p>Esta ${tipo} se realizó y se informa de acuerdo con ${T.guide}. [El protocolo no fue registrado / indicar registro].</p>`;
    case 'met_eleg': return `${fwTxt.length ? `<p>Los criterios de elegibilidad se definieron según el marco ${esc(p.framework)}:</p>${listHTML(fwTxt)}` : ''}<p><b>Criterios de inclusión:</b></p>${listHTML(p.inclusion) || '<p>[criterios]</p>'}<p><b>Criterios de exclusión:</b></p>${listHTML(p.exclusion) || '<p>[criterios]</p>'}`;
    case 'met_fuentes': return `<p>Se realizaron búsquedas sistemáticas en las siguientes bases de datos electrónicas: ${esc(dbs.join(', ') || '[bases]')}. ${p.searches.length ? 'Las fechas de la última búsqueda fueron: ' + p.searches.map(s => `${esc(s.db)} (${esc(s.date)})`).join('; ') + '.' : `La última búsqueda se realizó el ${esc(lastDate)}.`}${st.other.n ? ` Adicionalmente, se identificaron registros mediante ${esc(S.prismaExtra.otherIdentifiedLabel.toLowerCase())}.` : ' [Indique si se revisaron listas de referencias, literatura gris o se contactó a expertos].'}</p>`;
    case 'met_busq': return `<p>Las estrategias de búsqueda combinaron vocabulario controlado (MeSH, DeCS, Emtree) y términos de texto libre mediante operadores booleanos${p.searches.some(s => s.filters) ? ', con los siguientes límites: ' + [...new Set(p.searches.map(s => s.filters).filter(Boolean))].map(esc).join('; ') : ''}. Las estrategias completas se presentan a continuación y en el material suplementario.</p>${p.searches.map(s => `<p><i>${esc(s.db)}</i> (${esc(s.date)}${s.n ? `; ${esc(s.n)} resultados` : ''}): ${esc(s.q)}</p>`).join('')}`;
    case 'met_sel': return `<p>Los registros recuperados se importaron a un gestor de revisiones (RevisaLab), donde los duplicados se identificaron de forma automatizada (coincidencia de DOI/PMID y similitud de títulos ≥ 95 % con primer autor y año compatibles) y los posibles duplicados se verificaron manualmente. El cribado se realizó en dos fases: (1) título y resumen y (2) texto completo, frente a los criterios de elegibilidad. ${(() => { if (!S.settings.dualReview) return '[Número de revisores] revisores evaluaron de forma independiente cada registro; los desacuerdos se resolvieron por consenso o con un tercer revisor.'; const k1 = kappaStats('ta'), k2 = kappaStats('ft'); const kt = (K, f) => K.n ? `en la fase de ${f} el acuerdo fue del ${nf(K.po * 100, 1)} % (κ de Cohen = ${nf(K.kappa, 2)}, ${K.lbl}; n = ${K.n})` : ''; const parts = [kt(k1, 'título y resumen'), kt(k2, 'texto completo')].filter(Boolean); return `Dos revisores (${esc(S.settings.reviewers.join(' y '))}) evaluaron de forma independiente y ciega cada registro; los desacuerdos se resolvieron por consenso o con un tercer revisor.` + (parts.length ? ' El acuerdo entre revisores se estimó con el coeficiente kappa de Cohen: ' + parts.join('; ') + '.' : ''); })()}${prioMethodsText()} Los motivos de exclusión a texto completo se registraron y se presentan en el material suplementario.</p>`;
    case 'met_medidas': { const ms = [...new Set(S.meta.analyses.map(a => a.measure))]; const nm = { RR: 'riesgo relativo (RR)', OR: 'odds ratio (OR)', RD: 'diferencia de riesgos (DR)', MD: 'diferencia de medias (DM)', SMD: 'diferencia de medias estandarizada (DME, g de Hedges)', HR: 'hazard ratio (HR)', OTHER: 'la medida reportada' };
      return ms.length ? `<p>Se utilizaron las siguientes medidas del efecto:${ms.map(m => nm[m]).join(', ')}, con sus intervalos de confianza del 95 %. ${ms.includes('SMD') ? 'Cuando los estudios midieron un mismo desenlace con instrumentos distintos se utilizó la DME (g de Hedges). ' : ''}Las medidas de razón se analizaron en escala logarítmica.</p>` : '<p>[Medida del efecto para cada desenlace, p. ej., RR para desenlaces dicotómicos y DM o DME para continuos].</p>'; }
    case 'met_sint': { const an = S.meta.analyses; const parts = [];
      if (an.length) { const rnd = an.some(a => a.model === 'random'); const meth = [...new Set(an.filter(a => a.model === 'random').map(a => a.method === 'REML' ? 'máxima verosimilitud restringida (REML)' : 'DerSimonian-Laird'))].join(' o ');
        parts.push(`<p>Se realizó un metaanálisis cuando al menos dos estudios eran suficientemente homogéneos en población, intervención y desenlace. Los efectos se combinaron mediante un modelo de efectos ${rnd ? 'aleatorios, estimando la varianza entre estudios (τ²) por ' + meth : 'fijos (método de la varianza inversa)'}${an.some(a => a.model === 'random' && a.hk) ? ', con intervalos de confianza de Hartung-Knapp-Sidik-Jonkman' : ''}. La heterogeneidad se evaluó con la prueba Q de Cochran (p < 0,10) y el estadístico I² (0–40 % poco importante, 30–60 % moderada, 50–90 % sustancial, 75–100 % considerable)${rnd ? ', y se calcularon intervalos de predicción del 95 %' : ''}. ${an.some(a => a.rows.some(r => (r.subgroup || '').trim())) ? 'Se exploraron las fuentes de heterogeneidad mediante análisis de subgrupos. ' : ''}La robustez de los resultados se evaluó con un análisis de sensibilidad excluyendo un estudio cada vez. Los análisis se realizaron con RevisaLab (versión ${REVISALAB_VERSION}).</p>`); }
      if (S.swim.outcomes.length) parts.push('<p>Para los desenlaces que no pudieron combinarse estadísticamente se realizó una síntesis sin metaanálisis siguiendo la guía SWiM (Synthesis Without Meta-analysis), mediante el conteo de votos según la dirección del efecto y la prueba de signos, presentada en un gráfico de dirección del efecto.</p>');
      return parts.join('') || '<p>[Métodos de síntesis: metaanálisis o síntesis narrativa estructurada (SWiM)].</p>'; }
    case 'met_pub': return '<p>Cuando se dispuso de al menos 10 estudios por desenlace, el riesgo de sesgo de publicación se evaluó mediante inspección visual del gráfico de embudo y la prueba de regresión de Egger (p < 0,10).</p>';
    case 'res_sint': { const out = []; S.meta.analyses.forEach(a => { const A = analyze(a); if (!A.P) return; const f = ensureFigFor('forest', a); out.push(`<p>${esc(metaSummaryText(a, A))}${A.sub ? ` La diferencia entre subgrupos fue ${A.sub.p < 0.05 ? 'significativa' : 'no significativa'} (${pf(A.sub.p)}).` : ''}${A.loo.length ? ` En el análisis de sensibilidad, la exclusión de cada estudio produjo estimaciones entre ${nf(Math.min(...A.loo.map(l => disp(a, l.r.mu))))} y ${nf(Math.max(...A.loo.map(l => disp(a, l.r.mu))))}.` : ''}</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`); });
      if (S.swim.outcomes.length) { const inc = includedRecords(); const f = S.figures.find(x => x.type === 'swim') || addFigure('swim'); out.push('<p>' + S.swim.outcomes.map((o, i) => { const v = inc.map(r => ((S.swim.cells || {})[r.id] || {})[o.id]).filter(Boolean); const up = v.filter(x => x === 'up').length, dn = v.filter(x => x === 'down').length; return `${i ? 'para' : 'Para'} ${esc(o.name.toLowerCase())}, ${up} de ${v.length} estudios mostraron un efecto favorable (prueba de signos ${pf(MATH.signTest(up, up + dn))})`; }).join('; ') + `.</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`); }
      return out.join('') || '<p>[Resultados de las síntesis]</p>'; }
    case 'res_pub': { const t = S.meta.analyses.map(a => { const A = analyze(a); if (!A.eg) return ''; const f = ensureFigFor('funnel', a); return `<p>Para ${esc(a.outcome.toLowerCase())}, la prueba de Egger ${A.eg.p < 0.1 ? 'sugirió asimetría del gráfico de embudo' : 'no mostró asimetría significativa'} (intercepto = ${nf(A.eg.b0)}; ${pf(A.eg.p)})${A.eg.n < 10 ? ', aunque con menos de 10 estudios su potencia es limitada' : ''}.</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; }).join(''); return t || '<p>[Evaluación del sesgo de notificación]</p>'; }
    case 'met_extr': return `<p>Se diseñó un formulario estandarizado de ${p.type === 'scr' ? 'representación (charting)' : 'extracción'} de datos, que se pilotó con [n] estudios. [Número de revisores] revisores extrajeron los datos de forma independiente y las discrepancias se resolvieron por consenso. Cuando la información era incompleta se contactó a los autores de los estudios.</p>`;
    case 'met_items': return `<p>Se extrajeron las siguientes variables de cada estudio:</p>${listHTML(['Autor y año de publicación', ...S.extractionFields.map(f => f.name)])}`;
    case 'met_sesgo': return tools.length ? `<p>El riesgo de sesgo / calidad metodológica de los estudios incluidos se evaluó con: ${tools.map(t => `${TOOLS[t].full} (${TOOLS[t].name}) para ${TOOLS[t].for.toLowerCase()}`).join('; ')}. [Número de revisores] revisores realizaron la evaluación de forma independiente y los desacuerdos se resolvieron por consenso. Los resultados se representaron gráficamente mediante diagramas de semáforo y resumen.</p>` : `<p>[Describa la herramienta de evaluación crítica utilizada, o justifique por qué no se realizó${p.type === 'scr' ? ' (opcional en revisiones de alcance según PRISMA-ScR)' : ''}].</p>`;
    case 'met_cert': return `<p>La certeza de la evidencia para cada desenlace se evaluó con el enfoque GRADE (Grading of Recommendations, Assessment, Development and Evaluation), considerando el riesgo de sesgo, la inconsistencia, la evidencia indirecta, la imprecisión y el sesgo de publicación, y se clasificó como alta, moderada, baja o muy baja.</p>`;
    case 'res_sel': { const f = ensureFig('prisma'); const reasons = Object.entries(st.reasons).map(([k, n]) => `${k.toLowerCase()} (n = ${n})`).join(', ');
      return `<p>La búsqueda identificó ${st.dbN + st.regN} registros en bases de datos y registros${st.other.n ? ` y ${st.other.n} mediante otros métodos` : ''}. Tras eliminar ${st.dups} duplicados${st.auto ? ` y ${st.auto} registros clasificados como no elegibles por automatización` : ''}, se cribaron ${st.screened} registros por título y resumen, de los cuales se excluyeron ${st.taExc}. Se buscaron ${st.sought} informes para su recuperación${st.notRetrieved ? `, de los cuales ${st.notRetrieved === 1 ? '1 no pudo recuperarse' : st.notRetrieved + ' no pudieron recuperarse'},` : ''} y se evaluaron ${st.assessed} a texto completo. Se excluyeron ${st.ftExc}${reasons ? ` por los siguientes motivos: ${esc(reasons)}` : ''}. Finalmente, se incluyeron ${st.included} estudios (figura PRISMA).</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; }
    case 'res_car': { const f = ensureFig('characteristics');
      return `<p>Los ${inc.length} estudios incluidos${years.length ? ` se publicaron entre ${Math.min(...years)} y ${Math.max(...years)}` : ''}.${count('pais') ? ` Por país: ${esc(count('pais'))}.` : ''}${count('diseno') ? ` Según el diseño: ${esc(count('diseno'))}.` : ''} Las características de cada estudio se resumen en la tabla.</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; }
    case 'res_sesgo': { if (!tools.length) return '<p>[Resultados de la evaluación crítica]</p>';
      return tools.map(t => { const ss = robStudies(t); const c = {}; ss.forEach(r => c[r.rob.overall] = (c[r.rob.overall] || 0) + 1); const f = ensureFig('rob_traffic', t);
        return `<p>De los ${ss.length} estudios evaluados con ${TOOLS[t].name}, ${Object.entries(c).map(([k, n]) => `${n} ${n === 1 ? 'presentó' : 'presentaron'} ${(OVERALL_LBL[k] || k).toLowerCase()}`).join(', ')}.</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; }).join(''); }
    case 'res_cert': { if (!S.grade.length) return '<p>[Certeza de la evidencia por desenlace]</p>'; const f = ensureFig('grade');
      return `<p>${S.grade.map(o => `Para ${esc(o.outcome.toLowerCase())}, la certeza de la evidencia fue ${gradeCertainty(o).txt.toLowerCase()}`).join('; ')}.</p><div class="figblock" data-fig="${f.id}"></div><p><br></p>`; }
    case 'o_fin': return '<p>Esta investigación no recibió financiación específica de agencias del sector público, comercial o sin ánimo de lucro. [O indique: financiador, número de subvención y papel del financiador].</p>';
    case 'o_coi': return '<p>Los autores declaran no tener conflictos de interés.</p>';
    case 'o_datos': return '<p>Las estrategias de búsqueda, el formulario de extracción, los datos extraídos y las evaluaciones del riesgo de sesgo están disponibles [en el material suplementario / en el repositorio OSF: enlace].</p>';
    case 'o_etica': return `<p>Al tratarse de una ${tipo} basada en datos previamente publicados, no se requirió la aprobación de un comité de ética ni consentimiento informado.</p>`;
    case 'o_contrib': { const names = (p.authors || '').split('\n').map(x => x.split(/[–\-|,]/)[0].trim()).filter(Boolean); const ini = names.map(n => n.split(' ').map(w => w[0]).join('.') + '.').join(', ') || '[iniciales]';
      return `<p>Conceptualización: ${ini}. Metodología: ${ini}. Búsqueda y curación de datos: ${ini}. Cribado y extracción: ${ini}. Análisis formal: ${ini}. Redacción – borrador original: ${ini}. Redacción – revisión y edición: ${ini}. Supervisión: [ ]. Todos los autores aprobaron la versión final.</p>`; }
    case 'o_ia': return '<p>Durante la preparación de este trabajo, los autores utilizaron [nombre de la herramienta] para [propósito, p. ej., mejorar la redacción]. Tras su uso, los autores revisaron y editaron el contenido según fue necesario y asumen plena responsabilidad del contenido de la publicación. [O bien: No se utilizaron herramientas de inteligencia artificial generativa].</p>';
  }
  return '';
}

/* ---------- Figuras: gestor ---------- */
function tableEditor(f, onDone) {
  let rows = JSON.parse(JSON.stringify(f.data || [['Columna 1', 'Columna 2'], ['', '']]));
  modal({ title: 'Editor de tabla', icon: 'grid-3x3', wide: true, body: `<label class="f">Título de la tabla</label><input class="inp" id="tCap" value="${esc(f.caption)}">
    <div class="row" style="margin:10px 0"><button class="btn sm" id="tAddR">${ic('plus')} Fila</button><button class="btn sm" id="tAddC">${ic('plus')} Columna</button><button class="btn sm" id="tDelR">${ic('minus')} Fila</button><button class="btn sm" id="tDelC">${ic('minus')} Columna</button><span class="sp"></span><button class="btn sm" id="tPaste">${ic('clipboard-paste')} Pegar desde Excel</button></div>
    <div class="tbl-wrap" id="tGrid" style="max-height:50vh"></div><div class="small muted" style="margin-top:6px">La primera fila es el encabezado. La tabla se ajusta automáticamente al ancho de página al exportar.</div>`,
    foot: `<button class="btn" data-x>Cancelar</button><button class="btn pri" id="tOk">${ic('save')} Guardar tabla</button>`,
    onMount: (m, close) => {
      const draw = () => { $('#tGrid', m).innerHTML = `<table class="tbl">${rows.map((r, i) => `<tr>${r.map((c, j) => `<td><input class="cell" data-i="${i}" data-j="${j}" value="${esc(c)}" style="${i === 0 ? 'font-weight:700' : ''}"></td>`).join('')}</tr>`).join('')}</table>`;
        $$('[data-i]', m).forEach(x => x.oninput = () => rows[+x.dataset.i][+x.dataset.j] = x.value); };
      draw();
      $('#tAddR', m).onclick = () => { rows.push(rows[0].map(() => '')); draw(); };
      $('#tAddC', m).onclick = () => { rows.forEach((r, i) => r.push(i ? '' : 'Nueva')); draw(); };
      $('#tDelR', m).onclick = () => { if (rows.length > 1) rows.pop(); draw(); };
      $('#tDelC', m).onclick = () => { if (rows[0].length > 1) rows.forEach(r => r.pop()); draw(); };
      $('#tPaste', m).onclick = () => { const t = prompt('Pega aquí las celdas copiadas de Excel/Sheets (separadas por tabulador):'); if (t) { rows = t.trim().split(/\r?\n/).map(l => l.split('\t')); const w = Math.max(...rows.map(r => r.length)); rows.forEach(r => { while (r.length < w) r.push(''); }); draw(); } };
      $('#tOk', m).onclick = () => { f.data = rows; f.caption = $('#tCap', m).value; save(); close(); onDone && onDone(); };
    } });
}
function figPanelHTML() {
  const nums = figureNumbers();
  const tools = [...new Set(includedRecords().filter(r => r.rob && r.rob.tool).map(r => r.rob.tool))];
  return `<div class="small muted" style="margin-bottom:8px">Haz clic en el texto donde quieras la figura/tabla y luego pulsa ${ic('corner-down-left')} <b>Insertar</b>. Las figuras automáticas se actualizan con tus datos.</div>
    ${S.figures.map(f => `<div class="fig-item"><div class="fi ${f.kind === 'table' ? 'c-teal' : 'c-pri'}">${ic(FIG_TYPES[f.type].icon)}</div><div class="ft"><b>${nums[f.id]}</b> · ${esc(f.caption)}</div>
      <button class="icon-btn" data-fins="${f.id}" title="Insertar en el texto">${ic('corner-down-left')}</button><button class="icon-btn" data-fed="${f.id}" title="Editar">${ic('pencil')}</button><button class="icon-btn" data-fdl="${f.id}" title="Eliminar">${ic('trash-2')}</button></div>`).join('') || '<div class="muted small">Aún no hay figuras ni tablas.</div>'}
    <hr class="sep"><div class="small" style="font-weight:600;margin-bottom:6px">Añadir</div>
    <div class="row" style="gap:6px">
      <button class="btn sm" data-fadd="image">${ic('image-plus')} Imagen</button><button class="btn sm" data-fadd="table">${ic('grid-3x3')} Tabla</button>
      ${!S.figures.find(f => f.type === 'prisma') ? `<button class="btn sm" data-fadd="prisma">${ic('workflow')} PRISMA</button>` : ''}
      ${!S.figures.find(f => f.type === 'characteristics') ? `<button class="btn sm" data-fadd="characteristics">${ic('table-2')} Características</button>` : ''}
      ${S.grade.length && !S.figures.find(f => f.type === 'grade') ? `<button class="btn sm" data-fadd="grade">${ic('gauge')} GRADE</button>` : ''}
      ${!S.figures.find(f => f.type === 'excluded') && uniqueRecords().some(r => r.ft === 'exclude') ? `<button class="btn sm" data-fadd="excluded">${ic('table-properties')} Excluidos</button>` : ''}
      ${S.project.translational && !S.figures.find(f => f.type === 'translational') ? `<button class="btn sm" data-fadd="translational">${ic('arrow-left-right')} Humano ↔ animal</button>` : ''}
      ${S.swim.outcomes.length && !S.figures.find(f => f.type === 'swim') ? `<button class="btn sm" data-fadd="swim">${ic('arrow-up-down')} SWiM</button>` : ''}
      ${S.meta.analyses.filter(a => !S.figures.find(f => f.type === 'forest' && f.analysis === a.id)).map(a => `<button class="btn sm" data-fadd="forest" data-an="${a.id}">${ic('bar-chart-horizontal')} Forest: ${esc(a.outcome.slice(0, 20))}</button>`).join('')}
      ${tools.filter(t => !S.figures.find(f => f.type === 'rob_traffic' && f.tool === t)).map(t => `<button class="btn sm" data-fadd="rob_traffic" data-tool="${t}">${ic('traffic-cone')} ${TOOLS[t].name}</button>`).join('')}
    </div>`;
}
function curChecklistKey() { const main = REVIEW_TYPES[S.project.type].checklist; const x = S.settings.extraChecklist; return x && CHECKLISTS[x] ? x : main; }
function ckOk(it) {
  if (it[4]) { const txt = it[3].map(id => htmlToText(S.manuscript[id] || '')).join(' '); return it[4].test(txt); }
  const anyCite = Object.values(S.manuscript).some(h => /class="cite"/.test(h || ''));
  return it[3].some(id => id === '__cites' ? anyCite : plainLen(S.manuscript[id]) > 30 || /figblock/.test(S.manuscript[id] || ''));
}
function checklistHTML() {
  const main = REVIEW_TYPES[S.project.type].checklist; const key = curChecklistKey(); const cl = CHECKLISTS[key];
  const ok = ckOk;
  const n = cl.items.filter(ok).length;
  return `<select class="inp" id="ckSel" style="margin-bottom:8px;font-size:12.5px">${[main, 'prismaabs', 'prismas'].filter((x, i, a) => a.indexOf(x) === i && (x !== 'prismaabs' || S.project.type !== 'nr')).map(k => `<option value="${k}" ${k === key ? 'selected' : ''}>${CHECKLISTS[k].name}${k === main ? ' (principal)' : ''}</option>`).join('')}</select>
    ${cl.extra ? `<div class="small muted" style="margin-bottom:6px">Comprobación orientativa: busca en el texto de las secciones indicadas las palabras que suelen reportar cada ítem.</div>` : ''}
    <div class="row"><b>${cl.name}</b><span class="sp"></span><a class="small" href="${cl.url}" target="_blank">oficial ${ic('external-link')}</a></div>
    <div class="row" style="margin:6px 0 10px"><div class="progress" style="flex:1"><div style="width:${Math.round(100 * n / cl.items.length)}%"></div></div><b class="small">${n}/${cl.items.length}</b></div>
    ${cl.items.map(it => `<div class="ck-item ${ok(it) ? 'ok' : 'no'}" data-jump="${it[3][0]}"><span class="ic">${ic(ok(it) ? 'check-circle-2' : 'circle')}</span><span class="n">${it[0]}</span><span><b>${esc(it[1])}</b><br><span class="muted">${esc(it[2])}</span></span></div>`).join('')}
    <button class="btn sm" id="ckExp" style="margin-top:10px">${ic('sheet')} Exportar lista de chequeo (CSV)</button>`;
}
function checklistRows(key) {
  const cl = CHECKLISTS[key || REVIEW_TYPES[S.project.type].checklist];
  const anyCite = Object.values(S.manuscript).some(h => /class="cite"/.test(h || ''));
  return [['Ítem', 'Sección/tema', 'Descripción', 'Ubicación en el manuscrito', '¿Reportado?'], ...cl.items.map(it => {
    const secs = it[3].filter(id => id !== '__cites').map(id => MS_SECTIONS.find(s => s.id === id)).filter(Boolean);
    const rep = ckOk(it);
    return [String(it[0]), it[1], it[2], secs.map(s => secTitle(s, S.project.type)).join('; ') || (it[3][0] === '__cites' ? 'A lo largo del texto' : ''), rep ? 'Sí' : 'No'];
  })];
}

function previewManuscript() {
  const w = window.open('', '_blank'); const nums = figureNumbers(); const order = citationOrder(); const type = S.project.type;
  const tmp = document.createElement('div');
  let body = '';
  MS_GROUPS.forEach(g => {
    const secs = sectionsFor(type).filter(s => s.g === g.id && plainLen(S.manuscript[s.id]) + (/figblock/.test(S.manuscript[s.id] || '') ? 1 : 0) > 0);
    if (!secs.length) return;
    if (g.id !== 'front') body += `<h2>${g.n}</h2>`;
    secs.forEach(s => {
      tmp.innerHTML = S.manuscript[s.id]; hydrateEditor(tmp, nums, order); $$('.del', tmp).forEach(d => d.remove());
      if (s.id === 'titulo') body += `<h1>${tmp.textContent}</h1>`;
      else if (s.id === 'palabras') body += `<p><b>Palabras clave:</b> ${tmp.innerHTML}</p>`;
      else body += `<h3>${secTitle(s, type)}</h3>${tmp.innerHTML}`;
    });
  });
  const refs = citedRefs();
  body += `<h2>Referencias</h2>` + (S.settings.citeStyle === 'vancouver' ? `<ol>${refs.map(r => `<li>${refHTML(r)}</li>`).join('')}</ol>` : refs.map(r => `<p style="padding-left:2em;text-indent:-2em">${refHTML(r)}</p>`).join(''));
  w.document.write(`<html><head><meta charset="utf-8"><title>${esc(S.project.title || 'Manuscrito')}</title><style>body{font-family:'Times New Roman',serif;max-width:800px;margin:40px auto;line-height:${S.settings.doubleSpace ? 2 : 1.5};font-size:12pt;padding:0 30px}h1{text-align:center;font-size:18pt}h2{font-size:14pt;margin-top:1.5em}h3{font-size:12pt}.figblock{text-align:center;margin:1em 0;page-break-inside:avoid}.figblock img{max-width:100%}.cap{font-size:10pt;text-align:left}table{border-collapse:collapse;width:100%;font-size:9pt;line-height:1.3}td,th{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}</style></head><body>${body}<script>document.title=document.title;<\/script></body></html>`);
  w.document.close();
}

TABS.push({
  id: 'manuscrito', n: 'Manuscrito', icon: 'pen-line', badge: () => { const t = sectionsFor(S.project.type).reduce((a, s) => a + wordCount(S.manuscript[s.id]), 0); return t ? (t > 999 ? (t / 1000).toFixed(1) + 'k' : t) : ''; },
  render(v) {
    const type = S.project.type; const secs = sectionsFor(type);
    const total = secs.reduce((a, s) => a + wordCount(S.manuscript[s.id]), 0);
    v.innerHTML = `<div class="page-h"><h2>${ic('pen-line')} Manuscrito · ${REVIEW_TYPES[type].name}</h2><span class="tag pri">${REVIEW_TYPES[type].guide}</span><span class="tag">${total} palabras</span><span class="sp"></span>
      <div class="seg"><button data-cs="apa" class="${S.settings.citeStyle === 'apa' ? 'on' : ''}">APA 7</button><button data-cs="vancouver" class="${S.settings.citeStyle === 'vancouver' ? 'on' : ''}">Vancouver</button></div>
      <button class="btn ghost" id="hints">${ic(MV.hints ? 'eye-off' : 'help-circle')} ${MV.hints ? 'Ocultar guías' : 'Mostrar guías'}</button>
      <button class="btn" id="prev">${ic('eye')} Vista previa / PDF</button>
      <button class="btn pri" id="expDocx">${ic('file-type-2')} Exportar Word</button>
      <button class="btn teal" id="expTex">${ic('file-code-2')} Exportar LaTeX</button>
      <button class="btn ghost" id="msVer" title="Guardar o restaurar versiones">${ic('history')}</button>
      <button class="btn" id="expSup" title="Estrategias de búsqueda, excluidos con motivo, extracción, sesgo, metaanálisis y lista de chequeo">${ic('folder-archive')} Material suplementario</button></div>
    ${journalBarHTML()}
    <div class="ms-layout">
      <div class="ms-outline card" style="padding:10px">${MS_GROUPS.map(g => { const ss = secs.filter(s => s.g === g.id); if (!ss.length) return ''; return `<div class="grp">${g.n}</div>${ss.map(s => `<a href="#" data-to="${s.id}"><span class="d ${plainLen(S.manuscript[s.id]) > 30 || /figblock/.test(S.manuscript[s.id] || '') ? 'ok' : ''}"></span>${esc(secTitle(s, type))}</a>`).join('')}`; }).join('')}
        <div class="grp">Final</div><a href="#" data-tab="referencias"><span class="d ok"></span>Referencias (${citedRefs().length})</a></div>
      <div id="secs">${MS_GROUPS.map(g => { const ss = secs.filter(s => s.g === g.id); if (!ss.length) return ''; return `<div class="ms-group-title">${ic(g.icon)} ${g.n}</div>${ss.map(s => `
        <div class="sec ${MV.hints ? 'showhint' : ''}" id="sec-${s.id}">
          <div class="sec-h">${ic('square-pen')}<span class="st">${esc(secTitle(s, type))}</span><span class="sp"></span>
            ${s.auto ? `<button class="btn sm" data-draft="${s.id}" title="Generar un borrador con los datos del proyecto">${ic('sparkles')} Borrador automático</button>` : ''}
            <button class="icon-btn" data-hint="${s.id}" title="¿Qué debe incluir?">${ic('help-circle')}</button></div>
          <div class="sec-hint">${ic('info')} ${esc(s.h)}</div>
          ${EXAMPLES[s.id] ? `<div class="sec-ex"><b>${ic('pen-tool')} Ejemplo de redacción:</b> ${EXAMPLES[s.id]} <button class="btn sm" data-ex="${s.id}" style="margin-left:6px">${ic('clipboard-paste')} Insertar ejemplo</button></div>` : ''}
          ${s.single ? '' : `<div class="toolbar">
            <button class="icon-btn" data-cmd="bold" title="Negrita">${ic('bold')}</button><button class="icon-btn" data-cmd="italic" title="Cursiva">${ic('italic')}</button><button class="icon-btn" data-cmd="underline" title="Subrayado">${ic('underline')}</button><button class="icon-btn" data-cmd="superscript" title="Superíndice">${ic('superscript')}</button>
            <span class="vsep"></span><button class="icon-btn" data-cmd="h4" title="Subtítulo">${ic('heading')}</button><button class="icon-btn" data-cmd="insertUnorderedList" title="Viñetas">${ic('list')}</button><button class="icon-btn" data-cmd="insertOrderedList" title="Numeración">${ic('list-ordered')}</button>
            <span class="vsep"></span><button class="btn sm ghost" data-cite="${s.id}">${ic('quote')} Citar</button><button class="btn sm ghost" data-insfig="${s.id}">${ic('image-plus')} Figura/Tabla</button>
            <span class="vsep"></span><button class="icon-btn" data-cmd="removeFormat" title="Quitar formato">${ic('remove-formatting')}</button></div>`}
          <div class="editor" contenteditable="true" data-sec="${s.id}" data-ph="Escribe aquí… (${esc(s.h.slice(0, 90))}…)">${S.manuscript[s.id] || ''}</div>
          <div class="sec-f"><span data-wc="${s.id}">${wordCount(S.manuscript[s.id])} palabras</span>${s.id === 'resumen' && journal().abs ? `<span class="${wordCount(S.manuscript.resumen) > journal().abs ? 'tag bad' : 'tag'}">límite ${journal().abs}</span>` : ''}<span>${(() => { const cl = CHECKLISTS[REVIEW_TYPES[type].checklist]; const it = cl.items.filter(i => i[3].includes(s.id)).map(i => i[0]); return it.length ? `${cl.name} ítem ${it.join(', ')}` : ''; })()}</span></div>
        </div>`).join('')}`; }).join('')}
        <div class="ms-group-title">${ic('quote')} Referencias</div>
        <div class="sec"><div class="sec-h">${ic('list-ordered')}<span class="st">Referencias (${S.settings.citeStyle === 'apa' ? 'APA 7' : 'Vancouver'}) · generadas automáticamente</span><span class="sp"></span><button class="btn sm" data-tab="referencias">${ic('settings-2')} Gestionar</button></div>
          <div style="padding:10px 14px;font-size:13px">${citedRefs().map((r, i) => `<div class="ref-item" style="padding:4px 0;border:0">${S.settings.citeStyle === 'vancouver' ? `<span class="rn">${i + 1}.</span>` : ''}<span class="rx">${refHTML(r)}</span></div>`).join('') || '<span class="muted">Inserta citas con el botón “Citar” para generar la lista.</span>'}</div></div>
      </div>
      <div class="ms-side card" style="padding:12px">
        <div class="seg" style="display:flex;margin-bottom:10px"><button data-side="check" class="${MV.side === 'check' ? 'on' : ''}" style="flex:1">${ic('list-checks')} Lista de chequeo</button><button data-side="figs" class="${MV.side === 'figs' ? 'on' : ''}" style="flex:1">${ic('images')} Figuras y tablas</button></div>
        <div id="sidePanel">${MV.side === 'check' ? checklistHTML() : figPanelHTML()}</div>
        <hr class="sep"><div class="small" style="font-weight:600">Formato de exportación</div>
        <label class="row small" style="margin-top:6px"><input type="checkbox" id="optDS" ${S.settings.doubleSpace ? 'checked' : ''}> Doble espacio</label>
        <label class="row small"><input type="checkbox" id="optLN" ${S.settings.lineNumbers ? 'checked' : ''}> Numeración de líneas</label>
        <label class="row small"><input type="checkbox" id="optCK" ${S.settings.appendChecklist !== false ? 'checked' : ''}> Anexar lista de chequeo</label>
        <label class="f">Fuente</label><select class="inp" id="optFont">${['Times New Roman', 'Arial', 'Calibri', 'Cambria', 'Georgia'].map(f => `<option ${f === S.settings.font ? 'selected' : ''}>${f}</option>`).join('')}</select>
      </div>
    </div>`;
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
    refreshAll();
    // eventos de editores
    $$('.editor', v).forEach(ed => {
      ed.oninput = () => persist(ed);
      ['keyup', 'mouseup', 'focus'].forEach(e => ed.addEventListener(e, () => { saveRange(ed); $$('.sec', v).forEach(s => s.classList.remove('focus')); ed.closest('.sec').classList.add('focus'); }));
      ed.addEventListener('blur', () => { persist(ed); });
      ed.addEventListener('paste', e => {
        e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain');
        const html = t.split(/\r?\n\r?\n|\r?\n/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');
        document.execCommand(ed.closest('.sec').querySelector('.toolbar') ? 'insertHTML' : 'insertText', false, ed.closest('.sec').querySelector('.toolbar') ? html : t.replace(/\s+/g, ' '));
      });
      ed.addEventListener('click', e => {
        const c = e.target.closest('.cite'); if (c) { citePicker(c); return; }
        const d = e.target.closest('.figblock .del'); if (d) { d.closest('.figblock').remove(); persist(ed); refreshAll(); }
      });
      ed.addEventListener('keydown', e => { if (ed.closest('.sec').querySelector('.toolbar') === null && e.key === 'Enter') e.preventDefault(); });
    });
    $$('[data-cmd]', v).forEach(b => b.onmousedown = e => {
      e.preventDefault(); const c = b.dataset.cmd;
      if (c === 'h4') { const cur = document.queryCommandValue('formatBlock'); document.execCommand('formatBlock', false, /h4/i.test(cur) ? 'p' : 'h4'); }
      else document.execCommand(c, false, null);
      const ed = b.closest('.sec').querySelector('.editor'); persist(ed);
    });
    $$('[data-cite]', v).forEach(b => b.onmousedown = e => { e.preventDefault(); const ed = $(`.editor[data-sec="${b.dataset.cite}"]`, v); if (MV.last !== ed) { MV.last = ed; MV.range = null; } citePicker(); });
    $$('[data-insfig]', v).forEach(b => b.onmousedown = e => { e.preventDefault(); const ed = $(`.editor[data-sec="${b.dataset.insfig}"]`, v); if (MV.last !== ed) { MV.last = ed; MV.range = null; } MV.side = 'figs'; $('#sidePanel').innerHTML = figPanelHTML(); $$('[data-side]').forEach(x => x.classList.toggle('on', x.dataset.side === 'figs')); bindSide(v); icons(); toast('Elige la figura o tabla en el panel derecho y pulsa Insertar', 'info'); });
    $$('[data-hint]', v).forEach(b => b.onclick = () => b.closest('.sec').classList.toggle('showhint'));
    $('#hints', v).onclick = () => { MV.hints = !MV.hints; render(); };
    $$('[data-draft]', v).forEach(b => b.onclick = () => {
      const id = b.dataset.draft; const ed = $(`.editor[data-sec="${id}"]`, v);
      const apply = mode => { const h = draft(id); if (mode === 'replace') ed.innerHTML = h; else ed.insertAdjacentHTML('beforeend', h); persist(ed); render(); setTimeout(() => { const s = $('#sec-' + id); s && s.scrollIntoView({ block: 'center' }); }, 50); toast('Borrador generado: revísalo y complétalo'); };
      if (plainLen(S.manuscript[id]) > 0) modal({ title: 'Borrador automático', icon: 'sparkles', body: '<p>Esta sección ya tiene texto. ¿Qué prefieres?</p>', foot: `<button class="btn" data-x>Cancelar</button><button class="btn" id="dApp">Añadir al final</button><button class="btn bad" id="dRep">Reemplazar</button>`, onMount: (m, close) => { $('#dApp', m).onclick = () => { close(); apply('append'); }; $('#dRep', m).onclick = () => { close(); apply('replace'); }; } });
      else apply('replace');
    });
    $$('[data-to]', v).forEach(a => a.onclick = e => { e.preventDefault(); $('#sec-' + a.dataset.to).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $$('[data-tab]', v).forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.tab); });
    $$('[data-cs]', v).forEach(b => b.onclick = () => { S.settings.citeStyle = b.dataset.cs; save(); render(); });
    $$('[data-side]', v).forEach(b => b.onclick = () => { MV.side = b.dataset.side; render(); });
    $('#prev', v).onclick = previewManuscript;
    const warnJ = () => { const w = journalWarnings(); if (w.length) toast('Revista ' + journal().n + ': ' + w.join(' · '), 'info'); };
    $('#expDocx', v).onclick = () => { warnJ(); exportDocx(); };
    $('#expTex', v).onclick = () => { warnJ(); exportLatex(); };
    $('#msVer', v).onclick = versionsModal;
    bindJournalBar(v);
    $$('[data-ex]', v).forEach(b => b.onclick = () => { const id = b.dataset.ex; const ed = $(`.editor[data-sec="${id}"]`, v); const ex = EXAMPLES[id]; if (ed.dataset.sec && MS_SECTIONS.find(x => x.id === id).single) ed.textContent = ex.replace(/<[^>]+>/g, ''); else ed.insertAdjacentHTML('beforeend', '<p>' + ex + '</p>'); persist(ed); toast('Ejemplo insertado: reemplaza los [corchetes] con tus datos'); });
    $('#expSup', v).onclick = () => exportSupplement();
    $('#optDS', v).onchange = e => { S.settings.doubleSpace = e.target.checked; save(); };
    $('#optLN', v).onchange = e => { S.settings.lineNumbers = e.target.checked; save(); };
    $('#optCK', v).onchange = e => { S.settings.appendChecklist = e.target.checked; save(); };
    $('#optFont', v).onchange = e => { S.settings.font = e.target.value; save(); };
    bindSide(v);
  }
});
function bindSide(v) {
  const sp = $('#sidePanel', v);
  $$('[data-jump]', sp).forEach(d => d.onclick = () => { const s = $('#sec-' + d.dataset.jump); if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'center' }); s.classList.add('showhint'); } });
  const ce = $('#ckExp', sp); if (ce) ce.onclick = () => download(`lista_chequeo_${slug(CHECKLISTS[curChecklistKey()].name)}.csv`, '\ufeff' + Papa.unparse(checklistRows(curChecklistKey())), 'text/csv;charset=utf-8');
  const cks = $('#ckSel', sp); if (cks) cks.onchange = () => { S.settings.extraChecklist = cks.value === REVIEW_TYPES[S.project.type].checklist ? '' : cks.value; save(); sp.innerHTML = checklistHTML(); bindSide(v); icons(); };
  $$('[data-fins]', sp).forEach(b => b.onmousedown = e => { e.preventDefault(); insertBlock(figBlock(b.dataset.fins)); });
  $$('[data-fdl]', sp).forEach(b => b.onclick = () => confirmBox('¿Eliminar esta figura/tabla? También se quitará del texto.', () => { const id = b.dataset.fdl; S.figures = S.figures.filter(f => f.id !== id); Object.keys(S.manuscript).forEach(k => S.manuscript[k] = (S.manuscript[k] || '').replace(new RegExp(`<div class="figblock" data-fig="${id}"></div>`, 'g'), '')); save(); render(); }));
  $$('[data-fed]', sp).forEach(b => b.onclick = () => {
    const f = S.figures.find(x => x.id === b.dataset.fed);
    if (f.type === 'table') return tableEditor(f, render);
    const n = prompt('Título / leyenda:', f.caption); if (n != null) { f.caption = n; save(); render(); }
  });
  $$('[data-fadd]', sp).forEach(b => b.onclick = () => {
    const t = b.dataset.fadd;
    if (t === 'image') return pickFile('image/*', false, async fs => { const d = await readFileAs(fs[0], 'dataurl'); const cap = prompt('Leyenda de la figura:', fs[0].name.replace(/\.\w+$/, '')) || ''; addFigure('image', { data: d, caption: cap }); render(); });
    if (t === 'table') { const f = addFigure('table', { data: [['Columna 1', 'Columna 2', 'Columna 3'], ['', '', '']] }); return tableEditor(f, render); }
    if (t === 'forest') { const an = S.meta.analyses.find(a => a.id === b.dataset.an); addFigure('forest', { analysis: an.id, caption: `Forest plot del efecto sobre ${an.outcome} (${an.measure}).` }); return render(); }
    addFigure(t, b.dataset.tool ? { tool: b.dataset.tool } : {}); render();
  });
}
