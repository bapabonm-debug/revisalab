/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Exportación: Word (.docx) y LaTeX (.zip para Overleaf) ===== */
function msSectionsWithContent() {
  const type = S.project.type;
  return sectionsFor(type).filter(s => plainLen(S.manuscript[s.id]) > 0 || /figblock/.test(S.manuscript[s.id] || ''));
}
async function prepareFigures() {
  const nums = figureNumbers(); const out = {};
  for (const f of S.figures) {
    const c = figContent(f);
    if (c.rows) out[f.id] = { f, num: nums[f.id], rows: c.rows };
    else { const p = await figToPng(f); if (p) out[f.id] = { f, num: nums[f.id], png: p }; }
  }
  return out;
}

/* ---------- DOCX ---------- */
async function exportDocx() {
  if (!window.docx) return toast('No se pudo cargar la librería de Word (revisa tu conexión)', 'err');
  toast('Generando documento Word…', 'info');
  const D = docx; const { Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ImageRun, AlignmentType, BorderStyle, Footer, PageNumber } = D;
  const type = S.project.type; const figs = await prepareFigures(); const order = citationOrder(); const style = S.settings.citeStyle;
  const children = [];
  const SZ = 24;
  const runsOf = (node, fmt = {}) => {
    const out = [];
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\u00a0/g, ' '); if (t) out.push(new TextRun({ text: t, bold: fmt.b, italics: fmt.i, underline: fmt.u ? {} : undefined, superScript: fmt.sup, subScript: fmt.sub })); return; }
      if (n.nodeType !== 1) return;
      const tg = n.tagName;
      if (n.classList.contains('cite')) { out.push(new TextRun({ text: inText(n.dataset.ids.split(','), style, order), bold: fmt.b, italics: fmt.i })); return; }
      if (tg === 'BR') { out.push(new TextRun({ break: 1 })); return; }
      const f2 = { ...fmt }; if (/^(B|STRONG)$/.test(tg)) f2.b = true; if (/^(I|EM)$/.test(tg)) f2.i = true; if (tg === 'U') f2.u = true; if (tg === 'SUP') f2.sup = true; if (tg === 'SUB') f2.sub = true;
      out.push(...runsOf(n, f2));
    });
    return out;
  };
  const tableOf = rows => {
    const cols = Math.max(...rows.map(r => r.length));
    const border = { style: BorderStyle.SINGLE, size: 4, color: '999999' };
    return new Table({ width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, children: Array.from({ length: cols }, (_, j) => new TableCell({
        borders: { top: border, bottom: border, left: border, right: border },
        shading: i === 0 ? { fill: 'EDEFF5' } : undefined,
        children: [new Paragraph({ spacing: { line: 240, before: 20, after: 20 }, children: [new TextRun({ text: String(r[j] ?? ''), bold: i === 0, size: 18 })] })] })) })) });
  };
  const figOut = id => {
    const x = figs[id]; if (!x) return [];
    if (x.rows) return [new Paragraph({ keepNext: true, spacing: { before: 200, after: 80, line: 276 }, children: [new TextRun({ text: x.num + '. ', bold: true }), new TextRun({ text: x.f.caption })] }), tableOf(x.rows), new Paragraph({ text: '' })];
    const maxW = 600; let w = x.png.w, h = x.png.h; if (w > maxW) { h = h * maxW / w; w = maxW; } if (h > 820) { w = w * 820 / h; h = 820; }
    return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 200 }, children: [new ImageRun({ data: dataUrlToBytes(x.png.dataUrl), transformation: { width: Math.round(w), height: Math.round(h) } })] }),
      new Paragraph({ spacing: { after: 200, line: 276 }, children: [new TextRun({ text: x.num + '. ', bold: true }), new TextRun({ text: x.f.caption })] })];
  };
  const blocks = container => {
    const out = []; let inlineBuf = null;
    const flush = () => { if (inlineBuf && inlineBuf.childNodes.length && inlineBuf.textContent.trim()) out.push(new Paragraph({ children: runsOf(inlineBuf) })); inlineBuf = null; };
    container.childNodes.forEach(n => {
      if (n.nodeType === 3 || (n.nodeType === 1 && /^(B|I|U|EM|STRONG|SPAN|SUP|SUB|A|BR)$/.test(n.tagName) && !n.classList.contains('figblock'))) { inlineBuf = inlineBuf || document.createElement('p'); inlineBuf.appendChild(n.cloneNode(true)); return; }
      flush(); if (n.nodeType !== 1) return;
      if (n.classList.contains('figblock')) { out.push(...figOut(n.dataset.fig)); return; }
      if (/^H[1-6]$/.test(n.tagName)) { out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runsOf(n) })); return; }
      if (n.tagName === 'UL') { $$(':scope > li', n).forEach(li => out.push(new Paragraph({ bullet: { level: 0 }, children: runsOf(li) }))); return; }
      if (n.tagName === 'OL') { $$(':scope > li', n).forEach((li, i) => out.push(new Paragraph({ indent: { left: 540, hanging: 300 }, children: [new TextRun(`${i + 1}. `), ...runsOf(li)] }))); return; }
      if (n.querySelector && n.querySelector('.figblock')) { out.push(...blocks(n)); return; }
      if (n.textContent.trim()) out.push(new Paragraph({ children: runsOf(n) }));
    });
    flush(); return out;
  };
  const tmp = document.createElement('div');
  const secs = msSectionsWithContent();
  const get = id => { tmp.innerHTML = S.manuscript[id] || ''; return tmp; };
  // portada
  children.push(new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, children: [new TextRun({ text: get('titulo').textContent.trim() || S.project.title || 'Título', bold: true, size: 32 })] }));
  if (plainLen(S.manuscript.autores)) blocks(get('autores')).forEach(p => children.push(p));
  MS_GROUPS.forEach(g => {
    const ss = secs.filter(s => s.g === g.id && !['titulo', 'autores'].includes(s.id)); if (!ss.length) return;
    if (g.id !== 'front') children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360 }, text: g.n }));
    ss.forEach(s => {
      if (s.id === 'palabras') { children.push(new Paragraph({ children: [new TextRun({ text: 'Palabras clave: ', bold: true }), ...runsOf(get('palabras'))] })); return; }
      const single = ss.length === 1 && g.id === 'intro' && type === 'nr';
      children.push(new Paragraph({ heading: g.id === 'front' ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2, text: s.id === 'resumen' ? 'Resumen' : secTitle(s, type) }));
      blocks(get(s.id)).forEach(p => children.push(p));
    });
  });
  // referencias
  const refs = citedRefs();
  if (refs.length) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360 }, text: 'Referencias' }));
    refs.forEach((r, i) => children.push(new Paragraph({ indent: style === 'apa' ? { left: 720, hanging: 720 } : { left: 500, hanging: 500 },
      children: [...(style === 'vancouver' ? [new TextRun(`${i + 1}. `)] : []), ...formatRef(r).map(x => new TextRun({ text: x.t, italics: x.i }))] })));
  }
  // anexo: lista de chequeo
  if (S.settings.appendChecklist !== false) {
    children.push(new Paragraph({ pageBreakBefore: true, heading: HeadingLevel.HEADING_1, text: `Anexo. Lista de chequeo ${CHECKLISTS[REVIEW_TYPES[type].checklist].name}` }));
    children.push(tableOf(checklistRows()));
  }
  const doc = new D.Document({
    creator: 'RevisaLab', title: S.project.title || 'Manuscrito',
    styles: { default: { document: { run: { font: S.settings.font, size: SZ }, paragraph: { spacing: { line: S.settings.doubleSpace ? 480 : 300, after: 120 } } } } },
    sections: [{ properties: { lineNumbers: S.settings.lineNumbers ? { countBy: 1, restart: D.LineNumberRestartFormat.CONTINUOUS } : undefined,
      page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] }) },
      children }]
  });
  const blob = await D.Packer.toBlob(doc);
  download(slug(S.project.title || 'manuscrito') + '.docx', blob);
  S.project.manualSteps.exportar = true; save(); renderNav();
  toast('Documento Word exportado');
}

