/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Capa de acceso a servicios externos: claves, ritmo de consultas, reintentos y caché =====
   OpenAlex (desde 2026): sin clave, presupuesto diario muy pequeño compartido por toda la red (p. ej., un campus);
   con clave gratuita, 1 USD/día por persona. NCBI: 3 consultas/s sin clave, 10 con clave. Crossref: mejores
   límites si se envía un correo de contacto (mailto). Las claves y el correo se guardan solo en este navegador
   (localStorage), nunca en el archivo del proyecto, y solo se envían al servicio al que pertenecen. */
const API_LS = 'revisalab.api';
const API = {
  conf() { try { return Object.assign({ openalex: '', ncbi: '', email: '' }, JSON.parse(localStorage.getItem(API_LS) || '{}')); } catch (e) { return { openalex: '', ncbi: '', email: '' }; } },
  setConf(c) { localStorage.setItem(API_LS, JSON.stringify({ openalex: (c.openalex || '').trim(), ncbi: (c.ncbi || '').trim(), email: (c.email || '').trim() })); API.cache.clear(); },
  cache: new Map(), last: {}, stats: {}, exhausted: {}
};
const API_SERVICES = {
  openalex: { host: 'api.openalex.org', name: 'OpenAlex', gap: c => c.openalex ? 40 : 120, params: c => c.openalex ? { api_key: c.openalex } : {} },
  ncbi: { host: 'eutils.ncbi.nlm.nih.gov', name: 'PubMed (NCBI)', gap: c => c.ncbi ? 110 : 360, params: c => Object.assign({ tool: 'revisalab' }, c.ncbi ? { api_key: c.ncbi } : {}, c.email ? { email: c.email } : {}) },
  crossref: { host: 'api.crossref.org', name: 'Crossref', gap: c => c.email ? 110 : 220, params: c => c.email ? { mailto: c.email } : {} }
};
class ApiError extends Error { constructor(msg, status, service) { super(msg); this.status = status; this.service = service; } }

function apiService(url) { const h = new URL(url).host; return Object.keys(API_SERVICES).find(k => API_SERVICES[k].host === h) || null; }
const apiQueues = {};
async function apiThrottle(svc, gap) { // cola por servicio: respeta el intervalo mínimo entre consultas
  const run = (apiQueues[svc] || Promise.resolve()).then(async () => {
    const wait = Math.max(0, (API.last[svc] || 0) + gap - Date.now()); if (wait) await new Promise(r => setTimeout(r, wait));
    API.last[svc] = Date.now();
  });
  apiQueues[svc] = run.catch(() => { }); return run;
}
function apiMsg(svc, status) {
  const c = API.conf(); const n = (API_SERVICES[svc] || {}).name || 'El servicio';
  if (status === 429 && svc === 'openalex') return c.openalex ? 'OpenAlex: se agotó el presupuesto diario de tu clave. Vuelve a intentarlo mañana.' : 'OpenAlex: se agotó el presupuesto gratuito sin clave, que se comparte con toda tu red (universidad, aula). Añade tu clave gratuita de OpenAlex en Ajustes → Conexiones.';
  if (status === 429) return `${n}: demasiadas consultas seguidas. ${svc === 'ncbi' && !c.ncbi ? 'Con una clave gratuita de NCBI (Ajustes → Conexiones) el límite sube de 3 a 10 por segundo.' : 'Espera un minuto y vuelve a intentarlo.'}`;
  if (status === 401 || status === 403) return `${n}: la clave de API no es válida. Revísala en Ajustes → Conexiones.`;
  if (status === 0) return `${n}: no hay conexión a internet o el servicio no responde.`;
  return `${n}: error ${status}.`;
}
/* apiGet(url, as = 'json' | 'text'): añade claves, respeta límites, reintenta ante 429/5xx y guarda en caché.
   Devuelve null si el recurso no existe (404). Lanza ApiError con un mensaje en español en otro caso. */
