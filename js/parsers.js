/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Importadores: CSV, TSV, XLS/XLSX, BibTeX, RIS, PubMed MEDLINE/NBIB, WoS, PDF ===== */
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';

const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const yearOf = s => { const m = String(s || '').match(/(19|20)\d{2}/); return m ? m[0] : ''; };
const cleanDoi = d => String(d || '').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').replace(/[.\s]+$/, '');
const normDoi = d => String(d || '').toLowerCase().trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '').replace(/[.\s]+$/, '');

function splitAuthors(s) {
  s = String(s || '').trim(); if (!s) return [];
  if (s.includes(';')) return s.split(';').map(clean).filter(Boolean);
  // Scopus: "Pérez J., Gómez A.B." ; PubMed CSV: "Smith J, Doe AB"
  if (/\b[A-Z]\.?,\s/.test(s) || /^[^,]+ [A-Z]{1,3}(,|$)/.test(s)) return s.split(/,\s*/).map(clean).filter(Boolean);
  if (s.includes(' and ')) return s.split(/\s+and\s+/).map(clean);
  return s.split(/,\s*/).map(clean).filter(Boolean);
}

/* ---------- detección ---------- */
function detectFormat(name, text) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['xls', 'xlsx', 'ods'].includes(ext)) return 'xls';
  if (ext === 'bib' || /^\s*@\w+\s*\{/m.test(text.slice(0, 3000))) return 'bibtex';
  if (ext === 'ris' || /^TY {2}- /m.test(text.slice(0, 3000))) return 'ris';
  if (ext === 'nbib' || /^PMID- /m.test(text.slice(0, 3000))) return 'medline';
  if (/^(FN |PT [A-Z])/m.test(text.slice(0, 500)) && /^TI /m.test(text)) return 'wos';
  if (ext === 'ciw') return 'wos';
  if (ext === 'json') return 'json';
  return 'csv';
}
function guessDb(fmt, text, name) {
  const n = name.toLowerCase(); const t = text.slice(0, 4000);
  if (fmt === 'medline' || /pubmed|nbib/.test(n)) return 'PubMed/MEDLINE';
  if (fmt === 'wos' || /savedrecs|wos|web.?of.?science/.test(n) || /Clarivate|UT \(Unique WOS ID\)/.test(t)) return 'Web of Science';
  if (/scopus/.test(n) || /EID|Source title/.test(t) && /Link|2-s2\.0-/.test(t)) return 'Scopus';
  if (/PMID,Title,Authors,Citation/.test(t)) return 'PubMed/MEDLINE';
  if (/embase/i.test(n) || /Embase/.test(t)) return 'Embase';
  if (/cochrane/i.test(n) || /Cochrane/.test(t)) return 'Cochrane Library';
  if (/lilacs/i.test(n) || /^DB  - LILACS/m.test(t) || (/"?(Base de datos|Base de dados|Database)"?[,;\t]/i.test(t) && /[,;\t]"?LILACS"?[,;\t]/.test(t))) return 'LILACS';
  if (/^DB  - (BVS|IBECS|BINACIS|BDENF)/m.test(t) || /bvsalud|bvs/i.test(n)) return 'BVS';
  if (/scielo/i.test(n) || /^DB  - SciELO/mi.test(t)) return 'SciELO';
  if (/cinahl/i.test(n)) return 'CINAHL';
  if (/psyc/i.test(n)) return 'PsycINFO';
  if (/scholar|pop|publish/i.test(n)) return 'Google Scholar';
  if (/ieee/i.test(n)) return 'IEEE Xplore';
  if (/eric/i.test(n)) return 'ERIC';
  return '';
}

