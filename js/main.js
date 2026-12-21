/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Navegación, barra superior, demo e inicio ===== */
function renderNav() {
  const nav = $('#nav'); const steps = stepsFor(S.project.type);
  const tabDone = id => { const ss = steps.filter(s => s.tab === id); return ss.length && ss.every(s => s.isDone); };
  nav.innerHTML = TABS.map((t, i) => { const b = t.badge ? t.badge() : ''; return `<button class="nav-item ${S.tab === t.id ? 'active' : ''} ${tabDone(t.id) ? 'done' : ''}" data-nav="${t.id}" title="${t.n}">
    <span class="num">${tabDone(t.id) ? '✓' : i + 1}</span>${ic(t.icon)}<span class="lbl">${t.n}</span>${b !== '' && b != null ? `<span class="badge">${b}</span>` : ''}</button>`; }).join('');
  $$('[data-nav]', nav).forEach(b => b.onclick = () => go(b.dataset.nav));
  const T = REVIEW_TYPES[S.project.type];
  $('#typePill').innerHTML = `${T.short} · ${T.guide}`;
  if (document.activeElement !== $('#projTitle')) $('#projTitle').value = S.project.title;
  // siguiente paso
  const cur = steps.find(s => !s.isDone);
  $('#nextStep').innerHTML = cur ? `<div class="next-banner"><div class="ic">${ic(cur.icon)}</div><div class="t"><b>Siguiente paso recomendado:</b> ${cur.t}<div class="small muted">${cur.d}</div></div>${S.tab !== cur.tab ? `<button class="btn sm pri" id="nsGo">Ir ${ic('arrow-right')}</button>` : ''}</div>`
    : `<div class="next-banner"><div class="ic">${ic('trophy')}</div><div class="t"><b>¡Todos los pasos completados!</b> Revisa la lista de chequeo y exporta tu manuscrito.</div></div>`;
  const ng = $('#nsGo'); if (ng) ng.onclick = () => go(cur.tab);
  icons();
}
function render() {
  const t = TABS.find(x => x.id === S.tab) || TABS[0];
  const v = $('#view'); const y = v.scrollTop;
  v._keys = null;
  try { t.render(v); } catch (e) { console.error(e); v.innerHTML = `<div class="card"><h3>${ic('bug')} Error al mostrar esta pestaña</h3><pre class="small">${esc(e.stack || e.message)}</pre></div>`; }
  renderNav(); icons();
  v.scrollTop = y;
}
function go(id) { S.tab = id; save(); render(); $('#view').scrollTop = 0; }

