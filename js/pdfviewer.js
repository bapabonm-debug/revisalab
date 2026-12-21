/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Visor de PDF integrado: resaltado, citas textuales y notas vinculadas ===== */
const PVW = { scale: 1.3 };

function quoteTargets(r) {
  const t = [{ v: 'note', l: 'Solo nota (sin vincular)' }];
  S.extractionFields.forEach(f => t.push({ v: 'ext:' + f.id, l: 'Extracción · ' + f.name }));
  const tool = r.rob && TOOLS[r.rob.tool];
  if (tool) tool.items.forEach(it => t.push({ v: 'rob:' + it.id, l: `Sesgo (${tool.name}) · ${it.q.slice(0, 60)}` }));
  else t.push({ v: 'rob:', l: 'Sesgo · (elige primero la herramienta en la pestaña Sesgo)', dis: true });
  return t;
}
function applyQuote(r, q) {
  const txt = `“${q.text}” (p. ${q.page})`;
  const [kind, id] = q.target.split(':');
  if (kind === 'ext' && id) { r.extraction = r.extraction || {}; const cur = r.extraction[id] || ''; if (!cur.includes(q.text)) r.extraction[id] = (cur ? cur + '\n' : '') + txt; }
  if (kind === 'rob' && id && r.rob) { r.rob.notes = r.rob.notes || {}; const cur = r.rob.notes[id] || ''; if (!cur.includes(q.text)) r.rob.notes[id] = (cur ? cur + ' · ' : '') + txt; }
}
function targetLabel(r, v) { const t = quoteTargets(r).find(x => x.v === v); return t ? t.l : v; }

