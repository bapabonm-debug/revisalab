/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== RevisaLab · núcleo: utilidades, estado, almacenamiento ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (name, cls = '') => `<i data-lucide="${name}" class="${cls}"></i>`;
function icons() { try { lucide.createIcons(); } catch (e) { } }
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- IndexedDB ---------- */
const IDB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('revisalab', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('pdfs'); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode); const s = t.objectStore(store);
      const q = fn(s); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
    });
  },
  get(store, k) { return this.tx(store, 'readonly', s => s.get(k)); },
  set(store, k, v) { return this.tx(store, 'readwrite', s => s.put(v, k)); },
  del(store, k) { return this.tx(store, 'readwrite', s => s.delete(k)); },
  keys(store) { return this.tx(store, 'readonly', s => s.getAllKeys()); },
  clear(store) { return this.tx(store, 'readwrite', s => s.clear()); }
};

/* ---------- Estado ---------- */
const REVIEW_TYPES = {
  sr: { name: 'Revisión sistemática', short: 'Sistemática', icon: 'layers', color: 'c-pri', guide: 'PRISMA 2020', checklist: 'prisma2020',
    desc: 'Pregunta focalizada (PICO), búsqueda exhaustiva y reproducible, evaluación del riesgo de sesgo y síntesis (± metaanálisis, GRADE).' },
  scr: { name: 'Revisión de alcance (scoping)', short: 'De alcance', icon: 'map', color: 'c-teal', guide: 'PRISMA-ScR / JBI', checklist: 'prismascr',
    desc: 'Mapea la evidencia disponible (PCC: Población, Concepto, Contexto). La evaluación crítica es opcional; se “grafican” (charting) los datos.' },
  nr: { name: 'Revisión narrativa', short: 'Narrativa', icon: 'book-open', color: 'c-warn', guide: 'SANRA', checklist: 'sanra',
    desc: 'Síntesis crítica y temática de la literatura. Recomendado documentar la búsqueda y seguir la escala SANRA para la calidad.' }
};
const DATABASES = ['PubMed/MEDLINE', 'Scopus', 'Web of Science', 'Embase', 'Cochrane Library', 'CINAHL', 'PsycINFO', 'LILACS', 'SciELO', 'BVS', 'Google Scholar', 'ERIC', 'IEEE Xplore', 'Dialnet', 'ScienceDirect', 'EBSCOhost', 'ProQuest', 'Epistemonikos', 'ClinicalTrials.gov', 'ICTRP (OMS)', 'Otra'];
const ORIGINS = { database: 'Base de datos', register: 'Registro (ensayos, etc.)', other: 'Otros métodos (citas, webs, expertos)' };

function defaultState() {
  return {
    version: 1,
    project: {
      title: '', type: 'sr', question: '', framework: 'PICO',
      fw: {}, authors: '', affiliations: '', keywords: '', registration: '', protocolDate: '',
      inclusion: [], exclusion: [], hlInclude: [], hlExclude: [], searches: [], manualSteps: {}, translational: false,
      prismaS: { platforms: '', registers: '', online: '', contacts: '', other: '', priorWork: '', peerReview: '', updates: '' }
    },
    records: [], imports: [],
    dedup: { run: false, decisions: {}, pairs: [] },
    prismaExtra: { automation: 0, otherRemoved: 0, otherIdentifiedLabel: 'Búsqueda de citas, sitios web, organizaciones', override: false, manual: {} },
    excludeReasons: ['Población no elegible', 'Intervención/exposición no elegible', 'Comparador no elegible', 'Desenlace no elegible', 'Diseño de estudio no elegible', 'Idioma', 'Texto completo no disponible', 'Publicación duplicada', 'Resumen de congreso', 'Otro'],
    extractionFields: [
      { id: 'pais', name: 'País' }, { id: 'diseno', name: 'Diseño' }, { id: 'poblacion', name: 'Población / muestra (n)' },
      { id: 'intervencion', name: 'Intervención / exposición / concepto' }, { id: 'comparador', name: 'Comparador' },
      { id: 'desenlaces', name: 'Desenlaces / medidas' }, { id: 'hallazgos', name: 'Hallazgos principales' }],
    grade: [],
    manuscript: {}, figures: [], refs: [],
    meta: { analyses: [], cur: null }, swim: { outcomes: [], cells: {}, n: {} },
    search: { blocks: [], notTerms: [], limits: { from: '', to: '', langs: [], humans: false, filter: 'none' } },
    settings: { citeStyle: 'apa', refsAllIncluded: false, doubleSpace: true, lineNumbers: true, font: 'Times New Roman', lang: 'es',
      dualReview: false, reviewers: ['Revisor 1', 'Revisor 2'], activeReviewer: 0, blind: true, journal: 'none', journalCustom: {}, tourDone: false, extraChecklist: '' },
    tags: [], prio: { target: 0.95, seq: [0, 0], closed: null }, protocol: { reg: '', f: {} }, plan: { start: '', phases: {} }, log: { ta: {}, ft: {} }, timing: { ta: { n: 0, ms: 0 }, ft: { n: 0, ms: 0 } },
    tab: 'inicio', screenStage: 'ta'
  };
}
let S = defaultState();

