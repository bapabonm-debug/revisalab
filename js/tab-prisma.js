/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Pestaña 4: Diagrama PRISMA automático ===== */
const PV = { other: null };
TABS.push({
  id: 'prisma', n: 'Diagrama PRISMA', icon: 'workflow',
  render(v) {
    const pe = S.prismaExtra; const auto = (() => { const o = pe.override; pe.override = false; const n = prismaNumbers(); pe.override = o; return n; })();
    const N = prismaNumbers();
    const showOther = PV.other ?? (N.oIdent > 0);
    const svg = prismaSVG({ other: showOther });
    const fld = (k, label) => `<div><label class="f">${label}</label><input class="inp" type="number" min="0" data-m="${k}" value="${pe.manual[k] ?? ''}" placeholder="${auto[k] ?? 0}" ${pe.override ? '' : 'disabled'}></div>`;
    const inserted = S.figures.find(f => f.type === 'prisma');
    v.innerHTML = `
    <div class="page-h"><h2>${ic('workflow')} Diagrama de flujo PRISMA 2020</h2><span class="sp"></span>
      <div class="seg"><button data-lang="es" class="${S.settings.lang === 'es' ? 'on' : ''}">Español</button><button data-lang="en" class="${S.settings.lang === 'en' ? 'on' : ''}">English</button></div>
      <button class="btn" id="dlSvg">${ic('file-code')} SVG</button><button class="btn" id="dlPng">${ic('image-down')} PNG</button>
      <button class="btn pri" id="toMs">${ic('file-plus-2')} ${inserted ? 'Ya está en figuras' : 'Añadir al manuscrito'}</button></div>
    <div class="grid" style="grid-template-columns:minmax(0,1fr) 320px;align-items:start">
      <div class="prisma-wrap">${svg}</div>
      <div>
        <div class="card"><h3>${ic('info')} Cómo se calcula</h3>
          <ul class="small" style="padding-left:18px;margin:0;line-height:1.6">
            <li><b>Identificados:</b> registros importados por base de datos o registro.</li>
            <li><b>Duplicados:</b> detectados en “Datos crudos”.</li>
            <li><b>Cribados / excluidos:</b> decisiones de la fase 1.</li>
            <li><b>Buscados / no recuperados / evaluados / excluidos con motivo:</b> fase 2.</li>
            <li><b>Otros métodos:</b> registros con origen “Otros métodos” (búsqueda de citas, webs).</li></ul>
          <div class="small muted" style="margin-top:8px">El diagrama se actualiza solo. Puedes ajustar valores manualmente si parte del proceso se hizo fuera de la aplicación.</div></div>
        <div class="card"><h3>${ic('sliders-horizontal')} Ajustes</h3>
          <label class="row small"><input type="checkbox" id="showOther" ${showOther ? 'checked' : ''}> Mostrar columna “Otros métodos”</label>
          <label class="f">Etiqueta de otros métodos</label><input class="inp" id="oLabel" value="${esc(pe.otherIdentifiedLabel)}">
          <div class="grid g2" style="gap:8px">
            <div><label class="f">Eliminados por automatización</label><input class="inp" type="number" min="0" id="pAuto" value="${pe.automation}">${stats().auto ? `<div class="small muted">+ ${stats().auto} por la regla de parada del cribado</div>` : ''}</div>
            <div><label class="f">Eliminados por otros motivos</label><input class="inp" type="number" min="0" id="pOthRem" value="${pe.otherRemoved}"></div></div>
          <hr class="sep">
          <label class="row small"><input type="checkbox" id="ovr" ${pe.override ? 'checked' : ''}> <b>Sobrescribir valores manualmente</b></label>
          <div class="grid g2" style="gap:8px">${fld('db', 'Bases de datos')}${fld('reg', 'Registros')}${fld('dups', 'Duplicados')}${fld('screened', 'Cribados')}${fld('excluded', 'Excluidos (cribado)')}${fld('sought', 'Buscados')}${fld('notRetrieved', 'No recuperados')}${fld('assessed', 'Evaluados')}${fld('included', 'Estudios incluidos')}${fld('reports', 'Informes incluidos')}${fld('oIdent', 'Otros: identificados')}${fld('oSought', 'Otros: buscados')}${fld('oNot', 'Otros: no recuperados')}${fld('oAssessed', 'Otros: evaluados')}</div>
          ${pe.override ? `<button class="btn sm" id="clrOvr" style="margin-top:8px">${ic('eraser')} Limpiar valores manuales</button>` : ''}
        </div>
      </div></div>`;
    $$('[data-lang]', v).forEach(b => b.onclick = () => { S.settings.lang = b.dataset.lang; save(); render(); });
    $('#dlSvg', v).onclick = () => download('PRISMA_diagrama.svg', prismaSVG({ other: showOther }), 'image/svg+xml');
    $('#dlPng', v).onclick = async () => { const p = await svgToPng(prismaSVG({ other: showOther }), 3); download('PRISMA_diagrama.png', new Blob([dataUrlToBytes(p.dataUrl)], { type: 'image/png' })); };
    $('#toMs', v).onclick = () => { if (!inserted) { addFigure('prisma'); toast('Figura PRISMA añadida. Insértala desde el panel de figuras del manuscrito.'); } go('manuscrito'); };
    $('#showOther', v).onchange = e => { PV.other = e.target.checked; render(); };
    $('#oLabel', v).oninput = e => { pe.otherIdentifiedLabel = e.target.value; save(); };
    const rr = () => { save(); render(); };
    $('#pAuto', v).onchange = e => { pe.automation = +e.target.value || 0; rr(); };
    $('#pOthRem', v).onchange = e => { pe.otherRemoved = +e.target.value || 0; rr(); };
    $('#ovr', v).onchange = e => { pe.override = e.target.checked; rr(); };
    $$('[data-m]', v).forEach(i => i.onchange = () => { pe.manual[i.dataset.m] = i.value === '' ? '' : +i.value; rr(); });
    const co = $('#clrOvr', v); if (co) co.onclick = () => { pe.manual = {}; rr(); };
  }
});
