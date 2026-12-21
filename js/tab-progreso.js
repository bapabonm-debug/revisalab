/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña: Progreso y cronograma (Gantt) ===== */
const PHASES = [
  ['protocolo', 'Protocolo y registro', 2, 'protocolo'], ['busqueda', 'Búsqueda e importación', 2, 'busqueda'], ['ta', 'Cribado título/resumen', 3, 'cribado'],
  ['ft', 'Cribado a texto completo', 3, 'cribado'], ['extraccion', 'Extracción de datos', 3, 'extraccion'], ['sesgo', 'Riesgo de sesgo y GRADE', 2, 'sesgo'],
  ['sintesis', 'Síntesis / metaanálisis', 2, 'sintesis'], ['redaccion', 'Redacción del manuscrito', 4, 'manuscrito'], ['envio', 'Revisión final y envío', 1, 'manuscrito']];
function logDecision(k) {
  const d = today(); S.log = S.log || { ta: {}, ft: {} }; S.log[k] = S.log[k] || {}; S.log[k][d] = (S.log[k][d] || 0) + 1;
  const now = Date.now(); const T = S.timing = S.timing || { ta: { n: 0, ms: 0 }, ft: { n: 0, ms: 0 } };
  if (CV.lastT && now - CV.lastT < 5 * 60e3) { T[k].n++; T[k].ms += now - CV.lastT; }
  CV.lastT = now;
}
function phaseProgress(id) {
  const s = stats(); const inc = includedRecords(); const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  switch (id) {
    case 'protocolo': { if (S.project.registration) return 100; const P = PROTO[S.protocol.reg || 'prospero']; const F = (S.protocol.f || {})[S.protocol.reg || 'prospero'] || {}; return Math.min(90, pct(P.fields.filter(([k]) => (F[k] || '').trim()).length, P.fields.length)); }
    case 'busqueda': return s.total ? 100 : S.project.searches.length ? 70 : S.search.blocks.some(b => b.terms.length) ? 30 : 0;
    case 'ta': return pct(s.unique - s.taPending - s.taMaybe, s.unique);
    case 'ft': return pct(s.sought - s.ftPending, s.sought);
    case 'extraccion': return pct(inc.filter(r => Object.values(r.extraction || {}).some(x => String(x).trim())).length, inc.length);
    case 'sesgo': return pct(s.robDone, inc.length);
    case 'sintesis': return S.meta.analyses.some(a => a.rows.length) || S.swim.outcomes.length ? 100 : 0;
    case 'redaccion': { const cl = CHECKLISTS[REVIEW_TYPES[S.project.type].checklist]; return pct(cl.items.filter(it => it[3].some(id => plainLen(S.manuscript[id]) > 30)).length, cl.items.length); }
    case 'envio': return S.project.manualSteps.exportar ? 100 : 0;
  }
  return 0;
}
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
function planPhases() {
  const pl = S.plan; if (!pl.start) pl.start = today();
  let cur = pl.start;
  return PHASES.filter(p => S.project.type === 'sr' || p[0] !== 'sintesis').map(([id, n, w, tab]) => {
    const o = pl.phases[id] = pl.phases[id] || {};
    const start = o.start || cur; const end = o.end || addDays(start, (o.weeks || w) * 7 - 1);
    cur = addDays(end, 1); return { id, n, tab, start, end, weeks: o.weeks || w, p: phaseProgress(id), manual: !!(o.start || o.end) };
  });
}
function ganttSVG(ph) {
  const W = 960, L = 200, R = 20, rowH = 30, top = 40;
  const t0 = ph.reduce((a, p) => p.start < a ? p.start : a, ph[0].start), t1 = ph.reduce((a, p) => p.end > a ? p.end : a, ph[0].end);
  const span = Math.max(14, dayDiff(t0, t1) + 1); const X = d => L + (W - L - R) * dayDiff(t0, d) / span;
  const H = top + ph.length * rowH + 20;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter,Arial,sans-serif" font-size="12"><rect width="${W}" height="${H}" fill="#fff"/>`;
  // meses
  const d0 = new Date(t0 + 'T12:00:00'); const m = new Date(d0.getFullYear(), d0.getMonth(), 1, 12);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  while (m.toISOString().slice(0, 10) <= t1) { const ds = m.toISOString().slice(0, 10); const x = Math.max(L, X(ds)); s += `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${H - 14}" stroke="#e3e7ef"/><text x="${x + 4}" y="${top - 14}" fill="#6b7385">${MES[m.getMonth()]} ${String(m.getFullYear()).slice(2)}</text>`; m.setMonth(m.getMonth() + 1); }
  const td = today();
  ph.forEach((p, i) => {
    const y = top + i * rowH; const x1 = X(p.start), x2 = X(addDays(p.end, 1)); const w = Math.max(3, x2 - x1);
    const late = p.end < td && p.p < 100;
    s += `<text x="10" y="${y + 19}" fill="#1d2433">${xmlEsc(p.n)}</text><rect x="${x1}" y="${y + 6}" width="${w}" height="18" rx="5" fill="${late ? '#fdecec' : '#eef0ff'}" stroke="${late ? '#dc2626' : '#c7cbf5'}"/>`;
    s += `<rect x="${x1}" y="${y + 6}" width="${w * p.p / 100}" height="18" rx="5" fill="${p.p >= 100 ? '#0d9488' : '#4f46e5'}"/><text x="${x1 + w + 6}" y="${y + 19}" fill="${late ? '#dc2626' : '#6b7385'}" font-size="11">${p.p}%${late ? ' · atrasada' : ''}</text>`;
  });
  if (td >= t0 && td <= addDays(t1, 1)) { const x = X(td); s += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${H - 14}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x + 3}" y="${H - 3}" fill="#dc2626" font-size="11">hoy</text>`; }
  return s + '</svg>';
}
function screeningETA() {
  const s = stats(); const T = S.timing || { ta: { n: 0, ms: 0 }, ft: { n: 0, ms: 0 } }; const Lg = S.log || { ta: {}, ft: {} };
  const one = (k, pending, defSec) => {
    const sec = T[k] && T[k].n >= 5 ? T[k].ms / T[k].n / 1000 : null;
    const days = Object.entries(Lg[k] || {}).sort().slice(-7); const perDay = days.length ? days.reduce((a, [, n]) => a + n, 0) / days.length : null;
    return { pending, sec, estSec: sec || defSec, hours: pending * (sec || defSec) / 3600, perDay, daysLeft: perDay ? Math.ceil(pending / perDay) : null, measured: !!sec, total: Object.values(Lg[k] || {}).reduce((a, n) => a + n, 0) };
  };
  return { ta: one('ta', s.taPending + s.taMaybe, 30), ft: one('ft', s.ftPending, 600) };
}
TABS.push({
  id: 'progreso', n: 'Progreso y cronograma', icon: 'gantt-chart',
  render(v) {
    const ph = planPhases(); const E = screeningETA(); const s = stats();
    const overall = Math.round(ph.reduce((a, p) => a + p.p, 0) / ph.length);
    const end = ph[ph.length - 1].end; const left = dayDiff(today(), end);
    const fmtH = h => h < 1 ? Math.round(h * 60) + ' min' : (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h';
    const etaCard = (k, n, icon) => { const e = E[k]; return `<div class="card" style="margin:0"><h3>${ic(icon)} ${n}</h3>${e.pending ? `<div class="v" style="font-size:22px;font-weight:700">${fmtH(e.hours)}</div>
      <div class="small muted">de trabajo para ${plural(e.pending, 'registro pendiente', 'registros pendientes')} · ${e.measured ? `≈ ${Math.round(e.estSec)} s por registro (medido en tus ${T_N(k)} decisiones)` : `≈ ${e.estSec >= 60 ? Math.round(e.estSec / 60) + ' min' : e.estSec + ' s'} por registro (valor típico: se ajustará a tu ritmo)`}</div>
      ${e.perDay ? `<div class="small" style="margin-top:6px">Ritmo reciente: <b>${Math.round(e.perDay)}</b> registros por día de trabajo → <b>${e.daysLeft} días</b> más.</div>` : ''}` : `<div class="small" style="color:var(--ok)">${ic('check-circle-2')} Sin registros pendientes.</div>`}</div>`; };
    const T_N = k => (S.timing && S.timing[k] ? S.timing[k].n : 0);
    v.innerHTML = `<div class="page-h"><h2>${ic('gantt-chart')} Progreso y cronograma</h2><span class="sp"></span><label class="small">Inicio del proyecto</label><input class="inp" type="date" id="plStart" value="${S.plan.start}" style="max-width:170px"><button class="btn ghost" id="plReset">${ic('rotate-ccw')} Recalcular fechas</button><button class="btn" id="plPng">${ic('image-down')} PNG</button></div>
      <div class="grid g4" style="margin-bottom:14px">
        <div class="stat"><div class="ic c-pri">${ic('percent')}</div><div><div class="v">${overall}%</div><div class="l">avance global</div></div></div>
        <div class="stat"><div class="ic ${left < 0 ? 'c-bad' : 'c-teal'}">${ic('calendar-clock')}</div><div><div class="v">${left < 0 ? Math.abs(left) + ' d' : left + ' d'}</div><div class="l">${left < 0 ? 'de retraso sobre la fecha prevista' : 'hasta la fecha prevista de envío'} (${end})</div></div></div>
        <div class="stat"><div class="ic c-info">${ic('filter')}</div><div><div class="v">${s.unique - s.taPending}/${s.unique}</div><div class="l">cribados por título/resumen</div></div></div>
        <div class="stat"><div class="ic c-ok">${ic('check-circle-2')}</div><div><div class="v">${s.included}</div><div class="l">estudios incluidos</div></div></div></div>
      <div class="card"><h3>${ic('gantt-chart')} Cronograma</h3><div class="prisma-wrap" id="gantt">${ganttSVG(ph)}</div>
        <div class="small muted" style="margin-top:6px">Barra clara = periodo planificado; relleno = avance real calculado con tus datos. Las fases en rojo están atrasadas.</div></div>
      <div class="grid g2" style="margin-bottom:14px">${etaCard('ta', 'Tiempo estimado · cribado título/resumen', 'text')}${etaCard('ft', 'Tiempo estimado · texto completo', 'file-search')}</div>
      <div class="card"><h3>${ic('calendar-range')} Planificación de fases</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fase</th><th>Inicio</th><th>Fin</th><th>Semanas</th><th>Avance</th><th></th></tr></thead><tbody>
        ${ph.map(p => `<tr><td><b>${esc(p.n)}</b></td><td><input class="inp" type="date" data-ps="${p.id}" value="${p.start}"></td><td><input class="inp" type="date" data-pe="${p.id}" value="${p.end}"></td><td><input class="inp" type="number" min="1" data-pw="${p.id}" value="${p.weeks}" style="width:70px"></td>
          <td style="min-width:140px"><div class="row nowrap"><div class="progress" style="flex:1"><div style="width:${p.p}%"></div></div><b class="small">${p.p}%</b></div></td><td><button class="btn sm ghost" data-go="${p.tab}">${ic('arrow-right')}</button></td></tr>`).join('')}</tbody></table></div>
        <div class="small muted" style="margin-top:6px">Si cambias las semanas, las fases siguientes se reprograman solas (salvo las que tengan fechas fijadas a mano).</div></div>`;
    $('#plStart', v).onchange = e => { S.plan.start = e.target.value; save(); render(); };
    $('#plReset', v).onclick = () => { Object.values(S.plan.phases).forEach(o => { delete o.start; delete o.end; }); save(); render(); };
    $$('[data-ps]', v).forEach(i => i.onchange = () => { S.plan.phases[i.dataset.ps].start = i.value; save(); render(); });
    $$('[data-pe]', v).forEach(i => i.onchange = () => { S.plan.phases[i.dataset.pe].end = i.value; save(); render(); });
    $$('[data-pw]', v).forEach(i => i.onchange = () => { const o = S.plan.phases[i.dataset.pw]; o.weeks = Math.max(1, +i.value || 1); delete o.end; save(); render(); });
    $$('[data-go]', v).forEach(b => b.onclick = () => go(b.dataset.go));
    $('#plPng', v).onclick = async () => { const p = await svgToPng(ganttSVG(ph), 2); download('cronograma.png', new Blob([dataUrlToBytes(p.dataUrl)], { type: 'image/png' })); };
  }
});
