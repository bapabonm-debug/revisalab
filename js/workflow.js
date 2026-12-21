/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Etiquetas y relevancia, plantillas de revista, versiones ===== */

/* ---------- 9 · Etiquetas personalizadas y relevancia ---------- */
const TAG_COLORS = ['#4f46e5', '#0d9488', '#d97706', '#dc2626', '#7c3aed', '#0284c7', '#65a30d', '#db2777'];
function tagById(id) { return (S.tags || []).find(t => t.id === id); }
function tagChip(t, on = true) { return `<span class="utag" style="--c:${t.color};${on ? '' : 'opacity:.45'}">${esc(t.name)}</span>`; }
function toggleTag(r, id) { r.tags = r.tags || []; r.tags = r.tags.includes(id) ? r.tags.filter(x => x !== id) : [...r.tags, id]; save(); }
function newTag(name) { const t = { id: uid(), name, color: TAG_COLORS[(S.tags || []).length % TAG_COLORS.length] }; S.tags = [...(S.tags || []), t]; save(); return t; }
const relCache = { key: '', re: null };
function relTerms() {
  const p = S.project; const key = JSON.stringify([p.hlInclude, p.hlExclude, p.keywords, p.fw]);
  if (relCache.key === key) return relCache.re;
  const mk = a => a.filter(t => t && t.trim().length > 2).map(t => new RegExp(t.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '\\w*'), 'gi'));
  const kw = String(p.keywords || '').split(/[;,]/).map(x => x.trim()).filter(Boolean);
  relCache.key = key; relCache.re = { inc: mk([...p.hlInclude, ...kw]), exc: mk(p.hlExclude) }; return relCache.re;
}
function relScore(r) {
  const R = relTerms(); const T = r.title || '', A = r.abstract || '', K = r.keywords || '';
  const cnt = (re, s) => { re.lastIndex = 0; return (s.match(re) || []).length; };
  let s = 0;
  R.inc.forEach(re => { s += 3 * Math.min(cnt(re, T), 2) + Math.min(cnt(re, A), 4) + Math.min(cnt(re, K), 2); });
  R.exc.forEach(re => { s -= 3 * Math.min(cnt(re, T), 2) + 1.5 * Math.min(cnt(re, A), 4); });
  return Math.round(s * 10) / 10;
}
function tagManager(onDone) {
  modal({ title: 'Etiquetas del cribado', icon: 'tags', body: `<div class="small muted" style="margin-bottom:8px">Crea etiquetas como “Población pediátrica”, “Revisar con tutor” o “Posible estudio clave”. Puedes filtrar la cola de cribado por etiqueta.</div><div id="tgL"></div>
    <div class="row nowrap" style="margin-top:10px"><input class="inp" id="tgN" placeholder="Nueva etiqueta"><button class="btn pri" id="tgA">${ic('plus')} Crear</button></div>`,
    onMount: (m, close) => {
      const draw = () => { $('#tgL', m).innerHTML = (S.tags || []).map(t => `<div class="row" style="margin-bottom:6px">${tagChip(t)}<span class="small muted">${S.records.filter(r => (r.tags || []).includes(t.id)).length} registros</span><span class="sp"></span><input type="color" value="${t.color}" data-tgc="${t.id}" style="width:34px;height:26px;border:0;background:none"><button class="icon-btn" data-tgr="${t.id}">${ic('pencil')}</button><button class="icon-btn" data-tgd="${t.id}">${ic('trash-2')}</button></div>`).join('') || '<div class="small muted">Sin etiquetas.</div>'; icons();
        $$('[data-tgc]', m).forEach(i => i.oninput = () => { tagById(i.dataset.tgc).color = i.value; save(); draw(); });
        $$('[data-tgr]', m).forEach(b => b.onclick = () => { const t = tagById(b.dataset.tgr); const n = prompt('Nuevo nombre:', t.name); if (n) { t.name = n; save(); draw(); } });
        $$('[data-tgd]', m).forEach(b => b.onclick = () => { S.tags = S.tags.filter(t => t.id !== b.dataset.tgd); S.records.forEach(r => { if (r.tags) r.tags = r.tags.filter(x => x !== b.dataset.tgd); }); save(); draw(); }); };
      draw();
      const add = () => { const n = $('#tgN', m).value.trim(); if (n) { newTag(n); $('#tgN', m).value = ''; draw(); } };
      $('#tgA', m).onclick = add; $('#tgN', m).onkeydown = e => { if (e.key === 'Enter') add(); };
      m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) onDone && onDone(); });
    } });
}

