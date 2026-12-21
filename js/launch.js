/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Preparación para uso público: saneamiento de HTML, copias de seguridad, almacenamiento persistente y ajustes ===== */

/* ---------- Saneamiento del HTML del manuscrito ----------
   Un proyecto .json recibido de otra persona podría contener HTML malicioso (p. ej. <img onerror=…>).
   Se analiza con DOMParser (documento inerte: no ejecuta scripts ni carga imágenes) y se conserva solo
   una lista blanca de etiquetas y atributos que usa el editor. */
const SAFE_TAGS = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'SUP', 'SUB', 'H1', 'H2', 'H3', 'H4', 'H5', 'UL', 'OL', 'LI', 'SPAN', 'DIV', 'BLOCKQUOTE',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'CAPTION', 'A', 'CODE', 'PRE', 'HR', 'SMALL', 'MARK']);
const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'SVG', 'MATH', 'TEMPLATE', 'NOSCRIPT', 'IMG', 'VIDEO', 'AUDIO', 'SOURCE', 'FRAME', 'FRAMESET']);
function sanitizeHTML(html) {
  if (!html || typeof html !== 'string') return html || '';
  if (!/[<&]/.test(html)) return html;
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 8) { n.remove(); return; } // comentarios
      if (n.nodeType !== 1) return;
      if (DROP_TAGS.has(n.tagName)) { n.remove(); return; }
      if (!SAFE_TAGS.has(n.tagName)) { walk(n); n.replaceWith(...n.childNodes); return; }
      [...n.attributes].forEach(a => {
        const k = a.name.toLowerCase(), v = a.value;
        const okAttr = k === 'class' || k === 'colspan' || k === 'rowspan' || (k.startsWith('data-') && /^[\w\-,.:|]*$/.test(v)) || (k === 'href' && n.tagName === 'A' && /^(https?:|mailto:|#)/i.test(v.trim()));
        if (!okAttr) n.removeAttribute(a.name);
      });
      if (n.tagName === 'A') { n.setAttribute('rel', 'noopener noreferrer'); n.setAttribute('target', '_blank'); }
      walk(n);
    });
  };
  walk(doc.body); return doc.body.innerHTML;
}
function sanitizeState(st) {
  if (st && st.manuscript) Object.keys(st.manuscript).forEach(k => { st.manuscript[k] = sanitizeHTML(st.manuscript[k]); });
  return st;
}

/* ---------- Almacenamiento persistente ----------
   Por defecto el navegador puede borrar los datos de un sitio si falta espacio. persist() pide que no lo haga. */
const LS_BACKUP = 'revisalab.lastBackup', LS_PERSIST = 'revisalab.persist';
async function requestPersistence() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return null;
    const already = await navigator.storage.persisted(); const ok = already || await navigator.storage.persist();
    localStorage.setItem(LS_PERSIST, ok ? '1' : '0'); return ok;
  } catch (e) { return null; }
}
async function storageInfo() {
  try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, quota: e.quota || 0, persisted: navigator.storage.persisted ? await navigator.storage.persisted() : null }; } catch (e) { return null; }
}
const mb = b => (b / 1048576).toLocaleString('es', { maximumFractionDigits: 1 }) + ' MB';

/* ---------- Copias de seguridad ---------- */
function markBackup() { localStorage.setItem(LS_BACKUP, String(Date.now())); const b = $('#backupBar'); if (b) b.remove(); }
function projectFileName(ext) { return slug(S.project.title || 'proyecto') + '_revisalab_' + today() + ext; }
function downloadProjectJson() { download(projectFileName('.json'), JSON.stringify(S, null, 1), 'application/json'); markBackup(); toast('Copia del proyecto descargada (sin los PDF; para incluirlos usa la copia completa en Ajustes)'); }
async function downloadFullBackup() {
  const zip = new JSZip(); zip.file('proyecto.json', JSON.stringify(S, null, 1));
  const withPdf = S.records.filter(r => r.pdf && r.pdf.key); let n = 0;
  for (const r of withPdf) { const b = await IDB.get('pdfs', r.pdf.key); if (b) { zip.file('pdfs/' + r.pdf.key + '.pdf', b); n++; } }
  zip.file('LEEME.txt', `Copia completa de RevisaLab (${today()}).\nContiene proyecto.json y ${n} PDF adjuntos.\nPara restaurarla: RevisaLab → Abrir → elige este archivo .zip.\n`);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  download(projectFileName('_completo.zip'), blob, 'application/zip'); markBackup(); toast(`Copia completa descargada (${n} PDF incluidos)`);
}
async function openProjectFile(f) {
  let j, pdfs = [];
  if (/\.zip$/i.test(f.name)) {
    const zip = await JSZip.loadAsync(await readFileAs(f, 'buffer'));
    const pj = zip.file('proyecto.json'); if (!pj) throw new Error('El .zip no contiene proyecto.json');
    j = JSON.parse(await pj.async('string'));
    zip.folder('pdfs').forEach((path, file) => pdfs.push({ key: path.replace(/\.pdf$/i, ''), file }));
  } else j = JSON.parse(await readFileAs(f));
  if (!j || typeof j !== 'object' || !Array.isArray(j.records)) throw new Error('No es un proyecto de RevisaLab');
  await snapshot('Antes de abrir ' + f.name.slice(0, 60));
  for (const p of pdfs) await IDB.set('pdfs', p.key, new Blob([await p.file.async('arraybuffer')], { type: 'application/pdf' }));
  S = mergeState(j); save(true); render(); markBackup();
  toast(`Proyecto abierto${pdfs.length ? ` con ${pdfs.length} PDF` : ''} (el anterior quedó en Versiones)`);
}
function backupReminder() {
  const last = +localStorage.getItem(LS_BACKUP) || 0; const days = (Date.now() - last) / 864e5;
  const work = S.records.length + Object.values(S.manuscript || {}).filter(Boolean).length;
  if (work < 5 || days < 7 || $('#backupBar') || sessionStorage.getItem('revisalab.backupSnooze')) return;
  const bar = el(`<div id="backupBar" class="backup-bar" role="status">${ic('hard-drive-download')}<div><b>${last ? `Hace ${Math.floor(days)} días que no descargas una copia.` : 'Aún no has descargado ninguna copia de este proyecto.'}</b>
    <div class="small">Tu revisión vive solo en este navegador. Si se borran los datos del navegador o cambias de equipo, la copia es lo único que la conserva.</div></div>
    <button class="btn sm pri" id="bbFull">${ic('archive')} Copia completa</button><button class="btn sm" id="bbJson">${ic('download')} Solo datos</button><button class="icon-btn" id="bbX" title="Recordar más tarde">${ic('x')}</button></div>`);
  document.body.appendChild(bar); icons();
  $('#bbFull', bar).onclick = downloadFullBackup; $('#bbJson', bar).onclick = downloadProjectJson;
  $('#bbX', bar).onclick = () => { sessionStorage.setItem('revisalab.backupSnooze', '1'); bar.remove(); };
}

