/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Orden inteligente del cribado: conexión del modelo (priority.js) con el proyecto =====
   Cada revisor tiene su propio orden, entrenado solo con SUS decisiones, para no romper el ciego. */
const prioSlot = () => S.settings.dualReview ? (S.settings.activeReviewer || 0) : 0;
const prioDec = (r, slot) => r.auto ? null : S.settings.dualReview ? ((((r.votes || {}).ta || {})[slot]) || null) : r.ta;
const prioText = r => [r.title, r.abstract, r.keywords].filter(Boolean).join('. ');
const PR = { w: null, id: 0, wait: new Map(), key: '', building: null, rank: {}, busy: false };

function prioCall(msg) {
  if (!PR.w) {
    PR.w = new Worker('js/priority-worker.js');
    PR.w.onmessage = e => { const p = PR.wait.get(e.data.id); PR.wait.delete(e.data.id); if (p) e.data.err ? p[1](new Error(e.data.err)) : p[0](e.data); };
    PR.w.onerror = () => { PR.wait.forEach(p => p[1](new Error('No se pudo iniciar el modelo'))); PR.wait.clear(); PR.w = null; PR.key = ''; };
  }
  return new Promise((ok, ko) => { const id = ++PR.id; PR.wait.set(id, [ok, ko]); PR.w.postMessage(Object.assign({ id }, msg)); });
}
const prioKey = pool => { let h = pool.length; pool.forEach(r => { const s = r.id + (r.title || '').length + '.' + (r.abstract || '').length + '.' + (r.keywords || '').length; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; }); return String(h); };
// Decisiones con las que aprende el modelo. «Dudoso» cuenta como relevante: pasa a texto completo o se discute.
function prioLabels(pool, slot) { const idx = [], y = []; pool.forEach((r, i) => { const d = prioDec(r, slot); if (d) { idx.push(i); y.push(d === 'exclude' ? 0 : 1); } }); return { idx, y }; }
const prioReady = L => L.y.includes(1) && L.y.includes(0);

/* Reentrena si hay decisiones nuevas; done(error) se llama al terminar */
async function prioUpdate(pool, slot, done) {
  if (PR.busy) return; const L = prioLabels(pool, slot); if (!prioReady(L)) { delete PR.rank[slot]; return; }
  const key = prioKey(pool); const sig = key + '|' + L.idx.map((i, j) => i + (L.y[j] ? '+' : '-')).join();
  if (PR.rank[slot] && PR.rank[slot].sig === sig) return;
  PR.busy = true; let err = null;
  try {
    if (PR.key !== key) { await prioCall({ type: 'build', k: key, texts: pool.map(prioText) }); PR.key = key; }
    const { scores } = await prioCall({ type: 'rank', k: key, idx: L.idx, y: L.y });
    PR.rank[slot] = { sig, map: new Map(pool.map((r, i) => [r.id, scores[i]])) };
  } catch (e) { err = e; PR.key = ''; }
  PR.busy = false; done(err);
}

/* Orden de las decisiones: hace falta para la regla de parada. ai = se decidió siguiendo el orden del modelo */
function prioMark(r, slot, ai) {
  const P = S.prio = S.prio || defaultState().prio; delete r.auto; r.sq = r.sq || {};
  if (!r.sq[slot]) { P.seq[slot] = (P.seq[slot] || 0) + 1; r.sq[slot] = [P.seq[slot], ai ? 1 : 0]; }
}
function prioUnmark(r, slot) { delete r.auto; if (r.sq) delete r.sq[slot]; }
/* Estado de la regla. Las decisiones tomadas fuera del orden del modelo van primero: no cuentan como muestra */
function prioStatus(pool, slot) {
  const target = (S.prio || {}).target || 0.95; const dec = pool.filter(r => prioDec(r, slot)); const sq = r => (r.sq || {})[slot];
  const ai = dec.filter(r => sq(r) && sq(r)[1]).sort((a, b) => sq(a)[0] - sq(b)[0]); const rest = dec.filter(r => !(sq(r) && sq(r)[1]));
  const seq = [...rest, ...ai].map(r => prioDec(r, slot) === 'exclude' ? 0 : 1); const found = seq.reduce((a, b) => a + b, 0);
  let run = 0; for (let i = seq.length - 1; i >= rest.length && !seq[i]; i--) run++;
  const p = ai.length ? PRIO.stopP(seq, pool.length, { target, from: rest.length }) : 1;
  return { target, n: dec.length, N: pool.length, left: pool.filter(r => !r.ta && !prioDec(r, slot)).length, ai: ai.length, found, run, p, met: ai.length > 0 && p < 0.05 };
}
/* Registros que se pueden cerrar: pendientes de bases de datos sin ningún voto */
const prioOpen = pool => pool.filter(r => !r.ta && !r.auto && r.origin !== 'other' && !Object.values((r.votes || {}).ta || {}).some(Boolean));
function prioClose(pool) {
  const st = (S.settings.dualReview ? [0, 1] : [0]).map(s => prioStatus(pool, s)); if (!st.every(x => x.met)) return 0;
  const L = prioOpen(pool); L.forEach(r => { r.ta = 'exclude'; r.auto = true; });
  S.prio.closed = { date: today(), n: L.length, N: pool.length, target: st[0].target, screened: st.map(x => x.n), found: st.map(x => x.found), p: st.map(x => x.p), version: REVISALAB_VERSION }; return L.length;
}
function prioReopen() { S.records.forEach(r => { if (r.auto) { delete r.auto; r.ta = null; } }); S.prio.closed = null; }