/* ---------- 10 · Plantillas por revista ---------- */
// Valores orientativos de las instrucciones para autores (verificar siempre la versión vigente).
const JOURNALS = {
  none: { n: 'Sin plantilla', abs: 0, text: 0 },
  bmj: { n: 'BMJ', abs: 300, text: 4000, refs: 0, figs: 0, style: 'vancouver', absStruct: 'Objetivo, Diseño, Fuentes de datos, Criterios de elegibilidad, Síntesis, Resultados, Conclusiones, Registro', url: 'https://authors.bmj.com/writing-and-formatting/article-types/', note: 'Incluye recuadro “Qué se sabe / Qué añade este estudio”.' },
  jama: { n: 'JAMA / JAMA Network Open', abs: 350, text: 3500, refs: 0, figs: 5, style: 'vancouver', absStruct: 'Importancia, Objetivo, Fuentes de datos, Selección de estudios, Extracción y síntesis, Desenlaces principales, Resultados, Conclusiones y relevancia', url: 'https://jamanetwork.com/journals/jamanetworkopen/pages/instructions-for-authors', note: 'Máximo ~5 tablas y figuras en el texto principal; incluye “Key Points”.' },
  plos: { n: 'PLOS ONE', abs: 300, text: 0, refs: 0, figs: 0, style: 'vancouver', url: 'https://journals.plos.org/plosone/s/submission-guidelines', note: 'Exige la lista PRISMA como archivo de apoyo y disponibilidad de datos.' },
  bmc: { n: 'Systematic Reviews (BMC)', abs: 350, text: 0, refs: 0, figs: 0, style: 'vancouver', absStruct: 'Antecedentes, Métodos, Resultados, Conclusiones', url: 'https://systematicreviewsjournal.biomedcentral.com/submission-guidelines', note: 'Declaraciones finales obligatorias (ética, consentimiento, datos, conflictos, financiación, contribuciones).' },
  rpsp: { n: 'Rev Panam Salud Pública', abs: 250, text: 3500, refs: 35, figs: 5, style: 'vancouver', absStruct: 'Objetivo, Métodos, Resultados, Conclusiones', url: 'https://journal.paho.org/es/instrucciones-para-los-autores', note: 'Resumen en español, inglés y portugués.' },
  elsevier: { n: 'Elsevier (genérico)', abs: 250, text: 6000, refs: 0, figs: 0, style: 'apa', url: 'https://www.elsevier.com/researcher/author/policies-and-guidelines', note: 'Incluye “Highlights” (3–5 viñetas, ≤85 caracteres cada una).' },
  frontiers: { n: 'Frontiers', abs: 350, text: 12000, refs: 0, figs: 15, style: 'apa', url: 'https://www.frontiersin.org/guidelines/author-guidelines', note: 'Systematic Review: resumen no estructurado o estructurado según la revista.' },
  mdpi: { n: 'MDPI (Nutrients, IJERPH…)', abs: 200, text: 0, refs: 0, figs: 0, style: 'vancouver', url: 'https://www.mdpi.com/authors/layout', note: 'Resumen de un solo párrafo de ~200 palabras.' },
  custom: { n: 'Personalizada…', abs: 250, text: 4000, refs: 50, figs: 6, style: '' }
};
const MAIN_GROUPS = ['intro', 'met', 'res', 'disc'];
function journal() { const k = S.settings.journal || 'none'; return k === 'custom' ? Object.assign({}, JOURNALS.custom, S.settings.journalCustom || {}) : JOURNALS[k] || JOURNALS.none; }
function msCounts() {
  const secs = sectionsFor(S.project.type);
  const text = secs.filter(s => MAIN_GROUPS.includes(s.g) || s.id === 'conclusiones').reduce((a, s) => a + wordCount(S.manuscript[s.id]), 0);
  const tmp = document.createElement('div'); let figs = 0;
  Object.values(S.manuscript).forEach(h => { tmp.innerHTML = h || ''; figs += $$('.figblock', tmp).length; });
  return { abs: wordCount(S.manuscript.resumen), text, refs: citedRefs().length, figs };
}
function journalWarnings() {
  const J = journal(); if (!J.abs && !J.text) return [];
  const C = msCounts(); const w = [];
  if (J.abs && C.abs > J.abs) w.push(`Resumen: ${C.abs} de ${J.abs} palabras`);
  if (J.text && C.text > J.text) w.push(`Texto principal: ${C.text} de ${J.text} palabras`);
  if (J.refs && C.refs > J.refs) w.push(`Referencias: ${C.refs} de ${J.refs}`);
  if (J.figs && C.figs > J.figs) w.push(`Figuras y tablas: ${C.figs} de ${J.figs}`);
  if (J.style && S.settings.citeStyle !== J.style) w.push(`La revista usa ${J.style === 'apa' ? 'APA / autor-año' : 'Vancouver numérico'}`);
  return w;
}
function journalBarHTML() {
  const J = journal(); const C = msCounts(); const k = S.settings.journal || 'none';
  const meter = (lbl, v, max) => { if (!max) return `<span class="jm"><b>${v}</b> ${lbl}</span>`; const p = Math.min(100, Math.round(100 * v / max)); const c = v > max ? 'bad' : p > 90 ? 'warn' : 'ok'; return `<span class="jm ${c}" title="${v} de ${max}"><b>${v}</b>/${max} ${lbl}<span class="jbar"><span style="width:${p}%"></span></span></span>`; };
  return `<div class="card jbar-card"><div class="row"><b>${ic('newspaper')} Revista</b><select class="inp" id="jSel" style="max-width:240px">${Object.entries(JOURNALS).map(([id, j]) => `<option value="${id}" ${id === k ? 'selected' : ''}>${j.n}</option>`).join('')}</select>
    ${meter('palabras del resumen', C.abs, J.abs)}${meter('palabras del texto', C.text, J.text)}${meter('referencias', C.refs, J.refs)}${meter('figuras/tablas', C.figs, J.figs)}
    ${k === 'custom' ? `<button class="btn sm" id="jCus">${ic('settings-2')} Límites</button>` : ''}${J.url ? `<a class="small" href="${J.url}" target="_blank">instrucciones ${ic('external-link')}</a>` : ''}</div>
    ${k !== 'none' ? `<div class="small muted" style="margin-top:6px">${J.absStruct ? `<b>Resumen estructurado:</b> ${esc(J.absStruct)}. ` : ''}${J.note ? esc(J.note) + ' ' : ''}Límites orientativos: verifica siempre las instrucciones vigentes de la revista.</div>` : ''}</div>`;
}
function bindJournalBar(v) {
  const s = $('#jSel', v); if (!s) return;
  s.onchange = () => { S.settings.journal = s.value; const J = journal(); if (J.style && J.style !== S.settings.citeStyle) { S.settings.citeStyle = J.style; toast(`Estilo de citas cambiado a ${J.style === 'apa' ? 'APA 7' : 'Vancouver'} según la revista`, 'info'); } save(); render(); };
  const c = $('#jCus', v); if (c) c.onclick = () => { const cur = journal(); modal({ title: 'Límites de la revista', icon: 'settings-2', body: `<div class="grid g2">${[['abs', 'Palabras del resumen'], ['text', 'Palabras del texto principal'], ['refs', 'Máximo de referencias'], ['figs', 'Máximo de figuras y tablas']].map(([k, l]) => `<div><label class="f">${l} (0 = sin límite)</label><input class="inp" type="number" data-jc="${k}" value="${cur[k] || 0}"></div>`).join('')}</div>`, foot: `<button class="btn" data-x>Cancelar</button><button class="btn pri" id="jcOk">Guardar</button>`, onMount: (m, close) => $('#jcOk', m).onclick = () => { S.settings.journalCustom = {}; $$('[data-jc]', m).forEach(i => S.settings.journalCustom[i.dataset.jc] = +i.value || 0); save(); close(); render(); } }); };
}

