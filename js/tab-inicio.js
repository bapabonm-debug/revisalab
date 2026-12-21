/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 1: Proyecto y guía de pasos ===== */
const TABS = [];
const FRAMEWORKS = {
  PICO: [['P', 'Población / problema'], ['I', 'Intervención'], ['C', 'Comparación'], ['O', 'Desenlace (Outcome)']],
  PICOS: [['P', 'Población'], ['I', 'Intervención'], ['C', 'Comparación'], ['O', 'Desenlace'], ['S', 'Diseño de estudio']],
  PECO: [['P', 'Población'], ['E', 'Exposición'], ['C', 'Comparación'], ['O', 'Desenlace']],
  PCC: [['P', 'Población'], ['C1', 'Concepto'], ['C2', 'Contexto']],
  SPIDER: [['S', 'Muestra (Sample)'], ['PI', 'Fenómeno de interés'], ['D', 'Diseño'], ['E', 'Evaluación'], ['R', 'Tipo de investigación']],
  Libre: []
};

function chipEditor(listKey, cls, ph) {
  const arr = S.project[listKey];
  return `<div class="chips" data-chips="${listKey}">${arr.map((c, i) => `<span class="chip ${cls}">${esc(c)}<button data-rm="${i}">×</button></span>`).join('')}</div>
    <div class="row nowrap" style="margin-top:6px"><input class="inp" data-chipin="${listKey}" placeholder="${ph}"><button class="btn sm" data-chipadd="${listKey}">${ic('plus')}</button></div>`;
}
function bindChips(root) {
  $$('[data-chipadd]', root).forEach(b => {
    const k = b.dataset.chipadd; const inp = $(`[data-chipin="${k}"]`, root);
    const add = () => { const v = inp.value.trim(); if (!v) return; v.split(/\s*[;|]\s*/).forEach(x => x && S.project[k].push(x)); inp.value = ''; save(); render(); };
    b.onclick = add; inp.onkeydown = e => { if (e.key === 'Enter') add(); };
  });
  $$('[data-chips]', root).forEach(c => c.onclick = e => { const i = e.target.dataset.rm; if (i == null) return; S.project[c.dataset.chips].splice(+i, 1); save(); render(); });
}