function prioPanel(pool, trained) {
  const slot = prioSlot(), L = prioLabels(pool, slot); const c = (S.prio || {}).closed;
  if (c) return `<div class="card prio"><div class="row"><b>${ic('flag')} Cribado cerrado con la regla de parada</b><span class="small muted">${esc(c.date)} · ${c.n} registros sin revisar se marcaron como no elegibles por automatización</span><span class="sp"></span><button class="btn sm" id="prReopen">${ic('rotate-ccw')} Reabrir</button></div></div>`;
  if (!prioReady(L)) return `<div class="card prio"><b>${ic('sparkles')} Orden inteligente: aún está aprendiendo</b><div class="small" style="margin-top:4px">Necesita al menos <b>un registro incluido y uno excluido</b>. Mientras tanto, la cola se ordena por tus palabras clave. Si conoces un estudio que debe entrar, búscalo en el filtro e inclúyelo primero.</div></div>`;
  const s = prioStatus(pool, slot); const T = Math.round(s.target * 100); const conf = Math.max(0, Math.min(100, 100 * (1 - s.p)));
  return `<div class="card prio ${s.met ? 'met' : ''}"><div class="row"><b>${ic('sparkles')} Orden inteligente</b>${trained ? '' : ' <span class="small muted">leyendo los registros…</span>'}
      <span class="tag ok">${s.found} relevantes encontrados</span><span class="tag" title="Excluidos seguidos desde el último relevante. Es orientativo: no basta para parar">${s.run} seguidos sin relevantes</span><span class="sp"></span>
      <label class="small row nowrap">Objetivo <select class="inp" id="prTarget" style="width:auto;padding:3px 6px;font-size:12px"><option value="0.95" ${T === 95 ? 'selected' : ''}>95 % de los relevantes</option><option value="0.9" ${T === 90 ? 'selected' : ''}>90 % de los relevantes</option></select></label></div>
    ${s.left === 0 ? '<div class="small" style="margin-top:8px">Has revisado todos los registros: no necesitas la regla de parada.</div>' : `<div class="row" style="margin-top:8px"><span class="small">Regla de parada</span><div class="progress" style="flex:1;min-width:160px" title="Se cumple al llegar al 95 % de confianza"><div style="width:${conf}%"></div></div><b class="small">${nf(s.met ? conf : Math.min(conf, 94.9), 1)} % de confianza</b></div>
    <div class="small ${s.met ? '' : 'muted'}" style="margin-top:6px">${s.met ? `<b>Regla cumplida.</b> Con al menos un 95 % de confianza, ya encontraste el ${T} % o más de los registros relevantes. Quedan ${s.left} sin revisar: puedes seguir o cerrar el cribado.` : `Sigue cribando: se necesita un 95 % de confianza en haber encontrado al menos el ${T} % de los relevantes.${s.found < 20 ? ' Con pocos relevantes, la regla suele exigir revisar casi todo.' : ''}`}</div>`}
    <div class="row" style="margin-top:8px"><span class="small muted">El modelo solo ordena: la decisión siempre es tuya. <a href="metodos.html#priorizacion" target="_blank" rel="noopener">Cómo funciona y qué errores tiene</a></span><span class="sp"></span>${s.met && s.left ? `<button class="btn sm pri" id="prClose">${ic('flag')} Cerrar el cribado…</button>` : ''}</div></div>`;
}
function prioBind(v, pool) {
  const t = $('#prTarget', v); if (t) t.onchange = () => { S.prio.target = +t.value; save(); render(); };
  const ro = $('#prReopen', v); if (ro) ro.onclick = () => { prioReopen(); save(); render(); renderNav(); };
  const cl = $('#prClose', v); if (cl) cl.onclick = () => {
    if (S.settings.dualReview && ![0, 1].every(s => prioStatus(pool, s).met)) return toast('Con dos revisores, la regla debe cumplirse para ambos antes de cerrar', 'info');
    const n = prioOpen(pool).length;
    confirmBox(`Se marcarán <b>${n} registros sin revisar</b> como no elegibles por automatización y así aparecerán en el diagrama PRISMA.<br><br>Puede quedar algún estudio relevante entre ellos. Antes de cerrar, comprueba que tus estudios clave ya están incluidos. Podrás reabrirlo cuando quieras.`,
      () => { const k = prioClose(pool); save(); render(); renderNav(); toast(`Cribado cerrado: ${k} registros marcados`); }, 'Cerrar el cribado', false);
  };
}
function prioMethodsText() { // para «Proceso de selección»: PRISMA 2020 pide describir las herramientas de automatización
  const P = S.prio || {}; const c = P.closed; if (!S.records.some(r => Object.values(r.sq || {}).some(x => x[1]))) return '';
  let t = ` Los registros se cribaron por título y resumen en el orden de relevancia estimado por RevisaLab (versión ${REVISALAB_VERSION}) mediante aprendizaje activo (máquina de vectores de soporte lineal con TF-IDF, reentrenada con las decisiones ${S.settings.dualReview ? 'de cada revisor' : 'de los revisores'}). El modelo solo ordenó los registros; las decisiones de los registros evaluados las tomaron personas.`;
  if (c) t += ` El cribado se detuvo el ${esc(c.date)} al cumplirse la regla de parada de Callaghan y Müller-Hansen (2020), con un objetivo de sensibilidad del ${Math.round(c.target * 100)} % y un nivel de confianza del 95 %; ${c.n} registros sin evaluar se clasificaron como no elegibles por automatización.`;
  return t;
}