let saveTimer = null;
function save(now = false) {
  const st = $('#saveStatus');
  if (st) st.innerHTML = ic('loader') + ' Guardando…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await IDB.set('kv', 'state', JSON.parse(JSON.stringify(S)));
      if (st) { st.innerHTML = ic('cloud-check') + ' Guardado ' + new Date().toLocaleTimeString().slice(0, 5); icons(); }
    } catch (e) { console.error(e); if (st) st.innerHTML = ic('alert-triangle') + ' Error al guardar'; icons(); }
  }, now ? 0 : 500);
  icons();
}

/* ---------- Registros ---------- */
function newRecord(o = {}) {
  return Object.assign({
    id: uid(), title: '', authors: [], year: '', journal: '', volume: '', issue: '', pages: '', doi: '', pmid: '',
    abstract: '', keywords: '', url: '', type: 'article', source: 'Otra', origin: 'database', importId: null,
    dup: 'unique', dupOf: null, ta: null, taNote: '', ft: null, ftReason: '', ftNote: '', pdf: null,
    extraction: {}, rob: null, added: today()
  }, o);
}
const isIncluded = r => r.ft === 'include';
const includedRecords = () => S.records.filter(r => r.dup !== 'duplicate' && isIncluded(r));
const uniqueRecords = () => S.records.filter(r => r.dup !== 'duplicate');

function stats() {
  const recs = S.records;
  const main = recs.filter(r => r.origin !== 'other');
  const other = recs.filter(r => r.origin === 'other');
  const byDb = {};
  main.filter(r => r.origin === 'database').forEach(r => byDb[r.source] = (byDb[r.source] || 0) + 1);
  const byReg = {};
  main.filter(r => r.origin === 'register').forEach(r => byReg[r.source] = (byReg[r.source] || 0) + 1);
  const dbN = main.filter(r => r.origin === 'database').length;
  const regN = main.filter(r => r.origin === 'register').length;
  const dups = main.filter(r => r.dup === 'duplicate').length;
  const possible = S.dedup.pairs.filter(p => !S.dedup.decisions[p.key]).length;
  const u = main.filter(r => r.dup !== 'duplicate');
  const pe = S.prismaExtra;
  const auto = u.filter(r => r.auto).length; // cerrados por la regla de parada, sin evaluación humana
  const screened = Math.max(0, u.length - auto - (+pe.automation || 0) - (+pe.otherRemoved || 0));
  const taInc = u.filter(r => r.ta === 'include').length;
  const taExc = u.filter(r => r.ta === 'exclude' && !r.auto).length;
  const taMaybe = u.filter(r => r.ta === 'maybe').length;
  const taPending = u.filter(r => !r.ta).length;
  const sought = u.filter(r => r.ta === 'include').length;
  const notRetrieved = u.filter(r => r.ta === 'include' && r.ft === 'notretrieved').length;
  const assessed = sought - notRetrieved;
  const ftExcRecs = u.filter(r => r.ta === 'include' && r.ft === 'exclude');
  const reasons = {};
  ftExcRecs.forEach(r => { const k = r.ftReason || 'Sin motivo especificado'; reasons[k] = (reasons[k] || 0) + 1; });
  const ftInc = u.filter(r => r.ta === 'include' && r.ft === 'include').length;
  const ftPending = u.filter(r => r.ta === 'include' && !r.ft).length;
  // otras fuentes
  const ou = other.filter(r => r.dup !== 'duplicate');
  const oSought = ou.filter(r => r.ta !== 'exclude').length;
  const oNot = ou.filter(r => r.ft === 'notretrieved').length;
  const oExc = ou.filter(r => r.ft === 'exclude');
  const oReasons = {}; oExc.forEach(r => { const k = r.ftReason || 'Sin motivo especificado'; oReasons[k] = (oReasons[k] || 0) + 1; });
  const oInc = ou.filter(r => r.ft === 'include').length;
  return {
    total: recs.length, dbN, regN, byDb, byReg, dups, possible, unique: u.length, screened,
    auto, taInc, taExc, taMaybe, taPending, sought, notRetrieved, assessed, ftExc: ftExcRecs.length, reasons, ftInc, ftPending,
    other: { n: other.length, sought: oSought, notRetrieved: oNot, assessed: oSought - oNot, exc: oExc.length, reasons: oReasons, inc: oInc },
    included: ftInc + oInc, withPdf: recs.filter(r => r.pdf).length,
    robDone: includedRecords().filter(r => r.rob && r.rob.overall).length
  };
}

