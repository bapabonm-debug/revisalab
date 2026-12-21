/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 3: Cribado (título/resumen y texto completo) ===== */
const CV = { filter: 'pending', idx: 0, cur: null, q: '', tag: '', sort: 'orig', lastT: 0 };

function highlight(text) {
  let h = esc(text || '');
  const mk = (terms, cls) => terms.filter(t => t.trim().length > 1).forEach(t => {
    const re = new RegExp('(' + t.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '\\w*') + ')', 'gi');
    h = h.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, txt) => tag ? tag : txt.replace(re, `<mark class="${cls}">$1</mark>`));
  });
  mk(S.project.hlInclude, 'inc'); mk(S.project.hlExclude, 'exc');
  return h;
}
function screenPool(stage) {
  const u = uniqueRecords();
  return stage === 'ta' ? u : u.filter(r => r.ta === 'include');
}
const decKey = stage => stage === 'ta' ? 'ta' : 'ft';

TABS.push({
  id: 'cribado', n: 'Cribado', icon: 'filter', badge: () => { const s = stats(); const n = s.taPending + s.ftPending; return n || ''; },
  render(v) {
    const stage = S.screenStage; const k = decKey(stage);
    const pool = screenPool(stage);
    const ST = S.settings; const dual = ST.dualReview; const A = ST.activeReviewer || 0; const RV = ST.reviewers;
    const mine = r => k === 'ta' && r.auto ? 'exclude' : dual ? (((r.votes || {})[k] || {})[A] || null) : r[k];
    const other = r => (((r.votes || {})[k] || {})[1 - A] || null);
    const counts = { pending: pool.filter(r => !mine(r)).length, include: pool.filter(r => mine(r) === 'include').length, exclude: pool.filter(r => mine(r) === 'exclude').length, maybe: pool.filter(r => mine(r) === 'maybe').length, notretrieved: pool.filter(r => mine(r) === 'notretrieved').length, conflict: dual ? pool.filter(r => isConflict(r, k)).length : 0 };
    if (!dual && CV.filter === 'conflict') CV.filter = 'pending';
    let list = pool.filter(r => CV.filter === 'all' ? true : CV.filter === 'pending' ? !mine(r) : CV.filter === 'conflict' ? isConflict(r, k) : mine(r) === CV.filter);
    const KS = dual ? kappaStats(k) : null;
    const lbl = { include: 'Incluir', exclude: 'Excluir', maybe: 'Dudoso', notretrieved: 'No recuperado' };
    if (CV.q) list = list.filter(r => (r.title + ' ' + r.abstract + ' ' + r.authors.join(' ')).toLowerCase().includes(CV.q.toLowerCase()));
    if (CV.tag) list = list.filter(r => CV.tag === '__none' ? !(r.tags || []).length : (r.tags || []).includes(CV.tag));
    const RS = new Map(pool.map(r => [r.id, relScore(r)]));
    const smart = CV.sort === 'ia' && stage === 'ta'; const slot = prioSlot(); let trained = false;
    if (smart) {
      const R = prioReady(prioLabels(pool, slot)) && PR.rank[slot]; trained = !!R;
      list = [...list].sort(R ? (a, b) => (R.map.get(b.id) ?? -9) - (R.map.get(a.id) ?? -9) : (a, b) => RS.get(b.id) - RS.get(a.id));
      prioUpdate(pool, slot, err => { // al terminar de aprender, reordena sin interrumpir a quien escribe
        if (err) { CV.sort = 'rel'; toast('No se pudo usar el orden inteligente; se ordena por palabras clave', 'err'); }
        if (S.tab === 'cribado' && !$('.modal-bg') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) render();
      });
    }
    if (CV.sort === 'rel') list = [...list].sort((a, b) => RS.get(b.id) - RS.get(a.id)); else if (CV.sort === 'year') list = [...list].sort((a, b) => String(b.year).localeCompare(String(a.year)));
    let cur = list.find(r => r.id === CV.cur) || list[0];
    CV.cur = cur ? cur.id : null;
    const myReason = !cur ? '' : dual ? (((cur.votes || {}).ftReason || {})[A] || '') : cur.ftReason;
    const done = pool.length - counts.pending;
    const pct = pool.length ? Math.round(100 * done / pool.length) : 0;
    const tips = stage === 'ta'
      ? ['Sé inclusivo: ante la duda, marca “Dudoso” o “Incluir” y decide a texto completo.', 'Evalúa solo frente a tus criterios de elegibilidad, no la calidad del estudio.', 'Idealmente dos revisores independientes (calcula kappa de Cohen).']
      : ['Adjunta el PDF y lee métodos y resultados.', 'Registra un único motivo principal de exclusión: alimentará el diagrama PRISMA.', 'Marca “No recuperado” si no conseguiste el texto completo tras contactar a los autores.'];
    v.innerHTML = `
    <div class="page-h"><h2>${ic('filter')} Cribado y selección</h2><span class="sp"></span>
      ${stage === 'ft' ? `<button class="btn" id="ftOA" title="Busca versiones en acceso abierto (OpenAlex/Unpaywall, PubMed Central) y exporta la lista de PDF pendientes">${ic('lock-open')} Texto completo</button>` : ''}
      ${stage === 'ft' ? `<button class="btn" id="exclTbl" title="Lista de estudios excluidos a texto completo con su motivo (AMSTAR 2, ítem 7)">${ic('table-properties')} Tabla de excluidos al manuscrito</button>` : ''}
      <div class="seg"><button data-stage="ta" class="${stage === 'ta' ? 'on' : ''}">${ic('text')} Fase 1 · Título y resumen</button><button data-stage="ft" class="${stage === 'ft' ? 'on' : ''}">${ic('file-search')} Fase 2 · Texto completo</button></div></div>
    <div class="card" style="padding:12px 16px"><div class="row">
        <label class="row small nowrap" title="Dos revisores independientes cribando a ciegas"><input type="checkbox" id="dualOn" ${dual ? 'checked' : ''}> ${ic('users')} <b>Dos revisores</b></label>
        ${dual ? `<div class="seg">${RV.map((n, i) => `<button data-rv="${i}" class="${A === i ? 'on' : ''}">${ic('user')} ${esc(n)}</button>`).join('')}</div>
          <button class="btn sm ghost" id="rvNames">${ic('pencil')} Nombres</button>
          <button class="btn sm" id="rvSync" title="Cada revisor criba en su propio equipo e intercambian archivos">${ic('arrow-left-right')} Equipos separados</button>
          <label class="row small nowrap"><input type="checkbox" id="blindOn" ${ST.blind ? 'checked' : ''}> Ciego (ocultar decisiones del otro revisor)</label>
          <span class="sp"></span>
          ${KS && KS.n ? `<span class="tag ${KS.kappa >= .6 ? 'ok' : KS.kappa >= .4 ? 'warn' : 'bad'}" style="font-size:12.5px" title="Kappa de Cohen sobre ${KS.n} registros evaluados por ambos">κ = ${nf(KS.kappa, 2)} (${KS.lbl}) · acuerdo ${nf(KS.po * 100, 1)} % · n = ${KS.n}</span>` : '<span class="small muted">El kappa aparecerá cuando ambos revisores evalúen registros.</span>'}
          ${counts.conflict ? `<button class="btn sm warn" id="goConf">${ic('swords')} ${counts.conflict} conflictos</button>` : ''}`
        : `<span class="small muted">Actívalo para cribado independiente por pares, resolución de conflictos y kappa de Cohen (recomendado por PRISMA y AMSTAR 2).</span>`}
      </div></div>
    <div class="card" style="padding:12px 16px"><div class="row"><b>${dual ? esc(RV[A]) + ': ' : ''}${done} de ${pool.length} evaluados</b><div class="progress" style="flex:1;min-width:200px"><div style="width:${pct}%"></div></div><b>${pct}%</b>
      <span class="tag">${ic('clock')} Pendientes ${counts.pending}</span><span class="tag ok">${ic('check')} Incluidos ${counts.include}</span><span class="tag bad">${ic('x')} Excluidos ${counts.exclude}</span>${stage === 'ta' ? `<span class="tag warn">${ic('help-circle')} Dudosos ${counts.maybe}</span>` : `<span class="tag">${ic('file-x')} No recuperados ${counts.notretrieved}</span>`}</div></div>
    ${smart && pool.length ? prioPanel(pool, trained) : ''}
    ${!pool.length ? `<div class="card empty">${ic(stage === 'ta' ? 'inbox' : 'file-search')}<div>${stage === 'ta' ? 'No hay registros únicos para cribar. Importa datos primero.' : 'Aún no hay registros incluidos en la fase 1.'}</div><button class="btn pri" style="margin-top:10px" data-go="${stage === 'ta' ? 'datos' : 'cribado'}" ${stage === 'ft' ? 'data-stage2="ta"' : ''}>${ic('arrow-right')} ${stage === 'ta' ? 'Ir a Datos crudos' : 'Ir a la fase 1'}</button></div>` : `
    <div class="scr-layout">
      <div>
        <div class="card"><h3>${ic('list-checks')} Criterios</h3>
          <div class="small" style="font-weight:600;color:var(--ok)">Inclusión</div>
          <ul class="small" style="padding-left:18px;margin:4px 0 10px">${S.project.inclusion.map(c => `<li>${esc(c)}</li>`).join('') || '<li class="muted">Defínelos en “Proyecto y guía”</li>'}</ul>
          <div class="small" style="font-weight:600;color:var(--bad)">Exclusión</div>
          <ul class="small" style="padding-left:18px;margin:4px 0">${S.project.exclusion.map(c => `<li>${esc(c)}</li>`).join('') || '<li class="muted">—</li>'}</ul>
          ${S.project.question ? `<hr class="sep"><div class="small"><b>Pregunta:</b> ${esc(S.project.question)}</div>` : ''}
        </div>
        <div class="card"><h3>${ic('lightbulb')} Consejos</h3><ul class="small" style="padding-left:18px;margin:0;line-height:1.55">${tips.map(t => `<li>${t}</li>`).join('')}</ul>
          <hr class="sep"><div class="small"><b>Atajos:</b><br><span class="kbd">I</span> incluir · <span class="kbd">E</span> excluir · ${stage === 'ta' ? '<span class="kbd">D</span> dudoso' : '<span class="kbd">N</span> no recuperado'} · <span class="kbd">→</span> siguiente · <span class="kbd">←</span> anterior</div></div>
        ${stage === 'ta' && counts.maybe ? `<button class="btn warn" id="maybeAll" style="width:100%">${ic('arrow-right-circle')} Pasar ${counts.maybe} dudosos a texto completo</button>` : ''}
      </div>
      <div>
        ${cur ? `<div class="rec-card">
          <div class="row"><span class="tag">${esc(cur.source)}</span>${cur.year ? `<span class="tag info">${esc(cur.year)}</span>` : ''}${mine(cur) ? `<span class="tag ${mine(cur) === 'include' ? 'ok' : mine(cur) === 'exclude' ? 'bad' : 'warn'}">${dual ? esc(RV[A]) + ': ' : ''}${lbl[mine(cur)]}</span>` : ''}${dual && other(cur) && (!ST.blind || mine(cur)) ? `<span class="tag">${esc(RV[1 - A])}: ${lbl[other(cur)]}</span>` : ''}${k === 'ta' && cur.auto ? '<span class="tag">Sin revisar: cerrado por la regla de parada</span>' : ''}${dual && cur[k] && !cur.auto ? `<span class="tag pri">Final: ${lbl[cur[k]]}</span>` : ''}<span class="sp"></span>
            <span class="small muted">${list.indexOf(cur) + 1} / ${list.length}</span>
            <button class="icon-btn" id="prevR">${ic('chevron-left')}</button><button class="icon-btn" id="nextR">${ic('chevron-right')}</button></div>
          <div class="rt">${highlight(cur.title)}</div>
          <div class="meta">${esc(cur.authors.slice(0, 8).join('; '))}${cur.authors.length > 8 ? ' et al.' : ''}</div>
          <div class="meta" style="margin-top:3px"><i>${esc(cur.journal)}</i>${cur.volume ? ` · ${esc(cur.volume)}` : ''}${cur.issue ? `(${esc(cur.issue)})` : ''}${cur.pages ? `:${esc(cur.pages)}` : ''}
            ${cur.doi ? ` · <a href="https://doi.org/${esc(cur.doi)}" target="_blank">doi:${esc(cur.doi)}</a>` : ''}${cur.pmid ? ` · <a href="https://pubmed.ncbi.nlm.nih.gov/${esc(cur.pmid)}/" target="_blank">PMID ${esc(cur.pmid)}</a>` : ''}</div>
          <div class="abs">${cur.abstract ? highlight(cur.abstract) : '<span class="muted">Sin resumen disponible.</span>'}</div>
          ${cur.keywords ? `<div class="small muted" style="margin-top:10px">${ic('tags')} ${highlight(cur.keywords.slice(0, 400))}</div>` : ''}
          <div class="tagbar">${ic('tag')}${(S.tags || []).map(t => `<span data-tg="${t.id}">${tagChip(t, (cur.tags || []).includes(t.id))}</span>`).join('')}<button class="btn sm ghost" id="tgNew">${ic('plus')} Etiqueta</button>${(S.tags || []).length ? `<button class="icon-btn" id="tgMan" title="Gestionar etiquetas">${ic('settings-2')}</button>` : ''}
            <span class="rel ${RS.get(cur.id) > 4 ? 'hi' : RS.get(cur.id) < 0 ? 'lo' : ''}" title="Puntuación de relevancia según tus términos resaltados y palabras clave">relevancia ${RS.get(cur.id)}</span></div>
          ${stage === 'ft' && !cur.pdf ? `<div class="row small" style="margin-top:8px">${oaBadge(cur) || '<span class="muted">Texto completo no verificado.</span>'}<button class="btn sm" id="oaOne">${ic('lock-open')} Buscar en acceso abierto</button></div>` : ''}
          <div class="row" style="margin-top:14px">
            ${cur.pdf ? `<button class="btn" id="openPdf">${ic('file-text')} Abrir PDF</button>` : `<button class="btn" id="attPdf">${ic('paperclip')} Adjuntar PDF</button>`}
            <a class="btn ghost" target="_blank" href="https://scholar.google.com/scholar?q=${encodeURIComponent(cur.title)}">${ic('graduation-cap')} Google Scholar</a>
            <button class="btn ghost" id="editR">${ic('pencil')} Editar</button>
          </div>
          ${stage === 'ft' ? `<div class="grid g2" style="gap:8px;margin-top:14px"><div><label class="f">Motivo de exclusión</label>
              <select class="inp" id="reason"><option value="">— Selecciona —</option>${S.excludeReasons.map(x => `<option ${x === myReason ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="__new">+ Nuevo motivo…</option></select></div>
              <div><label class="f">Diseño del estudio (para sugerir herramienta de sesgo)</label><input class="inp" id="design" value="${esc((cur.extraction || {}).diseno || '')}" placeholder="ECA, cohorte, transversal…"></div></div>` : ''}
          <label class="f">Notas</label><textarea class="inp" id="note" style="min-height:50px">${esc(stage === 'ta' ? cur.taNote : cur.ftNote)}</textarea>
          ${dual && isConflict(cur, k) ? `<div class="card" style="margin-top:14px;background:var(--warn-soft);border-color:#f5d29a;box-shadow:none"><div class="row"><b>${ic('swords')} Conflicto</b><span class="small">${esc(RV[0])}: <b>${lbl[cur.votes[k][0]]}</b>${k === 'ft' && (cur.votes.ftReason || {})[0] ? ' (' + esc(cur.votes.ftReason[0]) + ')' : ''} · ${esc(RV[1])}: <b>${lbl[cur.votes[k][1]]}</b>${k === 'ft' && (cur.votes.ftReason || {})[1] ? ' (' + esc(cur.votes.ftReason[1]) + ')' : ''}</span></div>
            <div class="small" style="margin:6px 0">Resolver por consenso (decisión final):</div><div class="row">${(stage === 'ta' ? ['include', 'exclude', 'maybe'] : ['include', 'exclude', 'notretrieved']).map(d => `<button class="btn sm" data-res="${d}">${lbl[d]}</button>`).join('')}</div></div>` : ''}
          <div class="dec-bar">
            <button class="btn ok lg" data-dec="include">${ic('check-circle-2')} Incluir <span class="kbd">I</span></button>
            <button class="btn bad lg" data-dec="exclude">${ic('x-circle')} Excluir <span class="kbd">E</span></button>
            ${stage === 'ta' ? `<button class="btn warn lg" data-dec="maybe">${ic('help-circle')} Dudoso <span class="kbd">D</span></button>` : `<button class="btn lg" data-dec="notretrieved">${ic('file-x')} No recuperado <span class="kbd">N</span></button>`}
            <span class="sp"></span>${mine(cur) ? `<button class="btn ghost" data-dec="">${ic('rotate-ccw')} Deshacer</button>` : ''}
          </div></div>` : `<div class="card empty">${ic('party-popper')}<div>¡No hay registros en este filtro!</div>${counts.pending === 0 ? `<div class="small" style="margin-top:6px">${stage === 'ta' ? 'Fase 1 completada. Continúa con la fase 2 (texto completo).' : 'Fase 2 completada. Revisa el diagrama PRISMA.'}</div><button class="btn pri" style="margin-top:10px" id="nextPhase">${ic('arrow-right')} ${stage === 'ta' ? 'Ir a texto completo' : 'Ver PRISMA'}</button>` : ''}</div>`}
      </div>
      <div class="card" style="padding:12px">
        <div class="seg" style="display:flex;flex-wrap:wrap;margin-bottom:8px">${[['pending', 'Pendientes'], ['all', 'Todos'], ['include', 'Incl.'], ['exclude', 'Excl.'], [stage === 'ta' ? 'maybe' : 'notretrieved', stage === 'ta' ? 'Dudosos' : 'No recup.'], ...(dual ? [['conflict', `Conflictos (${counts.conflict})`]] : [])].map(([f, n]) => `<button data-flt="${f}" class="${CV.filter === f ? 'on' : ''}" style="padding:4px 8px;font-size:12px">${n}</button>`).join('')}</div>
        <input class="inp" id="cq" placeholder="Filtrar…" value="${esc(CV.q)}" style="margin-bottom:8px">
        <div class="row nowrap" style="gap:6px;margin-bottom:8px"><select class="inp" id="cSort" style="font-size:12.5px" title="Orden de la cola"><option value="orig" ${CV.sort === 'orig' ? 'selected' : ''}>Orden original</option>${stage === 'ta' ? `<option value="ia" ${CV.sort === 'ia' ? 'selected' : ''}>Orden inteligente (aprende de ti)</option>` : ''}<option value="rel" ${CV.sort === 'rel' ? 'selected' : ''}>Por palabras clave</option><option value="year" ${CV.sort === 'year' ? 'selected' : ''}>Más recientes primero</option></select>
          <select class="inp" id="cTag" style="font-size:12.5px" title="Filtrar por etiqueta"><option value="">Todas las etiquetas</option>${(S.tags || []).map(t => `<option value="${t.id}" ${CV.tag === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="__none" ${CV.tag === '__none' ? 'selected' : ''}>Sin etiqueta</option></select></div>
        <div class="queue">${list.slice(0, 400).map(r => `<div class="q-item ${cur && r.id === cur.id ? 'on' : ''}" data-r="${r.id}"><span class="dot ${dual && isConflict(r, k) ? 'maybe' : (mine(r) || '')}"></span><span>${esc(r.title.slice(0, 110))}${(r.tags || []).map(id => tagById(id)).filter(Boolean).map(t => ` <b style="color:${t.color}">●</b>`).join('')}</span>${CV.sort === 'rel' ? `<span class="rel ${RS.get(r.id) > 4 ? 'hi' : RS.get(r.id) < 0 ? 'lo' : ''}">${RS.get(r.id)}</span>` : ''}</div>`).join('')}${list.length > 400 ? `<div class="small muted">… y ${list.length - 400} más</div>` : ''}</div>
      </div>
    </div>`}`;
    $$('[data-stage]', v).forEach(b => b.onclick = () => { S.screenStage = b.dataset.stage; CV.cur = null; save(); render(); });
    $$('[data-stage2]', v).forEach(b => b.onclick = () => { S.screenStage = 'ta'; render(); });
    $$('[data-go]', v).forEach(b => { if (!b.dataset.stage2) b.onclick = () => go(b.dataset.go); });
    $('#dualOn', v).onchange = e => {
      ST.dualReview = e.target.checked;
      if (ST.dualReview) { let n = 0; uniqueRecords().forEach(r => ['ta', 'ft'].forEach(kk => { if (r[kk] && !((r.votes || {})[kk] || {})[0]) { r.votes = r.votes || {}; r.votes[kk] = r.votes[kk] || {}; r.votes[kk][0] = r[kk]; if (kk === 'ft') { r.votes.ftReason = r.votes.ftReason || {}; r.votes.ftReason[0] = r.ftReason; } r.pre = Object.assign(r.pre || {}, { [kk]: true }); n++; } })); if (n) toast(`Las ${n} decisiones previas se asignaron a ${RV[0]} y se mantienen como finales hasta que ${RV[1]} criba de forma independiente; los desacuerdos aparecerán como conflictos.`, 'info'); }
      save(); render();
    };
    $$('[data-rv]', v).forEach(b => b.onclick = () => { ST.activeReviewer = +b.dataset.rv; CV.cur = null; save(); render(); });
    const rx = $('#rvSync', v); if (rx) rx.onclick = reviewerExchangeModal;
    const rn = $('#rvNames', v); if (rn) rn.onclick = () => { const a = prompt('Nombre del revisor 1:', RV[0]); const b = prompt('Nombre del revisor 2:', RV[1]); if (a) RV[0] = a; if (b) RV[1] = b; save(); render(); };
    const bo = $('#blindOn', v); if (bo) bo.onchange = e => { ST.blind = e.target.checked; save(); render(); };
    const gc = $('#goConf', v); if (gc) gc.onclick = () => { CV.filter = 'conflict'; CV.cur = null; render(); };
    const fo = $('#ftOA', v); if (fo) fo.onclick = fullTextModal;
    const et = $('#exclTbl', v); if (et) et.onclick = () => { if (!S.figures.find(f => f.type === 'excluded')) addFigure('excluded'); toast('Tabla de estudios excluidos disponible en las figuras del manuscrito'); };
    if (!pool.length) return;
    if (smart) prioBind(v, pool);
    $$('[data-flt]', v).forEach(b => b.onclick = () => { CV.filter = b.dataset.flt; CV.cur = null; render(); });
    $('#cSort', v).onchange = e => { CV.sort = e.target.value; CV.cur = null; render(); };
    $('#cTag', v).onchange = e => { CV.tag = e.target.value; CV.cur = null; render(); };
    const cq = $('#cq', v); cq.oninput = () => { CV.q = cq.value; clearTimeout(cq._t); cq._t = setTimeout(() => { render(); const n = $('#cq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    $$('[data-r]', v).forEach(d => d.onclick = () => { CV.cur = d.dataset.r; render(); });
    const np = $('#nextPhase', v); if (np) np.onclick = () => { if (stage === 'ta') { S.screenStage = 'ft'; CV.filter = 'pending'; save(); render(); } else go('prisma'); };
    const ma = $('#maybeAll', v); if (ma) ma.onclick = () => { pool.filter(r => r.ta === 'maybe').forEach(r => r.ta = 'include'); save(); render(); toast('Dudosos enviados a texto completo'); };
    if (!cur) return;
    const idx = list.indexOf(cur);
    const move = d => { const n = list[idx + d]; if (n) { CV.cur = n.id; render(); } };
    $('#prevR', v).onclick = () => move(-1); $('#nextR', v).onclick = () => move(1);
    const op = $('#openPdf', v); if (op) op.onclick = () => openPdf(cur);
    const ap = $('#attPdf', v); if (ap) ap.onclick = () => pickFile('.pdf', false, async f => { await attachPdf(cur, f[0]); render(); });
    $('#editR', v).onclick = () => editRecord(cur);
    $$('[data-tg]', v).forEach(s => s.onclick = () => { toggleTag(cur, s.dataset.tg); render(); });
    $('#tgNew', v).onclick = () => { const n = prompt('Nombre de la etiqueta (p. ej., Población pediátrica, Revisar con tutor):'); if (n && n.trim()) { const t = newTag(n.trim()); toggleTag(cur, t.id); render(); } };
    const tgm = $('#tgMan', v); if (tgm) tgm.onclick = () => tagManager(render);
    const oa1 = $('#oaOne', v); if (oa1) oa1.onclick = async () => { oa1.disabled = true; oa1.innerHTML = ic('loader') + ' Buscando…'; icons(); const o = await findFullText(cur); save(); render(); toast(o.got ? 'PDF en acceso abierto descargado y adjuntado' : o.status !== 'closed' ? 'Hay una versión abierta: ábrela con el enlace y adjúntala' : 'No se encontró versión en acceso abierto', o.status === 'closed' ? 'info' : 'ok'); };
    $('#note', v).oninput = e => { if (stage === 'ta') cur.taNote = e.target.value; else cur.ftNote = e.target.value; save(); };
    const rs = $('#reason', v);
    if (rs) rs.onchange = () => {
      if (rs.value === '__new') { const n = prompt('Nuevo motivo de exclusión:'); if (n) { S.excludeReasons.push(n); cur.ftReason = n; } save(); render(); return; }
      if (dual) { cur.votes = cur.votes || {}; cur.votes.ftReason = cur.votes.ftReason || {}; cur.votes.ftReason[A] = rs.value; resolveVotes(cur, k); } else cur.ftReason = rs.value; save();
    };
    const ds = $('#design', v); if (ds) ds.oninput = () => { cur.extraction = cur.extraction || {}; cur.extraction.diseno = ds.value; save(); };
    const decide = d => {
      if (stage === 'ft' && d === 'exclude' && !(dual ? ($('#reason').value) : cur.ftReason)) { toast('Selecciona un motivo de exclusión', 'err'); $('#reason').focus(); return; }
      if (d) logDecision(k);
      if (k === 'ta') { // solo cuenta como «orden del modelo» si estaba entre los primeros de la cola sin filtros
        if (!d && cur.auto) cur.ta = null;
        if (d) prioMark(cur, slot, smart && trained && CV.filter === 'pending' && !CV.q && !CV.tag && (idx < 10 || cur.id === CV.aiPick)); else prioUnmark(cur, slot);
      }
      if (dual) setVote(cur, k, A, d || null, stage === 'ft' ? $('#reason').value.replace('__new', '') : '');
      else { cur[k] = d || null; if (stage === 'ta' && d !== 'include') cur.ft = null; }
      save();
      // avanzar al siguiente pendiente
      const nextList = list.filter(r => r !== cur);
      // orden inteligente: el siguiente es el primero de la cola; el registro en pantalla no cambia aunque el modelo se reentrene
      const nxt = smart && CV.filter === 'pending' ? nextList[0] : CV.filter === 'pending' ? (nextList[idx] || nextList[idx - 1]) : (list[idx + 1] || cur);
      CV.cur = nxt ? nxt.id : null; CV.aiPick = smart && trained && !CV.q && !CV.tag ? CV.cur : null; render(); renderNav();
    };
    $$('[data-dec]', v).forEach(b => b.onclick = () => decide(b.dataset.dec));
    $$('[data-res]', v).forEach(b => b.onclick = () => {
      const d = b.dataset.res;
      if (k === 'ft' && d === 'exclude') { const rs2 = $('#reason').value || ((cur.votes.ftReason || {})[0]) || ((cur.votes.ftReason || {})[1]); if (!rs2) return toast('Selecciona el motivo de exclusión acordado', 'err'); cur.ftReason = rs2; }
      cur[k] = d; cur.res = Object.assign(cur.res || {}, { [k]: true }); if (k === 'ta' && d !== 'include') cur.ft = null;
      save(); toast('Conflicto resuelto por consenso'); const nx = list.filter(r => r !== cur && isConflict(r, k))[0]; CV.cur = nx ? nx.id : null; render(); renderNav();
    });
    v._keys = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable || $('.modal-bg')) return;
      const kk = e.key.toLowerCase();
      if (kk === 'i') decide('include'); else if (kk === 'e') decide('exclude');
      else if (kk === 'd' && stage === 'ta') decide('maybe'); else if (kk === 'n' && stage === 'ft') decide('notretrieved');
      else if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1);
    };
  }
});
document.addEventListener('keydown', e => { const v = $('#view'); if (S.tab === 'cribado' && v._keys) v._keys(e); });
