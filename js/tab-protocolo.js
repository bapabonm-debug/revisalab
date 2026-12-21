/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña: Protocolo (PROSPERO / OSF) ===== */
const htmlToText = h => { const d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<\/(p|li|h4|div)>/g, '$&\n').replace(/<br\s*\/?>/g, '\n'); $$('.figblock', d).forEach(x => x.remove()); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };
const dTxt = id => { try { return htmlToText(draft(id)); } catch (e) { return ''; } };
const fwTxt = k => S.project.fw[k] || '';
const PROTO_AUTO = {
  title: () => S.project.title, start: () => S.project.protocolDate || today(), stage: () => { const s = stats(); return s.total ? (s.taPending ? 'Búsquedas realizadas; cribado en curso' : 'Cribado completado; extracción en curso') : 'Búsquedas preliminares; cribado no iniciado'; },
  team: () => S.project.authors, question: () => S.project.question, searches: () => dTxt('met_fuentes') + '\n\n' + dTxt('met_busq'),
  strategy: () => (S.project.searches || []).map(s => `${s.db} (${s.date}): ${s.q}`).join('\n\n'),
  condition: () => fwTxt('P') ? 'Condición/población: ' + fwTxt('P') : '', participants: () => fwTxt('P') || fwTxt('S'), intervention: () => fwTxt({ SPIDER: 'PI', PECO: 'E', PCC: 'C1' }[S.project.framework] || 'I'),
  comparator: () => fwTxt('C'), designs: () => fwTxt('S') && S.project.framework === 'PICOS' ? fwTxt('S') : (S.project.inclusion || []).filter(x => /diseñ|ensayo|cohort|estudio|ECA|RCT/i.test(x)).join('; '), context: () => fwTxt('C2'),
  outcome: () => fwTxt(S.project.framework === 'SPIDER' ? 'E' : 'O'), outcome2: () => '', selection: () => dTxt('met_sel') + '\n\n' + dTxt('met_extr'), rob: () => dTxt('met_sesgo'), synthesis: () => dTxt('met_sint'),
  subgroups: () => [...new Set(S.meta.analyses.flatMap(a => a.rows.map(r => r.subgroup).filter(Boolean)))].join(', '), type: () => REVIEW_TYPES[S.project.type].name, language: () => 'Español', keywords: () => S.project.keywords,
  eligibility: () => dTxt('met_eleg'), items: () => dTxt('met_items'), cert: () => dTxt('met_cert'), funding: () => htmlToText(S.manuscript.o_fin || ''), coi: () => htmlToText(S.manuscript.o_coi || ''),
  background: () => htmlToText(S.manuscript.intro_just || ''), datashare: () => dTxt('o_datos')
};
const PROTO = {
  prospero: { n: 'PROSPERO', url: 'https://www.crd.york.ac.uk/prospero/', desc: 'Registro internacional de revisiones sistemáticas con desenlaces de salud (no acepta revisiones de alcance).', fields: [
    ['title', 'Título de la revisión'], ['start', 'Fecha de inicio prevista'], ['end', 'Fecha de finalización prevista'], ['stage', 'Etapa de la revisión al registrar'], ['contact', 'Contacto (nombre y correo)'],
    ['affil', 'Afiliación institucional'], ['team', 'Equipo de revisión'], ['funding', 'Financiación'], ['coi', 'Conflictos de interés'], ['question', 'Pregunta de la revisión'],
    ['searches', 'Búsquedas (fuentes, fechas, restricciones)'], ['strategy', 'Estrategia de búsqueda (o URL)'], ['condition', 'Condición o dominio estudiado'], ['participants', 'Participantes / población'],
    ['intervention', 'Intervenciones / exposiciones'], ['comparator', 'Comparador / control'], ['designs', 'Tipos de estudio a incluir'], ['context', 'Contexto'],
    ['outcome', 'Desenlace(s) principal(es) y medidas del efecto'], ['outcome2', 'Desenlaces secundarios'], ['selection', 'Selección de estudios y extracción de datos'],
    ['rob', 'Evaluación del riesgo de sesgo (calidad)'], ['synthesis', 'Estrategia de síntesis de datos'], ['subgroups', 'Análisis de subgrupos o subconjuntos'], ['type', 'Tipo y método de revisión'],
    ['language', 'Idioma'], ['country', 'País'], ['dissemination', 'Planes de difusión'], ['keywords', 'Palabras clave'], ['related', 'Revisiones previas o relacionadas'], ['status', 'Estado actual de la revisión']] },
  osf: { n: 'OSF Registries (revisión sistemática generalizada)', url: 'https://osf.io/registries', desc: 'Formulario generalizado para revisiones sistemáticas, de alcance y otras (van den Akker et al., 2023). Acepta revisiones de alcance.', fields: [
    ['title', 'Título'], ['team', 'Autores y contribuciones'], ['type', 'Tipo de revisión'], ['start', 'Fecha prevista de inicio'], ['end', 'Fecha prevista de finalización'], ['stage', 'Estado de la revisión'],
    ['background', 'Antecedentes y justificación'], ['question', 'Pregunta(s) u objetivos'], ['eligibility', 'Criterios de elegibilidad'], ['searches', 'Fuentes de información'], ['strategy', 'Estrategia de búsqueda'],
    ['selection', 'Proceso de selección y extracción'], ['items', 'Ítems de datos'], ['rob', 'Evaluación del riesgo de sesgo / evaluación crítica'], ['synthesis', 'Métodos de síntesis'],
    ['cert', 'Evaluación de la certeza o de los meta-sesgos'], ['funding', 'Financiación'], ['coi', 'Conflictos de interés'], ['datashare', 'Plan para compartir datos y materiales']] }
};
TABS.push({
  id: 'protocolo', n: 'Protocolo y registro', icon: 'clipboard-check',
  render(v) {
    const P = S.protocol; if (!P.reg) P.reg = S.project.type === 'scr' ? 'osf' : 'prospero';
    const R = PROTO[P.reg]; const F = P.f[P.reg] = P.f[P.reg] || {};
    const done = R.fields.filter(([k]) => (F[k] || '').trim()).length;
    v.innerHTML = `<div class="page-h"><h2>${ic('clipboard-check')} Protocolo y registro</h2><span class="sp"></span>
      <div class="seg">${Object.entries(PROTO).map(([k, r]) => `<button data-reg="${k}" class="${P.reg === k ? 'on' : ''}">${r.n.split(' (')[0]}</button>`).join('')}</div>
      <button class="btn" id="pAuto">${ic('sparkles')} Rellenar automáticamente</button><button class="btn pri" id="pDoc">${ic('file-type-2')} Exportar a Word</button></div>
    ${P.reg === 'prospero' && S.project.type === 'scr' ? `<div class="card" style="background:var(--warn-soft);border-color:#f5d29a">${ic('alert-triangle')} PROSPERO no registra revisiones de alcance: usa OSF Registries.</div>` : ''}
    <div class="grid" style="grid-template-columns:minmax(0,1fr) 300px;align-items:start">
      <div class="card"><div class="row" style="margin-bottom:10px"><b>${R.n}</b><span class="small muted">${R.desc}</span><span class="sp"></span><span class="tag ${done === R.fields.length ? 'ok' : ''}">${done}/${R.fields.length} campos</span></div>
        ${R.fields.map(([k, l], i) => `<div class="pfield"><label class="f">${i + 1}. ${l}</label><textarea class="inp" data-pf="${k}" rows="${['title', 'start', 'end', 'language', 'country', 'contact', 'keywords', 'type'].includes(k) ? 1 : 3}">${esc(F[k] || '')}</textarea></div>`).join('')}</div>
      <div><div class="card"><h3>${ic('badge-check')} Registro</h3>
          <label class="f">Número de registro</label><input class="inp" id="pReg" value="${esc(S.project.registration)}" placeholder="CRD42025… / osf.io/xxxxx">
          <label class="f">Fecha de registro</label><input class="inp" type="date" id="pDate" value="${esc(S.project.protocolDate)}">
          <a class="btn" style="margin-top:10px;width:100%;justify-content:center" href="${R.url}" target="_blank">${ic('external-link')} Ir a ${R.n.split(' (')[0]}</a></div>
        <div class="card"><h3>${ic('lightbulb')} Recomendaciones</h3><ul class="small" style="padding-left:18px;margin:0;line-height:1.55">
          <li>Registra <b>antes</b> de iniciar la extracción de datos.</li><li>Sigue PRISMA-P (17 ítems) si publicas el protocolo en una revista.</li>
          <li>Predefine desenlaces, subgrupos y análisis de sensibilidad: evita el sesgo de notificación selectiva.</li>
          <li>Reporta toda desviación del protocolo en Métodos.</li><li>“Rellenar automáticamente” solo completa campos vacíos.</li></ul></div></div></div>`;
    $$('[data-reg]', v).forEach(b => b.onclick = () => { P.reg = b.dataset.reg; save(); render(); });
    $$('[data-pf]', v).forEach(t => t.oninput = () => { F[t.dataset.pf] = t.value; save(); });
    $('#pAuto', v).onclick = () => { let n = 0; R.fields.forEach(([k]) => { if (!(F[k] || '').trim() && PROTO_AUTO[k]) { const val = (PROTO_AUTO[k]() || '').trim(); if (val) { F[k] = val; n++; } } }); save(); render(); toast(`${n} campos completados con los datos del proyecto: revísalos`); };
    $('#pReg', v).oninput = e => { S.project.registration = e.target.value; save(); renderNav(); };
    $('#pDate', v).onchange = e => { S.project.protocolDate = e.target.value; save(); };
    $('#pDoc', v).onclick = async () => {
      const D = docx; const ch = [new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [new D.TextRun({ text: 'Protocolo de revisión · ' + R.n, bold: true })] })];
      R.fields.forEach(([k, l], i) => { ch.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, spacing: { before: 220 }, text: `${i + 1}. ${l}` })); String(F[k] || '[Pendiente]').split(/\n+/).forEach(p => ch.push(new D.Paragraph({ spacing: { after: 80 }, children: [new D.TextRun(p)] }))); });
      const doc = new D.Document({ styles: { default: { document: { run: { font: S.settings.font, size: 22 } } } }, sections: [{ children: ch }] });
      download(slug(S.project.title || 'protocolo') + '_protocolo_' + P.reg + '.docx', await D.Packer.toBlob(doc));
    };
  }
});