async function pdfViewer(rec, page = 1) {
  if (!rec.pdf) return toast('Este registro no tiene PDF adjunto', 'err');
  const blob = await IDB.get('pdfs', rec.pdf.key);
  if (!blob) return toast('El PDF no está en este navegador (proyecto importado sin PDF)', 'err');
  rec.quotes = rec.quotes || [];
  const body = el(`<div class="pv-wrap">
    <div class="pv-main"><div class="pv-bar row nowrap">
      <button class="icon-btn" id="pvPrev" title="Página anterior">${ic('chevron-left')}</button><span class="small"><input class="inp" id="pvPg" style="width:56px;padding:3px 6px" value="${page}"> / <span id="pvN">…</span></span>
      <button class="icon-btn" id="pvNext" title="Página siguiente">${ic('chevron-right')}</button><span class="vsep"></span>
      <button class="icon-btn" id="pvZo" title="Alejar">${ic('zoom-out')}</button><button class="icon-btn" id="pvZi" title="Acercar">${ic('zoom-in')}</button>
      <span class="sp"></span><span class="small muted">${ic('mouse-pointer-2')} Selecciona texto para guardar una cita</span>
      <button class="btn sm ghost" id="pvTab">${ic('external-link')} Abrir en pestaña</button></div>
      <div class="pv-pages" id="pvPages"></div></div>
    <div class="pv-side"><h4 style="margin:0 0 6px">${ic('quote')} Citas y notas (<span id="pvQn">0</span>)</h4><div id="pvQs"></div></div></div>`);
  const { m, close } = modal({ title: esc(studyLabel(rec)) + ' · ' + esc((rec.title || '').slice(0, 70)), icon: 'file-text', body, wide: true, foot: null });
  m.querySelector('.modal').classList.add('pdfmodal');
  const doc = await pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
  $('#pvN', m).textContent = doc.numPages;
  let cur = Math.min(Math.max(1, page), doc.numPages);
  const pages = $('#pvPages', m);

  const listQuotes = () => {
    $('#pvQn', m).textContent = rec.quotes.length;
    $('#pvQs', m).innerHTML = rec.quotes.map(q => `<div class="pv-q"><div class="small"><a href="#" data-qpg="${q.page}">p. ${q.page}</a> · <span class="tag ${q.target.startsWith('ext') ? 'teal' : q.target.startsWith('rob') ? 'warn' : ''}" style="font-size:10.5px">${esc(targetLabel(rec, q.target).slice(0, 48))}</span></div>
      <div class="qt">“${esc(q.text)}”</div>${q.note ? `<div class="small muted">${esc(q.note)}</div>` : ''}<button class="icon-btn" data-qdel="${q.id}" title="Eliminar cita">${ic('trash-2')}</button></div>`).join('') || '<div class="small muted">Aún no hay citas. Selecciona un fragmento del PDF, elige a qué variable o dominio de sesgo corresponde y se copiará allí con su número de página.</div>';
    $$('[data-qpg]', m).forEach(a => a.onclick = e => { e.preventDefault(); show(+a.dataset.qpg); });
    $$('[data-qdel]', m).forEach(b => b.onclick = () => { rec.quotes = rec.quotes.filter(q => q.id !== b.dataset.qdel); save(); listQuotes(); show(cur); });
    icons();
  };
  const markHighlights = (layer, pg) => {
    const qs = rec.quotes.filter(q => q.page === pg).map(q => q.text.replace(/\s+/g, ' ').toLowerCase());
    if (!qs.length) return;
    $$('span', layer).forEach(sp => { const t = sp.textContent.replace(/\s+/g, ' ').trim().toLowerCase(); if (t.length > 2 && qs.some(q => q.includes(t))) sp.classList.add('hl'); });
  };
  async function show(n) {
    cur = Math.min(Math.max(1, n), doc.numPages); $('#pvPg', m).value = cur;
    const p = await doc.getPage(cur); const vp = p.getViewport({ scale: PVW.scale });
    pages.innerHTML = ''; const box = el(`<div class="pv-page" style="width:${vp.width}px;height:${vp.height}px"><canvas></canvas><div class="textLayer"></div></div>`);
    pages.appendChild(box);
    const cv = $('canvas', box); const dpr = window.devicePixelRatio || 1;
    cv.width = vp.width * dpr; cv.height = vp.height * dpr; cv.style.width = vp.width + 'px'; cv.style.height = vp.height + 'px';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    await p.render({ canvasContext: ctx, viewport: vp }).promise;
    const layer = $('.textLayer', box); layer.style.setProperty('--scale-factor', vp.scale);
    const tc = await p.getTextContent();
    await pdfjsLib.renderTextLayer({ textContentSource: tc, container: layer, viewport: vp }).promise;
    markHighlights(layer, cur);
  }
  // selección -> burbuja para guardar
  pages.addEventListener('mouseup', e => {
    setTimeout(() => {
      const sel = getSelection(); const text = sel.toString().replace(/\s+/g, ' ').trim();
      $$('.pv-pop', m).forEach(x => x.remove());
      if (text.length < 3) return;
      const rect = sel.getRangeAt(0).getBoundingClientRect(); const pr = pages.getBoundingClientRect();
      const pop = el(`<div class="pv-pop" style="top:${rect.bottom - pr.top + pages.scrollTop + 6}px;left:${Math.max(4, Math.min(rect.left - pr.left, pr.width - 330))}px">
        <div class="small" style="max-height:60px;overflow:auto;margin-bottom:6px">“${esc(text.slice(0, 300))}”</div>
        <select class="inp" id="qT" style="font-size:12.5px">${quoteTargets(rec).map(t => `<option value="${t.v}" ${t.dis ? 'disabled' : ''}>${esc(t.l)}</option>`).join('')}</select>
        <input class="inp" id="qN" placeholder="Nota (opcional)" style="margin-top:6px;font-size:12.5px">
        <div class="row" style="margin-top:6px;justify-content:flex-end"><button class="btn sm ghost" id="qX">Cancelar</button><button class="btn sm pri" id="qOk">${ic('bookmark-plus')} Guardar cita</button></div></div>`);
      pages.appendChild(pop); icons();
      $('#qX', pop).onclick = () => pop.remove();
      $('#qOk', pop).onclick = () => {
        const q = { id: uid(), page: cur, text: text.slice(0, 1500), note: $('#qN', pop).value.trim(), target: $('#qT', pop).value, date: today() };
        rec.quotes.push(q); applyQuote(rec, q); save(); pop.remove(); sel.removeAllRanges(); listQuotes(); show(cur);
        toast(q.target === 'note' ? 'Cita guardada' : 'Cita guardada y copiada en ' + targetLabel(rec, q.target).split(' · ')[0]);
      };
    }, 10);
  });
  $('#pvPrev', m).onclick = () => show(cur - 1); $('#pvNext', m).onclick = () => show(cur + 1);
  $('#pvPg', m).onchange = e => show(+e.target.value || 1);
  $('#pvZi', m).onclick = () => { PVW.scale = Math.min(3, PVW.scale + .2); show(cur); };
  $('#pvZo', m).onclick = () => { PVW.scale = Math.max(.6, PVW.scale - .2); show(cur); };
  $('#pvTab', m).onclick = () => window.open(URL.createObjectURL(blob), '_blank');
  m.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  const origClose = close; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) { if (S.tab === 'extraccion' || S.tab === 'sesgo') render(); } });
  listQuotes(); await show(cur);
  return origClose;
}