TABS.push({
  id: 'inicio', n: 'Proyecto y guía', icon: 'compass',
  render(v) {
    const p = S.project; const T = REVIEW_TYPES[p.type];
    const steps = stepsFor(p.type); const done = steps.filter(s => s.isDone).length;
    const cur = steps.find(s => !s.isDone);
    const fw = FRAMEWORKS[p.framework] || [];
    v.innerHTML = `
    <div class="page-h"><h2>${ic('compass')} Proyecto y guía de pasos</h2><span class="sp"></span><span class="pill">${T.guide}</span></div>
    <div class="card"><h3>${ic('shapes')} 1. ¿Qué tipo de revisión vas a realizar?</h3>
      <div class="type-cards">${Object.entries(REVIEW_TYPES).map(([k, t]) => `
        <div class="type-card ${p.type === k ? 'on' : ''}" data-type="${k}"><div class="ti ${t.color}">${ic(t.icon)}</div>
        <div class="tt">${t.name}</div><div class="td">${t.desc}</div><div style="margin-top:8px"><span class="tag pri">${t.guide}</span></div></div>`).join('')}</div>
    </div>
    <div class="grid g2">
      <div>
        <div class="card"><h3>${ic('target')} 2. Pregunta de investigación</h3>
          <label class="f">Marco de la pregunta</label>
          <div class="seg" id="fwSeg">${Object.keys(FRAMEWORKS).map(k => `<button class="${p.framework === k ? 'on' : ''}" data-fw="${k}">${k}</button>`).join('')}</div>
          <div class="grid g2" style="gap:8px;margin-top:6px">${fw.map(([k, n]) => `<div><label class="f">${k} · ${n}</label><input class="inp" data-fwk="${k}" value="${esc(p.fw[k] || '')}"></div>`).join('')}</div>
          <label class="f">Pregunta completa</label>
          <textarea class="inp" id="pQuestion" placeholder="Ej.: En adultos con hipertensión (P), ¿el ejercicio aeróbico (I) comparado con la atención habitual (C) reduce la presión arterial sistólica (O)?">${esc(p.question)}</textarea>
          <button class="btn sm" id="buildQ" style="margin-top:6px">${ic('wand-2')} Construir pregunta desde el marco</button>
        </div>
        <div class="card"><h3>${ic('list-checks')} 3. Criterios de elegibilidad</h3>
          <label class="f">Criterios de inclusión</label>${chipEditor('inclusion', 'inc', 'Ej.: Ensayos clínicos aleatorizados; adultos ≥ 18 años')}
          <label class="f">Criterios de exclusión</label>${chipEditor('exclusion', 'exc', 'Ej.: Estudios en animales; cartas al editor')}
          <hr class="sep">
          <div class="small muted">${ic('highlighter')} Palabras a resaltar en el cribado (separa con ;)</div>
          <label class="f">Resaltar en verde (relevantes)</label>${chipEditor('hlInclude', 'inc', 'Ej.: randomized; hypertension')}
          <label class="f">Resaltar en rojo (señales de exclusión)</label>${chipEditor('hlExclude', 'exc', 'Ej.: rats; mice; in vitro')}
        </div>
        <div class="card"><h3>${ic('id-card')} 4. Datos del proyecto</h3>
          <label class="f">Autores (uno por línea: Nombre Apellido – afiliación – ORCID)</label><textarea class="inp" id="pAuthors">${esc(p.authors)}</textarea>
          <label class="f">Palabras clave (MeSH/DeCS)</label><input class="inp" id="pKeywords" value="${esc(p.keywords)}">
          <div class="grid g2" style="gap:8px"><div><label class="f">Registro del protocolo (PROSPERO / OSF / INPLASY)</label><input class="inp" id="pReg" value="${esc(p.registration)}" placeholder="CRD42025XXXXXX"></div>
          <div><label class="f">Fecha de registro</label><input class="inp" type="date" id="pRegDate" value="${esc(p.protocolDate)}"></div></div>
        </div>
      </div>
      <div>
        <div class="card"><h3>${ic('route')} Ruta recomendada · ${T.name}</h3>
          <div class="row" style="margin-bottom:10px"><div class="progress" style="flex:1"><div style="width:${Math.round(100 * done / steps.length)}%"></div></div><b>${done}/${steps.length}</b></div>
          <div class="steps">${steps.map((s, i) => `
            <div class="step ${s.isDone ? 'done' : ''} ${cur && cur.id === s.id ? 'current' : ''}">
              <div class="chk" data-step="${s.id}" title="Marcar/desmarcar manualmente">${s.isDone ? ic('check') : ic(s.icon)}</div>
              <div class="b"><div class="tt">${i + 1}. ${s.t}</div><div class="dd">${s.d}</div>${s.tip && cur && cur.id === s.id ? `<div class="tip">${ic('info')} ${s.tip}</div>` : ''}</div>
              <button class="btn sm" data-go="${s.tab}">${ic('arrow-right')}</button>
            </div>`).join('')}</div>
        </div>
        <div class="card"><h3>${ic('search-code')} Estrategias de búsqueda (PRISMA-S)</h3>
          <div class="small muted" style="margin-bottom:8px">Registra la cadena exacta de cada base: se usará para redactar Métodos y el material suplementario.</div>
          <div id="searchList">${p.searches.map((s, i) => `
            <div class="card" style="padding:10px;margin-bottom:8px;box-shadow:none">
              <div class="row nowrap"><select class="inp" data-s="${i}" data-f="db" style="max-width:200px">${DATABASES.map(d => `<option ${d === s.db ? 'selected' : ''}>${d}</option>`).join('')}</select>
              <input class="inp" type="date" data-s="${i}" data-f="date" value="${esc(s.date)}" style="max-width:160px">
              <input class="inp" type="number" data-s="${i}" data-f="n" value="${esc(s.n)}" placeholder="Resultados" style="max-width:120px">
              <button class="icon-btn" data-sdel="${i}">${ic('trash-2')}</button></div>
              <textarea class="inp" data-s="${i}" data-f="q" placeholder='("hypertension"[MeSH] OR "high blood pressure"[tiab]) AND exercise[tiab]' style="margin-top:6px;font-family:Consolas,monospace;font-size:12px">${esc(s.q)}</textarea>
              <input class="inp" data-s="${i}" data-f="filters" value="${esc(s.filters || '')}" placeholder="Filtros/límites aplicados (idioma, años, tipo de estudio)" style="margin-top:6px">
            </div>`).join('')}</div>
          <button class="btn" id="addSearch">${ic('plus')} Añadir búsqueda</button>
          <a class="btn ghost" href="https://pubmed.ncbi.nlm.nih.gov/advanced/" target="_blank">${ic('external-link')} PubMed avanzado</a>
          <a class="btn ghost" href="https://meshb.nlm.nih.gov/search" target="_blank">${ic('book-a')} MeSH</a>
          <a class="btn ghost" href="https://decs.bvsalud.org/es/" target="_blank">${ic('book-a')} DeCS</a>
        </div>
      </div>
    </div>`;
    $$('[data-type]', v).forEach(c => c.onclick = () => { p.type = c.dataset.type; if (p.type === 'scr' && p.framework.startsWith('PIC')) p.framework = 'PCC'; if (p.type === 'sr' && p.framework === 'PCC') p.framework = 'PICO'; save(); render(); });
    $$('[data-fw]', v).forEach(b => b.onclick = () => { p.framework = b.dataset.fw; save(); render(); });
    $$('[data-fwk]', v).forEach(i => i.oninput = () => { p.fw[i.dataset.fwk] = i.value; save(); });
    $('#pQuestion', v).oninput = e => { p.question = e.target.value; save(); };
    $('#buildQ', v).onclick = () => {
      const f = p.fw; let q = '';
      if (p.framework === 'PCC') q = `¿Cuál es la evidencia disponible sobre ${f.C1 || '[concepto]'} en ${f.P || '[población]'} en el contexto de ${f.C2 || '[contexto]'}?`;
      else if (p.framework === 'SPIDER') q = `¿Cuáles son las experiencias/percepciones de ${f.S || '[muestra]'} respecto a ${f.PI || '[fenómeno]'}, evaluadas mediante ${f.E || '[evaluación]'} en estudios ${f.R || '[tipo]'}?`;
      else if (p.framework === 'PECO') q = `En ${f.P || '[población]'}, ¿la exposición a ${f.E || '[exposición]'} comparada con ${f.C || '[comparación]'} se asocia con ${f.O || '[desenlace]'}?`;
      else q = `En ${f.P || '[población]'}, ¿${f.I || '[intervención]'} comparado con ${f.C || '[comparación]'} modifica ${f.O || '[desenlace]'}${f.S ? ` en ${f.S}` : ''}?`;
      p.question = q; save(); render();
    };
    $('#pAuthors', v).oninput = e => { p.authors = e.target.value; save(); };
    $('#pKeywords', v).oninput = e => { p.keywords = e.target.value; save(); };
    $('#pReg', v).oninput = e => { p.registration = e.target.value; save(); };
    $('#pRegDate', v).oninput = e => { p.protocolDate = e.target.value; save(); };
    $$('[data-step]', v).forEach(c => c.onclick = () => { const id = c.dataset.step; p.manualSteps[id] = !p.manualSteps[id]; save(); render(); });
    $$('[data-go]', v).forEach(b => b.onclick = () => go(b.dataset.go));
    $('#addSearch', v).onclick = () => { p.searches.push({ db: 'PubMed/MEDLINE', date: today(), q: '', n: '', filters: '' }); save(); render(); };
    $$('[data-s]', v).forEach(i => i.oninput = i.onchange = () => { p.searches[+i.dataset.s][i.dataset.f] = i.value; save(); });
    $$('[data-sdel]', v).forEach(b => b.onclick = () => { p.searches.splice(+b.dataset.sdel, 1); save(); render(); });
    bindChips(v);
  }
});