/* ---------- RIS ---------- */
function parseRIS(text) {
  const out = []; let cur = null;
  text.split(/\r?\n/).forEach(line => {
    const m = line.match(/^([A-Z][A-Z0-9])\s{1,2}-\s?(.*)$/);
    if (!m) { if (cur && cur._last && line.trim()) cur[cur._last][cur[cur._last].length - 1] += ' ' + line.trim(); return; }
    const [, tag, val] = m;
    if (tag === 'TY') { cur = { _last: null }; return; }
    if (tag === 'ER') { if (cur) out.push(risToRec(cur)); cur = null; return; }
    if (!cur) cur = { _last: null };
    (cur[tag] = cur[tag] || []).push(val.trim()); cur._last = tag;
  });
  if (cur && Object.keys(cur).length > 1) out.push(risToRec(cur));
  return out;
}
function risToRec(o) {
  const g = (...t) => { for (const k of t) if (o[k] && o[k][0]) return o[k][0]; return ''; };
  const sp = g('SP'), ep = g('EP');
  return newRecord({
    title: clean(g('TI', 'T1', 'CT', 'BT')), authors: [...(o.AU || []), ...(o.A1 || [])].map(clean),
    year: yearOf(g('PY', 'Y1', 'DA', 'Y2')), journal: clean(g('T2', 'JO', 'JF', 'JA', 'J2', 'T3')),
    volume: g('VL'), issue: g('IS'), pages: sp && ep ? `${sp}-${ep}` : sp, doi: cleanDoi(g('DO', 'DI') || ((g('UR').match(/10\.\d{4,}\/\S+/) || [])[0] || '')),
    abstract: clean((o.AB || o.N2 || []).join(' ')), keywords: (o.KW || []).join('; '), url: g('UR', 'L2'),
    pmid: (g('AN').match(/^\d{6,9}$/) || [''])[0]
  });
}

