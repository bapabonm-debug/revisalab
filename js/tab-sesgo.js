/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 5: Riesgo de sesgo, lectura crítica y GRADE ===== */
const BV = { sub: 'eval', cur: null };

function robForm(r) {
  const rob = r.rob || {}; const tool = TOOLS[rob.tool];
  const sug = suggestTool(r);
  let h = `<div class="row" style="margin-bottom:6px"><div style="flex:1"><label class="f">Herramienta de evaluación</label>
    <select class="inp" id="toolSel"><option value="">— Selecciona la herramienta —</option>${Object.entries(TOOLS).map(([k, t]) => `<option value="${k}" ${k === rob.tool ? 'selected' : ''}>${t.name} — ${t.for}${k === sug ? ' (sugerida)' : ''}</option>`).join('')}</select></div>
    ${sug && !rob.tool ? `<button class="btn teal" id="useSug" style="margin-top:22px">${ic('sparkles')} Usar ${TOOLS[sug].name}</button>` : ''}</div>`;
  if (!tool) return h + `<div class="empty">${ic('shield-question')}<div>Elige la herramienta según el diseño del estudio. Consulta la <a href="#" id="toLib">biblioteca de herramientas</a>.</div></div>`;
  h += `<div class="small muted" style="margin-bottom:6px">${esc(tool.full)} · <a href="${tool.url}" target="_blank">Guía oficial ${ic('external-link')}</a>${r.pdf ? ` · <a href="#" data-robpdf="${r.id}">${ic('file-text')} Abrir PDF y citar texto de apoyo</a>` : ''}</div>`;
  tool.items.forEach(it => {
    const judg = it.two ? J_NOS2 : tool.judg;
    const val = (rob.answers || {})[it.id];
    h += `<div class="q-row"><div class="qt">${esc(it.q)}</div>${it.h ? `<div class="qh">${esc(it.h)}</div>` : ''}
      <div class="judg">${judg.map(([k, l]) => `<label><input type="radio" name="q_${it.id}" value="${k}" ${val === k ? 'checked' : ''}><span class="${k.replace('2', '')}">${l}</span></label>`).join('')}</div>
      <input class="inp" data-just="${it.id}" placeholder="Justificación / cita textual de apoyo (opcional)" value="${esc((rob.notes || {})[it.id] || '')}" style="margin-top:6px;font-size:12.5px"></div>`;
  });
  const auto = tool.overall(rob.answers || {});
  const score = tool.kind === 'stars' ? ` · ${nosScore(rob.answers)}/9 estrellas` : tool.kind === 'checklist' ? ` · ${Object.values(rob.answers || {}).filter(x => x === 'yes').length}/${tool.items.length} “Sí”` : '';
  h += `<div class="card" style="margin-top:14px;background:#f8f9fd;box-shadow:none"><div class="row"><b>Juicio global</b><span class="tag ${OVERALL_TAG[rob.overall] || ''}">${OVERALL_LBL[rob.overall] || 'Pendiente'}</span><span class="small muted">Automático: ${OVERALL_LBL[auto] || '—'}${score}</span></div>
    <label class="f">Ajustar manualmente (si procede)</label><select class="inp" id="ovSel" style="max-width:320px"><option value="">Usar juicio automático</option>${Object.entries(OVERALL_LBL).map(([k, l]) => `<option value="${k}" ${rob.overrideOverall === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label class="f">Comentario general</label><textarea class="inp" id="robNote">${esc(rob.comment || '')}</textarea></div>`;
  return h;
}

function libraryHTML() {
  const groups = [
    ['Ensayos clínicos aleatorizados', ['rob2', 'casp_rct']], ['Estudios no aleatorizados de intervención', ['robinsi']],
    ['Observacionales (cohortes, casos y controles)', ['nos_cohort', 'nos_cc', 'casp_cohort']], ['Transversales y prevalencia', ['jbi_cross', 'jbi_prev']],
    ['Precisión diagnóstica', ['quadas2']], ['Cualitativos', ['casp_qual']], ['Reportes / series de casos', ['jbi_case']], ['Métodos mixtos', ['mmat']], ['Revisiones sistemáticas', ['amstar2', 'casp_sr']]];
  return `<div class="card"><h3>${ic('book-marked')} ¿Qué herramienta uso?</h3><div class="small muted">Selecciona la herramienta según el diseño de cada estudio incluido. En revisiones de alcance la evaluación crítica es opcional; en narrativas se recomienda SANRA para el manuscrito.</div></div>
  ${groups.map(([g, ids]) => `<h4 style="margin:16px 0 8px">${g}</h4><div class="grid g3">${ids.map(id => { const t = TOOLS[id]; return `<div class="tool-card"><div class="tn">${ic(t.icon)} ${t.name}</div><div class="small">${esc(t.full)}</div><div class="small muted">${t.items.length} ${t.kind === 'domain' ? 'dominios' : 'ítems'} · ${t.for}</div><div class="row" style="margin-top:auto"><a class="btn sm" href="${t.url}" target="_blank">${ic('external-link')} Oficial</a><button class="btn sm" data-print="${id}">${ic('printer')} Formulario</button></div></div>`; }).join('')}</div>`).join('')}
  <div class="card" style="margin-top:16px"><h3>${ic('link')} Otros recursos</h3><div class="row">
    <a class="btn" target="_blank" href="https://www.equator-network.org/">${ic('compass')} EQUATOR Network</a>
    <a class="btn" target="_blank" href="https://www.gradeworkinggroup.org/">${ic('gauge')} GRADE</a>
    <a class="btn" target="_blank" href="https://gdt.gradepro.org/">${ic('table')} GRADEpro GDT</a>
    <a class="btn" target="_blank" href="https://redcaspe.org/materiales/">${ic('clipboard-check')} CASPe (español)</a>
    <a class="btn" target="_blank" href="https://training.cochrane.org/handbook">${ic('book-open')} Manual Cochrane</a>
    <a class="btn" target="_blank" href="https://jbi-global-wiki.refined.site/space/MANUAL">${ic('book-open')} Manual JBI</a>
    <a class="btn" target="_blank" href="https://mcguinlu.shinyapps.io/robvis/">${ic('traffic-cone')} robvis</a></div></div>`;
}
function printTool(id) {
  const t = TOOLS[id]; const w = window.open('', '_blank');
  w.document.write(`<html><head><title>${t.name}</title><style>body{font-family:Arial;padding:30px;max-width:800px;margin:auto}td,th{border:1px solid #999;padding:8px;vertical-align:top}table{border-collapse:collapse;width:100%}</style></head><body>
  <h2>${t.full}</h2><p>Estudio: ______________________________ Evaluador: ______________ Fecha: ________</p>
  <table><tr><th>#</th><th>Ítem</th><th>${t.judg.map(j => j[1]).join(' / ')}</th><th>Justificación</th></tr>${t.items.map((i, k) => `<tr><td>${i.id}</td><td>${i.q}${i.h ? `<br><small>${i.h}</small>` : ''}</td><td style="width:140px"></td><td style="width:200px"></td></tr>`).join('')}</table>
  <p><b>Juicio global:</b> ______________________</p><p><small>Fuente: ${t.url}</small></p><script>print()<\/script></body></html>`);
}

function gradeHTML() {
  return `<div class="card"><h3>${ic('gauge')} Certeza de la evidencia (GRADE) · tabla de resumen de hallazgos</h3>
    <div class="small muted" style="margin-bottom:10px">La certeza parte de <b>Alta</b> para ECA y <b>Baja</b> para estudios observacionales; disminuye por cada dominio grave (−1) o muy grave (−2) y puede aumentar (efecto grande, dosis-respuesta, confusión residual).</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Desenlace</th><th>Nº estudios</th><th>Participantes</th><th>Diseño</th>${GRADE_DOMAINS.map(d => `<th>${d.n}</th>`).join('')}<th>Aumentar</th><th>Efecto (IC 95%)</th><th>Certeza</th><th></th></tr></thead><tbody>
    ${S.grade.map((o, i) => { const c = gradeCertainty(o); return `<tr>
      <td><input class="cell" data-g="${i}" data-f="outcome" value="${esc(o.outcome)}"></td><td><input class="cell" data-g="${i}" data-f="k" value="${esc(o.k || '')}" style="min-width:60px"></td><td><input class="cell" data-g="${i}" data-f="n" value="${esc(o.n || '')}" style="min-width:70px"></td>
      <td><select class="inp" data-g="${i}" data-f="design"><option value="rct" ${o.design === 'rct' ? 'selected' : ''}>ECA</option><option value="obs" ${o.design === 'obs' ? 'selected' : ''}>Observacional</option></select></td>
      ${GRADE_DOMAINS.map(d => `<td><select class="inp" data-g="${i}" data-f="${d.id}"><option value="0" ${!+o[d.id] ? 'selected' : ''}>No grave</option><option value="1" ${+o[d.id] === 1 ? 'selected' : ''}>Grave −1</option><option value="2" ${+o[d.id] === 2 ? 'selected' : ''}>Muy grave −2</option></select></td>`).join('')}
      <td><select class="inp" data-g="${i}" data-f="up"><option value="0">0</option><option value="1" ${+o.up === 1 ? 'selected' : ''}>+1</option><option value="2" ${+o.up === 2 ? 'selected' : ''}>+2</option></select></td>
      <td><input class="cell" data-g="${i}" data-f="effect" value="${esc(o.effect || '')}" placeholder="RR 0,75 (0,60–0,93)"></td>
      <td><span class="tag ${['bad', 'warn', 'info', 'ok'][c.lvl]}" style="font-size:12px">${c.sym} ${c.txt}</span></td>
      <td><button class="icon-btn" data-gdel="${i}">${ic('trash-2')}</button></td></tr>`; }).join('')}</tbody></table></div>
    <div class="row" style="margin-top:10px"><button class="btn" id="gAdd">${ic('plus')} Añadir desenlace</button><span class="sp"></span><button class="btn pri" id="gMs">${ic('file-plus-2')} Añadir tabla al manuscrito</button></div></div>`;
}

TABS.push({
  id: 'sesgo', n: 'Sesgo y lectura crítica', icon: 'shield-check', badge: () => { const n = includedRecords().length; return n ? `${stats().robDone}/${n}` : ''; },
  render(v) {
    const inc = includedRecords();
    let cur = inc.find(r => r.id === BV.cur) || inc[0]; BV.cur = cur && cur.id;
    const usedTools = [...new Set(inc.filter(r => r.rob && r.rob.tool).map(r => r.rob.tool))];
    v.innerHTML = `<div class="page-h"><h2>${ic('shield-check')} Riesgo de sesgo y evaluación crítica</h2><span class="sp"></span>
      <div class="seg"><button data-sub="eval" class="${BV.sub === 'eval' ? 'on' : ''}">${ic('clipboard-pen')} Evaluar estudios</button><button data-sub="plots" class="${BV.sub === 'plots' ? 'on' : ''}">${ic('traffic-cone')} Gráficos</button>${S.project.type === 'sr' ? `<button data-sub="grade" class="${BV.sub === 'grade' ? 'on' : ''}">${ic('gauge')} GRADE</button>` : ''}<button data-sub="lib" class="${BV.sub === 'lib' ? 'on' : ''}">${ic('library')} Herramientas</button></div></div>
      <div id="bsub"></div>`;
    $$('[data-sub]', v).forEach(b => b.onclick = () => { BV.sub = b.dataset.sub; render(); });
    const sub = $('#bsub', v);
    if (BV.sub === 'lib') { sub.innerHTML = libraryHTML(); $$('[data-print]', sub).forEach(b => b.onclick = () => printTool(b.dataset.print)); return; }
    if (BV.sub === 'grade') {
      sub.innerHTML = gradeHTML();
      $$('[data-g]', sub).forEach(i => i.onchange = () => { S.grade[+i.dataset.g][i.dataset.f] = i.value; save(); if (i.tagName === 'SELECT') render(); });
      $$('[data-gdel]', sub).forEach(b => b.onclick = () => { S.grade.splice(+b.dataset.gdel, 1); save(); render(); });
      $('#gAdd', sub).onclick = () => { S.grade.push({ outcome: 'Nuevo desenlace', design: 'rct', k: '', n: '', rob: 0, inc: 0, ind: 0, imp: 0, pub: 0, up: 0, effect: '' }); save(); render(); };
      $('#gMs', sub).onclick = () => { if (!S.figures.find(f => f.type === 'grade')) addFigure('grade'); toast('Tabla GRADE disponible en el manuscrito'); go('manuscrito'); };
      return;
    }
    if (!inc.length) { sub.innerHTML = `<div class="card empty">${ic('shield-question')}<div>Aún no hay estudios incluidos. Completa el cribado a texto completo.</div><button class="btn pri" style="margin-top:10px" id="goScr">${ic('arrow-right')} Ir a cribado</button></div>`; $('#goScr', sub).onclick = () => go('cribado'); return; }
    if (BV.sub === 'plots') {
      sub.innerHTML = usedTools.length ? usedTools.map(t => `<div class="card"><h3>${ic(TOOLS[t].icon)} ${TOOLS[t].name} <span class="tag">${robStudies(t).length} estudios</span><span class="sp"></span>
        <button class="btn sm" data-fig="rob_traffic" data-tool="${t}">${ic('file-plus-2')} Semáforo al manuscrito</button><button class="btn sm" data-fig="rob_summary" data-tool="${t}">${ic('file-plus-2')} Resumen al manuscrito</button><button class="btn sm" data-fig="rob_table" data-tool="${t}">${ic('table')} Tabla al manuscrito</button>
        <button class="btn sm" data-png="${t}">${ic('image-down')} PNG</button></h3>
        <div class="prisma-wrap" style="margin-bottom:10px">${robTrafficSVG(t)}</div><div class="prisma-wrap">${robSummarySVG(t)}</div></div>`).join('')
        : `<div class="card empty">${ic('traffic-cone')}<div>Evalúa al menos un estudio para generar los gráficos.</div></div>`;
      $$('[data-fig]', sub).forEach(b => b.onclick = () => { const ex = S.figures.find(f => f.type === b.dataset.fig && f.tool === b.dataset.tool); if (!ex) addFigure(b.dataset.fig, { tool: b.dataset.tool }); toast('Añadido a las figuras/tablas del manuscrito'); });
      $$('[data-png]', sub).forEach(b => b.onclick = async () => { const t = b.dataset.png; for (const [n, s] of [['semaforo', robTrafficSVG(t)], ['resumen', robSummarySVG(t)]]) { const p = await svgToPng(s, 3); download(`${TOOLS[t].name}_${n}.png`, new Blob([dataUrlToBytes(p.dataUrl)], { type: 'image/png' })); } });
      return;
    }
    sub.innerHTML = `<div class="grid" style="grid-template-columns:300px minmax(0,1fr);align-items:start">
      <div class="card study-list" style="max-height:75vh;overflow:auto"><h3>${ic('list')} Estudios incluidos (${inc.length})</h3>
        ${inc.map(r => `<div class="st ${r.id === cur.id ? 'on' : ''}" data-st="${r.id}"><div style="font-weight:600;font-size:13px">${esc(studyLabel(r))}</div><div class="small muted">${esc(r.title.slice(0, 80))}</div>
          <div class="row" style="margin-top:4px;gap:4px">${r.rob && r.rob.tool ? `<span class="tag">${TOOLS[r.rob.tool].name}</span>` : '<span class="tag">Sin evaluar</span>'}${r.rob && r.rob.overall ? `<span class="tag ${OVERALL_TAG[r.rob.overall]}">${OVERALL_LBL[r.rob.overall].split(' /')[0]}</span>` : ''}</div></div>`).join('')}</div>
      <div class="card"><div class="row"><h3 style="margin:0">${ic('file-search')} ${esc(studyLabel(cur))}</h3><span class="sp"></span>${cur.pdf ? `<button class="btn sm" id="bPdf">${ic('file-text')} Abrir PDF</button>` : ''}</div>
        <div class="small" style="margin:6px 0 10px">${esc(cur.title)} <i class="muted">${esc(cur.journal)}</i></div>
        <div id="robForm">${robForm(cur)}</div></div></div>`;
    $$('[data-st]', sub).forEach(d => d.onclick = () => { BV.cur = d.dataset.st; render(); });
    const bp = $('#bPdf', sub); if (bp) bp.onclick = () => openPdf(cur);
    $$('[data-robpdf]', sub).forEach(a => a.onclick = e => { e.preventDefault(); openPdf(cur); });
    const setTool = t => { cur.rob = { tool: t, answers: {}, notes: {}, overall: '', comment: '' }; save(); render(); };
    $('#toolSel', sub).onchange = e => { if (cur.rob && Object.keys(cur.rob.answers || {}).length) confirmBox('Cambiar de herramienta borrará las respuestas actuales.', () => setTool(e.target.value)); else setTool(e.target.value); };
    const us = $('#useSug', sub); if (us) us.onclick = () => setTool(suggestTool(cur));
    const tl = $('#toLib', sub); if (tl) tl.onclick = e => { e.preventDefault(); BV.sub = 'lib'; render(); };
    if (!cur.rob || !TOOLS[cur.rob.tool]) return;
    const rob = cur.rob; const tool = TOOLS[rob.tool];
    const recompute = () => { rob.overall = rob.overrideOverall || tool.overall(rob.answers); save(); };
    $$('input[type=radio]', sub).forEach(i => i.onchange = () => { rob.answers[i.name.slice(2)] = i.value; recompute(); render(); });
    $$('[data-just]', sub).forEach(i => i.oninput = () => { rob.notes = rob.notes || {}; rob.notes[i.dataset.just] = i.value; save(); });
    $('#ovSel', sub).onchange = e => { rob.overrideOverall = e.target.value; recompute(); render(); };
    $('#robNote', sub).oninput = e => { rob.comment = e.target.value; save(); };
  }
});
