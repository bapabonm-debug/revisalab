/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Doble revisión independiente sin servidor: cada revisor criba en su propio equipo =====
   1) El revisor principal genera un «paquete para el segundo revisor»: los mismos registros, sin ninguna decisión.
   2) El segundo revisor lo abre en su navegador, criba a ciegas y exporta un «archivo de decisiones».
   3) El principal importa ese archivo: las decisiones se asignan al revisor 2, y se calculan conflictos y kappa. */
const DEC_TYPE = 'revisalab-decisiones';

function reviewerPackage() {
  const P = JSON.parse(JSON.stringify(S));
  P.records.forEach(r => { ['ta', 'ft'].forEach(k => r[k] = null); r.ftReason = ''; r.taNote = ''; r.ftNote = ''; delete r.votes; delete r.sq; delete r.auto; delete r.res; delete r.pre; delete r.tags; delete r.quotes; r.extraction = {}; r.rob = null; r.pdf = null; });
  P.settings = Object.assign(P.settings, { dualReview: true, activeReviewer: 1, blind: true, tourDone: true });
  P.manuscript = {}; P.figures = []; P.meta = { analyses: [], cur: null }; P.grade = []; P.prio = defaultState().prio; P.log = { ta: {}, ft: {} }; P.timing = { ta: { n: 0, ms: 0 }, ft: { n: 0, ms: 0 } };
  P.reviewerPackage = { created: new Date().toISOString(), from: S.settings.reviewers[0], for: S.settings.reviewers[1] };
  download(slug(S.project.title || 'proyecto') + '_para_' + slug(S.settings.reviewers[1]) + '.json', JSON.stringify(P), 'application/json');
  toast('Paquete creado: envíaselo al segundo revisor. No contiene tus decisiones, notas ni PDF.');
}
function exportDecisions() {
  const slot = S.settings.activeReviewer || 0; const name = S.settings.reviewers[slot];
  const list = S.records.filter(r => r.dup !== 'duplicate').map(r => {
    const v = r.votes || {}; const ta = (v.ta || {})[slot] || (S.settings.dualReview ? null : r.ta); const ft = (v.ft || {})[slot] || (S.settings.dualReview ? null : r.ft);
    return ta || ft ? { id: r.id, doi: normDoi(r.doi), pmid: r.pmid || '', t: normTitle(r.title).slice(0, 200), ta, ft, sq: (r.sq || {})[S.settings.dualReview ? slot : 0], reason: ((v.ftReason || {})[slot]) || (S.settings.dualReview ? '' : r.ftReason) || '' } : null;
  }).filter(Boolean);
  if (!list.length) return toast('Aún no has tomado decisiones que exportar', 'info');
  download(`decisiones_${slug(name)}_${today()}.json`, JSON.stringify({ type: DEC_TYPE, version: 1, reviewer: name, project: S.project.title, exported: new Date().toISOString(), n: list.length, decisions: list }), 'application/json');
  toast(`Exportadas ${list.length} decisiones de ${esc(name)}`);
}
function matchDecision(d, idx) {
  return idx.id.get(d.id) || (d.doi && idx.doi.get(d.doi)) || (d.pmid && idx.pmid.get(d.pmid)) || (d.t && d.t.length > 15 && idx.t.get(d.t)) || null;
}
function importDecisions(json, slot) {
  if (!json || json.type !== DEC_TYPE || !Array.isArray(json.decisions)) throw new Error('No es un archivo de decisiones de RevisaLab');
  const recs = S.records.filter(r => r.dup !== 'duplicate');
  const idx = { id: new Map(recs.map(r => [r.id, r])), doi: new Map(recs.filter(r => r.doi).map(r => [normDoi(r.doi), r])), pmid: new Map(recs.filter(r => r.pmid).map(r => [r.pmid, r])), t: new Map(recs.map(r => [normTitle(r.title).slice(0, 200), r])) };
  const ALLOWED = { ta: ['include', 'exclude', 'maybe'], ft: ['include', 'exclude', 'notretrieved'] };
  let matched = 0, unmatched = 0, changed = 0;
  json.decisions.forEach(d => {
    const r = matchDecision(d, idx); if (!r) { unmatched++; return; } matched++;
    if (Array.isArray(d.sq) && Number.isFinite(d.sq[0])) (r.sq = r.sq || {})[slot] = [d.sq[0], d.sq[1] ? 1 : 0]; // orden de cribado, para la regla de parada
    ['ta', 'ft'].forEach(k => {
      const val = d[k]; if (!ALLOWED[k].includes(val)) return;
      const before = ((r.votes || {})[k] || {})[slot];
      if (before !== val) changed++;
      setVote(r, k, slot, val, k === 'ft' ? String(d.reason || '').slice(0, 200) : undefined);
    });
  });
  if (!S.settings.dualReview) S.settings.dualReview = true;
  if (json.reviewer && slot === 1 && S.settings.reviewers[1] === 'Revisor 2') S.settings.reviewers[1] = String(json.reviewer).slice(0, 60);
  save(); return { matched, unmatched, changed, total: json.decisions.length };
}
function reviewerExchangeModal() {
  const RV = S.settings.reviewers; const A = S.settings.activeReviewer || 0;
  modal({
    title: 'Revisores en equipos separados', icon: 'arrow-left-right', wide: true,
    body: `<p class="small">Para que la doble revisión sea realmente independiente, cada revisor debe cribar en <b>su propio equipo</b>, sin ver las decisiones del otro. RevisaLab lo hace sin servidor, intercambiando archivos:</p>
      <div class="grid g3" style="gap:10px;margin:10px 0">
        <div class="card"><h4 style="margin:0 0 6px">1 · ${esc(RV[0])}</h4><p class="small muted">Genera un paquete con los registros <b>sin ninguna decisión</b> y envíaselo a ${esc(RV[1])} (correo, Drive…).</p><button class="btn pri" id="rxPkg">${ic('package')} Paquete para ${esc(RV[1])}</button></div>
        <div class="card"><h4 style="margin:0 0 6px">2 · ${esc(RV[1])}</h4><p class="small muted">Abre el paquete en RevisaLab (Abrir), criba a ciegas y exporta sus decisiones.</p><button class="btn" id="rxExp">${ic('file-output')} Exportar mis decisiones (${esc(RV[A])})</button></div>
        <div class="card"><h4 style="margin:0 0 6px">3 · ${esc(RV[0])}</h4><p class="small muted">Importa el archivo de decisiones: se calculan los conflictos y el kappa de Cohen.</p>
          <label class="f">Asignar las decisiones a</label><select class="inp" id="rxSlot">${RV.map((n, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
          <button class="btn pri" id="rxImp" style="margin-top:8px">${ic('file-input')} Importar decisiones</button></div>
      </div>
      <div id="rxOut"></div>
      <p class="small muted">${ic('info')} Las decisiones se emparejan por identificador interno y, si no coincide, por DOI, PMID o título. Importar de nuevo un archivo actualizado sustituye las decisiones anteriores de ese revisor.</p>`,
    onMount: (m) => {
      $('#rxPkg', m).onclick = reviewerPackage; $('#rxExp', m).onclick = exportDecisions;
      $('#rxImp', m).onclick = () => pickFile('.json', false, async fs => {
        try {
          const res = importDecisions(JSON.parse(await readFileAs(fs[0])), +$('#rxSlot', m).value);
          const ka = kappaStats('ta'), kf = kappaStats('ft');
          $('#rxOut', m).innerHTML = `<div class="card" style="border-color:var(--ok)"><b>${ic('check-circle-2')} ${res.matched} de ${res.total} decisiones importadas</b>${res.unmatched ? ` · <span style="color:var(--warn)">${res.unmatched} no coinciden con ningún registro de este proyecto</span>` : ''}
            <div class="small" style="margin-top:6px">Título/resumen: ${ka.n ? `κ = ${nf(ka.kappa, 2)} (${ka.lbl}), ${ka.conflicts} conflictos` : 'sin registros evaluados por ambos'} · Texto completo: ${kf.n ? `κ = ${nf(kf.kappa, 2)}, ${kf.conflicts} conflictos` : 'sin registros evaluados por ambos'}</div></div>`; icons(); render();
        } catch (e) { toast(esc(e.message), 'err'); }
      });
    }
  });
}
