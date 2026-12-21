/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Figuras y tablas: PRISMA, semáforo de sesgo, resúmenes, tablas ===== */
const xmlEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function wrapText(t, max) {
  const words = String(t).split(' '); const lines = []; let cur = '';
  words.forEach(w => { if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if (cur) lines.push(cur); return lines;
}

/* ---------- PRISMA ---------- */
const PL = {
  es: { hdrDb: 'Identificación de estudios a través de bases de datos y registros', hdrOther: 'Identificación de estudios a través de otros métodos',
    ph: ['Identificación', 'Cribado', 'Incluidos'], ident: 'Registros identificados de:', dbs: 'Bases de datos', regs: 'Registros', removed: 'Registros eliminados antes del cribado:',
    dupl: 'Registros duplicados eliminados', auto: 'Registros marcados como no elegibles por herramientas de automatización', oth: 'Registros eliminados por otros motivos',
    screened: 'Registros cribados', excl: 'Registros excluidos', sought: 'Informes buscados para su recuperación', notret: 'Informes no recuperados',
    assessed: 'Informes evaluados para elegibilidad', exReasons: 'Informes excluidos:', incl: 'Estudios incluidos en la revisión', inclRep: 'Informes de estudios incluidos',
    otherIdent: 'Registros identificados de:', scr: 'Fuentes de evidencia incluidas' },
  en: { hdrDb: 'Identification of studies via databases and registers', hdrOther: 'Identification of studies via other methods',
    ph: ['Identification', 'Screening', 'Included'], ident: 'Records identified from:', dbs: 'Databases', regs: 'Registers', removed: 'Records removed before screening:',
    dupl: 'Duplicate records removed', auto: 'Records marked as ineligible by automation tools', oth: 'Records removed for other reasons',
    screened: 'Records screened', excl: 'Records excluded', sought: 'Reports sought for retrieval', notret: 'Reports not retrieved',
    assessed: 'Reports assessed for eligibility', exReasons: 'Reports excluded:', incl: 'Studies included in review', inclRep: 'Reports of included studies',
    otherIdent: 'Records identified from:', scr: 'Sources of evidence included' }
};
function prismaNumbers() {
  const st = stats(); const pe = S.prismaExtra;
  const auto = {
    db: st.dbN, reg: st.regN, byDb: st.byDb, byReg: st.byReg, dups: st.dups, automation: (+pe.automation || 0) + st.auto, otherRemoved: +pe.otherRemoved || 0,
    screened: st.screened, excluded: st.taExc + (st.taMaybe || 0) * 0, sought: st.sought, notRetrieved: st.notRetrieved, assessed: st.assessed,
    reasons: st.reasons, included: st.included, reports: st.included,
    oIdent: st.other.n, oSought: st.other.sought, oNot: st.other.notRetrieved, oAssessed: st.other.assessed, oReasons: st.other.reasons
  };
  if (!pe.override) return auto;
  const m = pe.manual || {};
  const o = { ...auto };
  Object.keys(m).forEach(k => { if (m[k] !== '' && m[k] != null) o[k] = (typeof auto[k] === 'number') ? +m[k] : m[k]; });
  return o;
}
function prismaSVG(opts = {}) {
  const N = prismaNumbers(); const L = PL[opts.lang || S.settings.lang || 'es'];
  const showOther = opts.other ?? (N.oIdent > 0);
  const fs = 13, lh = 17, pad = 12;
  const C = [{ x: 60, w: 340 }, { x: 450, w: 330 }, { x: 840, w: 290 }, { x: 1170, w: 290 }];
  const W = showOther ? 1480 : 800;
  const box = (col, lines) => ({ col, lines: lines.flatMap(l => wrapText(l.t, Math.floor((C[col].w - 2 * pad) / 6.6)).map((t, i) => ({ t, b: l.b, ind: l.ind && i === 0 ? l.ind : (l.ind ? l.ind : 0) }))) });
  const dbLines = Object.entries(N.byDb || {}).map(([k, v]) => ({ t: `${k} (n = ${v})`, ind: 1 }));
  const regLines = Object.entries(N.byReg || {}).map(([k, v]) => ({ t: `${k} (n = ${v})`, ind: 1 }));
  const reasonLines = Object.entries(N.reasons || {}).map(([k, v]) => ({ t: `${k} (n = ${v})`, ind: 1 }));
  const oReasonLines = Object.entries(N.oReasons || {}).map(([k, v]) => ({ t: `${k} (n = ${v})`, ind: 1 }));
  const rows = [
    [box(0, [{ t: L.ident, b: 1 }, { t: `${L.dbs} (n = ${N.db})` }, ...dbLines, { t: `${L.regs} (n = ${N.reg})` }, ...regLines]),
     box(1, [{ t: L.removed, b: 1 }, { t: `${L.dupl} (n = ${N.dups})`, ind: 1 }, { t: `${L.auto} (n = ${N.automation})`, ind: 1 }, { t: `${L.oth} (n = ${N.otherRemoved})`, ind: 1 }]),
     showOther && box(2, [{ t: L.otherIdent, b: 1 }, { t: `${S.prismaExtra.otherIdentifiedLabel || ''} (n = ${N.oIdent})` }])],
    [box(0, [{ t: L.screened, b: 1 }, { t: `(n = ${N.screened})` }]), box(1, [{ t: L.excl, b: 1 }, { t: `(n = ${N.excluded})` }])],
    [box(0, [{ t: L.sought, b: 1 }, { t: `(n = ${N.sought})` }]), box(1, [{ t: L.notret, b: 1 }, { t: `(n = ${N.notRetrieved})` }]),
     showOther && box(2, [{ t: L.sought, b: 1 }, { t: `(n = ${N.oSought})` }]), showOther && box(3, [{ t: L.notret, b: 1 }, { t: `(n = ${N.oNot})` }])],
    [box(0, [{ t: L.assessed, b: 1 }, { t: `(n = ${N.assessed})` }]), box(1, [{ t: L.exReasons, b: 1 }, ...(reasonLines.length ? reasonLines : [{ t: '(n = 0)', ind: 1 }])]),
     showOther && box(2, [{ t: L.assessed, b: 1 }, { t: `(n = ${N.oAssessed})` }]), showOther && box(3, [{ t: L.exReasons, b: 1 }, ...(oReasonLines.length ? oReasonLines : [{ t: '(n = 0)', ind: 1 }])])],
    [box(0, [{ t: S.project.type === 'scr' ? L.scr : L.incl, b: 1 }, { t: `(n = ${N.included})` }, { t: `${L.inclRep} (n = ${N.reports})` }])]
  ].map(r => r.filter(Boolean));
  let y = 60; const gap = 34; const placed = [];
  rows.forEach((r, ri) => {
    const h = Math.max(...r.map(b => b.lines.length * lh + 2 * pad));
    r.forEach(b => { b.x = C[b.col].x; b.w = C[b.col].w; b.y = y; b.h = h; b.row = ri; });
    placed.push({ y, h }); y += h + gap;
  });
  const H = y - gap + 20;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif" font-size="${fs}">`;
  s += `<defs><marker id="ar" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#333"/></marker></defs><rect width="100%" height="100%" fill="#fff"/>`;
  // encabezados
  s += `<rect x="${C[0].x}" y="10" width="${C[1].x + C[1].w - C[0].x}" height="34" rx="6" fill="#f2c94c"/><text x="${(C[0].x + C[1].x + C[1].w) / 2}" y="32" text-anchor="middle" font-weight="bold">${xmlEsc(L.hdrDb)}</text>`;
  if (showOther) s += `<rect x="${C[2].x}" y="10" width="${C[3].x + C[3].w - C[2].x}" height="34" rx="6" fill="#d9d9d9"/><text x="${(C[2].x + C[3].x + C[3].w) / 2}" y="32" text-anchor="middle" font-weight="bold">${xmlEsc(L.hdrOther)}</text>`;
  // fases
  const ph = [[0, 0], [1, 3], [4, 4]];
  ph.forEach(([a, b], i) => {
    const y0 = placed[a].y, y1 = placed[b].y + placed[b].h;
    s += `<rect x="12" y="${y0}" width="32" height="${y1 - y0}" rx="6" fill="#9dc3e6"/><text transform="translate(33 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle" font-weight="bold">${xmlEsc(L.ph[i])}</text>`;
  });
  // cajas
  rows.flat().forEach(b => {
    s += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="#fff" stroke="#333" stroke-width="1.3"/>`;
    b.lines.forEach((l, i) => { s += `<text x="${b.x + pad + (l.ind ? 14 : 0)}" y="${b.y + pad + 12 + i * lh}" ${l.b ? 'font-weight="bold"' : ''}>${xmlEsc(l.t)}</text>`; });
  });
  const get = (ri, col) => rows[ri].find(b => b.col === col);
  const arrow = (x1, y1, x2, y2) => s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="1.4" marker-end="url(#ar)"/>`;
  const hz = (ri, c1, c2) => { const a = get(ri, c1), b = get(ri, c2); if (a && b) arrow(a.x + a.w, a.y + a.h / 2, b.x - 2, a.y + a.h / 2); };
  const vt = (r1, r2, c) => { const a = get(r1, c), b = get(r2, c); if (a && b) arrow(a.x + a.w / 2, a.y + a.h, a.x + a.w / 2, b.y - 2); };
  hz(0, 0, 1); vt(0, 1, 0); hz(1, 0, 1); vt(1, 2, 0); hz(2, 0, 1); vt(2, 3, 0); hz(3, 0, 1); vt(3, 4, 0);
  if (showOther) {
    const o1 = get(0, 2), o3 = get(2, 2); if (o1 && o3) arrow(o1.x + o1.w / 2, o1.y + o1.h, o1.x + o1.w / 2, o3.y - 2);
    hz(2, 2, 3); vt(2, 3, 2); hz(3, 2, 3);
    const o4 = get(3, 2), inc = get(4, 0);
    if (o4 && inc) { const mx = o4.x + o4.w / 2, my = inc.y + inc.h / 2; s += `<polyline points="${mx},${o4.y + o4.h} ${mx},${my} ${inc.x + inc.w + 2},${my}" fill="none" stroke="#333" stroke-width="1.4" marker-end="url(#ar)"/>`; }
  }
  return s + '</svg>';
}

/* ---------- Riesgo de sesgo: semáforo y resumen ---------- */
function robStudies(tool) { return includedRecords().filter(r => r.rob && r.rob.tool === tool); }
function robTrafficSVG(toolId) {
  const tool = TOOLS[toolId]; const studies = robStudies(toolId);
  const cols = [...tool.items.map(i => i.id), 'Global'];
  const cw = 40, lw = 210, rh = 30, top = 70;
  const W = lw + cols.length * cw + 20, H = top + studies.length * rh + 90;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>`;
  s += `<text x="10" y="22" font-weight="bold" font-size="14">${xmlEsc(tool.name)} · Riesgo de sesgo por estudio</text>`;
  cols.forEach((c, i) => s += `<text x="${lw + i * cw + cw / 2}" y="${top - 12}" text-anchor="middle" font-weight="bold">${xmlEsc(c)}</text>`);
  studies.forEach((r, j) => {
    const y = top + j * rh;
    s += `<rect x="0" y="${y}" width="${W}" height="${rh}" fill="${j % 2 ? '#fafafa' : '#fff'}"/><text x="10" y="${y + rh / 2 + 4}">${xmlEsc(studyLabel(r).slice(0, 30))}</text>`;
    cols.forEach((c, i) => {
      const v = c === 'Global' ? r.rob.overall : (r.rob.answers || {})[c];
      const cx = lw + i * cw + cw / 2, cy = y + rh / 2;
      s += `<circle cx="${cx}" cy="${cy}" r="11" fill="${JCOLOR[v] || '#e5e7eb'}"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#fff" font-weight="bold">${xmlEsc(JSYM[v] || '')}</text>`;
    });
  });
  const ly = top + studies.length * rh + 26;
  const used = [...new Set(tool.judg.map(j => j[0]).concat(tool.kind !== 'domain' ? ['low', 'some', 'high'] : []))];
  let lx = 10;
  s += `<text x="10" y="${ly}" font-weight="bold">Juicio:</text>`; lx = 64;
  used.forEach(k => { const lbl = (tool.judg.find(j => j[0] === k) || [k, { low: 'Bajo', some: 'Moderado', high: 'Alto' }[k]])[1]; s += `<circle cx="${lx}" cy="${ly - 4}" r="7" fill="${JCOLOR[k]}"/><text x="${lx + 11}" y="${ly}">${xmlEsc(lbl)}</text>`; lx += 24 + lbl.length * 6.5; if (lx > W - 80) { lx = 64; } });
  const dl = tool.items.map(i => `${i.id}: ${i.q.replace(/^D\d+ · /, '').replace(/^Q\d+ /, '')}`);
  s += `<text x="10" y="${ly + 24}" font-size="10" fill="#555">${xmlEsc(tool.kind === 'domain' ? dl.join(' | ').slice(0, 260) : 'Preguntas: ver lista de verificación ' + tool.full)}</text>`;
  return s + '</svg>';
}
function robSummarySVG(toolId) {
  const tool = TOOLS[toolId]; const studies = robStudies(toolId);
  const cats = tool.kind === 'domain' ? tool.judg.map(j => j[0]) : tool.judg.map(j => j[0]);
  const items = [...tool.items.map(i => ({ id: i.id, n: tool.kind === 'domain' ? i.q.replace(/^D\d+ · /, '') : i.id + ' ' + (i.q.length > 46 ? i.q.slice(0, 45) + '…' : i.q) })), { id: '__o', n: 'Juicio global' }];
  const lw = 330, bw = 400, rh = 26, top = 46;
  const W = lw + bw + 30, H = top + items.length * rh + 60;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>`;
  s += `<text x="10" y="22" font-weight="bold" font-size="14">${xmlEsc(tool.name)} · Resumen (% de estudios, n = ${studies.length})</text>`;
  items.forEach((it, j) => {
    const y = top + j * rh;
    s += `<text x="${lw - 8}" y="${y + 17}" text-anchor="end" ${it.id === '__o' ? 'font-weight="bold"' : ''}>${xmlEsc(it.n.slice(0, 52))}</text>`;
    let x = lw; const n = studies.length || 1;
    const vals = studies.map(r => it.id === '__o' ? r.rob.overall : (r.rob.answers || {})[it.id]);
    const allCats = [...new Set([...cats, ...vals.filter(Boolean)])];
    allCats.forEach(c => { const k = vals.filter(v => v === c).length; if (!k) return; const w = bw * k / n; s += `<rect x="${x}" y="${y + 3}" width="${w}" height="${rh - 6}" fill="${JCOLOR[c] || '#ccc'}"/>`; if (w > 28) s += `<text x="${x + w / 2}" y="${y + 17}" text-anchor="middle" fill="#fff" font-size="11">${Math.round(100 * k / n)}%</text>`; x += w; });
    const miss = vals.filter(v => !v).length; if (miss) s += `<rect x="${x}" y="${y + 3}" width="${bw * miss / n}" height="${rh - 6}" fill="#e5e7eb"/>`;
  });
  let lx = lw; const ly = top + items.length * rh + 24;
  tool.judg.forEach(([k, l]) => { s += `<rect x="${lx}" y="${ly - 10}" width="12" height="12" fill="${JCOLOR[k]}"/><text x="${lx + 16}" y="${ly}">${xmlEsc(l)}</text>`; lx += 30 + l.length * 6.4; });
  return s + '</svg>';
}

/* ---------- Tablas dinámicas ---------- */
function characteristicsRows() {
  const f = S.extractionFields;
  const head = ['Estudio', ...f.map(x => x.name)];
  return [head, ...includedRecords().map(r => [studyLabel(r), ...f.map(x => (r.extraction || {})[x.id] || '')])];
}
function excludedRows() {
  const L = uniqueRecords().filter(r => r.ta === 'include' && (r.ft === 'exclude' || r.ft === 'notretrieved'));
  return [['Estudio', 'Título', 'Motivo de exclusión'], ...L.map(r => [studyLabel(r), r.title, r.ft === 'notretrieved' ? 'Texto completo no recuperado' : (r.ftReason || 'Sin motivo especificado')])];
}
function gradeRows() {
  const head = ['Desenlace', 'Nº estudios (participantes)', 'Diseño', ...GRADE_DOMAINS.map(d => d.n), 'Efecto', 'Certeza'];
  const lvl = v => ['No grave', 'Grave (−1)', 'Muy grave (−2)'][+v || 0];
  return [head, ...S.grade.map(o => { const c = gradeCertainty(o); return [o.outcome, `${o.k || ''}${o.n ? ` (${o.n})` : ''}`, o.design === 'rct' ? 'ECA' : 'Observacional', ...GRADE_DOMAINS.map(d => lvl(o[d.id])), o.effect || '', `${c.sym} ${c.txt}`]; })];
}
function robTableRows(toolId) {
  const tool = TOOLS[toolId];
  const lbl = v => (tool.judg.find(j => j[0] === v) || ['', ''])[1];
  return [['Estudio', ...tool.items.map(i => i.id), 'Global'], ...robStudies(toolId).map(r => [studyLabel(r), ...tool.items.map(i => lbl((r.rob.answers || {})[i.id])), OVERALL_LBL[r.rob.overall] || ''])];
}

/* ---------- Registro de figuras ---------- */
const FIG_TYPES = {
  prisma: { kind: 'figure', n: 'Diagrama de flujo PRISMA', icon: 'workflow' },
  rob_traffic: { kind: 'figure', n: 'Semáforo de riesgo de sesgo', icon: 'traffic-cone' },
  rob_summary: { kind: 'figure', n: 'Resumen del riesgo de sesgo', icon: 'bar-chart-horizontal' },
  image: { kind: 'figure', n: 'Imagen / diagrama', icon: 'image' },
  characteristics: { kind: 'table', n: 'Características de los estudios', icon: 'table-2' },
  grade: { kind: 'table', n: 'Resumen de hallazgos (GRADE)', icon: 'gauge' },
  rob_table: { kind: 'table', n: 'Tabla de evaluación crítica', icon: 'clipboard-check' },
  table: { kind: 'table', n: 'Tabla personalizada', icon: 'grid-3x3' },
  forest: { kind: 'figure', n: 'Forest plot', icon: 'bar-chart-horizontal' },
  funnel: { kind: 'figure', n: 'Gráfico de embudo', icon: 'triangle' },
  excluded: { kind: 'table', n: 'Estudios excluidos con motivo', icon: 'table-properties' },
  swim: { kind: 'table', n: 'Dirección del efecto (SWiM)', icon: 'arrow-up-down' },
  translational: { kind: 'table', n: 'Comparación humano ↔ animal', icon: 'arrow-left-right' }
};
function addFigure(type, extra = {}) {
  const t = FIG_TYPES[type];
  const f = { id: uid(), type, kind: t.kind, caption: extra.caption || defaultCaption(type, extra.tool), ...extra };
  S.figures.push(f); save(); return f;
}
function defaultCaption(type, tool) {
  const T = REVIEW_TYPES[S.project.type];
  return ({
    prisma: `Diagrama de flujo PRISMA 2020 del proceso de identificación, cribado e inclusión de estudios.`,
    rob_traffic: `Evaluación del riesgo de sesgo por estudio (${tool ? TOOLS[tool].name : ''}).`,
    rob_summary: `Resumen del riesgo de sesgo por dominio (${tool ? TOOLS[tool].name : ''}).`,
    characteristics: `Características de los estudios incluidos.`,
    grade: `Resumen de hallazgos y certeza de la evidencia (GRADE).`,
    rob_table: `Evaluación crítica de los estudios incluidos (${tool ? TOOLS[tool].name : ''}).`,
    image: 'Figura.', table: 'Tabla.',
    excluded: 'Estudios excluidos tras la lectura a texto completo y motivos de exclusión.',
    swim: 'Dirección del efecto por estudio y desenlace (síntesis sin metaanálisis, SWiM). ▲ beneficio; ▼ perjuicio; ◄► sin cambio o mixto.',
    forest: 'Forest plot.', funnel: 'Gráfico de embudo.',
    translational: 'Comparación traslacional de los estudios incluidos según especie o modelo (humanos y modelos animales).'
  })[type] || T.name;
}
function figContent(f) {
  switch (f.type) {
    case 'prisma': return { svg: prismaSVG() };
    case 'rob_traffic': return { svg: robTrafficSVG(f.tool) };
    case 'rob_summary': return { svg: robSummarySVG(f.tool) };
    case 'image': return { img: f.data };
    case 'characteristics': return { rows: characteristicsRows() };
    case 'grade': return { rows: gradeRows() };
    case 'rob_table': return { rows: robTableRows(f.tool) };
    case 'table': return { rows: f.data || [['']] };
    case 'forest': { const an = S.meta.analyses.find(a => a.id === f.analysis); return an ? { svg: forestSVG(an) } : { rows: [['Análisis eliminado']] }; }
    case 'funnel': { const an = S.meta.analyses.find(a => a.id === f.analysis); return an ? { svg: funnelSVG(an) } : { rows: [['Análisis eliminado']] }; }
    case 'excluded': return { rows: excludedRows() };
    case 'swim': return { rows: swimRows() };
    case 'translational': return { rows: translationalRows() };
  }
  return {};
}
function figureNumbers() {
  const nums = {}; let fn = 0, tn = 0;
  sectionsFor(S.project.type).forEach(s => {
    const re = /data-fig="([^"]+)"/g; let m; const h = S.manuscript[s.id] || '';
    while ((m = re.exec(h))) { const f = S.figures.find(x => x.id === m[1]); if (f && !nums[f.id]) nums[f.id] = f.kind === 'table' ? `Tabla ${++tn}` : `Figura ${++fn}`; }
  });
  S.figures.forEach(f => { if (!nums[f.id]) nums[f.id] = f.kind === 'table' ? `Tabla ${++tn}` : `Figura ${++fn}`; });
  return nums;
}
function rowsToHTML(rows) {
  if (!rows || !rows.length) return '<em>Tabla vacía</em>';
  return `<table class="mini"><thead><tr>${rows[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function figPreviewHTML(f, num) {
  const c = figContent(f);
  const cap = `<div class="cap"><b>${esc(num || '')}.</b> ${esc(f.caption || '')}</div>`;
  if (c.rows) return cap + rowsToHTML(c.rows);
  const src = c.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.svg) : c.img;
  return `<img src="${src}" alt="">` + cap;
}
function svgToPng(svg, scale = 2) {
  return new Promise((res, rej) => {
    const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); const w = m ? +m[1] : 800, h = m ? +m[2] : 600;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      res({ dataUrl: c.toDataURL('image/png'), w, h });
    };
    img.onerror = rej;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
function imgSize(src) { return new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r({ w: 600, h: 400 }); i.src = src; }); }
async function figToPng(f) {
  const c = figContent(f);
  if (c.svg) return svgToPng(c.svg);
  if (c.img) { const sz = await imgSize(c.img); if (/^data:image\/(png|jpe?g)/.test(c.img)) return { dataUrl: c.img, ...sz }; const p = await new Promise(res => { const i = new Image(); i.onload = () => { const cv = document.createElement('canvas'); cv.width = i.naturalWidth; cv.height = i.naturalHeight; cv.getContext('2d').drawImage(i, 0, 0); res(cv.toDataURL('image/png')); }; i.src = c.img; }); return { dataUrl: p, ...sz }; }
  return null;
}
const dataUrlToBytes = d => { const b = atob(d.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