function demoData() {
  const st = defaultState();
  st.project = Object.assign(st.project, {
    title: 'Ejercicio aeróbico y presión arterial en adultos con hipertensión (DATOS DE EJEMPLO)', type: 'sr', framework: 'PICO',
    fw: { P: 'Adultos con hipertensión arterial', I: 'Ejercicio aeróbico supervisado', C: 'Atención habitual o sin ejercicio', O: 'Presión arterial sistólica' },
    question: 'En adultos con hipertensión arterial, ¿el ejercicio aeróbico supervisado comparado con la atención habitual reduce la presión arterial sistólica?',
    inclusion: ['Ensayos clínicos aleatorizados', 'Adultos ≥ 18 años con hipertensión', 'Intervención ≥ 4 semanas'], exclusion: ['Estudios en animales', 'Hipertensión secundaria', 'Resúmenes de congreso'],
    hlInclude: ['randomi*', 'aleatori*', 'hypertens*', 'aerobic'], hlExclude: ['rats', 'mice', 'animal'], keywords: 'Hipertensión; Ejercicio aeróbico; Presión arterial; Revisión sistemática',
    authors: 'Ana Ejemplo – Universidad Demo – ORCID 0000-0000-0000-0000\nLuis Muestra – Hospital Ficticio', registration: 'CRD42099000000 (ejemplo)',
    searches: [{ db: 'PubMed/MEDLINE', date: '2026-11-30', q: '("Hypertension"[MeSH] OR hypertens*[tiab]) AND ("Exercise"[MeSH] OR aerobic[tiab]) AND randomized controlled trial[pt]', n: 14, filters: 'Humanos; 2000–2026' },
      { db: 'Scopus', date: '2026-11-30', q: 'TITLE-ABS-KEY(hypertens* AND (aerobic OR "endurance training") AND random*)', n: 12, filters: '' }]
  });
  const topics = ['Supervised aerobic training lowers systolic blood pressure in older adults with hypertension: a randomized controlled trial',
    'Effects of high-intensity interval versus moderate continuous training on ambulatory blood pressure in hypertensive patients',
    'Home-based walking program and blood pressure control in primary care: a cluster randomized trial',
    'Aquatic aerobic exercise for resistant hypertension: randomized clinical trial',
    'Aerobic exercise and arterial stiffness in hypertensive women: a randomized trial',
    'Cycling training and nocturnal blood pressure in adults with stage 1 hypertension',
    'Dose-response of aerobic exercise on blood pressure: a randomized study',
    'Effect of aerobic training on endothelial function in rats with spontaneous hypertension',
    'Physical activity and incident hypertension: a prospective cohort study',
    'Isometric handgrip training versus aerobic exercise in hypertension: pilot study',
    'Yoga and blood pressure: a systematic review',
    'Aerobic exercise for blood pressure in type 2 diabetes with hypertension: randomized controlled trial',
    'Nurse-led exercise counselling in hypertensive patients: randomized trial',
    'Treadmill training and heart rate variability in hypertensive adults',
    'Dietary sodium reduction and blood pressure: randomized crossover trial',
    'Aerobic exercise in hypertensive adolescents: quasi-experimental study',
    'Combined aerobic and resistance training for blood pressure: randomized trial in Latin America',
    'Barriers to exercise among adults with hypertension: qualitative study'];
  const fam = ['García', 'Smith', 'Silva', 'Müller', 'Rossi', 'Kim', 'López', 'Nguyen', 'Brown', 'Pereira', 'Tanaka', 'Martínez', 'Dubois', 'Khan', 'Olsen', 'Ramírez', 'Chen', 'Santos'];
  const recs = []; const imp1 = { id: uid(), name: 'pubmed-ejemplo.nbib', db: 'PubMed/MEDLINE', origin: 'database', fmt: 'medline', count: 0, date: '2026-11-30' };
  const imp2 = { id: uid(), name: 'scopus-ejemplo.csv', db: 'Scopus', origin: 'database', fmt: 'csv', count: 0, date: '2026-11-30' };
  const imp3 = { id: uid(), name: 'busqueda-citas.ris', db: 'Otra', origin: 'other', fmt: 'ris', count: 0, date: '2026-12-01' };
  topics.forEach((t, i) => {
    const base = { title: t, authors: [`${fam[i]}, A.`, `${fam[(i + 5) % 18]}, B.`, `${fam[(i + 9) % 18]}, C.`], year: String(2008 + i), journal: ['Journal of Hypertension (ejemplo)', 'Hypertension Demo', 'Revista Ejemplo de Cardiología'][i % 3], volume: String(10 + i), issue: String(1 + i % 4), pages: `${100 + i * 7}-${108 + i * 7}`, doi: `10.0000/demo.${i + 1}`, abstract: `Background: ${t.split(':')[0]}. Methods: Participants were randomized (n = ${60 + i * 9}) to the intervention or control. Results: Systolic blood pressure changed by −${(3 + i % 6).toFixed(1)} mmHg. Conclusions: Aerobic exercise may reduce blood pressure. (Resumen ficticio para demostración).` };
    if (i < 14) recs.push(newRecord({ ...base, source: 'PubMed/MEDLINE', importId: imp1.id }));
    if (i >= 6) recs.push(newRecord({ ...base, title: i % 2 ? base.title.replace(':', ' -') : base.title, doi: i % 3 ? base.doi : '', source: 'Scopus', importId: imp2.id }));
  });
  recs.push(newRecord({ title: 'Aerobic exercise reduces blood pressure in hypertensive older men: randomized trial (citation search)', authors: ['Andersen, P.', 'Lund, K.'], year: '2015', journal: 'Scandinavian Demo Journal', doi: '10.0000/demo.99', source: 'Otra', origin: 'other', importId: imp3.id, abstract: 'Randomized trial (ficticio).' }));
  imp1.count = recs.filter(r => r.importId === imp1.id).length; imp2.count = recs.filter(r => r.importId === imp2.id).length; imp3.count = 1;
  st.records = recs; st.imports = [imp1, imp2, imp3];
  S = st; runDedup();
  const u = uniqueRecords();
  const incIdx = [0, 1, 2, 3, 4, 5, 6, 11, 12, 16];
  u.forEach(r => { const i = topics.findIndex(t => normTitle(t) === normTitle(r.title) || dice(normTitle(t), normTitle(r.title)) > .9); r.ta = (incIdx.includes(i) || r.origin === 'other') ? 'include' : 'exclude'; });
  const ftEx = { 6: 'Desenlace no elegible', 12: 'Intervención/exposición no elegible' };
  u.filter(r => r.ta === 'include').forEach(r => { const i = topics.findIndex(t => dice(normTitle(t), normTitle(r.title)) > .9); r.ft = ftEx[i] ? 'exclude' : i === 16 ? 'notretrieved' : 'include'; if (ftEx[i]) r.ftReason = ftEx[i]; });
  const countries = ['España', 'EE. UU.', 'Brasil', 'Alemania', 'Italia', 'Corea del Sur', 'Colombia', 'México', 'Dinamarca'];
  includedRecords().forEach((r, i) => {
    r.extraction = { pais: countries[i % countries.length], diseno: 'ECA', poblacion: `${60 + i * 9} adultos con HTA`, intervencion: 'Ejercicio aeróbico 3×/sem', comparador: 'Atención habitual', desenlaces: 'PAS, PAD', hallazgos: `PAS −${(3 + i % 6).toFixed(1)} mmHg` };
    if (i < 5) { const a = {}; ['D1', 'D2', 'D3', 'D4', 'D5'].forEach((d, k) => a[d] = ['low', 'some', 'low', 'high', 'low'][(i + k) % 5]); r.rob = { tool: 'rob2', answers: a, notes: {}, overall: TOOLS.rob2.overall(a) }; }
  });
  S.grade = [{ outcome: 'Presión arterial sistólica', design: 'rct', k: includedRecords().length, n: 620, rob: 1, inc: 0, ind: 0, imp: 0, pub: 0, up: 0, effect: 'DM −4,8 mmHg (−6,9 a −2,7)' }];
  const an = { id: uid(), outcome: 'Presión arterial sistólica (mmHg)', type: 'cont', measure: 'MD', model: 'random', method: 'REML', labE: 'Ejercicio', labC: 'Control', favL: 'A favor del ejercicio', favR: 'A favor del control', rows: [] };
  includedRecords().forEach((r, i) => an.rows.push({ id: uid(), recId: r.id, study: studyLabel(r), subgroup: i % 2 ? 'Supervisado' : 'En casa', m1: (128 - (i % 4) * 1.5).toFixed(1), sd1: (11 + i % 3).toFixed(1), n1: 30 + i * 4, m2: (133 + (i % 3)).toFixed(1), sd2: (12 + i % 2).toFixed(1), n2: 30 + i * 4 }));
  S.meta = { analyses: [an], cur: an.id };
  S.tags = [{ id: 'tg1', name: 'Revisar con tutor', color: '#d97706' }, { id: 'tg2', name: 'Estudio clave', color: '#0d9488' }];
  uniqueRecords().slice(0, 3).forEach((r, i) => r.tags = [i ? 'tg2' : 'tg1']);
  S.plan = { start: addDays(today(), -70), phases: {} };
  S.swim = { outcomes: [{ id: 'o1', name: 'Calidad de vida' }, { id: 'o2', name: 'Adherencia' }], cells: {}, n: {} };
  includedRecords().forEach((r, i) => { S.swim.cells[r.id] = { o1: ['up', 'up', 'none', 'up', 'down'][i % 5], o2: ['up', 'none', 'up'][i % 3] }; S.swim.n[r.id] = 60 + i * 8; });
  S.manuscript.intro_just = '<p>La hipertensión arterial es uno de los principales factores de riesgo cardiovascular modificables. (Texto de ejemplo: sustitúyelo por tu propia introducción).</p>';
  S.tab = 'inicio';
}