/* ---------- 11 · Versiones y copias automáticas ---------- */
async function getSnaps() { return (await IDB.get('kv', 'snapshots')) || []; }
async function snapshot(label, auto = false) {
  const snaps = await getSnaps();
  const data = JSON.stringify(S);
  snaps.unshift({ id: uid(), date: new Date().toISOString(), label, auto, words: sectionsFor(S.project.type).reduce((a, s) => a + wordCount(S.manuscript[s.id]), 0), recs: S.records.length, title: S.project.title, size: data.length, data });
  const autos = snaps.filter(x => x.auto);
  const keep = snaps.filter(x => !x.auto || autos.indexOf(x) < 14).slice(0, 40);
  await IDB.set('kv', 'snapshots', keep); return keep[0];
}
async function dailySnapshot() {
  try { const s = await getSnaps(); const last = s.find(x => x.auto); if ((!last || last.date.slice(0, 10) !== today()) && (S.records.length || Object.keys(S.manuscript).length)) await snapshot('Copia automática diaria', true); } catch (e) { console.warn(e); }
}
function secDiff(oldS) {
  const out = []; sectionsFor(S.project.type).forEach(s => { const a = wordCount((oldS.manuscript || {})[s.id]), b = wordCount(S.manuscript[s.id]); if (a !== b) out.push([secTitle(s, S.project.type), a, b]); });
  return out;
}
async function versionsModal() {
  const draw = async m => {
    const snaps = await getSnaps();
    $('#vsL', m).innerHTML = snaps.length ? `<div class="tbl-wrap" style="max-height:55vh"><table class="tbl"><thead><tr><th>Fecha</th><th>Versión</th><th>Registros</th><th>Palabras</th><th></th></tr></thead><tbody>${snaps.map(x => `<tr><td class="small">${new Date(x.date).toLocaleString()}</td><td>${x.auto ? `<span class="tag">${ic('clock')} automática</span>` : `<span class="tag pri">${ic('bookmark')} manual</span>`} ${esc(x.label)}</td><td>${x.recs}</td><td>${x.words}</td>
      <td class="nowrap"><button class="btn sm" data-vsd="${x.id}" title="Cambios por sección respecto a la versión actual">${ic('git-compare')}</button><button class="btn sm" data-vsr="${x.id}">${ic('rotate-ccw')} Restaurar</button><button class="icon-btn" data-vsj="${x.id}" title="Descargar">${ic('download')}</button><button class="icon-btn" data-vsx="${x.id}" title="Eliminar">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="small muted">Aún no hay versiones guardadas.</div>';
    icons();
    const get = id => snaps.find(x => x.id === id);
    $$('[data-vsr]', m).forEach(b => b.onclick = () => confirmBox('¿Restaurar esta versión? Antes se guardará una copia del estado actual para que puedas volver atrás.', async () => { await snapshot('Antes de restaurar', false); S = mergeState(JSON.parse(get(b.dataset.vsr).data)); save(true); render(); toast('Versión restaurada'); draw(m); }, 'Restaurar', false));
    $$('[data-vsj]', m).forEach(b => b.onclick = () => { const x = get(b.dataset.vsj); download(`${slug(x.title || 'proyecto')}_${x.date.slice(0, 16).replace(/[:T]/g, '-')}.json`, x.data, 'application/json'); });
    $$('[data-vsx]', m).forEach(b => b.onclick = async () => { await IDB.set('kv', 'snapshots', snaps.filter(x => x.id !== b.dataset.vsx)); draw(m); });
    $$('[data-vsd]', m).forEach(b => b.onclick = () => { const d = secDiff(JSON.parse(get(b.dataset.vsd).data)); modal({ title: 'Cambios respecto a la versión actual', icon: 'git-compare', body: d.length ? `<table class="tbl"><thead><tr><th>Sección</th><th>Palabras en la versión</th><th>Ahora</th><th>Cambio</th></tr></thead><tbody>${d.map(([n, a, c]) => `<tr><td>${esc(n)}</td><td>${a}</td><td>${c}</td><td><span class="tag ${c > a ? 'ok' : 'bad'}">${c > a ? '+' : ''}${c - a}</span></td></tr>`).join('')}</tbody></table>` : '<p class="small">El manuscrito no cambió entre esa versión y la actual.</p>' }); });
  };
  modal({ title: 'Historial de versiones', icon: 'history', wide: true,
    body: `<div class="small muted" style="margin-bottom:8px">Se guarda una copia automática cada día que abres la app (se conservan las últimas 14) y antes de restaurar, crear un proyecto nuevo o cargar el ejemplo. Dentro de cada sección también puedes deshacer con <span class="kbd">Ctrl</span>+<span class="kbd">Z</span>.</div>
      <div class="row nowrap" style="margin-bottom:10px"><input class="inp" id="vsN" placeholder="Nombre de la versión (p. ej., Enviado a coautores)"><button class="btn pri" id="vsS">${ic('save')} Guardar versión ahora</button></div><div id="vsL"></div>`,
    onMount: m => { draw(m); $('#vsS', m).onclick = async () => { await snapshot($('#vsN', m).value.trim() || 'Versión manual'); $('#vsN', m).value = ''; toast('Versión guardada'); draw(m); }; } });
}