async function apiGet(url, as = 'json', { cache = true, retries = 3 } = {}) {
  const svc = apiService(url); const c = API.conf();
  const u = new URL(url); if (svc) Object.entries(API_SERVICES[svc].params(c)).forEach(([k, v]) => { if (!u.searchParams.has(k)) u.searchParams.set(k, v); });
  const key = as + ' ' + url;
  if (cache && API.cache.has(key)) return API.cache.get(key);
  let status = 0;
  for (let i = 0; i <= retries; i++) {
    if (svc) await apiThrottle(svc, API_SERVICES[svc].gap(c));
    let res;
    try { res = await fetch(u.toString()); status = res.status; } catch (e) { status = 0; }
    if (svc) { const s = API.stats[svc] = API.stats[svc] || { n: 0, err: 0 }; s.n++; if (!res || (!res.ok && res.status !== 404)) s.err++; }
    if (res && res.ok) {
      const out = as === 'text' ? await res.text() : await res.json();
      if (svc) delete API.exhausted[svc];
      if (cache) { API.cache.set(key, out); if (API.cache.size > 400) API.cache.delete(API.cache.keys().next().value); }
      return out;
    }
    if (status === 404) return null;
    if (status === 400 || status === 401 || status === 403) break;
    if (i < retries) { const ra = res && +res.headers.get('retry-after'); await new Promise(r => setTimeout(r, ra > 0 && ra < 60 ? ra * 1000 : 800 * 2 ** i)); }
  }
  if (status === 429 && svc) API.exhausted[svc] = Date.now();
  throw new ApiError(apiMsg(svc, status), status, svc);
}

/* ---------- Ventana de ajustes de conexiones ---------- */
function apiSettingsModal() {
  const c = API.conf();
  const st = k => { const s = API.stats[k]; return s ? `${s.n} consultas en esta sesión${s.err ? `, ${s.err} con error` : ''}` : 'sin consultas en esta sesión'; };
  modal({
    title: 'Conexiones con servicios externos', icon: 'plug', wide: true,
    body: `<p class="small">RevisaLab funciona en tu navegador. Solo se conecta a servicios públicos cuando usas funciones en línea:
      recuento de PubMed y MeSH, importación directa de PubMed, búsqueda de citas, texto completo y verificación de referencias.
      Lo que se envía es la consulta (términos, DOI o PMID), nunca tus registros, decisiones ni manuscrito.</p>
      <div class="card" style="margin:10px 0"><h4 style="margin:0 0 6px">${ic('key-round')} OpenAlex <span class="tag ${c.openalex ? 'ok' : 'warn'}">${c.openalex ? 'con clave' : 'sin clave'}</span></h4>
        <p class="small muted">Sin clave, OpenAlex da un presupuesto diario muy pequeño compartido con toda tu red: en una universidad se agota pronto. La clave es gratuita (1 USD/día de consultas) y se obtiene creando una cuenta en openalex.org.</p>
        <input class="inp" id="apOA" placeholder="Clave de API de OpenAlex" value="${esc(c.openalex)}" autocomplete="off" spellcheck="false">
        <div class="small muted" style="margin-top:4px">${st('openalex')}${API.exhausted.openalex ? ' · <b style="color:var(--bad)">presupuesto agotado</b>' : ''}</div></div>
      <div class="card" style="margin:10px 0"><h4 style="margin:0 0 6px">${ic('key-round')} NCBI (PubMed) <span class="tag ${c.ncbi ? 'ok' : ''}">${c.ncbi ? 'con clave' : 'sin clave'}</span></h4>
        <p class="small muted">Sin clave: 3 consultas por segundo. Con clave gratuita (en “Account settings” de tu cuenta NCBI): 10 por segundo.</p>
        <input class="inp" id="apNC" placeholder="Clave de API de NCBI" value="${esc(c.ncbi)}" autocomplete="off" spellcheck="false">
        <div class="small muted" style="margin-top:4px">${st('ncbi')}</div></div>
      <div class="card" style="margin:10px 0"><h4 style="margin:0 0 6px">${ic('mail')} Correo de contacto (opcional)</h4>
        <p class="small muted">NCBI y Crossref piden un correo para avisar si hay un problema con las consultas, y Crossref da mejores límites a quien lo envía. Si lo escribes, se enviará solo a esos dos servicios.</p>
        <input class="inp" id="apEM" type="email" placeholder="tu@correo.edu" value="${esc(c.email)}" autocomplete="email"></div>
      <p class="small muted">${ic('shield-check')} Las claves y el correo se guardan solo en este navegador. No se incluyen en las copias del proyecto ni en los archivos que compartas.</p>`,
    foot: `<button class="btn" data-x>Cancelar</button><button class="btn" id="apClr">${ic('eraser')} Borrar claves</button><button class="btn pri" id="apOk">${ic('save')} Guardar</button>`,
    onMount: (m, close) => {
      $('#apOk', m).onclick = () => { API.setConf({ openalex: $('#apOA', m).value, ncbi: $('#apNC', m).value, email: $('#apEM', m).value }); close(); toast('Conexiones guardadas en este navegador'); };
      $('#apClr', m).onclick = () => { API.setConf({}); close(); toast('Claves borradas', 'info'); };
    }
  });
}