async function init() {
  await IDB.open();
  const saved = await IDB.get('kv', 'state');
  if (saved) S = mergeState(saved);
  $('#projTitle').oninput = e => { S.project.title = e.target.value; save(); };
  $('#btnNew').onclick = () => confirmBox('¿Crear un proyecto nuevo? Se borrará el proyecto actual de este navegador (descarga antes una copia si la necesitas).', async () => { await snapshot('Antes de crear un proyecto nuevo'); S = defaultState(); S.settings.tourDone = true; await IDB.clear('pdfs'); save(true); render(); toast('Proyecto nuevo creado (el anterior quedó en Versiones)'); });
  $('#btnSave').onclick = downloadProjectJson;
  $('#btnOpen').onclick = () => $('#openFile').click();
  $('#openFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await openProjectFile(f); } catch (err) { console.error(err); toast('Archivo de proyecto no válido: ' + esc(err.message), 'err'); } e.target.value = ''; };
  $('#btnDemo').onclick = () => confirmBox('¿Cargar el proyecto de ejemplo? Reemplazará el proyecto actual.', async () => { await snapshot('Antes de cargar el ejemplo'); demoData(); S.settings.tourDone = true; save(true); render(); toast('Proyecto de ejemplo cargado (el anterior quedó en Versiones)'); }, 'Cargar ejemplo', false);
  $('#btnVersions').onclick = versionsModal;
  $('#btnHelp').onclick = () => helpModal();
  $('#btnSettings').onclick = settingsModal;
  render();
  dailySnapshot();
  if (S.records.length) requestPersistence();
  setTimeout(backupReminder, 4000);
  if (!S.settings.tourDone) setTimeout(() => startTour(), 600);
}
function mergeState(saved) {
  const d = defaultState();
  const st = Object.assign(d, saved, { project: Object.assign(d.project, saved.project), settings: Object.assign(d.settings, saved.settings), prismaExtra: Object.assign(d.prismaExtra, saved.prismaExtra),
    meta: Object.assign(d.meta, saved.meta), swim: Object.assign(d.swim, saved.swim), prio: Object.assign(d.prio, saved.prio), search: Object.assign(d.search, saved.search),
    protocol: Object.assign(d.protocol, saved.protocol), plan: Object.assign(d.plan, saved.plan), log: Object.assign(d.log, saved.log), timing: Object.assign(d.timing, saved.timing) });
  st.project.prismaS = Object.assign(defaultState().project.prismaS, st.project.prismaS);
  st.search.limits = Object.assign(defaultState().search.limits, st.search.limits);
  return sanitizeState(st);
}
window.addEventListener('DOMContentLoaded', () => init().catch(e => { console.error(e); document.body.insertAdjacentHTML('afterbegin', `<div style="padding:20px;color:red">Error al iniciar: ${e.message}</div>`); }));
