/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña: Constructor de estrategias de búsqueda ===== */
const SB = { db: 'pubmed', counts: null, mesh: {} };
const SEARCH_DBS = {
  pubmed: { n: 'PubMed/MEDLINE', ctrl: 'MeSH', url: q => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(q)}` },
  scopus: { n: 'Scopus', ctrl: 'Index terms', url: null },
  wos: { n: 'Web of Science', ctrl: '—', url: null },
  embase: { n: 'Embase', ctrl: 'Emtree', url: null },
  cochrane: { n: 'Cochrane Library', ctrl: 'MeSH', url: null },
  bvs: { n: 'BVS / LILACS', ctrl: 'DeCS', url: q => `https://pesquisa.bvsalud.org/portal/?q=${encodeURIComponent(q)}` },
  cinahl: { n: 'CINAHL', ctrl: 'CINAHL Headings', url: null },
  scholar: { n: 'Google Scholar', ctrl: '—', url: q => `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}` }
};
const LANGS = [['english', 'Inglés', 'en', 'English'], ['spanish', 'Español', 'es', 'Spanish'], ['portuguese', 'Portugués', 'pt', 'Portuguese'], ['french', 'Francés', 'fr', 'French']];
const qt = t => { t = String(t).trim(); return /\s/.test(t) && !/^".*"$/.test(t) ? `"${t.replace(/"/g, '')}"` : t; };

