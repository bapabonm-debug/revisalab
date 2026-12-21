/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 2: Datos crudos, importación y duplicados ===== */
const DV = { q: '', db: '', st: '', page: 0, per: 50, view: 'all', sort: 'added' };

async function importFiles(files, db, origin) {
  let added = 0, attached = 0; const errs = [];
  for (const file of files) {
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      let fmt, recs = [], text = '';
      if (ext === 'pdf') fmt = 'pdf';
      else if (['xls', 'xlsx', 'ods'].includes(ext)) fmt = 'xls';
      else { text = await readFileAs(file, 'text'); fmt = detectFormat(file.name, text); }
      const dbName = db === 'auto' ? (guessDb(fmt, text, file.name) || (fmt === 'pdf' ? 'Otra' : 'Otra')) : db;
      if (fmt === 'pdf') {
        const buf = await readFileAs(file, 'buffer');
        const meta = await parsePDF(buf, file.name);
        const key = uid(); await IDB.set('pdfs', key, new Blob([buf], { type: 'application/pdf' }));
        const pdfInfo = { key, name: file.name, size: file.size };
        // ¿coincide con un registro existente?
        const nt = normTitle(meta.title);
        const match = S.records.find(r => (meta.doi && normDoi(r.doi) === normDoi(meta.doi)) || (nt.length > 15 && dice(normTitle(r.title), nt) > .9));
        if (match) { match.pdf = pdfInfo; if (!match.abstract && meta.abstract) match.abstract = meta.abstract; attached++; continue; }
        recs = [newRecord({ ...meta, pdf: pdfInfo })];
      } else if (fmt === 'xls') recs = parseXLS(await readFileAs(file, 'buffer'));
      else if (fmt === 'bibtex') recs = parseBibTeX(text);
      else if (fmt === 'ris') recs = parseRIS(text);
      else if (fmt === 'medline') recs = parseMedline(text);
      else if (fmt === 'wos') recs = parseWoS(text);
      else if (fmt === 'json') { const j = JSON.parse(text); recs = (Array.isArray(j) ? j : j.records || []).map(o => newRecord(o)); }
      else recs = parseCSV(text);
      if (!recs.length) { errs.push(`${file.name}: no se encontraron registros`); continue; }
      const imp = { id: uid(), name: file.name, db: dbName, origin, fmt, count: recs.length, date: today() };
      recs.forEach(r => { r.source = dbName; r.origin = origin; r.importId = imp.id; }); requestPersistence();
      S.imports.push(imp); S.records.push(...recs); added += recs.length;
    } catch (e) { console.error(e); errs.push(`${file.name}: ${e.message}`); }
  }
  if (added) { const d = runDedup(); toast(`${added} registros importados · ${d.dups} duplicados detectados · ${d.possible} posibles`); }
  if (attached) toast(`${attached} PDF adjuntados a registros existentes`, 'info');
  errs.forEach(e => toast(e, 'err'));
  save(); render();
}
async function attachPdf(rec, file) {
  const buf = await readFileAs(file, 'buffer'); const key = uid();
  await IDB.set('pdfs', key, new Blob([buf], { type: 'application/pdf' }));
  if (rec.pdf) IDB.del('pdfs', rec.pdf.key);
  rec.pdf = { key, name: file.name, size: file.size }; save(); toast('PDF adjuntado');
}
async function openPdf(rec, page) {
  if (!rec.pdf) return;
  if (window.pdfjsLib) return pdfViewer(rec, page || 1);
  const b = await IDB.get('pdfs', rec.pdf.key);
  if (!b) return toast('El PDF no está en este navegador (proyecto importado sin PDF)', 'err');
  window.open(URL.createObjectURL(b), '_blank');
}
function pickFile(accept, multiple, cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
  i.onchange = () => cb([...i.files]); i.click();
}