/* ---------- BibTeX ---------- */
const TEX_ACC = { "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', n: 'ń', c: 'ć' }, '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù' }, '"': { a: 'ä', e: 'ë', i: 'ï', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' }, '~': { n: 'ñ', N: 'Ñ', a: 'ã', o: 'õ' }, '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' }, c: { c: 'ç', C: 'Ç' } };
function deTex(s) {
  return String(s || '')
    .replace(/\{\\([`'"^~c])\s*\{?\\?([a-zA-Z])\}?\}/g, (m, a, l) => (TEX_ACC[a] && TEX_ACC[a][l]) || l)
    .replace(/\\([`'"^~])\{?\\?([a-zA-Z])\}?/g, (m, a, l) => (TEX_ACC[a] && TEX_ACC[a][l]) || l)
    .replace(/\\&/g, '&').replace(/\\%/g, '%').replace(/\\_/g, '_').replace(/--/g, '–').replace(/[{}]/g, '').replace(/\\textendash/g, '–');
}
function parseBibTeX(text) {
  const out = []; let i = 0;
  while ((i = text.indexOf('@', i)) !== -1) {
    const m = text.slice(i).match(/^@(\w+)\s*[{(]/); if (!m) { i++; continue; }
    const type = m[1].toLowerCase(); let j = i + m[0].length, depth = 1; const start = j;
    while (j < text.length && depth > 0) { if (text[j] === '{' || text[j] === '(') depth++; else if (text[j] === '}' || text[j] === ')') depth--; j++; }
    const body = text.slice(start, j - 1); i = j;
    if (['comment', 'preamble', 'string'].includes(type)) continue;
    const f = {}; const k = body.indexOf(','); let rest = body.slice(k + 1); f._key = body.slice(0, k).trim();
    const re = /(\w[\w-]*)\s*=\s*/g; let mm;
    while ((mm = re.exec(rest))) {
      let p = re.lastIndex, val = '';
      if (rest[p] === '{') { let d = 1, q = p + 1; while (q < rest.length && d > 0) { if (rest[q] === '{') d++; else if (rest[q] === '}') d--; q++; } val = rest.slice(p + 1, q - 1); re.lastIndex = q; }
      else if (rest[p] === '"') { const q = rest.indexOf('"', p + 1); val = rest.slice(p + 1, q); re.lastIndex = q + 1; }
      else { const q = rest.slice(p).search(/[,}\n]/); val = rest.slice(p, q === -1 ? undefined : p + q); re.lastIndex = p + (q === -1 ? 0 : q); }
      f[mm[1].toLowerCase()] = deTex(clean(val));
    }
    out.push(newRecord({
      title: f.title || '', authors: (f.author || '').split(/\s+and\s+/i).map(clean).filter(Boolean), year: yearOf(f.year || f.date),
      journal: f.journal || f.journaltitle || f.booktitle || f.publisher || '', volume: f.volume || '', issue: f.number || f.issue || '',
      pages: (f.pages || '').replace(/–/g, '-'), doi: cleanDoi(f.doi), abstract: f.abstract || '', keywords: f.keywords || f.keyword || '',
      url: f.url || '', pmid: f.pmid || '', type: type === 'article' ? 'article' : type, bibkey: f._key
    }));
  }
  return out;
}

/* ---------- PubMed MEDLINE / NBIB ---------- */
function parseMedline(text) {
  const recs = []; let cur = null, last = null;
  text.split(/\r?\n/).forEach(line => {
    const m = line.match(/^([A-Z]{2,4})\s*- (.*)$/);
    if (m) {
      if (m[1] === 'PMID') { if (cur) recs.push(cur); cur = {}; }
      if (!cur) cur = {};
      (cur[m[1]] = cur[m[1]] || []).push(m[2]); last = m[1];
    } else if (/^\s{4,}/.test(line) && cur && last) { const a = cur[last]; a[a.length - 1] += ' ' + line.trim(); }
  });
  if (cur) recs.push(cur);
  return recs.map(o => {
    const g = t => (o[t] || [''])[0];
    const doi = [...(o.LID || []), ...(o.AID || [])].find(x => /\[doi\]/.test(x)) || '';
    return newRecord({
      pmid: g('PMID'), title: clean(g('TI') || g('BTI')), authors: (o.FAU || o.AU || []).map(clean), year: yearOf(g('DP')),
      journal: clean(g('JT') || g('TA')), volume: g('VI'), issue: g('IP'), pages: g('PG'), doi: cleanDoi(doi.replace(/\s*\[doi\]/, '')),
      abstract: clean((o.AB || []).join(' ')), keywords: [...(o.OT || []), ...(o.MH || [])].join('; '),
      url: g('PMID') ? `https://pubmed.ncbi.nlm.nih.gov/${g('PMID')}/` : '', type: /Randomized Controlled Trial/.test((o.PT || []).join(' ')) ? 'Ensayo clínico aleatorizado' : 'article'
    });
  });
}

/* ---------- Web of Science (texto plano) ---------- */
function parseWoS(text) {
  const recs = []; let cur = null, last = null;
  text.split(/\r?\n/).forEach(line => {
    if (/^ER\s*$/.test(line)) { if (cur) recs.push(cur); cur = null; return; }
    const m = line.match(/^([A-Z][A-Z0-9]) (.*)$/);
    if (m) { if (m[1] === 'PT') cur = {}; if (!cur) return; (cur[m[1]] = cur[m[1]] || []).push(m[2]); last = m[1]; }
    else if (/^ {3}/.test(line) && cur && last) cur[last].push(line.trim());
  });
  return recs.map(o => {
    const g = t => (o[t] || []).join(' ');
    return newRecord({
      title: clean(g('TI')), authors: (o.AF || o.AU || []).map(clean), year: yearOf(g('PY')), journal: clean(g('SO')),
      volume: g('VL'), issue: g('IS'), pages: o.BP ? (g('BP') + (o.EP ? '-' + g('EP') : '')) : '', doi: cleanDoi(g('DI')),
      abstract: clean(g('AB')), keywords: [g('DE'), g('ID')].filter(Boolean).join('; '), pmid: g('PM')
    });
  });
}

/* ---------- CSV / XLS (mapeo de columnas) ---------- */
const COLS = {
  title: ['title', 'article title', 'document title', 'titulo', 'título', 'ti', 'primary title', 'título del artículo'],
  authors: ['authors', 'author', 'author full names', 'author names', 'autores', 'autor', 'au', 'af', 'creator'],
  year: ['year', 'publication year', 'pub year', 'año', 'ano', 'año de publicación', 'ano de publicação', 'py', 'date', 'publication date', 'create date', 'fecha'],
  journal: ['source title', 'journal', 'journal/book', 'publication title', 'source', 'revista', 'so', 'secondary title', 'journal title', 'container-title'],
  volume: ['volume', 'vol', 'volumen', 'vl'], issue: ['issue', 'number', 'número', 'is'],
  pagestart: ['page start', 'start page', 'bp', 'página inicial'], pageend: ['page end', 'end page', 'ep'], pages: ['pages', 'páginas', 'pp'],
  doi: ['doi', 'di', 'doi link'], pmid: ['pmid', 'pubmed id', 'pm'], abstract: ['abstract', 'resumen', 'resumo', 'ab', 'abstract note'],
  keywords: ['author keywords', 'keywords', 'palabras clave', 'index keywords', 'de', 'mesh terms', 'manual tags', 'descriptor(es)', 'descriptor(s)', 'descriptores', 'descritores', 'decs'],
  url: ['link', 'url', 'enlace', 'fulltext url', 'url de texto completo'], citation: ['citation', 'fuente', 'fonte']
};
function mapRow(row) {
  const keys = Object.keys(row); const lk = keys.map(k => k.toLowerCase().trim().replace(/^\ufeff/, ''));
  const g = f => { for (const c of COLS[f]) { const i = lk.indexOf(c); if (i > -1 && row[keys[i]] != null && String(row[keys[i]]).trim()) return String(row[keys[i]]).trim(); } return ''; };
  let pages = g('pages'); if (!pages && g('pagestart')) pages = g('pagestart') + (g('pageend') ? '-' + g('pageend') : '');
  let journal = g('journal'), volume = g('volume'), issue = g('issue');
  const cit = g('citation'); // PubMed CSV "Citation": "J Physiol. 2020;598(3):123-130."
  if (cit && !volume) { const m = cit.match(/;\s*(\d+)\((\w+)\):\s*([\w\-–]+)/); if (m) { volume = m[1]; issue = m[2]; pages = pages || m[3]; } if (!journal) journal = cit.split('.')[0]; }
  return newRecord({
    title: clean(g('title')), authors: splitAuthors(g('authors')), year: yearOf(g('year')), journal: clean(journal), volume, issue, pages,
    doi: cleanDoi(g('doi')), pmid: g('pmid'), abstract: clean(g('abstract')).replace(/^\[No abstract available\]$/i, ''), keywords: g('keywords'), url: g('url')
  });
}
function parseCSV(text) {
  const res = Papa.parse(text.replace(/^\ufeff/, ''), { header: true, skipEmptyLines: true, delimitersToGuess: [',', '\t', ';', '|'] });
  return res.data.map(mapRow).filter(r => r.title);
}
function parseXLS(buf) {
  const wb = XLSX.read(buf, { type: 'array' });
  const out = [];
  wb.SheetNames.forEach(n => {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' });
    // Algunas exportaciones tienen filas de encabezado extra; buscar la fila con "title"
    if (rows.length && !Object.keys(rows[0]).some(k => COLS.title.includes(k.toLowerCase().trim()))) {
      const aoa = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
      const hi = aoa.findIndex(r => r.some(c => COLS.title.includes(String(c).toLowerCase().trim())));
      if (hi > -1) { const hdr = aoa[hi]; aoa.slice(hi + 1).forEach(r => { const o = {}; hdr.forEach((h, i) => o[h] = r[i]); out.push(mapRow(o)); }); return; }
    }
    rows.forEach(r => out.push(mapRow(r)));
  });
  return out.filter(r => r.title);
}

/* ---------- PDF ---------- */
async function parsePDF(buf, fileName) {
  const out = { title: '', authors: [], year: '', doi: '', abstract: '' };
  try {
    const pdf = await pdfjsLib.getDocument({ data: buf.slice(0), isEvalSupported: false }).promise;
    const meta = await pdf.getMetadata().catch(() => ({}));
    const info = meta.info || {};
    if (info.Title && info.Title.length > 12 && !/^(untitled|microsoft word|doi|\S+\.(docx?|pdf))/i.test(info.Title)) out.title = clean(info.Title);
    if (info.Author) out.authors = splitAuthors(info.Author);
    let text = ''; let big = [];
    for (let p = 1; p <= Math.min(2, pdf.numPages); p++) {
      const page = await pdf.getPage(p); const tc = await page.getTextContent();
      text += tc.items.map(i => i.str).join(' ') + '\n';
      if (p === 1) big = tc.items.filter(i => i.str.trim()).map(i => ({ s: i.str, h: Math.abs(i.transform[3]) }));
    }
    const doi = text.match(/10\.\d{4,9}\/[^\s"<>,;]+/); if (doi) out.doi = cleanDoi(doi[0]);
    if (!out.title && big.length) {
      const maxH = Math.max(...big.map(b => b.h));
      out.title = clean(big.filter(b => b.h >= maxH * .92).map(b => b.s).join(' ')).slice(0, 300);
    }
    const ab = text.match(/(abstract|resumen|summary)[\s:.]+(.{80,1800}?)(keywords|palabras clave|key words|introduc|background|©)/i);
    if (ab) out.abstract = clean(ab[2]);
    out.year = yearOf((text.match(/(©|copyright|published|publicado|received)\D{0,20}((19|20)\d{2})/i) || [])[2] || info.CreationDate || '');
  } catch (e) { console.warn('PDF', e); }
  if (!out.title) out.title = fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
  return out;
}

/* ---------- PubMed directo (E-utilities) ---------- */
async function pubmedSearch(term, max = 500, onProgress) {
  const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
  const s = await apiGet(`${base}esearch.fcgi?db=pubmed&retmode=json&retmax=${max}&term=${encodeURIComponent(term)}`, 'json', { cache: false });
  const ids = s.esearchresult.idlist; const count = +s.esearchresult.count;
  let recs = [];
  for (let i = 0; i < ids.length; i += 200) {
    onProgress && onProgress(i, ids.length);
    const t = await apiGet(`${base}efetch.fcgi?db=pubmed&rettype=medline&retmode=text&id=${ids.slice(i, i + 200).join(',')}`, 'text', { cache: false });
    recs = recs.concat(parseMedline(t));
  }
  return { recs, count };
}
async function crossrefDoi(doi) {
  const j = await apiGet('https://api.crossref.org/works/' + encodeURIComponent(normDoi(doi)));
  if (!j) throw new Error('DOI no encontrado');
  const m = j.message;
  return {
    title: clean((m.title || [''])[0]), authors: (m.author || []).map(a => a.family ? `${a.family}, ${a.given || ''}`.trim() : a.name),
    year: String(((m.issued || m.published || {})['date-parts'] || [['']])[0][0] || ''), journal: clean((m['container-title'] || [''])[0]),
    volume: m.volume || '', issue: m.issue || '', pages: m.page || '', doi: cleanDoi(m.DOI), url: m.URL || '',
    abstract: clean(String(m.abstract || '').replace(/<[^>]+>/g, ' '))
  };
}

/* ---------- Duplicados ---------- */
const normTitle = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function bigrams(s) { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const b = s.substr(i, 2); m.set(b, (m.get(b) || 0) + 1); } return m; }
function dice(a, b) {
  if (!a || !b) return 0; if (a === b) return 1;
  const A = bigrams(a), B = bigrams(b); let inter = 0;
  A.forEach((v, k) => { if (B.has(k)) inter += Math.min(v, B.get(k)); });
  return 2 * inter / (a.length - 1 + b.length - 1);
}
function recScore(r) { return (r.abstract ? 3 : 0) + (r.doi ? 2 : 0) + (r.pdf ? 4 : 0) + (r.pmid ? 1 : 0) + (r.journal ? 1 : 0) + (r.ta ? 2 : 0) + (r.authors.length ? 1 : 0); }
function firstAuthorKey(r) { return normTitle(parseName((r.authors || [])[0] || '').family).split(' ').pop() || ''; }

function runDedup() {
  const recs = S.records;
  const dec = S.dedup.decisions;
  recs.forEach(r => { r.dup = 'unique'; r.dupOf = null; });
  const parent = {}; recs.forEach(r => parent[r.id] = r.id);
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
  const byId = Object.fromEntries(recs.map(r => [r.id, r]));
  const union = (a, b) => { a = find(a); b = find(b); if (a === b) return; const keep = recScore(byId[a]) >= recScore(byId[b]) ? a : b; const drop = keep === a ? b : a; parent[drop] = keep; };
  const keyOf = (a, b) => [a, b].sort().join('|');
  const blocked = (a, b) => dec[keyOf(a, b)] === 'notdup';
  const K = recs.map(r => ({ r, t: normTitle(r.title), d: normDoi(r.doi), y: r.year, fa: firstAuthorKey(r) }));
  // 1) DOI y PMID
  const mapBy = (fld) => { const m = {}; K.forEach(k => { const v = fld === 'd' ? k.d : k.r.pmid; if (!v) return; if (m[v]) { if (!blocked(m[v].r.id, k.r.id)) union(m[v].r.id, k.r.id); } else m[v] = k; }); };
  mapBy('d'); mapBy('pmid');
  // 2) título exacto (+ año compatible)
  const mt = {}; K.forEach(k => { if (k.t.length < 12) return; const key = k.t; (mt[key] = mt[key] || []).push(k); });
  Object.values(mt).forEach(g => { for (let i = 1; i < g.length; i++) { const a = g[0], b = g[i]; if ((!a.y || !b.y || Math.abs(a.y - b.y) <= 1) && !(a.d && b.d && a.d !== b.d) && !blocked(a.r.id, b.r.id)) union(a.r.id, b.r.id); } });
  // 3) vecindario ordenado + similitud difusa
  const pairs = [];
  const sorted = K.filter(k => k.t.length >= 12).sort((a, b) => a.t < b.t ? -1 : 1);
  const sorted2 = K.filter(k => k.t.length >= 12).sort((a, b) => { const x = a.t.split(' ').reverse().join(' '), y = b.t.split(' ').reverse().join(' '); return x < y ? -1 : 1; });
  const seen = new Set();
  [sorted, sorted2].forEach(list => {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < Math.min(list.length, i + 10); j++) {
      const a = list[i], b = list[j]; const key = keyOf(a.r.id, b.r.id); if (seen.has(key)) continue; seen.add(key);
      if (find(a.r.id) === find(b.r.id)) continue;
      if (a.d && b.d && a.d !== b.d) continue;
      const sim = dice(a.t, b.t); if (sim < .82) continue;
      const yOk = !a.y || !b.y || Math.abs(a.y - b.y) <= 1; const faOk = !a.fa || !b.fa || a.fa === b.fa;
      if (dec[key] === 'dup') { union(a.r.id, b.r.id); continue; }
      if (dec[key] === 'notdup') continue;
      if (sim >= .95 && yOk && faOk) union(a.r.id, b.r.id);
      else if (sim >= .82 && (yOk || faOk)) pairs.push({ key, a: a.r.id, b: b.r.id, sim: Math.round(sim * 100) });
    }
  });
  // decisiones manuales 'dup' de pares no adyacentes
  Object.entries(dec).forEach(([k, v]) => { if (v === 'dup') { const [a, b] = k.split('|'); if (byId[a] && byId[b]) union(a, b); } });
  // aplicar
  recs.forEach(r => { const root = find(r.id); if (root !== r.id) { r.dup = 'duplicate'; r.dupOf = root; mergeInto(byId[root], r); } });
  const possibleIds = new Set();
  S.dedup.pairs = pairs.filter(p => find(p.a) !== find(p.b));
  S.dedup.pairs.forEach(p => { possibleIds.add(p.a); possibleIds.add(p.b); });
  recs.forEach(r => { if (r.dup !== 'duplicate' && possibleIds.has(r.id)) r.dup = 'possible'; });
  S.dedup.run = true;
  return { dups: recs.filter(r => r.dup === 'duplicate').length, possible: S.dedup.pairs.length };
}
function mergeInto(keep, d) {
  ['abstract', 'doi', 'pmid', 'journal', 'volume', 'issue', 'pages', 'url', 'keywords', 'year'].forEach(f => { if (!keep[f] && d[f]) keep[f] = d[f]; });
  if (!keep.authors.length && d.authors.length) keep.authors = d.authors;
  if (!keep.pdf && d.pdf) keep.pdf = d.pdf;
  keep.alsoIn = [...new Set([...(keep.alsoIn || []), d.source])].filter(s => s !== keep.source);
}

/* ---------- Exportar registros ---------- */
function recordsToRIS(list) {
  return list.map(r => [
    'TY  - JOUR', `TI  - ${r.title}`, ...r.authors.map(a => `AU  - ${a}`), r.year && `PY  - ${r.year}`, r.journal && `T2  - ${r.journal}`,
    r.volume && `VL  - ${r.volume}`, r.issue && `IS  - ${r.issue}`, r.pages && `SP  - ${r.pages.split('-')[0]}`, r.pages && r.pages.includes('-') && `EP  - ${r.pages.split('-')[1]}`,
    r.doi && `DO  - ${r.doi}`, r.abstract && `AB  - ${r.abstract}`, r.url && `UR  - ${r.url}`, r.pmid && `AN  - ${r.pmid}`, 'ER  - '].filter(Boolean).join('\r\n')).join('\r\n\r\n');
}
function recordsToCSV(list, extra = []) {
  const head = ['Título', 'Autores', 'Año', 'Revista', 'Volumen', 'Número', 'Páginas', 'DOI', 'PMID', 'Base', 'Estado duplicado', 'Cribado T/R', 'Texto completo', 'Motivo exclusión', 'Resumen', ...extra.map(e => e.name)];
  const rows = list.map(r => [r.title, r.authors.join('; '), r.year, r.journal, r.volume, r.issue, r.pages, r.doi, r.pmid, r.source, r.dup, r.ta || '', r.ft || '', r.ftReason, r.abstract, ...extra.map(e => (r.extraction || {})[e.id] || '')]);
  return '\ufeff' + Papa.unparse([head, ...rows]);
}
