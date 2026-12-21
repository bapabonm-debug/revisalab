/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 8: Referencias ===== */
TABS.push({
  id: 'referencias', n: 'Referencias', icon: 'quote', badge: () => citedRefs().length || '',
  render(v) {
    const style = S.settings.citeStyle; const refs = citedRefs(); const order = citationOrder();
    const notCited = refPool().filter(r => !order.includes(r.id));
    v.innerHTML = `<div class="page-h"><h2>${ic('quote')} Referencias</h2><span class="sp"></span>
      <div class="seg"><button data-cs="apa" class="${style === 'apa' ? 'on' : ''}">APA 7</button><button data-cs="vancouver" class="${style === 'vancouver' ? 'on' : ''}">Vancouver</button></div>
      <button class="btn teal" id="rChk">${ic('shield-check')} Verificar referencias</button>
      <button class="btn" id="rAdd">${ic('plus')} Añadir manual</button><button class="btn" id="rImp">${ic('upload')} Importar .bib / .ris</button>
      <button class="btn" id="rCopy">${ic('copy')} Copiar lista</button><button class="btn" id="rBib">${ic('file-code')} Exportar .bib</button><button class="btn" id="rRis">${ic('file-code')} Exportar .ris</button></div>
    <div class="grid g2" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">
      <div class="card"><h3>${ic('list-ordered')} Lista de referencias del manuscrito · ${style === 'apa' ? 'APA 7.ª ed. (orden alfabético)' : 'Vancouver / ICMJE (orden de aparición)'}</h3>
        <label class="row small" style="margin-bottom:8px"><input type="checkbox" id="allInc" ${S.settings.refsAllIncluded ? 'checked' : ''}> Incluir todos los estudios incluidos aunque no estén citados en el texto</label>
        ${refs.length ? refs.map((r, i) => `<div class="ref-item">${style === 'vancouver' ? `<span class="rn">${i + 1}.</span>` : ''}<div class="rx" ${style === 'apa' ? 'style="padding-left:2em;text-indent:-2em"' : ''}>${refHTML(r)}</div><button class="icon-btn" data-redit="${r.id}">${ic('pencil')}</button></div>`).join('')
        : `<div class="empty">${ic('quote')}<div>Aún no hay citas en el manuscrito.</div><div class="small">Usa el botón <b>Citar</b> en cualquier sección del manuscrito.</div></div>`}
      </div>
      <div>
        <div class="card"><h3>${ic('book-plus')} Disponibles sin citar (${notCited.length})</h3>
          <div class="small muted" style="margin-bottom:6px">Estudios incluidos y referencias manuales que todavía no se citan en el texto.</div>
          <div style="max-height:40vh;overflow:auto">${notCited.map(r => `<div class="ref-item"><div class="rx small">${refHTML(r)}<div>${r._kind === 'study' ? '<span class="tag ok">Estudio incluido</span>' : '<span class="tag pri">Manual</span>'}</div></div>${r._kind === 'manual' ? `<button class="icon-btn" data-redit="${r.id}">${ic('pencil')}</button><button class="icon-btn" data-rdel="${r.id}">${ic('trash-2')}</button>` : ''}</div>`).join('') || '<div class="muted small">—</div>'}</div></div>
        <div class="card"><h3>${ic('info')} Formatos</h3><div class="small" style="line-height:1.6">
          <b>APA 7:</b> (Apellido, año) · (Apellido y Apellido, año) · (Apellido et al., año). Lista alfabética con sangría francesa y DOI como URL.<br>
          <b>Vancouver:</b> números entre corchetes por orden de aparición [1], [2-4]. Hasta 6 autores, luego “et al”.<br>
          Para cambiar el estilo de todo el documento basta con el selector superior: las citas del texto se reformatean solas.</div></div>
      </div></div>`;
    $$('[data-cs]', v).forEach(b => b.onclick = () => { S.settings.citeStyle = b.dataset.cs; save(); render(); });
    $('#rChk', v).onclick = refCheckModal;
    $('#allInc', v).onchange = e => { S.settings.refsAllIncluded = e.target.checked; save(); render(); };
    $('#rAdd', v).onclick = () => editRecord(newRecord({ source: 'Manual', origin: 'other' }), false, r => { if (!S.refs.includes(r)) S.refs.push(r); save(); render(); });
    $('#rImp', v).onclick = () => pickFile('.bib,.ris,.nbib,.txt', true, async fs => {
      let n = 0; for (const f of fs) { const t = await readFileAs(f); const fmt = detectFormat(f.name, t); const rs = fmt === 'bibtex' ? parseBibTeX(t) : fmt === 'ris' ? parseRIS(t) : fmt === 'medline' ? parseMedline(t) : []; rs.forEach(r => { r.source = 'Manual'; S.refs.push(r); }); n += rs.length; }
      save(); render(); toast(`${n} referencias añadidas`);
    });
    $('#rCopy', v).onclick = () => { const txt = refs.map((r, i) => (style === 'vancouver' ? `${i + 1}. ` : '') + refText(r)).join('\n'); navigator.clipboard.writeText(txt).then(() => toast('Lista copiada al portapapeles')); };
    $('#rBib', v).onclick = () => download('referencias.bib', refsToBibTeX(refs.length ? refs : refPool()));
    $('#rRis', v).onclick = () => download('referencias.ris', recordsToRIS(refs.length ? refs : refPool()));
    $$('[data-redit]', v).forEach(b => b.onclick = () => editRecord(refById(b.dataset.redit)));
    $$('[data-rdel]', v).forEach(b => b.onclick = () => { S.refs = S.refs.filter(r => r.id !== b.dataset.rdel); save(); render(); });
  }
});
