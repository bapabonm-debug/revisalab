/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Servicios en línea: texto completo en acceso abierto, búsqueda de citas y verificación de referencias ===== */
const OA_BASE = 'https://api.openalex.org';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bareDoi = d => cleanDoi(String(d || '').replace(/^https?:\/\/(dx\.)?doi\.org\//i, ''));

async function oaWork(r) {
  const id = r.doi ? 'doi:' + bareDoi(r.doi) : r.pmid ? 'pmid:' + r.pmid : null;
  if (!id) return null;
  return apiGet(`${OA_BASE}/works/${encodeURIComponent(id)}`); // null si no existe
}
function invAbstract(ii) {
  if (!ii) return ''; const w = [];
  Object.entries(ii).forEach(([t, ps]) => ps.forEach(p => w[p] = t));
  return w.filter(Boolean).join(' ');
}
function workToRecord(w) {
  const bl = w.biblio || {}; const loc = w.primary_location || {};
  return newRecord({
    title: w.display_name || w.title || '', year: String(w.publication_year || ''),
    authors: (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean),
    journal: (loc.source && loc.source.display_name) || '', volume: bl.volume || '', issue: bl.issue || '',
    pages: bl.first_page ? bl.first_page + (bl.last_page && bl.last_page !== bl.first_page ? '-' + bl.last_page : '') : '',
    doi: w.doi ? bareDoi(w.doi) : '', pmid: w.ids && w.ids.pmid ? String(w.ids.pmid).replace(/\D/g, '') : '',
    abstract: invAbstract(w.abstract_inverted_index), url: loc.landing_page_url || '', type: w.type || 'article'
  });
}
const OA_SELECT = 'id,doi,display_name,publication_year,authorships,primary_location,biblio,abstract_inverted_index,ids,type,is_retracted,open_access,best_oa_location,cited_by_count,referenced_works';

/* ---------- 7 · Texto completo en acceso abierto ---------- */
async function pmcLink(pmid) {
  if (!pmid) return null;
  const j = await apiGet(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pmc&id=${pmid}&retmode=json`) || {};
  const ls = (((j.linksets || [])[0] || {}).linksetdbs || []).find(l => l.linkname === 'pubmed_pmc');
  return ls && ls.links && ls.links[0] ? `https://pmc.ncbi.nlm.nih.gov/articles/PMC${ls.links[0]}/` : null;
}
async function findFullText(r, tryDownload = true) {
  const out = { checked: today(), url: '', pdfUrl: '', pmc: '', status: 'closed', got: false };
  try {
    const w = await oaWork(r);
    if (w) {
      const b = w.best_oa_location || {}; const oa = w.open_access || {};
      out.url = b.landing_page_url || oa.oa_url || ''; out.pdfUrl = b.pdf_url || '';
      if (oa.is_oa) out.status = oa.oa_status || 'oa';
      if (w.is_retracted) out.retracted = true;
      if (!r.pmid && w.ids && w.ids.pmid) r.pmid = String(w.ids.pmid).replace(/\D/g, '');
    }
  } catch (e) { out.err = e.message; }
  if (r.pmid) { try { out.pmc = await pmcLink(r.pmid) || ''; } catch (e) { out.err = out.err || e.message; } } // apiGet ya respeta el límite de NCBI y reintenta
  if (out.pmc && out.status === 'closed') out.status = 'pmc';
  if (tryDownload && out.pdfUrl && !r.pdf) {
    try {
      const res = await fetch(out.pdfUrl, { mode: 'cors' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && /pdf/.test(ct)) { const blob = await res.blob(); await attachPdf(r, new File([blob], slug(studyLabel(r)) + '.pdf', { type: 'application/pdf' })); out.got = true; }
    } catch (e) { /* el servidor no permite descarga directa (CORS): queda el enlace */ }
  }
  r.oa = out; return out;
}
const OA_LBL = { gold: 'Acceso abierto (gold)', green: 'Acceso abierto (repositorio)', hybrid: 'Acceso abierto (híbrido)', bronze: 'Gratuito (bronze)', diamond: 'Acceso abierto (diamond)', oa: 'Acceso abierto', pmc: 'Disponible en PubMed Central', closed: 'Sin versión abierta' };
function oaBadge(r) {
  if (!r.oa) return '';
  const o = r.oa; const link = o.pdfUrl || o.pmc || o.url;
  return `<span class="tag ${o.status === 'closed' ? '' : 'ok'}">${ic(o.status === 'closed' ? 'lock' : 'lock-open')} ${OA_LBL[o.status] || o.status}</span>${link ? ` <a class="small" href="${esc(link)}" target="_blank">abrir ${ic('external-link')}</a>` : ''}${o.retracted ? ' <span class="tag bad">RETRACTADO</span>' : ''}`;
}
async function bulkFullText(list, onProg) {
  let got = 0, open = 0;
  for (let i = 0; i < list.length; i++) {
    const o = await findFullText(list[i]); if (o.got) got++; if (o.status !== 'closed') open++;
    onProg && onProg(i + 1, list.length);
    if (API.exhausted.openalex) { save(); return { got, open, n: i + 1, stopped: apiMsg('openalex', 429) }; }
  }
  save(); return { got, open, n: list.length };
}
function pendingPdfRows() {
  const L = uniqueRecords().filter(r => r.ta === 'include' && !r.pdf && r.ft !== 'exclude');
  return [['Estudio', 'Título', 'Revista', 'Año', 'Volumen(número):páginas', 'DOI', 'PMID', 'Acceso abierto', 'Enlace'],
    ...L.map(r => [studyLabel(r), r.title, r.journal, r.year, `${r.volume || ''}${r.issue ? '(' + r.issue + ')' : ''}${r.pages ? ':' + r.pages : ''}`, r.doi, r.pmid, r.oa ? (OA_LBL[r.oa.status] || r.oa.status) : 'No verificado', r.oa ? (r.oa.pdfUrl || r.oa.pmc || r.oa.url) : ''])];
}
function fullTextModal() {
  const need = uniqueRecords().filter(r => r.ta === 'include' && !r.pdf && r.ft !== 'exclude');
  modal({ title: 'Búsqueda de texto completo', icon: 'file-search', wide: true,
    body: `<p class="small">Se consulta <b>OpenAlex</b> (que integra Unpaywall) y <b>PubMed Central</b> a partir del DOI o PMID de los ${need.length} registros que pasaron a texto completo y aún no tienen PDF. Si el servidor lo permite, el PDF se descarga y se adjunta solo; si no, queda el enlace para abrirlo y adjuntarlo con un clic.</p>
      <div class="row"><button class="btn pri" id="ftGo" ${need.length ? '' : 'disabled'}>${ic('search')} Buscar ahora (${need.length})</button><button class="btn" id="ftCsv">${ic('sheet')} Lista de PDF pendientes para la biblioteca (CSV)</button><span id="ftProg" class="small muted"></span></div>
      <div id="ftRes" style="margin-top:12px"></div>`,
    onMount: (m) => {
      const draw = () => { $('#ftRes', m).innerHTML = `<div class="tbl-wrap" style="max-height:50vh"><table class="tbl"><thead><tr><th>Estudio</th><th>Estado</th><th></th></tr></thead><tbody>${uniqueRecords().filter(r => r.ta === 'include' && r.ft !== 'exclude').map(r => `<tr><td><b>${esc(studyLabel(r))}</b><div class="small muted">${esc(r.title.slice(0, 100))}</div></td><td>${r.pdf ? `<span class="tag ok">${ic('paperclip')} PDF adjunto</span>` : oaBadge(r) || '<span class="small muted">sin verificar</span>'}</td><td>${r.pdf ? '' : `<button class="btn sm" data-att="${r.id}">${ic('paperclip')} Adjuntar</button>`}</td></tr>`).join('')}</tbody></table></div>`; icons();
        $$('[data-att]', m).forEach(b => b.onclick = () => pickFile('.pdf', false, async f => { await attachPdf(S.records.find(x => x.id === b.dataset.att), f[0]); draw(); })); };
      draw();
      $('#ftGo', m).onclick = async () => { $('#ftGo', m).disabled = true; const r = await bulkFullText(need, (i, n) => $('#ftProg', m).textContent = `Consultando ${i}/${n}…`); $('#ftProg', m).textContent = `${r.open} con versión abierta · ${r.got} PDF descargados automáticamente.`; if (r.stopped) { $('#ftProg', m).textContent += ' Búsqueda detenida tras ' + r.n + ' registros.'; toast(r.stopped, 'err'); } draw(); render(); };
      $('#ftCsv', m).onclick = () => download('pdf_pendientes_biblioteca.csv', '\ufeff' + Papa.unparse(pendingPdfRows()), 'text/csv;charset=utf-8');
    } });
}

/* ---------- 8 · Búsqueda de citas (snowballing) ---------- */
async function oaWorksByIds(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50).map(x => x.replace('https://openalex.org/', '')).join('|');
    const j = await apiGet(`${OA_BASE}/works?filter=openalex:${chunk}&per-page=50&select=${OA_SELECT}`) || {};
    out.push(...(j.results || []));
  }
  return out;
}
async function oaCiting(wid, max = 200) {
  const out = []; let cursor = '*';
  while (cursor && out.length < max) {
    const j = await apiGet(`${OA_BASE}/works?filter=cites:${wid.replace('https://openalex.org/', '')}&per-page=100&cursor=${encodeURIComponent(cursor)}&select=${OA_SELECT}`) || {};
    out.push(...(j.results || [])); cursor = (j.meta || {}).next_cursor; if (!(j.results || []).length) break;
  }
  return out.slice(0, max);
}
function inProject(rec) {
  const d = normDoi(rec.doi); const t = normTitle(rec.title);
  return S.records.find(r => (d && normDoi(r.doi) === d) || (t.length > 15 && dice(normTitle(r.title), t) > .93));
}
function snowballModal() {
  const inc = includedRecords();
  modal({ title: 'Búsqueda de citas (snowballing)', icon: 'git-fork', wide: true,
    body: `<p class="small">Revisa las <b>referencias</b> de tus estudios incluidos (hacia atrás) y los artículos que los <b>citan</b> (hacia adelante) usando OpenAlex. Los que importes se registran como <b>“Otros métodos · búsqueda de citas”</b> y aparecen en la columna derecha del diagrama PRISMA.</p>
      ${inc.length ? `<div class="row"><label class="row small"><input type="checkbox" id="sbB" checked> Hacia atrás (referencias)</label><label class="row small"><input type="checkbox" id="sbF" checked> Hacia adelante (citado por)</label>
        <button class="btn pri" id="sbGo">${ic('search')} Buscar en ${inc.length} estudios incluidos</button><span id="sbProg" class="small muted"></span></div>
        <div id="sbRes" style="margin-top:12px"></div>` : `<div class="empty">${ic('git-fork')}<div>Primero incluye estudios a texto completo.</div></div>`}`,
    foot: `<button class="btn" data-x>Cerrar</button><button class="btn pri" id="sbImp" disabled>${ic('download')} Importar seleccionados</button>`,
    onMount: (m, close) => {
      if (!inc.length) return;
      let cands = [];
      $('#sbGo', m).onclick = async () => {
        const B = $('#sbB', m).checked, F = $('#sbF', m).checked; $('#sbGo', m).disabled = true; const prog = $('#sbProg', m);
        const map = new Map(); let noId = 0;
        for (let i = 0; i < inc.length; i++) {
          const r = inc[i]; prog.textContent = `Estudio ${i + 1}/${inc.length}…`;
          try {
            const w = await oaWork(r); if (!w) { noId++; continue; }
            const add = (x, dir) => { const k = x.id; const c = map.get(k) || { w: x, dirs: new Set(), from: new Set() }; c.dirs.add(dir); c.from.add(studyLabel(r)); map.set(k, c); };
            if (B && w.referenced_works && w.referenced_works.length) (await oaWorksByIds(w.referenced_works)).forEach(x => add(x, 'ref'));
            if (F) (await oaCiting(w.id)).forEach(x => add(x, 'cit'));
          } catch (e) { console.warn(e); if (e.status === 429 || e.status === 401 || e.status === 403) { toast(e.message, 'err'); prog.textContent = `Detenido en el estudio ${i + 1}/${inc.length}: ${e.message}`; break; } }
        }
        cands = [...map.values()].map(c => ({ ...c, rec: workToRecord(c.w) })).map(c => ({ ...c, dupe: !!inProject(c.rec) }))
          .sort((a, b) => (a.dupe - b.dupe) || (b.from.size - a.from.size) || ((b.w.cited_by_count || 0) - (a.w.cited_by_count || 0)));
        prog.textContent = `${cands.length} candidatos · ${cands.filter(c => c.dupe).length} ya están en tu proyecto${noId ? ` · ${noId} estudios sin DOI/PMID reconocible` : ''}`;
        draw();
      };
      const draw = () => {
        const q = ($('#sbQ', m) || {}).value || '';
        const terms = S.project.hlInclude.map(t => t.toLowerCase().replace(/\*/g, ''));
        const show = cands.filter(c => !q || (c.rec.title + ' ' + c.rec.abstract).toLowerCase().includes(q.toLowerCase()));
        $('#sbRes', m).innerHTML = `<div class="row" style="margin-bottom:8px"><input class="inp" id="sbQ" placeholder="Filtrar por palabra…" value="${esc(q)}" style="max-width:260px"><button class="btn sm" id="sbAll">Seleccionar visibles nuevos</button><button class="btn sm ghost" id="sbNone">Ninguno</button><span class="small muted">Ordenados por número de estudios incluidos conectados y citas.</span></div>
          <div class="tbl-wrap" style="max-height:52vh"><table class="tbl"><thead><tr><th></th><th>Registro</th><th>Relación</th><th>Citas</th></tr></thead><tbody>
          ${show.slice(0, 600).map(c => { const hit = terms.filter(t => t && (c.rec.title + ' ' + c.rec.abstract).toLowerCase().includes(t)).length; return `<tr style="${c.dupe ? 'opacity:.5' : ''}"><td><input type="checkbox" data-sbc="${esc(c.w.id)}" ${c.sel ? 'checked' : ''} ${c.dupe ? 'disabled' : ''}></td>
            <td><b>${esc(c.rec.title)}</b><div class="small muted">${esc(authorShort(c.rec))} · ${esc(c.rec.year)} · <i>${esc(c.rec.journal)}</i>${c.dupe ? ' · <span class="tag">ya en el proyecto</span>' : ''}${hit ? ` · <span class="tag ok">${hit} términos clave</span>` : ''}</div></td>
            <td class="small">${[...c.dirs].map(d => d === 'ref' ? 'Referenciado por' : 'Cita a').join(' / ')} ${esc([...c.from].slice(0, 3).join('; '))}${c.from.size > 3 ? '…' : ''}</td><td class="small">${c.w.cited_by_count || 0}</td></tr>`; }).join('')}</tbody></table></div>`;
        icons();
        const upd = () => { const n = cands.filter(c => c.sel).length; $('#sbImp', m).disabled = !n; $('#sbImp', m).innerHTML = `${ic('download')} Importar ${n} seleccionados`; icons(); };
        $$('[data-sbc]', m).forEach(cb => cb.onchange = () => { cands.find(c => c.w.id === cb.dataset.sbc).sel = cb.checked; upd(); });
        $('#sbQ', m).oninput = () => { clearTimeout(m._t); m._t = setTimeout(() => { draw(); const i = $('#sbQ', m); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
        $('#sbAll', m).onclick = () => { show.filter(c => !c.dupe).forEach(c => c.sel = true); draw(); };
        $('#sbNone', m).onclick = () => { cands.forEach(c => c.sel = false); draw(); };
        upd();
      };
      $('#sbImp', m).onclick = () => {
        const sel = cands.filter(c => c.sel); if (!sel.length) return;
        const imp = { id: uid(), name: 'Búsqueda de citas (OpenAlex)', db: 'Búsqueda de citas', origin: 'other', fmt: 'openalex', count: sel.length, date: today() };
        sel.forEach(c => { c.rec.source = 'Búsqueda de citas'; c.rec.origin = 'other'; c.rec.importId = imp.id; S.records.push(c.rec); });
        S.imports.push(imp); const d = runDedup(); save(); close(); render();
        toast(`${sel.length} registros importados como “otros métodos” · ${d.dups} duplicados. Críbalos en la pestaña Cribado.`);
      };
    } });
}

/* ---------- 12 · Verificación de referencias ---------- */
function citeIdsBySection() {
  const out = []; const tmp = document.createElement('div');
  Object.entries(S.manuscript).forEach(([sec, h]) => { tmp.innerHTML = h || ''; $$('.cite', tmp).forEach(c => (c.dataset.ids || '').split(',').filter(Boolean).forEach(id => out.push({ sec, id }))); });
  return out;
}
function localRefChecks() {
  const list = citedRefs().length ? citedRefs() : refPool(); const issues = [];
  const add = (r, sev, msg) => issues.push({ r, sev, msg });
  list.forEach(r => {
    if (!r.authors || !r.authors.length) add(r, 'warn', 'Sin autores');
    if (!r.year) add(r, 'warn', 'Sin año');
    else if (!/^\d{4}[a-z]?$/.test(String(r.year)) || +String(r.year).slice(0, 4) > new Date().getFullYear() + 1) add(r, 'warn', `Año sospechoso: “${r.year}”`);
    if (!r.title) add(r, 'bad', 'Sin título');
    if (!r.journal && r.type !== 'book' && r.type !== 'web') add(r, 'warn', 'Sin revista o fuente');
    if (r.type !== 'book' && !r.volume && !r.pages && !r.doi) add(r, 'warn', 'Faltan volumen/páginas y DOI');
    if (r.doi && !/^10\.\d{4,9}\/\S+$/.test(bareDoi(r.doi))) add(r, 'bad', `DOI con formato inválido: “${r.doi}”`);
    if (!r.doi) add(r, 'info', 'Sin DOI (muchas revistas lo exigen si existe)');
  });
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if ((a.doi && normDoi(a.doi) === normDoi(b.doi)) || dice(normTitle(a.title), normTitle(b.title)) > .95) add(b, 'bad', `Posible referencia duplicada de: ${refText(a).slice(0, 90)}…`);
  }
  const orphan = citeIdsBySection().filter(c => !refById(c.id));
  const secName = id => { const s = MS_SECTIONS.find(x => x.id === id); return s ? secTitle(s, S.project.type) : id; };
  return { list, issues, orphan: orphan.map(o => secName(o.sec)) };
}
async function onlineRefChecks(list, onProg) {
  const withDoi = list.filter(r => r.doi && /^10\./.test(bareDoi(r.doi))); const issues = []; const found = new Map(); const failed = new Set();
  for (let i = 0; i < withDoi.length; i += 40) {
    const ch = withDoi.slice(i, i + 40);
    try {
      const j = await apiGet(`${OA_BASE}/works?filter=doi:${ch.map(r => encodeURIComponent(bareDoi(r.doi).toLowerCase())).join('|')}&per-page=50&select=doi,display_name,is_retracted,publication_year`) || {};
      (j.results || []).forEach(w => found.set(normDoi(bareDoi(w.doi)), w));
    } catch (e) { ch.forEach(r => failed.add(r)); issues.push({ r: ch[0], sev: 'info', msg: `No se pudieron verificar ${ch.length} referencias: ${e.message}` }); if (e.status === 429) break; }
    onProg && onProg(Math.min(i + 40, withDoi.length), withDoi.length);
  }
  withDoi.forEach(r => {
    if (failed.has(r) || (!found.size && failed.size)) return; // sin respuesta del servicio: no se da por “no encontrado”
    const w = found.get(normDoi(bareDoi(r.doi)));
    if (!w) { issues.push({ r, sev: 'warn', msg: 'DOI no encontrado en OpenAlex (comprueba en doi.org)' }); return; }
    if (w.is_retracted) issues.push({ r, sev: 'bad', msg: 'ARTÍCULO RETRACTADO según OpenAlex/Retraction Watch: no lo cites como evidencia válida' });
    const sim = dice(normTitle(w.display_name), normTitle(r.title));
    if (sim < .7) issues.push({ r, sev: 'bad', msg: `El DOI corresponde a otro título: “${(w.display_name || '').slice(0, 100)}”` });
    if (w.publication_year && r.year && Math.abs(+w.publication_year - +String(r.year).slice(0, 4)) > 1) issues.push({ r, sev: 'warn', msg: `El año registrado (${r.year}) no coincide con el del DOI (${w.publication_year})` });
  });
  return { issues, checked: withDoi.length };
}
function refCheckModal() {
  const L = localRefChecks();
  const SEV = { bad: ['bad', 'x-circle', 'Error'], warn: ['warn', 'alert-triangle', 'Aviso'], info: ['', 'info', 'Sugerencia'] };
  const rows = iss => iss.sort((a, b) => ['bad', 'warn', 'info'].indexOf(a.sev) - ['bad', 'warn', 'info'].indexOf(b.sev)).map(x => `<div class="ref-item"><span class="tag ${SEV[x.sev][0]}">${ic(SEV[x.sev][1])} ${SEV[x.sev][2]}</span><div class="rx small"><b>${esc(x.msg)}</b><div class="muted">${esc(refText(x.r).slice(0, 180))}</div></div><button class="icon-btn" data-redit="${x.r.id}" title="Editar">${ic('pencil')}</button></div>`).join('');
  modal({ title: 'Verificación de referencias', icon: 'shield-check', wide: true,
    body: `<div class="grid g3" style="margin-bottom:10px"><div class="stat"><div class="ic c-pri">${ic('list')}</div><div><div class="v">${L.list.length}</div><div class="l">referencias revisadas</div></div></div>
      <div class="stat"><div class="ic ${L.issues.some(i => i.sev === 'bad') ? 'c-bad' : 'c-ok'}">${ic('alert-octagon')}</div><div><div class="v">${L.issues.filter(i => i.sev !== 'info').length}</div><div class="l">problemas de formato o datos</div></div></div>
      <div class="stat"><div class="ic ${L.orphan.length ? 'c-bad' : 'c-ok'}">${ic('unlink')}</div><div><div class="v">${L.orphan.length}</div><div class="l">citas en el texto sin referencia</div></div></div></div>
      ${L.orphan.length ? `<div class="card" style="background:var(--bad-soft);box-shadow:none"><b>${ic('unlink')} Citas huérfanas</b><div class="small">Hay citas en el texto que apuntan a referencias eliminadas, en: ${esc([...new Set(L.orphan)].join(', '))}. Haz clic sobre la cita en el manuscrito para corregirla.</div></div>` : ''}
      <div class="row" style="margin-bottom:8px"><button class="btn teal" id="rcOn">${ic('globe')} Verificar en línea (DOI, título, año y retractaciones)</button><span class="small muted" id="rcProg"></span></div>
      <div id="rcOnline"></div><h4 style="margin:10px 0 4px">Revisión de datos y formato</h4><div id="rcLocal">${rows(L.issues) || `<div class="small" style="color:var(--ok)">${ic('check-circle-2')} Sin problemas de formato.</div>`}</div>`,
    onMount: (m, close) => {
      const bindEd = () => $$('[data-redit]', m).forEach(b => b.onclick = () => { close(); editRecord(refById(b.dataset.redit)); });
      bindEd();
      $('#rcOn', m).onclick = async () => { $('#rcOn', m).disabled = true; const R = await onlineRefChecks(L.list, (i, n) => $('#rcProg', m).textContent = `Consultando ${i}/${n} DOI…`);
        $('#rcProg', m).textContent = `${R.checked} DOI verificados.`;
        $('#rcOnline', m).innerHTML = `<h4 style="margin:4px 0">Verificación en línea</h4>${rows(R.issues) || `<div class="small" style="color:var(--ok)">${ic('check-circle-2')} Todos los DOI existen, coinciden con el título y no hay retractaciones.</div>`}`; icons(); bindEd(); };
    } });
}