function termSyntax(db, term) {
  const t = term.t.trim(); const c = term.type === 'ctrl';
  switch (db) {
    case 'pubmed': return c ? `"${t}"[Mesh]` : `${qt(t)}[tiab]`;
    case 'scopus': return qt(t);
    case 'wos': return qt(t);
    case 'embase': { const u = t.replace(/"/g, ''); return c ? `'${t}'/exp` : (/\s/.test(u) ? `'${u}':ti,ab,kw` : `${u}:ti,ab,kw`); }
    case 'cochrane': return c ? `[mh "${t}"]` : `${qt(t)}:ti,ab,kw`;
    case 'bvs': return c ? `mh:"${t}"` : `tw:${qt(t)}`;
    case 'cinahl': return c ? `(MH "${t}+")` : `TI ${qt(t)} OR AB ${qt(t)}`;
    case 'scholar': return qt(t.replace(/\*/g, ''));
  }
}
function blockSyntax(db, b) {
  const terms = b.terms.filter(x => x.t.trim()); if (!terms.length) return '';
  const inner = terms.map(t => termSyntax(db, t)).join(' OR ');
  if (db === 'scopus') return `TITLE-ABS-KEY(${inner})`;
  if (db === 'wos') return `TS=(${inner})`;
  return `(${inner})`;
}
const FILTERS = {
  none: 'Sin filtro de diseño', rct: 'Ensayos clínicos aleatorizados', sr: 'Revisiones sistemáticas', obs: 'Estudios observacionales'
};
function filterSyntax(db, f) {
  if (f === 'none') return '';
  const F = {
    pubmed: { rct: '(randomized controlled trial[pt] OR controlled clinical trial[pt] OR randomized[tiab] OR placebo[tiab] OR drug therapy[sh] OR randomly[tiab] OR trial[tiab] OR groups[tiab])', sr: '(systematic[sb] OR meta-analysis[pt] OR "systematic review"[tiab])', obs: '("Cohort Studies"[Mesh] OR "Case-Control Studies"[Mesh] OR "Cross-Sectional Studies"[Mesh] OR cohort*[tiab] OR "case control"[tiab] OR cross-sectional[tiab])' },
    scopus: { rct: 'TITLE-ABS-KEY(random* OR placebo OR trial)', sr: 'TITLE-ABS-KEY("systematic review" OR "meta-analysis")', obs: 'TITLE-ABS-KEY(cohort* OR "case control" OR "cross-sectional")' },
    wos: { rct: 'TS=(random* OR placebo OR trial)', sr: 'TS=("systematic review" OR "meta-analysis")', obs: 'TS=(cohort* OR "case control" OR "cross-sectional")' },
    embase: { rct: "('randomized controlled trial'/exp OR random*:ti,ab OR placebo:ti,ab OR trial:ti,ab)", sr: "('systematic review'/exp OR 'meta analysis'/exp)", obs: "('cohort analysis'/exp OR 'case control study'/exp OR 'cross-sectional study'/exp)" },
    cochrane: { rct: '', sr: '', obs: '' },
    bvs: { rct: 'type_of_study:("clinical_trials")', sr: 'type_of_study:("systematic_reviews")', obs: 'type_of_study:("observational_studies")' },
    cinahl: { rct: '(MH "Randomized Controlled Trials" OR TI random* OR AB random*)', sr: '(MH "Systematic Review" OR MH "Meta Analysis")', obs: '(MH "Prospective Studies+" OR MH "Case Control Studies+" OR MH "Cross Sectional Studies")' },
    scholar: { rct: 'randomized', sr: '"systematic review"', obs: 'cohort' }
  };
  return (F[db] || {})[f] || '';
}
function buildQuery(db, onlyBlock = null) {
  const sb = S.search; const blocks = (onlyBlock ? [onlyBlock] : sb.blocks).map(b => blockSyntax(db, b)).filter(Boolean);
  if (!blocks.length) return '';
  let q = blocks.join(db === 'scholar' ? ' ' : ' AND ');
  if (onlyBlock) return q;
  const L = sb.limits; const f = filterSyntax(db, L.filter); if (f) q = db === 'scholar' ? `${q} ${f}` : `${q} AND ${f}`;
  const not = sb.notTerms.filter(t => t.trim());
  if (not.length) { const nb = blockSyntax(db, { terms: not.map(t => ({ t, type: 'text' })) }); q = db === 'scholar' ? `${q} ${not.map(t => '-' + qt(t)).join(' ')}` : db === 'scopus' ? `${q} AND NOT ${nb}` : `${q} NOT ${nb}`; }
  const langs = LANGS.filter(l => L.langs.includes(l[0]));
  const y1 = L.from, y2 = L.to;
  switch (db) {
    case 'pubmed':
      if (y1 || y2) q += ` AND ("${y1 || 1800}/01/01"[dp] : "${y2 || 3000}/12/31"[dp])`;
      if (langs.length) q += ` AND (${langs.map(l => l[0] + '[la]').join(' OR ')})`;
      if (L.humans) q += ' NOT (animals[mh] NOT humans[mh])'; break;
    case 'scopus':
      if (y1) q += ` AND PUBYEAR > ${+y1 - 1}`; if (y2) q += ` AND PUBYEAR < ${+y2 + 1}`;
      if (langs.length) q += ` AND (${langs.map(l => `LIMIT-TO(LANGUAGE,"${l[3]}")`).join(' OR ')})`; break;
    case 'wos':
      if (y1 || y2) q += ` AND PY=(${y1 || 1900}-${y2 || new Date().getFullYear()})`;
      if (langs.length) q += ` AND LA=(${langs.map(l => l[3]).join(' OR ')})`; break;
    case 'embase':
      if (y1 || y2) q += ` AND [${y1 || 1947}-${y2 || new Date().getFullYear()}]/py`;
      if (langs.length) q += ` AND (${langs.map(l => `[${l[0]}]/lim`).join(' OR ')})`;
      if (L.humans) q += ' AND [humans]/lim'; break;
    case 'cochrane':
      if (y1 || y2) q += `  (filtro de fecha en la interfaz: ${y1 || '…'}–${y2 || '…'})`; break;
    case 'bvs':
      if (y1 || y2) q += ` AND year_cluster:[${y1 || 1900} TO ${y2 || new Date().getFullYear()}]`;
      if (langs.length) q += ` AND la:(${langs.map(l => `"${l[2]}"`).join(' OR ')})`; break;
    case 'cinahl':
      if (langs.length) q += ` AND (${langs.map(l => `LA ${l[3]}`).join(' OR ')})`; break;
  }
  return q;
}
async function pubmedCount(q) { const r = await apiGet(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=0&term=${encodeURIComponent(q)}`); return +r.esearchresult.count; }
async function meshSuggest(term) {
  const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
  const s = await apiGet(`${base}esearch.fcgi?db=mesh&retmode=json&retmax=6&term=${encodeURIComponent(term)}`);
  const ids = s.esearchresult.idlist; if (!ids.length) return [];
  const m = await apiGet(`${base}esummary.fcgi?db=mesh&retmode=json&id=${ids.join(',')}`);
  return ids.map(id => { const d = m.result[id] || {}; return { name: (d.ds_meshterms || [])[0], scope: (d.ds_scopenote || '').slice(0, 160) }; }).filter(x => x.name);
}
function defaultBlocks() {
  const p = S.project; const fw = FRAMEWORKS[p.framework] || [];
  const blocks = fw.filter(([k]) => !['C', 'S', 'D', 'R'].includes(k) || p.framework === 'PCC').map(([k, n]) => ({ id: uid(), name: n, terms: p.fw[k] ? [{ t: p.fw[k], type: 'text' }] : [] }));
  return blocks.length ? blocks : [{ id: uid(), name: 'Concepto 1', terms: [] }, { id: uid(), name: 'Concepto 2', terms: [] }];
}

TABS.push({
  id: 'busqueda', n: 'Estrategia de búsqueda', icon: 'search-code',
  render(v) {
    const sb = S.search; if (!sb.blocks.length) { sb.blocks = defaultBlocks(); save(); }
    const q = buildQuery(SB.db); const D = SEARCH_DBS[SB.db];
    v.innerHTML = `<div class="page-h"><h2>${ic('search-code')} Constructor de estrategias de búsqueda</h2><span class="sp"></span>
      <a class="btn ghost" href="https://meshb.nlm.nih.gov/search" target="_blank">${ic('book-a')} MeSH</a><a class="btn ghost" href="https://decs.bvsalud.org/es/" target="_blank">${ic('book-a')} DeCS</a><a class="btn ghost" href="https://www.embase.com/" target="_blank">${ic('book-a')} Emtree</a></div>
    <div class="card" style="padding:12px"><div class="small">${ic('info')} Cada <b>bloque</b> es un concepto de tu pregunta. Los sinónimos de un bloque se unen con <b>OR</b> y los bloques entre sí con <b>AND</b>. Combina términos <b>controlados</b> (MeSH, DeCS, Emtree) y de <b>texto libre</b> (usa * para truncar: hypertens*). La app traduce la sintaxis a cada base.</div></div>
    <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start">
      <div>
        ${sb.blocks.map((b, bi) => `<div class="card"><div class="row nowrap" style="margin-bottom:8px">${bi ? '<span class="tag pri">AND</span>' : ''}<input class="inp" data-bname="${b.id}" value="${esc(b.name)}" style="font-weight:600;max-width:260px"><span class="sp"></span>
            ${SB.counts && SB.counts[b.id] != null ? `<span class="tag info">${ic('hash')} ${SB.counts[b.id].toLocaleString()} en PubMed</span>` : ''}<button class="icon-btn" data-bdel="${b.id}" title="Eliminar bloque">${ic('trash-2')}</button></div>
          <div class="chips" style="margin-bottom:8px">${b.terms.map((t, ti) => `<span class="chip ${t.type === 'ctrl' ? 'inc' : ''}">${t.type === 'ctrl' ? '<b>[C]</b> ' : ''}${esc(t.t)}<button data-tdel="${b.id}|${ti}">×</button></span>`).join('') || '<span class="small muted">Añade sinónimos, variantes ortográficas y términos controlados.</span>'}</div>
          <div class="row nowrap"><input class="inp" data-tin="${b.id}" placeholder="Término (Enter para añadir)"><select class="inp" data-ttype="${b.id}" style="max-width:150px"><option value="text">Texto libre</option><option value="ctrl">Controlado (MeSH/DeCS)</option></select>
            <button class="btn sm" data-tadd="${b.id}">${ic('plus')}</button><button class="btn sm" data-tmesh="${b.id}" title="Sugerir términos MeSH">${ic('sparkles')} MeSH</button></div>
          <div data-meshres="${b.id}">${(SB.mesh[b.id] || []).map(m => `<div class="ref-item" style="padding:6px 0"><div class="rx small"><b>${esc(m.name)}</b><div class="muted">${esc(m.scope)}</div></div><button class="btn sm" data-maddm="${b.id}" data-mname="${esc(m.name)}">${ic('plus')} Añadir</button></div>`).join('')}</div>
        </div>`).join('')}
        <div class="row"><button class="btn" id="bAdd">${ic('plus')} Añadir bloque (AND)</button><button class="btn ghost" id="bReset">${ic('rotate-ccw')} Reiniciar desde la pregunta</button></div>
        <div class="card" style="margin-top:16px"><h3>${ic('ban')} Excluir (NOT)</h3>
          <div class="chips" style="margin-bottom:8px">${sb.notTerms.map((t, i) => `<span class="chip exc">${esc(t)}<button data-ndel="${i}">×</button></span>`).join('') || '<span class="small muted">Úsalo con cautela: NOT puede eliminar estudios relevantes.</span>'}</div>
          <div class="row nowrap"><input class="inp" id="nIn" placeholder="p. ej., rats; mice"><button class="btn sm" id="nAdd">${ic('plus')}</button></div></div>
        <div class="card"><h3>${ic('sliders-horizontal')} Límites y filtros</h3>
          <div class="grid g2" style="gap:8px"><div><label class="f">Desde (año)</label><input class="inp" type="number" data-lim="from" value="${esc(sb.limits.from)}"></div><div><label class="f">Hasta (año)</label><input class="inp" type="number" data-lim="to" value="${esc(sb.limits.to)}"></div></div>
          <label class="f">Idiomas</label><div class="row">${LANGS.map(l => `<label class="row small nowrap"><input type="checkbox" data-lang="${l[0]}" ${sb.limits.langs.includes(l[0]) ? 'checked' : ''}> ${l[1]}</label>`).join('')}</div>
          <label class="row small" style="margin-top:8px"><input type="checkbox" id="limHum" ${sb.limits.humans ? 'checked' : ''}> Solo humanos (excluir estudios solo en animales)</label>
          <label class="f">Filtro de diseño</label><select class="inp" id="limF">${Object.entries(FILTERS).map(([k, n]) => `<option value="${k}" ${sb.limits.filter === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <div class="small muted" style="margin-top:6px">En PubMed el filtro de ECA corresponde a la estrategia de alta sensibilidad de Cochrane. Restringir idioma o fechas debe justificarse en Métodos.</div></div>
      </div>
      <div>
        <div class="card"><h3>${ic('terminal-square')} Cadena generada</h3>
          <div class="seg" style="display:flex;flex-wrap:wrap;margin-bottom:10px">${Object.entries(SEARCH_DBS).map(([k, d]) => `<button data-db="${k}" class="${SB.db === k ? 'on' : ''}" style="font-size:12px;padding:5px 9px">${d.n}</button>`).join('')}</div>
          <textarea class="inp" id="qOut" style="min-height:220px;font-family:Consolas,monospace;font-size:12.5px" readonly>${esc(q)}</textarea>
          ${SB.db === 'scholar' && q.length > 256 ? `<div class="tag warn" style="margin-top:6px">Google Scholar admite ~256 caracteres: simplifica la búsqueda.</div>` : ''}
          ${SB.db === 'cochrane' ? '<div class="small muted" style="margin-top:6px">En Cochrane Library usa el “Search manager”: una línea por bloque y combínalas con AND.</div>' : ''}
          ${SB.counts && SB.db === 'pubmed' && SB.counts.total != null ? `<div class="tag ok" style="margin-top:8px;font-size:13px">${ic('hash')} ${SB.counts.total.toLocaleString()} resultados en PubMed (${SB.counts.date})</div>` : ''}
          <div class="row" style="margin-top:10px">
            <button class="btn" id="qCopy">${ic('copy')} Copiar</button>
            ${D.url ? `<a class="btn" target="_blank" href="${D.url(q)}">${ic('external-link')} Abrir en ${D.n}</a>` : ''}
            ${SB.db === 'pubmed' ? `<button class="btn teal" id="qCount">${ic('hash')} Contar resultados</button>` : ''}
            <button class="btn pri" id="qSave">${ic('save')} Guardar en estrategias (PRISMA-S)</button></div>
          ${SB.db === 'pubmed' ? `<button class="btn ghost" id="qImport" style="margin-top:8px">${ic('download')} Importar estos resultados de PubMed</button>` : ''}
        </div>
        <div class="card"><h3>${ic('lightbulb')} Consejos (PRESS)</h3><ul class="small" style="padding-left:18px;margin:0;line-height:1.55">
          <li>Revisa que cada concepto tenga sinónimos, plurales, siglas y variantes británica/americana.</li>
          <li>No combines demasiados bloques: cada AND reduce la sensibilidad. A menudo bastan P + I (o P + Concepto).</li>
          <li>Prueba la búsqueda con 3–5 artículos que ya sabes que deben aparecer.</li>
          <li>Documenta la fecha y el número de resultados de cada base: alimentan PRISMA y Métodos.</li>
          <li>Pide la revisión por pares de la estrategia (PRESS) a un bibliotecario.</li></ul></div>
        ${prismaSCardHTML()}
      </div></div>`;
    const rer = () => { save(); render(); };
    bindPrismaS(v);
    $$('[data-bname]', v).forEach(i => i.oninput = () => { sb.blocks.find(b => b.id === i.dataset.bname).name = i.value; save(); });
    $$('[data-bdel]', v).forEach(b => b.onclick = () => { sb.blocks = sb.blocks.filter(x => x.id !== b.dataset.bdel); rer(); });
    const addTerm = (bid, t, type) => { t = t.trim(); if (!t) return; const b = sb.blocks.find(x => x.id === bid); t.split(/\s*;\s*/).filter(Boolean).forEach(x => b.terms.push({ t: x, type })); rer(); };
    $$('[data-tadd]', v).forEach(btn => { const id = btn.dataset.tadd; const inp = $(`[data-tin="${id}"]`, v); const ty = $(`[data-ttype="${id}"]`, v);
      btn.onclick = () => addTerm(id, inp.value, ty.value); inp.onkeydown = e => { if (e.key === 'Enter') addTerm(id, inp.value, ty.value); }; });
    $$('[data-tdel]', v).forEach(b => b.onclick = () => { const [bid, ti] = b.dataset.tdel.split('|'); sb.blocks.find(x => x.id === bid).terms.splice(+ti, 1); rer(); });
    $$('[data-tmesh]', v).forEach(btn => btn.onclick = async () => {
      const id = btn.dataset.tmesh; const b = sb.blocks.find(x => x.id === id);
      const term = $(`[data-tin="${id}"]`, v).value.trim() || (b.terms.find(t => t.type === 'text') || {}).t || b.name;
      btn.disabled = true; try { SB.mesh[id] = await meshSuggest(term); if (!SB.mesh[id].length) toast('Sin sugerencias MeSH para "' + term + '". Prueba el término en inglés.', 'info'); } catch (e) { toast('No se pudo consultar MeSH', 'err'); }
      render();
    });
    $$('[data-maddm]', v).forEach(b => b.onclick = () => { delete SB.mesh[b.dataset.maddm]; addTerm(b.dataset.maddm, b.dataset.mname, 'ctrl'); });
    $('#bAdd', v).onclick = () => { sb.blocks.push({ id: uid(), name: 'Nuevo concepto', terms: [] }); rer(); };
    $('#bReset', v).onclick = () => confirmBox('¿Reemplazar los bloques actuales por los de tu pregunta (Proyecto)?', () => { sb.blocks = defaultBlocks(); rer(); });
    const nAdd = () => { const x = $('#nIn', v).value; x.split(/\s*;\s*/).filter(Boolean).forEach(t => sb.notTerms.push(t.trim())); rer(); };
    $('#nAdd', v).onclick = nAdd; $('#nIn', v).onkeydown = e => { if (e.key === 'Enter') nAdd(); };
    $$('[data-ndel]', v).forEach(b => b.onclick = () => { sb.notTerms.splice(+b.dataset.ndel, 1); rer(); });
    $$('[data-lim]', v).forEach(i => i.onchange = () => { sb.limits[i.dataset.lim] = i.value; rer(); });
    $$('[data-lang]', v).forEach(c => c.onchange = () => { const l = c.dataset.lang; sb.limits.langs = c.checked ? [...sb.limits.langs, l] : sb.limits.langs.filter(x => x !== l); rer(); });
    $('#limHum', v).onchange = e => { sb.limits.humans = e.target.checked; rer(); };
    $('#limF', v).onchange = e => { sb.limits.filter = e.target.value; rer(); };
    $$('[data-db]', v).forEach(b => b.onclick = () => { SB.db = b.dataset.db; render(); });
    $('#qCopy', v).onclick = () => navigator.clipboard.writeText(q).then(() => toast('Cadena copiada'));
    const qc = $('#qCount', v); if (qc) qc.onclick = async () => {
      qc.disabled = true; qc.innerHTML = ic('loader') + ' Contando…'; icons();
      try { const c = { date: today() }; for (const b of sb.blocks) { const bq = buildQuery('pubmed', b); if (bq) { c[b.id] = await pubmedCount(bq); await new Promise(r => setTimeout(r, 350)); } } c.total = await pubmedCount(q); SB.counts = c; } catch (e) { toast('No se pudo consultar PubMed', 'err'); }
      render();
    };
    $('#qSave', v).onclick = () => {
      if (!q) return toast('La cadena está vacía', 'err');
      const n = SB.db === 'pubmed' && SB.counts ? SB.counts.total : '';
      const L = sb.limits; const filt = [L.from || L.to ? `${L.from || '…'}–${L.to || '…'}` : '', L.langs.length ? 'Idiomas: ' + L.langs.join(', ') : '', L.humans ? 'Humanos' : '', L.filter !== 'none' ? FILTERS[L.filter] : ''].filter(Boolean).join('; ');
      S.project.searches.push({ db: D.n, date: today(), q, n, filters: filt }); save(); renderNav(); toast(`Estrategia de ${D.n} guardada en Proyecto (PRISMA-S)`);
    };
    const qi = $('#qImport', v); if (qi) qi.onclick = () => { pubmedModal(); setTimeout(() => { const t = $('#pmQ'); if (t) t.value = q; }, 50); };
  }
});

/* ---------- 14 · Generador de texto de Métodos según PRISMA-S ---------- */
const PRISMA_S_FIELDS = [
  ['platforms', 'Plataformas o proveedores (ítem 1)', 'p. ej., MEDLINE vía Ovid; CINAHL vía EBSCOhost; Embase vía Elsevier'],
  ['registers', 'Registros de estudios consultados (ítem 3)', 'p. ej., ClinicalTrials.gov e ICTRP de la OMS'],
  ['online', 'Recursos en línea y literatura gris (ítems 4 y 7)', 'p. ej., Google Scholar (primeros 200 resultados), medRxiv, sitios de la OMS'],
  ['contacts', 'Contactos (ítem 6)', 'p. ej., se contactó a los autores de los estudios incluidos y a expertos'],
  ['priorWork', 'Estrategias previas reutilizadas (ítem 11)', 'p. ej., adaptada de la revisión Cochrane de Pérez 2020'],
  ['peerReview', 'Revisión por pares de la estrategia (ítem 14)', 'p. ej., revisada por una bibliotecaria con la guía PRESS'],
  ['updates', 'Actualizaciones de la búsqueda (ítem 12)', 'p. ej., se actualizó el 1 de marzo de 2026 y se configuraron alertas']];
function fmtDateEs(d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return d || '[fecha]'; const [y, m, dd] = d.split('-'); return `${+dd} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+m - 1]} de ${y}`; }
function prismaSText() {
  const p = S.project; const ps = p.prismaS || {}; const st = stats(); const srch = p.searches || [];
  const parts = [];
  if (srch.length) parts.push(`<p>Se realizaron búsquedas en ${srch.map(s => `${esc(s.db)} (${fmtDateEs(s.date)}${s.n !== '' && s.n != null ? `; ${s.n} registros` : ''})`).join(', ')}${ps.platforms ? `, a través de las siguientes plataformas: ${esc(ps.platforms)}` : ''}. Cada base se consultó por separado con su propia sintaxis.</p>`);
  else parts.push('<p>Se realizaron búsquedas en [bases de datos, plataforma y fecha de la última búsqueda de cada una].</p>');
  const others = [ps.registers && `los registros de estudios ${esc(ps.registers)}`, ps.online && `los recursos en línea ${esc(ps.online)}`].filter(Boolean);
  if (others.length) parts.push(`<p>Además, se consultaron ${others.join(' y ')}.</p>`);
  const cit = st.other.n; parts.push(`<p>${cit ? `Se revisaron las listas de referencias de los estudios incluidos y los artículos que los citan (búsqueda de citas hacia atrás y hacia adelante en OpenAlex), lo que aportó ${plural(cit, 'registro adicional', 'registros adicionales')}.` : 'Se revisaron las listas de referencias de los estudios incluidos.'}${ps.contacts ? ' ' + esc(ps.contacts) + '.' : ''}</p>`);
  const filt = [...new Set(srch.map(s => s.filters).filter(Boolean))];
  parts.push(`<p>Las estrategias combinaron vocabulario controlado (MeSH, DeCS o Emtree) y términos de texto libre con operadores booleanos. ${filt.length ? `Se aplicaron los siguientes límites y filtros: ${esc(filt.join('; '))}.` : 'No se aplicaron restricciones de idioma ni de fecha.'}${ps.priorWork ? ' La estrategia se ' + esc(ps.priorWork.replace(/^se /i, '')) + '.' : ''}${ps.peerReview ? ' La estrategia fue ' + esc(ps.peerReview.replace(/^(fue |la estrategia fue )/i, '')) + '.' : ''} Las estrategias completas de cada base, tal como se ejecutaron, se presentan en el material suplementario.</p>`);
  if (ps.updates) parts.push(`<p>${esc(ps.updates)}.</p>`);
  parts.push(`<p>En total se identificaron ${st.total} registros${st.dups ? `; ${st.dups} duplicados se eliminaron con RevisaLab (coincidencia de DOI/PMID y similitud de título, año y primer autor) y verificación manual de los posibles duplicados` : ''}.</p>`);
  return parts.join('');
}
function prismaSCardHTML() {
  const ps = S.project.prismaS || {};
  return `<div class="card"><h3>${ic('file-check-2')} Informe de la búsqueda (PRISMA-S)</h3>
    <div class="small muted" style="margin-bottom:6px">Completa lo que aplique; las bases, fechas, resultados, límites, búsqueda de citas y duplicados se toman automáticamente de tus datos.</div>
    ${PRISMA_S_FIELDS.map(([k, l, ph]) => `<label class="f">${l}</label><input class="inp" data-pss="${k}" value="${esc(ps[k] || '')}" placeholder="${esc(ph)}" style="font-size:12.5px">`).join('')}
    <div class="row" style="margin-top:10px"><button class="btn pri" id="psGen">${ic('sparkles')} Generar texto de Métodos</button></div></div>`;
}
function bindPrismaS(v) {
  $$('[data-pss]', v).forEach(i => i.oninput = () => { S.project.prismaS[i.dataset.pss] = i.value; save(); });
  const g = $('#psGen', v); if (!g) return;
  g.onclick = () => { const h = prismaSText(); modal({ title: 'Texto de Métodos según PRISMA-S', icon: 'file-check-2', wide: true, body: `<div class="editor" style="min-height:0">${h}</div><div class="small muted" style="margin-top:8px">Comprueba la cobertura con la lista PRISMA-S en el panel de la pestaña Manuscrito.</div>`,
    foot: `<button class="btn" data-x>Cerrar</button><button class="btn" id="psCopy">${ic('copy')} Copiar</button><button class="btn pri" id="psIns">${ic('file-plus-2')} Insertar en “Fuentes de información”</button>`,
    onMount: (m, close) => { $('#psCopy', m).onclick = () => navigator.clipboard.writeText(htmlToText(h)).then(() => toast('Texto copiado'));
      $('#psIns', m).onclick = () => { S.manuscript.met_fuentes = (plainLen(S.manuscript.met_fuentes) ? S.manuscript.met_fuentes : '') + h; save(); close(); toast('Insertado en Métodos › Fuentes de información'); }; } }); };
}