function recordForm(r) {
  return `<div class="grid g2" style="gap:8px">
    <div style="grid-column:1/-1"><label class="f">DOI</label><div class="row nowrap"><input class="inp" name="doi" value="${esc(r.doi)}" placeholder="10.xxxx/xxxxx"><button class="btn" id="doiFill" type="button">${ic('wand-2')} Autocompletar (Crossref)</button></div></div>
    <div style="grid-column:1/-1"><label class="f">Título</label><textarea class="inp" name="title" style="min-height:50px">${esc(r.title)}</textarea></div>
    <div style="grid-column:1/-1"><label class="f">Autores (separados por ;  —  formato "Apellido, Nombre")</label><input class="inp" name="authors" value="${esc(r.authors.join('; '))}"></div>
    <div><label class="f">Año</label><input class="inp" name="year" value="${esc(r.year)}"></div>
    <div><label class="f">Revista / fuente</label><input class="inp" name="journal" value="${esc(r.journal)}"></div>
    <div><label class="f">Volumen</label><input class="inp" name="volume" value="${esc(r.volume)}"></div>
    <div><label class="f">Número</label><input class="inp" name="issue" value="${esc(r.issue)}"></div>
    <div><label class="f">Páginas</label><input class="inp" name="pages" value="${esc(r.pages)}"></div>
    <div><label class="f">PMID</label><input class="inp" name="pmid" value="${esc(r.pmid)}"></div>
    <div><label class="f">Base de datos</label><select class="inp" name="source">${DATABASES.map(d => `<option ${d === r.source ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
    <div><label class="f">Origen (PRISMA)</label><select class="inp" name="origin">${Object.entries(ORIGINS).map(([k, n]) => `<option value="${k}" ${k === r.origin ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div style="grid-column:1/-1"><label class="f">URL</label><input class="inp" name="url" value="${esc(r.url)}"></div>
    <div style="grid-column:1/-1"><label class="f">Resumen</label><textarea class="inp" name="abstract" style="min-height:110px">${esc(r.abstract)}</textarea></div>
    <div style="grid-column:1/-1"><label class="f">Palabras clave</label><input class="inp" name="keywords" value="${esc(r.keywords)}"></div>
  </div>`;
}
function readRecordForm(m, r) {
  $$('[name]', m).forEach(i => { const k = i.name; r[k] = k === 'authors' ? i.value.split(';').map(clean).filter(Boolean) : k === 'doi' ? cleanDoi(i.value) : i.value; });
}
function bindDoiFill(m) {
  $('#doiFill', m).onclick = async () => {
    const d = $('[name=doi]', m).value; if (!d) return toast('Escribe un DOI', 'err');
    try { const o = await crossrefDoi(d); Object.entries(o).forEach(([k, v]) => { const i = $(`[name=${k}]`, m); if (i && v) i.value = Array.isArray(v) ? v.join('; ') : v; }); toast('Datos recuperados de Crossref'); }
    catch (e) { toast('No se pudo recuperar el DOI', 'err'); }
  };
}
function editRecord(r, isNew = false, onSaved) {
  modal({ title: isNew ? 'Añadir registro manualmente' : 'Editar registro', icon: isNew ? 'file-plus' : 'file-pen', wide: true, body: recordForm(r),
    foot: `${!isNew ? `<button class="btn" id="pdfAtt">${ic('paperclip')} ${r.pdf ? 'Reemplazar PDF' : 'Adjuntar PDF'}</button>${r.pdf ? `<button class="btn" id="pdfOpen">${ic('file-text')} Ver PDF</button>` : ''}` : ''}<span class="sp"></span><button class="btn" data-x>Cancelar</button><button class="btn pri" id="recSave">${ic('save')} Guardar</button>`,
    onMount: (m, close) => {
      bindDoiFill(m);
      $('#recSave', m).onclick = () => { readRecordForm(m, r); if (!r.title) return toast('El título es obligatorio', 'err'); if (isNew) { S.records.push(r); runDedup(); } save(); close(); onSaved ? onSaved(r) : render(); toast('Registro guardado'); };
      const pa = $('#pdfAtt', m); if (pa) pa.onclick = () => pickFile('.pdf', false, async f => { await attachPdf(r, f[0]); close(); render(); });
      const po = $('#pdfOpen', m); if (po) po.onclick = () => openPdf(r);
    } });
}
function pubmedModal() {
  modal({ title: 'Buscar e importar directamente desde PubMed', icon: 'search', body: `
    <p class="small muted">Usa la API pública E-utilities de NCBI. Pega tu cadena de búsqueda tal como la usarías en PubMed.</p>
    <label class="f">Cadena de búsqueda</label><textarea class="inp" id="pmQ" style="font-family:Consolas,monospace">${esc((S.project.searches.find(s => /pubmed/i.test(s.db)) || {}).q || '')}</textarea>
    <label class="f">Máximo de registros a descargar</label><input class="inp" type="number" id="pmMax" value="500" style="max-width:160px">
    <div id="pmMsg" class="small" style="margin-top:8px"></div>`,
    foot: `<button class="btn" data-x>Cancelar</button><button class="btn pri" id="pmGo">${ic('download')} Buscar e importar</button>`,
    onMount: (m, close) => $('#pmGo', m).onclick = async () => {
      const q = $('#pmQ', m).value.trim(); if (!q) return;
      const msg = $('#pmMsg', m); msg.textContent = 'Buscando…';
      try {
        const { recs, count } = await pubmedSearch(q, Math.min(+$('#pmMax', m).value || 500, 5000), (i, n) => msg.textContent = `Descargando ${i}/${n}…`);
        const imp = { id: uid(), name: `PubMed API: ${q.slice(0, 60)}`, db: 'PubMed/MEDLINE', origin: 'database', fmt: 'medline', count: recs.length, date: today(), total: count };
        recs.forEach(r => { r.source = 'PubMed/MEDLINE'; r.importId = imp.id; });
        S.imports.push(imp); S.records.push(...recs);
        if (!S.project.searches.some(s => s.q === q)) S.project.searches.push({ db: 'PubMed/MEDLINE', date: today(), q, n: count, filters: '' });
        const d = runDedup(); save(); close(); render();
        toast(`${recs.length} de ${count} registros importados de PubMed · ${d.dups} duplicados`);
      } catch (e) { msg.textContent = 'Error: ' + e.message; }
    } });
}

function dupPairsHTML() {
  const pairs = S.dedup.pairs.filter(p => !S.dedup.decisions[p.key]);
  const byId = Object.fromEntries(S.records.map(r => [r.id, r]));
  const autoDups = S.records.filter(r => r.dup === 'duplicate');
  const side = (r, o) => `<div class="side"><div><b>${esc(r.title)}</b></div><div class="muted" style="margin-top:4px">${esc(r.authors.slice(0, 3).join('; '))}${r.authors.length > 3 ? '…' : ''}</div>
    <div class="row" style="margin-top:6px;gap:6px"><span class="tag ${r.year !== o.year ? 'warn' : ''}">${esc(r.year || 's.f.')}</span><span class="tag">${esc(r.source)}</span>${r.doi ? `<span class="tag ${normDoi(r.doi) !== normDoi(o.doi) ? 'warn' : 'info'}">${esc(r.doi)}</span>` : ''}${r.abstract ? `<span class="tag ok">con resumen</span>` : ''}</div><div class="small muted" style="margin-top:4px">${esc(r.journal)}</div></div>`;
  return `<div class="card"><h3>${ic('git-compare')} Posibles duplicados por revisar (${pairs.length})</h3>
    ${pairs.length ? pairs.slice(0, 60).map(p => { const a = byId[p.a], b = byId[p.b]; if (!a || !b) return ''; return `
      <div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row"><span class="tag warn">${ic('percent')} Similitud del título ${p.sim}%</span><span class="sp"></span>
        <button class="btn sm ok" data-dd="${p.key}" data-v="dup">${ic('copy-check')} Es duplicado</button><button class="btn sm" data-dd="${p.key}" data-v="notdup">${ic('copy')} No es duplicado</button></div>
        <div class="dup-pair">${side(a, b)}${side(b, a)}</div></div>`; }).join('') + (pairs.length > 60 ? `<p class="muted small">Mostrando 60 de ${pairs.length}. Resuelve estos para ver más.</p>` : '')
      : `<div class="empty">${ic('party-popper')}<div>No hay posibles duplicados pendientes.</div></div>`}</div>
    <div class="card"><h3>${ic('copy-x')} Duplicados eliminados automáticamente (${autoDups.length})</h3>
      <div class="small muted" style="margin-bottom:8px">Criterios: DOI o PMID idéntico, título normalizado idéntico con año compatible, o similitud ≥ 95% con primer autor y año compatibles. Se conserva el registro más completo y se fusionan sus datos.</div>
      <div class="tbl-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Registro duplicado</th><th>Base</th><th>Conservado</th><th></th></tr></thead><tbody>
      ${autoDups.slice(0, 300).map(r => { const k = byId[r.dupOf]; return `<tr><td class="ttl">${esc(r.title)}</td><td>${esc(r.source)}</td><td class="ttl muted">${esc(k ? k.title.slice(0, 90) : '')} <span class="tag">${esc(k ? k.source : '')}</span></td><td><button class="btn sm" data-undup="${r.id}" title="No es duplicado">${ic('undo-2')}</button></td></tr>`; }).join('')}
      </tbody></table></div></div>`;
}

TABS.push({
  id: 'datos', n: 'Datos crudos', icon: 'database', badge: () => S.records.length || '',
  render(v) {
    const st = stats();
    const dbs = [...new Set(S.records.map(r => r.source))];
    let list = S.records.filter(r => (!DV.db || r.source === DV.db) && (!DV.st || r.dup === DV.st || (DV.st === 'pdf' && r.pdf)) &&
      (!DV.q || (r.title + ' ' + r.authors.join(' ') + ' ' + r.doi + ' ' + r.journal + ' ' + r.year).toLowerCase().includes(DV.q.toLowerCase())));
    if (DV.sort === 'title') list = list.slice().sort((a, b) => normTitle(a.title).localeCompare(normTitle(b.title)));
    if (DV.sort === 'year') list = list.slice().sort((a, b) => (b.year || 0) - (a.year || 0));
    const pages = Math.max(1, Math.ceil(list.length / DV.per)); DV.page = Math.min(DV.page, pages - 1);
    const pg = list.slice(DV.page * DV.per, (DV.page + 1) * DV.per);
    v.innerHTML = `
    <div class="page-h"><h2>${ic('database')} Datos crudos</h2><span class="sp"></span>
      <button class="btn" id="btnManual">${ic('file-plus')} Añadir manual</button>
      <button class="btn" id="btnPubmed">${ic('search')} Buscar en PubMed</button>
      <button class="btn" id="btnSnow" title="Referencias y citas de los estudios incluidos (OpenAlex)">${ic('git-fork')} Búsqueda de citas</button>
      <button class="btn teal" id="btnDedup">${ic('scan-search')} Detectar duplicados</button>
      <button class="btn" id="btnExp">${ic('file-down')} Exportar</button></div>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="stat"><div class="ic c-pri">${ic('files')}</div><div><div class="v">${st.total}</div><div class="l">Registros identificados</div></div></div>
      <div class="stat"><div class="ic c-bad">${ic('copy-x')}</div><div><div class="v">${S.records.filter(r => r.dup === 'duplicate').length}</div><div class="l">Duplicados eliminados</div></div></div>
      <div class="stat"><div class="ic c-warn">${ic('git-compare')}</div><div><div class="v">${st.possible}</div><div class="l">Posibles duplicados</div></div></div>
      <div class="stat"><div class="ic c-ok">${ic('file-check-2')}</div><div><div class="v">${uniqueRecords().length}</div><div class="l">Registros únicos · ${st.withPdf} con PDF</div></div></div>
    </div>
    <div class="grid g2" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)">
      <div class="card"><h3>${ic('upload-cloud')} Importar resultados de las bases de datos</h3>
        <div class="row nowrap" style="margin-bottom:10px">
          <div style="flex:1"><label class="f">Base de datos de origen</label><select class="inp" id="impDb"><option value="auto">Detectar automáticamente</option>${DATABASES.map(d => `<option>${d}</option>`).join('')}</select></div>
          <div style="flex:1"><label class="f">Tipo de fuente (PRISMA)</label><select class="inp" id="impOrigin">${Object.entries(ORIGINS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
        </div>
        <div class="drop" id="drop">${ic('file-up')}<div style="font-weight:600;margin-top:6px">Arrastra aquí tus archivos o haz clic para seleccionarlos</div>
          <div class="small muted">Puedes subir varios a la vez. Los PDF se adjuntan al registro coincidente (DOI/título) o crean uno nuevo.</div>
          <div class="fmts">${['CSV (Scopus, PubMed, WoS)', 'BibTeX .bib', 'RIS .ris', 'PubMed .nbib / .txt', 'Excel .xls/.xlsx', 'WoS .txt/.ciw', 'PDF'].map(f => `<span class="tag pri">${f}</span>`).join('')}</div></div>
      </div>
      <div class="card"><h3>${ic('history')} Archivos importados (${S.imports.length})</h3>
        ${S.imports.length ? `<div class="tbl-wrap" style="max-height:230px"><table class="tbl"><thead><tr><th>Archivo</th><th>Base</th><th>n</th><th></th></tr></thead><tbody>
        ${S.imports.map(i => `<tr><td title="${esc(i.name)}">${esc(i.name.slice(0, 34))}<div class="small muted">${i.date} · ${i.fmt.toUpperCase()} · ${ORIGINS[i.origin].split(' ')[0]}</div></td>
          <td><select class="inp" data-impdb="${i.id}" style="padding:3px 6px;font-size:12px">${DATABASES.map(d => `<option ${d === i.db ? 'selected' : ''}>${d}</option>`).join('')}</select></td><td><b>${i.count}</b></td>
          <td><button class="icon-btn" data-impdel="${i.id}" title="Eliminar esta importación">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>`
        : `<div class="empty" style="padding:20px">${ic('inbox')}<div>Aún no has importado archivos</div></div>`}
        ${Object.keys(st.byDb).length ? `<div class="chips" style="margin-top:10px">${Object.entries(st.byDb).map(([k, n]) => `<span class="tag info">${ic('database')} ${esc(k)}: ${n}</span>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="row" style="margin-bottom:10px">
      <div class="seg"><button data-view="all" class="${DV.view === 'all' ? 'on' : ''}">${ic('table')} Todos los registros</button><button data-view="dups" class="${DV.view === 'dups' ? 'on' : ''}">${ic('git-compare')} Revisar duplicados ${st.possible ? `<span class="tag warn">${st.possible}</span>` : ''}</button></div>
    </div>
    ${DV.view === 'dups' ? dupPairsHTML() : `
    <div class="card" style="padding:12px">
      <div class="row" style="margin-bottom:10px">
        <div style="position:relative;flex:1;min-width:200px"><input class="inp" id="fq" placeholder="Buscar por título, autor, DOI, revista…" value="${esc(DV.q)}"></div>
        <select class="inp" id="fdb" style="max-width:190px"><option value="">Todas las bases</option>${dbs.map(d => `<option ${d === DV.db ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
        <select class="inp" id="fst" style="max-width:170px"><option value="">Todos los estados</option><option value="unique" ${DV.st === 'unique' ? 'selected' : ''}>Únicos</option><option value="duplicate" ${DV.st === 'duplicate' ? 'selected' : ''}>Duplicados</option><option value="possible" ${DV.st === 'possible' ? 'selected' : ''}>Posibles duplicados</option><option value="pdf" ${DV.st === 'pdf' ? 'selected' : ''}>Con PDF</option></select>
        <select class="inp" id="fsort" style="max-width:150px"><option value="added">Orden de importación</option><option value="title" ${DV.sort === 'title' ? 'selected' : ''}>Por título</option><option value="year" ${DV.sort === 'year' ? 'selected' : ''}>Por año</option></select>
        <span class="muted small">${list.length} registros</span>
      </div>
      ${S.records.length ? `<div class="tbl-wrap" style="max-height:62vh"><table class="tbl"><thead><tr><th>#</th><th>Título</th><th>Autores</th><th>Año</th><th>Revista</th><th>DOI</th><th>Base</th><th>Estado</th><th>${ic('paperclip')}</th><th></th></tr></thead><tbody>
      ${pg.map((r, i) => `<tr class="${r.dup === 'duplicate' ? 'dup' : ''}">
        <td class="muted">${DV.page * DV.per + i + 1}</td><td class="ttl"><a href="#" data-edit="${r.id}" style="color:inherit;text-decoration:none">${esc(r.title)}</a></td>
        <td class="small">${esc(r.authors.slice(0, 3).map(a => parseName(a).family).join(', '))}${r.authors.length > 3 ? ' et al.' : ''}</td>
        <td>${esc(r.year)}</td><td class="small">${esc((r.journal || '').slice(0, 40))}</td>
        <td class="small">${r.doi ? `<a href="https://doi.org/${esc(r.doi)}" target="_blank">${esc(r.doi.slice(0, 26))}</a>` : ''}</td>
        <td><span class="tag">${esc(r.source)}</span>${r.alsoIn && r.alsoIn.length ? `<div class="small muted">+ ${esc(r.alsoIn.join(', '))}</div>` : ''}</td>
        <td>${r.dup === 'duplicate' ? `<span class="tag bad">${ic('copy-x')} Duplicado</span>` : r.dup === 'possible' ? `<span class="tag warn">${ic('help-circle')} Posible</span>` : `<span class="tag ok">${ic('check')} Único</span>`}</td>
        <td>${r.pdf ? `<button class="icon-btn" data-pdf="${r.id}" title="${esc(r.pdf.name)}">${ic('file-text')}</button>` : `<button class="icon-btn" data-att="${r.id}" title="Adjuntar PDF">${ic('paperclip')}</button>`}</td>
        <td class="row nowrap" style="gap:0"><button class="icon-btn" data-edit="${r.id}">${ic('pencil')}</button><button class="icon-btn" data-del="${r.id}">${ic('trash-2')}</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="pager"><button class="btn sm" id="pPrev" ${DV.page === 0 ? 'disabled' : ''}>${ic('chevron-left')}</button><span class="small">Página ${DV.page + 1} de ${pages}</span><button class="btn sm" id="pNext" ${DV.page >= pages - 1 ? 'disabled' : ''}>${ic('chevron-right')}</button></div>`
      : `<div class="empty">${ic('table-properties')}<div>Importa archivos o añade registros para verlos aquí.</div><div class="small" style="margin-top:6px">¿Quieres explorar? Pulsa <b>Demo</b> arriba a la derecha.</div></div>`}
    </div>`}`;

    const drop = $('#drop', v);
    const doImport = files => importFiles(files, $('#impDb', v).value, $('#impOrigin', v).value);
    drop.onclick = () => pickFile('.csv,.tsv,.txt,.bib,.ris,.nbib,.xls,.xlsx,.ods,.pdf,.ciw,.json', true, doImport);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); doImport([...e.dataTransfer.files]); };
    $('#btnManual', v).onclick = () => editRecord(newRecord({ source: 'Otra' }), true);
    $('#btnPubmed', v).onclick = pubmedModal;
    $('#btnSnow', v).onclick = snowballModal;
    $('#btnDedup', v).onclick = () => { const d = runDedup(); save(); render(); toast(`${d.dups} duplicados · ${d.possible} posibles duplicados por revisar`); if (d.possible) { DV.view = 'dups'; render(); } };
    $('#btnExp', v).onclick = () => modal({ title: 'Exportar registros', icon: 'file-down', body: `<p>¿Qué registros quieres exportar?</p>
      <div class="row"><button class="btn" data-e="csv-all">${ic('sheet')} CSV · todos</button><button class="btn" data-e="csv-u">${ic('sheet')} CSV · únicos</button><button class="btn" data-e="ris-u">${ic('file-code')} RIS · únicos</button><button class="btn" data-e="bib-u">${ic('file-code')} BibTeX · únicos</button></div>`,
      onMount: (m, close) => $$('[data-e]', m).forEach(b => b.onclick = () => { const k = b.dataset.e; const L = k.endsWith('all') ? S.records : uniqueRecords(); const n = slug(S.project.title || 'registros');
        if (k.startsWith('csv')) download(n + '.csv', recordsToCSV(L), 'text/csv;charset=utf-8'); else if (k.startsWith('ris')) download(n + '.ris', recordsToRIS(L)); else download(n + '.bib', refsToBibTeX(L)); close(); }) });
    $$('[data-view]', v).forEach(b => b.onclick = () => { DV.view = b.dataset.view; render(); });
    $$('[data-impdb]', v).forEach(s => s.onchange = () => { const imp = S.imports.find(i => i.id === s.dataset.impdb); imp.db = s.value; S.records.filter(r => r.importId === imp.id).forEach(r => r.source = s.value); save(); render(); });
    $$('[data-impdel]', v).forEach(b => b.onclick = () => { const imp = S.imports.find(i => i.id === b.dataset.impdel); confirmBox(`¿Eliminar la importación "${esc(imp.name)}" y sus ${imp.count} registros?`, () => { S.records = S.records.filter(r => r.importId !== imp.id); S.imports = S.imports.filter(i => i !== imp); runDedup(); save(); render(); }); });
    if (DV.view === 'dups') {
      $$('[data-dd]', v).forEach(b => b.onclick = () => { S.dedup.decisions[b.dataset.dd] = b.dataset.v; runDedup(); save(); render(); });
      $$('[data-undup]', v).forEach(b => b.onclick = () => { const r = S.records.find(x => x.id === b.dataset.undup); S.dedup.decisions[[r.id, r.dupOf].sort().join('|')] = 'notdup'; runDedup(); save(); render(); });
      return;
    }
    const fq = $('#fq', v); if (fq) { fq.oninput = () => { DV.q = fq.value; DV.page = 0; clearTimeout(fq._t); fq._t = setTimeout(() => { render(); const n = $('#fq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); }; }
    const fdb = $('#fdb', v); if (fdb) fdb.onchange = () => { DV.db = fdb.value; DV.page = 0; render(); };
    const fst = $('#fst', v); if (fst) fst.onchange = () => { DV.st = fst.value; DV.page = 0; render(); };
    const fs = $('#fsort', v); if (fs) fs.onchange = () => { DV.sort = fs.value; render(); };
    const pp = $('#pPrev', v); if (pp) pp.onclick = () => { DV.page--; render(); };
    const pn = $('#pNext', v); if (pn) pn.onclick = () => { DV.page++; render(); };
    $$('[data-edit]', v).forEach(a => a.onclick = e => { e.preventDefault(); editRecord(S.records.find(r => r.id === a.dataset.edit)); });
    $$('[data-del]', v).forEach(b => b.onclick = () => { const r = S.records.find(x => x.id === b.dataset.del); confirmBox(`¿Eliminar el registro "${esc(r.title.slice(0, 80))}"?`, () => { S.records = S.records.filter(x => x !== r); runDedup(); save(); render(); }); });
    $$('[data-pdf]', v).forEach(b => b.onclick = () => openPdf(S.records.find(r => r.id === b.dataset.pdf)));
    $$('[data-att]', v).forEach(b => b.onclick = () => pickFile('.pdf', false, async f => { await attachPdf(S.records.find(r => r.id === b.dataset.att), f[0]); render(); }));
  }
});