/* ---------- Toast / modal ---------- */
function toast(msg, kind = 'ok') {
  const t = el(`<div class="toast ${kind}">${ic(kind === 'err' ? 'alert-circle' : kind === 'info' ? 'info' : 'check-circle-2')}<span>${msg}</span></div>`);
  $('#toasts').appendChild(t); icons();
  setTimeout(() => t.remove(), 3800);
}
function modal({ title, icon = 'square-pen', body = '', foot = '', wide = false, onMount }) {
  const m = el(`<div class="modal-bg"><div class="modal ${wide ? 'wide' : ''}">
    <div class="modal-h"><h3>${ic(icon)} ${title}</h3><button class="icon-btn" data-x>${ic('x')}</button></div>
    <div class="modal-b"></div>${foot !== null ? `<div class="modal-f"></div>` : ''}</div></div>`);
  const b = $('.modal-b', m); if (typeof body === 'string') b.innerHTML = body; else b.appendChild(body);
  const f = $('.modal-f', m); if (f) { if (typeof foot === 'string') f.innerHTML = foot || `<button class="btn" data-x>Cerrar</button>`; else f.appendChild(foot); }
  const close = () => { m.remove(); document.removeEventListener('keydown', onEsc); };
  const onEsc = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onEsc);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); });
  $('#modalRoot').appendChild(m); icons();
  if (onMount) onMount(m, close);
  return { m, close };
}
function confirmBox(text, onYes, yesLabel = 'Sí, continuar', danger = true) {
  modal({ title: 'Confirmar', icon: 'alert-triangle', body: `<p>${text}</p>`,
    foot: `<button class="btn" data-x>Cancelar</button><button class="btn ${danger ? 'bad' : 'pri'}" id="cfYes">${yesLabel}</button>`,
    onMount: (m, close) => $('#cfYes', m).onclick = () => { close(); onYes(); } });
}
function download(name, data, type = 'text/plain;charset=utf-8') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function readFileAs(file, how = 'text') {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error);
    if (how === 'text') r.readAsText(file); else if (how === 'buffer') r.readAsArrayBuffer(file); else r.readAsDataURL(file);
  });
}
function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function authorShort(r) {
  const a = (r.authors || []).map(parseName);
  if (!a.length) return 'Anónimo';
  if (a.length === 1) return a[0].family;
  if (a.length === 2) return a[0].family + ' y ' + a[1].family;
  return a[0].family + ' et al.';
}
function studyLabel(r) { return `${authorShort(r)}, ${r.year || 's.f.'}`; }

/* ---------- nombres de autores ---------- */
function parseName(n) {
  n = String(n || '').trim().replace(/\s+/g, ' ');
  if (!n) return { family: '', given: '' };
  if (n.includes(',')) { const [f, ...g] = n.split(','); return { family: f.trim(), given: g.join(' ').trim() }; }
  const parts = n.split(' ');
  if (parts.length === 1) return { family: n, given: '' };
  const last = parts[parts.length - 1];
  if (/^([A-Z]\.?-?){1,3}$/.test(last)) return { family: parts.slice(0, -1).join(' '), given: last.replace(/[.\-]/g, '').split('').join('. ') + '.' };
  const particles = ['de', 'del', 'la', 'van', 'von', 'da', 'dos', 'di', 'le'];
  let i = parts.length - 1; while (i > 1 && particles.includes(parts[i - 1].toLowerCase())) i--;
  return { family: parts.slice(i).join(' '), given: parts.slice(0, i).join(' ') };
}
function initials(given, withDots = true) {
  return String(given || '').split(/[\s\-.]+/).filter(Boolean).map(p => p[0].toUpperCase() + (withDots ? '.' : '')).join(withDots ? ' ' : '');
}