/* ---------- Ajustes ---------- */
async function settingsModal() {
  const info = await storageInfo(); const last = +localStorage.getItem(LS_BACKUP) || 0; const c = API.conf();
  modal({
    title: 'Ajustes', icon: 'settings', wide: true,
    body: `<div class="grid g2" style="gap:12px">
      <div class="card"><h4 style="margin:0 0 6px">${ic('plug')} Conexiones</h4>
        <p class="small muted">OpenAlex ${c.openalex ? '<span class="tag ok">con clave</span>' : '<span class="tag warn">sin clave</span>'} · NCBI ${c.ncbi ? '<span class="tag ok">con clave</span>' : '<span class="tag">sin clave</span>'}</p>
        <p class="small">Sin clave de OpenAlex, la búsqueda de citas y la verificación de referencias pueden agotarse pronto en redes compartidas.</p>
        <button class="btn" id="stApi">${ic('key-round')} Configurar claves de API</button></div>
      <div class="card"><h4 style="margin:0 0 6px">${ic('hard-drive')} Almacenamiento y copias</h4>
        <p class="small">${info ? `Usado: <b>${mb(info.used)}</b> de ${mb(info.quota)} disponibles. ` : ''}Protección contra borrado automático: ${info && info.persisted ? '<span class="tag ok">activada</span>' : '<span class="tag warn">no concedida</span>'}</p>
        <p class="small muted">Última copia descargada: ${last ? new Date(last).toLocaleString('es') : 'nunca'}.</p>
        <div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn pri" id="stFull">${ic('archive')} Copia completa (.zip con PDF)</button><button class="btn" id="stJson">${ic('download')} Solo datos (.json)</button>${info && !info.persisted ? `<button class="btn" id="stPersist">${ic('shield')} Pedir protección</button>` : ''}</div></div>
      <div class="card"><h4 style="margin:0 0 6px">${ic('shield-check')} Privacidad</h4>
        <p class="small">Tus datos no salen de tu navegador: RevisaLab no tiene servidor, cuentas ni analítica. Solo se envían consultas (términos, DOI, PMID) a OpenAlex, NCBI y Crossref cuando usas funciones en línea.</p>
        <div class="row" style="gap:10px"><a href="privacidad.html" target="_blank" rel="noopener">${ic('file-lock')} Política de privacidad</a><a href="terminos.html" target="_blank" rel="noopener">${ic('scale')} Términos de uso</a></div></div>
      <div class="card"><h4 style="margin:0 0 6px">${ic('sigma')} Métodos y validación</h4>
        <p class="small">Fórmulas de cada cálculo y su validación frente a metafor (R): REML, DerSimonian-Laird, efecto fijo y Hartung-Knapp coinciden hasta el cuarto decimal.</p>
        <a href="metodos.html" target="_blank" rel="noopener">${ic('book-open-check')} Ver métodos estadísticos</a></div>
    </div>
    <p class="small muted" style="margin-top:10px">RevisaLab ${REVISALAB_VERSION} · versión beta pública. Comprueba siempre los resultados antes de publicarlos.<br>© 2026 Brayan Alejandro Pabón Martinez · Software libre bajo la licencia <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noopener">GNU AGPL-3.0</a> · <a href="https://github.com/bapabonm-debug/revisalab" target="_blank" rel="noopener">código fuente y documentación</a></p>`,
    onMount: (m, close) => {
      $('#stApi', m).onclick = () => { close(); apiSettingsModal(); };
      $('#stFull', m).onclick = downloadFullBackup; $('#stJson', m).onclick = downloadProjectJson;
      const p = $('#stPersist', m); if (p) p.onclick = async () => { const ok = await requestPersistence(); toast(ok ? 'El navegador protegerá tus datos frente al borrado automático' : 'El navegador no concedió la protección (suele concederse al instalar la app o tras usarla varias veces). Descarga copias con regularidad.', ok ? 'ok' : 'info'); close(); };
    }
  });
}
const REVISALAB_VERSION = '0.9.1-beta';