/* ---------- LaTeX ---------- */
const texEsc = s => String(s ?? '').replace(/\\/g, '\\textbackslash{}').replace(/([&%$#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}').replace(/\u00a0/g, '~').replace(/≥/g, '$\\geq$').replace(/≤/g, '$\\leq$').replace(/±/g, '$\\pm$').replace(/⊕/g, '$\\oplus$').replace(/◯/g, '$\\circ$');
async function exportLatex() {
  if (!window.JSZip) return toast('No se pudo cargar JSZip', 'err');
  toast('Generando proyecto LaTeX…', 'info');
  const type = S.project.type; const figs = await prepareFigures(); const style = S.settings.citeStyle;
  const zip = new JSZip(); const fdir = zip.folder('figuras');
  const used = new Set();
  const inl = node => { let s = ''; node.childNodes.forEach(n => {
    if (n.nodeType === 3) { s += texEsc(n.textContent); return; } if (n.nodeType !== 1) return;
    if (n.classList.contains('cite')) { const ks = n.dataset.ids.split(',').map(refById).filter(Boolean).map(r => { used.add(r.id); return bibKey(r); }); s += (style === 'apa' ? '\\parencite{' : '\\cite{') + ks.join(',') + '}'; return; }
    if (n.tagName === 'BR') { s += '\\\\\n'; return; }
    const t = n.tagName, c = inl(n);
    s += /^(B|STRONG)$/.test(t) ? `\\textbf{${c}}` : /^(I|EM)$/.test(t) ? `\\textit{${c}}` : t === 'U' ? `\\underline{${c}}` : t === 'SUP' ? `\\textsuperscript{${c}}` : t === 'SUB' ? `\\textsubscript{${c}}` : c;
  }); return s; };
  const figTex = id => {
    const x = figs[id]; if (!x) return '';
    if (x.rows) { const n = Math.max(...x.rows.map(r => r.length));
      return `\n\\begin{table}[htbp]\n\\centering\n\\caption{${texEsc(x.f.caption)}}\n\\small\n\\begin{tabularx}{\\textwidth}{${'>{\\raggedright\\arraybackslash}X'.repeat(n)}}\n\\toprule\n${x.rows.map((r, i) => Array.from({ length: n }, (_, j) => i === 0 ? `\\textbf{${texEsc(r[j] ?? '')}}` : texEsc(r[j] ?? '')).join(' & ') + ' \\\\' + (i === 0 ? '\n\\midrule' : '')).join('\n')}\n\\bottomrule\n\\end{tabularx}\n\\end{table}\n`; }
    const fn = `fig-${id}.png`; fdir.file(fn, x.png.dataUrl.split(',')[1], { base64: true });
    return `\n\\begin{figure}[htbp]\n\\centering\n\\includegraphics[width=\\linewidth,height=0.85\\textheight,keepaspectratio]{figuras/${fn}}\n\\caption{${texEsc(x.f.caption)}}\n\\end{figure}\n`;
  };
  const blk = container => { let s = ''; let buf = '';
    const flush = () => { const b = buf.trim().replace(/^(\\\\\s*)+|(\\\\\s*)+$/g, ''); if (b.trim()) s += b.trim() + '\n\n'; buf = ''; };
    container.childNodes.forEach(n => {
      if (n.nodeType === 3 || (n.nodeType === 1 && /^(B|I|U|EM|STRONG|SPAN|SUP|SUB|A|BR)$/.test(n.tagName))) { const w = document.createElement('span'); w.appendChild(n.cloneNode(true)); buf += inl(w); return; }
      flush(); if (n.nodeType !== 1) return;
      if (n.classList.contains('figblock')) { s += figTex(n.dataset.fig); return; }
      if (/^H[1-6]$/.test(n.tagName)) { s += `\\paragraph{${inl(n)}}\n`; return; }
      if (n.tagName === 'UL' || n.tagName === 'OL') { const e = n.tagName === 'UL' ? 'itemize' : 'enumerate'; s += `\\begin{${e}}\n${$$(':scope > li', n).map(li => '  \\item ' + inl(li)).join('\n')}\n\\end{${e}}\n\n`; return; }
      if (n.querySelector && n.querySelector('.figblock')) { s += blk(n); return; }
      const t = inl(n).trim().replace(/(\\\\\s*)+$/, ''); if (t.replace(/\\\\\s*/g, '').trim()) s += t + '\n\n';
    }); flush(); return s; };
  const tmp = document.createElement('div'); const get = id => { tmp.innerHTML = S.manuscript[id] || ''; return tmp; };
  const secs = msSectionsWithContent();
  const title = get('titulo').textContent.trim() || S.project.title || 'Título';
  const authors = plainLen(S.manuscript.autores) ? [...get('autores').querySelectorAll('p')].map(p => texEsc(p.textContent)).join(' \\\\ ') || texEsc(get('autores').textContent) : texEsc(S.project.authors).replace(/\n/g, ' \\\\ ');
  let body = '';
  MS_GROUPS.forEach(g => {
    const ss = secs.filter(s => s.g === g.id && !['titulo', 'autores', 'resumen', 'palabras'].includes(s.id)); if (!ss.length) return;
    body += `\n\\section{${texEsc(g.n)}}\n`;
    ss.forEach(s => { body += `\\subsection{${texEsc(secTitle(s, type))}}\n${blk(get(s.id))}`; });
  });
  const abstract = plainLen(S.manuscript.resumen) ? blk(get('resumen')) : '';
  const kw = plainLen(S.manuscript.palabras) ? texEsc(get('palabras').textContent.trim()) : texEsc(S.project.keywords);
  const refs = citedRefs(); refs.forEach(r => used.add(r.id));
  const bibList = [...used].map(refById).filter(Boolean);
  const ck = checklistRows();
  const ckTex = S.settings.appendChecklist !== false ? `\n\\clearpage\n\\appendix\n\\section{Lista de chequeo ${texEsc(CHECKLISTS[REVIEW_TYPES[type].checklist].name)}}\n\\small\n\\begin{longtable}{p{0.06\\textwidth}p{0.2\\textwidth}p{0.36\\textwidth}p{0.22\\textwidth}p{0.06\\textwidth}}\n\\toprule\n${ck[0].map(c => `\\textbf{${texEsc(c)}}`).join(' & ')} \\\\\n\\midrule\n\\endhead\n${ck.slice(1).map(r => r.map(texEsc).join(' & ') + ' \\\\').join('\n')}\n\\bottomrule\n\\end{longtable}\n` : '';
  const tex = `% Generado con RevisaLab · ${new Date().toLocaleString()}
% Compilar con pdfLaTeX + Biber (Overleaf: Menu > Compiler: pdfLaTeX; se detecta Biber automáticamente)
\\documentclass[12pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[english,spanish]{babel}
\\usepackage{csquotes}
\\usepackage{lmodern}
\\usepackage{amssymb,textcomp,newunicodechar}
\\newunicodechar{τ}{\\ensuremath{\\tau}}
\\newunicodechar{κ}{\\ensuremath{\\kappa}}
\\newunicodechar{χ}{\\ensuremath{\\chi}}
\\newunicodechar{α}{\\ensuremath{\\alpha}}
\\newunicodechar{β}{\\ensuremath{\\beta}}
\\newunicodechar{≥}{\\ensuremath{\\geq}}
\\newunicodechar{≤}{\\ensuremath{\\leq}}
\\newunicodechar{±}{\\ensuremath{\\pm}}
\\newunicodechar{▲}{\\ensuremath{\\blacktriangle}}
\\newunicodechar{▼}{\\ensuremath{\\blacktriangledown}}
\\newunicodechar{◄}{\\ensuremath{\\blacktriangleleft}}
\\newunicodechar{►}{\\ensuremath{\\blacktriangleright}}
\\newunicodechar{−}{\\ensuremath{-}}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{graphicx,booktabs,tabularx,longtable,array,float,caption}
\\usepackage{setspace}
${S.settings.doubleSpace ? '\\doublespacing' : '\\onehalfspacing'}
${S.settings.lineNumbers ? '\\usepackage{lineno}\n\\linenumbers' : ''}
\\usepackage[hidelinks]{hyperref}
${style === 'apa' ? '\\usepackage[style=apa,backend=biber]{biblatex}' : '\\usepackage[style=numeric-comp,sorting=none,backend=biber,maxbibnames=6,minbibnames=6]{biblatex}\n% Para Vancouver estricto puede usar: style=vancouver (paquete biblatex-vancouver)'}
\\addbibresource{referencias.bib}
\\captionsetup[table]{position=top}

\\title{${texEsc(title)}}
\\author{${authors || 'Autores'}}
\\date{}

\\begin{document}
\\maketitle
${abstract ? `\\begin{abstract}\n${abstract}\\end{abstract}\n` : ''}${kw ? `\\noindent\\textbf{Palabras clave:} ${kw}\n` : ''}
${body}
${refs.length ? (S.settings.refsAllIncluded ? '\\nocite{' + refs.map(bibKey).join(',') + '}\n' : '') + '\\printbibliography[title={Referencias}]' : ''}
${ckTex}
\\end{document}
`;
  zip.file('main.tex', tex);
  zip.file('referencias.bib', refsToBibTeX(bibList));
  zip.file('LEEME.txt', 'Proyecto LaTeX generado con RevisaLab.\n\n1. Sube este .zip a Overleaf (New Project > Upload Project) o compílalo localmente:\n   pdflatex main && biber main && pdflatex main && pdflatex main\n2. Las figuras están en /figuras y se ajustan automáticamente al ancho de página.\n3. Las tablas usan tabularx (ancho = \\textwidth) con ajuste de texto automático.\n');
  const blob = await zip.generateAsync({ type: 'blob' });
  download(slug(title || 'manuscrito') + '_latex.zip', blob);
  S.project.manualSteps.exportar = true; save(); renderNav();
  toast('Proyecto LaTeX exportado (.zip listo para Overleaf)');
}

/* ---------- Material suplementario (Word) ---------- */
async function exportSupplement() {
  if (!window.docx) return toast('No se pudo cargar la librería de Word', 'err');
  toast('Generando material suplementario…', 'info');
  const D = docx; const { Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ImageRun, AlignmentType, BorderStyle, PageOrientation } = D;
  const border = { style: BorderStyle.SINGLE, size: 4, color: '999999' };
  const T = rows => { const cols = Math.max(...rows.map(r => r.length)); return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, children: Array.from({ length: cols }, (_, j) => new TableCell({ borders: { top: border, bottom: border, left: border, right: border }, shading: i === 0 ? { fill: 'EDEFF5' } : undefined, children: [new Paragraph({ children: [new TextRun({ text: String(r[j] ?? ''), bold: i === 0, size: 17 })] })] })) })) }); };
  const H = t => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 300, after: 120 }, text: t });
  const P = (t, o = {}) => new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: t, ...o })] });
  const img = async svg => { const p = await svgToPng(svg, 2); let w = p.w, h = p.h; const mw = 900; if (w > mw) { h = h * mw / w; w = mw; } return new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: dataUrlToBytes(p.dataUrl), transformation: { width: Math.round(w), height: Math.round(h) } })] }); };
  const ch = []; let n = 0; const sec = t => { n++; ch.push(H(`Material suplementario S${n}. ${t}`)); };
  ch.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: 'Material suplementario', bold: true })] }), P(S.project.title || '', { italics: true }));
  sec('Estrategias de búsqueda completas');
  if (S.project.searches.length) S.project.searches.forEach(s => { ch.push(P(`${s.db} — fecha de búsqueda: ${s.date || '—'}${s.n ? ` — resultados: ${s.n}` : ''}`, { bold: true })); ch.push(new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: s.q || '', font: 'Consolas', size: 18 })] })); if (s.filters) ch.push(P('Filtros/límites: ' + s.filters, { size: 18 })); });
  else ch.push(P('[No se registraron estrategias de búsqueda]'));
  sec('Estudios excluidos tras la lectura a texto completo y motivos de exclusión'); ch.push(T(excludedRows()));
  sec('Características de los estudios incluidos (extracción de datos)'); ch.push(T(characteristicsRows()));
  const tools = [...new Set(includedRecords().filter(r => r.rob && r.rob.tool).map(r => r.rob.tool))];
  if (tools.length) { sec('Evaluación del riesgo de sesgo / calidad metodológica'); for (const t of tools) { ch.push(P(TOOLS[t].full, { bold: true })); ch.push(T(robTableRows(t))); ch.push(await img(robTrafficSVG(t))); } }
  if (S.settings.dualReview) { sec('Acuerdo entre revisores'); const rows = [['Fase', 'Registros evaluados por ambos', 'Acuerdo (%)', 'Kappa de Cohen', 'Interpretación']]; [['ta', 'Título y resumen'], ['ft', 'Texto completo']].forEach(([k, l]) => { const K = kappaStats(k); if (K.n) rows.push([l, K.n, nf(K.po * 100, 1), nf(K.kappa, 2), K.lbl]); }); ch.push(T(rows)); }
  for (const an of S.meta.analyses) {
    const A = analyze(an); if (!A.P) continue;
    sec(`Metaanálisis: ${an.outcome}`); ch.push(P(metaSummaryText(an, A))); ch.push(await img(forestSVG(an)));
    if (A.loo.length) { ch.push(P('Análisis de sensibilidad (excluyendo un estudio cada vez)', { bold: true })); ch.push(T([['Estudio excluido', `${an.measure} [IC 95 %]`, 'I² (%)'], ...A.loo.map(l => [l.study, effTxt(an, l.r.mu, l.r.lo, l.r.hi), nf(l.r.I2, 0)])])); }
    if (A.eg) { ch.push(P(`Prueba de Egger: intercepto = ${nf(A.eg.b0)}, ${pf(A.eg.p)}.`)); ch.push(await img(funnelSVG(an))); }
  }
  if (S.swim.outcomes.length) { sec('Síntesis sin metaanálisis (SWiM): dirección del efecto'); ch.push(T(swimRows())); }
  if (S.grade.length) { sec('Perfil de evidencia GRADE'); ch.push(T(gradeRows())); }
  sec(`Lista de chequeo ${CHECKLISTS[REVIEW_TYPES[S.project.type].checklist].name}`); ch.push(T(checklistRows()));
  const doc = new D.Document({ styles: { default: { document: { run: { font: S.settings.font, size: 20 } } } },
    sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE }, margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } }, children: ch }] });
  download(slug(S.project.title || 'revision') + '_material_suplementario.docx', await D.Packer.toBlob(doc));
  toast('Material suplementario exportado');
}
