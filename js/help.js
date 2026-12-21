/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Ayudas de aprendizaje: tutorial interactivo, ayuda por pestaña y ejemplos de redacción ===== */
const HELP = {
  inicio: { t: 'Proyecto y guía', what: 'Aquí defines el tipo de revisión, la pregunta estructurada y los criterios de elegibilidad. Todo lo demás (búsqueda, cribado, borradores) se alimenta de esta pestaña.',
    steps: ['Elige el tipo: sistemática (PRISMA 2020), de alcance (PRISMA-ScR) o narrativa (SANRA).', 'Completa el marco (PICO, PCC, SPIDER…) y pulsa “Construir pregunta”.', 'Escribe criterios de inclusión y exclusión concretos y verificables.', 'Añade términos para resaltar en el cribado (verde: incluir; rojo: excluir).'],
    tips: ['Una buena pregunta cabe en una frase y define población, intervención/concepto y desenlace.', 'Los criterios deben poder aplicarse leyendo solo el título y el resumen.'],
    mistakes: ['Criterios vagos (“estudios de calidad”).', 'Cambiar los criterios a mitad del cribado sin documentarlo.'] },
  protocolo: { t: 'Protocolo y registro', what: 'Redacta el protocolo con los campos de PROSPERO u OSF, expórtalo a Word y pégalo en el formulario de registro.',
    steps: ['Elige el registro (PROSPERO para revisiones sistemáticas con desenlaces de salud; OSF para revisiones de alcance u otras).', 'Pulsa “Rellenar automáticamente” para usar los datos del proyecto.', 'Completa los campos vacíos y exporta a Word.', 'Cuando obtengas el número de registro, anótalo aquí.'],
    tips: ['Registra el protocolo antes de empezar la extracción de datos (idealmente antes del cribado).', 'Toda desviación del protocolo debe reportarse en Métodos.'],
    mistakes: ['Registrar cuando la revisión ya está terminada.', 'PROSPERO no acepta revisiones de alcance.'] },
  busqueda: { t: 'Estrategia de búsqueda', what: 'Construye la búsqueda por bloques de conceptos y obtén la sintaxis exacta de cada base de datos.',
    steps: ['Un bloque por concepto (normalmente Población + Intervención/Concepto).', 'En cada bloque, añade sinónimos de texto libre y términos controlados (botón MeSH).', 'Aplica límites solo si están justificados.', 'Cuenta los resultados en PubMed, copia la cadena en cada base y guárdala (PRISMA-S).'],
    tips: ['Usa truncamiento (hypertens*) y comillas para frases.', 'Prueba que la búsqueda recupere 3–5 artículos clave que ya conoces.', 'El texto de Métodos PRISMA-S se genera abajo.'],
    mistakes: ['Poner el desenlace como bloque obligatorio (reduce mucho la sensibilidad).', 'No guardar la fecha de búsqueda.'] },
  datos: { t: 'Datos crudos', what: 'Importa los archivos exportados de cada base; la app detecta el formato y los duplicados.',
    steps: ['Arrastra los archivos (RIS, BibTeX, CSV, PubMed, XLS, PDF).', 'Indica la base de origen si no se detecta.', 'Revisa los “posibles duplicados” y decide.', 'Usa “Búsqueda de citas” cuando tengas estudios incluidos.'],
    tips: ['Exporta siempre todos los campos, incluido el resumen.', 'Los PDF se vinculan solos al registro por DOI o título.'],
    mistakes: ['Eliminar duplicados a mano antes de importar (pierdes el conteo para PRISMA).'] },
  cribado: { t: 'Cribado', what: 'Decide qué registros entran: primero por título y resumen, luego a texto completo.',
    steps: ['Fase 1: Incluir / Excluir / Dudoso con las teclas I, E, D.', 'Fase 2: abre el PDF, decide y registra un motivo de exclusión.', 'Con dos revisores, resuelve los conflictos y reporta el kappa.'],
    tips: ['Elige “Orden inteligente” para ver primero los más probables: aprende de tus decisiones y te avisa cuándo podrías parar.', 'Usa etiquetas para marcar casos a discutir.', 'Ante la duda en la fase 1, incluye.'],
    mistakes: ['Excluir en la fase 1 por calidad metodológica.', 'No registrar motivos de exclusión a texto completo.'] },
  prisma: { t: 'Diagrama PRISMA', what: 'Se genera automáticamente con tus importaciones y decisiones.', steps: ['Revisa los números.', 'Ajusta los motivos “otros” si aplica.', 'Descárgalo o añádelo al manuscrito.'], tips: ['Los registros de búsqueda de citas van a la columna “otros métodos”.'], mistakes: ['Sumar mal los excluidos: cada registro debe tener un único motivo.'] },
  extraccion: { t: 'Extracción de datos', what: 'Tabla de características de los estudios incluidos.', steps: ['Define las variables (columnas).', 'Abre el PDF en el visor y selecciona texto: se copia a la celda con su página.', 'Exporta la tabla al manuscrito.'],
    tips: ['Pilota el formulario con 2–3 estudios antes de extraer todos.', 'Activa el modo traslacional si incluyes estudios en animales.'], mistakes: ['Extraer interpretaciones en lugar de datos.'] },
  sesgo: { t: 'Riesgo de sesgo y GRADE', what: 'Evalúa cada estudio con la herramienta adecuada a su diseño y la certeza de la evidencia por desenlace.',
    steps: ['Elige la herramienta (la app sugiere una según el diseño).', 'Responde cada dominio con su justificación (puedes citar texto del PDF).', 'Genera los gráficos semáforo y resumen.', 'Completa GRADE para cada desenlace importante.'],
    tips: ['RoB 2 para ECA, ROBINS-I para no aleatorizados, SYRCLE para estudios en animales.'], mistakes: ['Usar escalas con puntaje total como único juicio.'] },
  sintesis: { t: 'Síntesis y metaanálisis', what: 'Combina los resultados con metaanálisis o, si no es posible, con SWiM.',
    steps: ['Crea un análisis por desenlace.', 'Elige el tipo de datos y la medida del efecto.', 'Interpreta I², el intervalo de predicción y la sensibilidad.', 'Envía el forest plot y el texto al manuscrito.'],
    tips: ['Con menos de 10 estudios no interpretes el gráfico de embudo.', 'Usa subgrupos predefinidos en el protocolo.'], mistakes: ['Combinar estudios clínicamente muy diferentes solo porque “se puede”.'] },
  manuscrito: { t: 'Manuscrito', what: 'Redacta cada sección siguiendo la lista de chequeo; usa borradores automáticos, citas, figuras y plantillas de revista.',
    steps: ['Elige la revista para ver los límites de palabras.', 'Genera los borradores automáticos y edítalos.', 'Inserta citas y figuras en el punto del texto.', 'Revisa la lista de chequeo y exporta.'],
    tips: ['Pulsa “?” en cada sección para ver qué incluir y un ejemplo de redacción.', 'Guarda una versión antes de cambios grandes.'], mistakes: ['Repetir en Discusión los resultados sin interpretarlos.'] },
  referencias: { t: 'Referencias', what: 'Lista automática en APA 7 o Vancouver a partir de las citas del texto.', steps: ['Añade referencias manuales o importa .bib/.ris.', 'Pulsa “Verificar referencias” antes de enviar.'], tips: ['La verificación detecta DOI erróneos, duplicados y artículos retractados.'], mistakes: ['Citar artículos retractados.'] },
  progreso: { t: 'Progreso y cronograma', what: 'Panel con el avance de cada fase, cronograma (Gantt) y tiempo estimado de cribado.', steps: ['Define la fecha de inicio y la duración de cada fase.', 'El avance se calcula solo con tus datos.'], tips: ['El ritmo de cribado se mide mientras trabajas.'], mistakes: [] }
};

const EXAMPLES = {
  titulo: 'Ejercicio aeróbico supervisado y presión arterial en adultos con hipertensión: revisión sistemática y metaanálisis de ensayos clínicos aleatorizados',
  resumen: '<b>Objetivo:</b> Evaluar el efecto de [intervención] sobre [desenlace] en [población]. <b>Métodos:</b> Se buscó en PubMed, Scopus y [otras] hasta [fecha]. Se incluyeron [diseños] que compararan [I] con [C]. Dos revisores seleccionaron los estudios, extrajeron los datos y evaluaron el riesgo de sesgo (RoB 2). Se realizó un metaanálisis de efectos aleatorios. <b>Resultados:</b> Se incluyeron [n] estudios ([n] participantes). [Intervención] redujo [desenlace] (DM −8,2 mmHg; IC 95 %: −10,0 a −6,4; I² = 0 %; certeza moderada). <b>Conclusiones:</b> […]. <b>Registro:</b> PROSPERO CRD[número].',
  intro_just: 'La hipertensión afecta a [cifra] de adultos en el mundo y es el principal factor de riesgo modificable de [desenlace] (cita). Aunque [lo que se sabe] (cita), las revisiones previas [limitación: antiguas, incluyeron diseños heterogéneos, no evaluaron X] (cita). Por ello, es necesaria una síntesis actualizada que [aporte concreta].',
  intro_obj: 'El objetivo de esta revisión fue evaluar, en [población], el efecto de [intervención] comparada con [comparador] sobre [desenlace principal] y [desenlaces secundarios].',
  met_eleg: 'Se incluyeron ensayos clínicos aleatorizados que evaluaran [I] frente a [C] en adultos ≥18 años con [condición], con un seguimiento mínimo de [x] semanas y que informaran [desenlace]. Se excluyeron [criterios]. No se aplicaron restricciones de idioma.',
  met_sel: 'Dos revisores (AB y CD) evaluaron de forma independiente títulos y resúmenes y, posteriormente, los textos completos. Los desacuerdos se resolvieron por consenso o con un tercer revisor (EF). El acuerdo se midió con el coeficiente kappa de Cohen.',
  met_extr: 'Dos revisores extrajeron los datos de forma independiente con un formulario estandarizado, previamente pilotado en tres estudios. Se contactó a los autores para obtener datos faltantes.',
  met_sesgo: 'El riesgo de sesgo se evaluó con la herramienta RoB 2 de Cochrane (cinco dominios), de forma independiente por dos revisores.',
  met_sint: 'Se combinaron las diferencias de medias con un modelo de efectos aleatorios (REML). La heterogeneidad se cuantificó con I² y τ², y se calculó el intervalo de predicción del 95 %. Se planificaron análisis de subgrupos por [variable] y de sensibilidad excluyendo un estudio a la vez.',
  res_sel: 'La búsqueda identificó [n] registros; tras eliminar [n] duplicados, se cribaron [n] títulos y resúmenes y se evaluaron [n] textos completos. Finalmente se incluyeron [n] estudios (Figura 1). Los motivos de exclusión se presentan en el material suplementario.',
  res_car: 'Los [n] estudios incluidos se publicaron entre [año] y [año] y se realizaron en [países]. El tamaño muestral osciló entre [n] y [n] participantes (Tabla 1).',
  res_sint: 'En comparación con el control, [I] redujo [desenlace] (DM −8,2; IC 95 %: −10,0 a −6,4; 8 estudios; I² = 0 %) (Figura 2). El efecto fue consistente en el análisis de sensibilidad.',
  disc_int: 'Esta revisión muestra que [hallazgo principal] con certeza [nivel]. Estos resultados concuerdan con [revisión previa] (cita), aunque el efecto fue [mayor/menor], posiblemente por [explicación]. Desde una perspectiva fisiológica, [mecanismo] (cita), observado también en modelos animales (cita).',
  disc_lim_ev: 'La mayoría de los estudios presentó algunas preocupaciones de sesgo por falta de cegamiento de los evaluadores, y el tamaño muestral fue pequeño en [n] estudios.',
  disc_lim_pr: 'Aunque la búsqueda fue amplia, no se incluyó literatura gris y la búsqueda se limitó a [idiomas], lo que podría haber omitido estudios relevantes.',
  disc_impl: 'Para la práctica, [recomendación prudente]. Futuros ensayos deberían [vacío: seguimiento más largo, poblaciones no estudiadas, desenlaces clínicos].',
  conclusiones: '[Intervención] reduce probablemente [desenlace] en [población] (certeza moderada). Se necesitan estudios de [característica] para confirmar [aspecto].',
  o_fin: 'Esta revisión no recibió financiación específica. / Financiado por [entidad] (número [x]); el financiador no participó en el diseño, análisis ni redacción.',
  o_coi: 'Los autores declaran no tener conflictos de interés.',
  o_datos: 'Los formularios de extracción, los datos extraídos y el código del análisis están disponibles en [repositorio OSF/Zenodo, DOI].',
  nr_temas: '<b>Eje 1. [Tema]</b>: los estudios coinciden en que [síntesis crítica] (cita, cita); sin embargo, [contraste] (cita).'
};

function helpModal(tabId = S.tab) {
  const H = HELP[tabId] || HELP.inicio;
  const li = a => (a || []).map(x => `<li>${x}</li>`).join('');
  modal({ title: 'Ayuda · ' + H.t, icon: 'life-buoy', wide: true,
    body: `<p>${H.what}</p><div class="grid g3">
      <div class="card" style="box-shadow:none"><h3>${ic('footprints')} Paso a paso</h3><ol class="small" style="padding-left:18px;line-height:1.6;margin:0">${li(H.steps)}</ol></div>
      <div class="card" style="box-shadow:none"><h3>${ic('lightbulb')} Consejos</h3><ul class="small" style="padding-left:18px;line-height:1.6;margin:0">${li(H.tips)}</ul></div>
      <div class="card" style="box-shadow:none"><h3>${ic('octagon-alert')} Errores frecuentes</h3><ul class="small" style="padding-left:18px;line-height:1.6;margin:0">${li(H.mistakes) || '<li class="muted">—</li>'}</ul></div></div>
      ${tabId === 'manuscrito' ? `<div class="small muted">En cada sección del manuscrito, el botón ${ic('help-circle')} muestra qué debe contener y un <b>ejemplo de redacción</b> que puedes insertar y adaptar.</div>` : ''}`,
    foot: `<button class="btn ghost" id="hTour">${ic('route')} Ver el tutorial completo</button><button class="btn pri" data-x>Entendido</button>`,
    onMount: (m, close) => $('#hTour', m).onclick = () => { close(); startTour(); } });
}

/* ---------- Tutorial interactivo ---------- */
const TOUR = [
  { sel: null, t: '¡Bienvenido a RevisaLab!', d: 'Te mostraré en un minuto cómo recorrer una revisión de principio a fin. Puedes repetir este tutorial cuando quieras con el botón “?” de la barra superior.' },
  { sel: '[data-nav="inicio"]', t: '1 · Proyecto y guía', d: 'Elige el tipo de revisión, formula la pregunta (PICO, PCC…) y define los criterios. La guía de pasos te dice qué sigue.' },
  { sel: '[data-nav="protocolo"]', t: '2 · Protocolo', d: 'Redacta el protocolo con los campos de PROSPERO u OSF y expórtalo a Word para registrarlo.' },
  { sel: '[data-nav="busqueda"]', t: '3 · Estrategia de búsqueda', d: 'Construye la búsqueda por bloques y obtén la sintaxis de 8 bases, con conteo en vivo de PubMed y sugerencias MeSH.' },
  { sel: '[data-nav="datos"]', t: '4 · Datos crudos', d: 'Importa lo que exportaste de cada base. Los duplicados se detectan solos.' },
  { sel: '[data-nav="cribado"]', t: '5 · Cribado', d: 'Decide con el teclado (I, E, D). Etiquetas, orden inteligente, modo de dos revisores con kappa y búsqueda de texto completo.' },
  { sel: '[data-nav="prisma"]', t: '6 · Diagrama PRISMA', d: 'Se dibuja automáticamente con tus decisiones.' },
  { sel: '[data-nav="extraccion"]', t: '7 · Extracción', d: 'Llena la tabla de características. Desde el visor de PDF puedes seleccionar texto y enviarlo a una celda con su número de página.' },
  { sel: '[data-nav="sesgo"]', t: '8 · Riesgo de sesgo', d: 'RoB 2, ROBINS-I, SYRCLE, NOS, CASP, JBI, AMSTAR 2… y GRADE.' },
  { sel: '[data-nav="sintesis"]', t: '9 · Síntesis', d: 'Metaanálisis con forest y funnel plot, o síntesis sin metaanálisis (SWiM).' },
  { sel: '[data-nav="manuscrito"]', t: '10 · Manuscrito', d: 'Secciones según PRISMA con borradores automáticos, ejemplos, plantillas de revista y exportación a Word y LaTeX.' },
  { sel: '[data-nav="referencias"]', t: '11 · Referencias', d: 'APA 7 o Vancouver automáticas, con verificación de DOI y retractaciones.' },
  { sel: '[data-nav="progreso"]', t: '12 · Progreso', d: 'Cronograma tipo Gantt y tiempo estimado de cribado.' },
  { sel: '#nextStep', t: 'Siguiente paso recomendado', d: 'Esta barra siempre te indica qué hacer a continuación.' },
  { sel: '#btnVersions', t: 'Versiones', d: 'Copias automáticas diarias y versiones manuales que puedes restaurar.' },
  { sel: '#btnDemo', t: 'Proyecto de ejemplo', d: 'Carga datos ficticios para explorar todas las funciones sin miedo a equivocarte.' },
  { sel: '#btnHelp', t: 'Ayuda', d: 'Ayuda contextual de la pestaña en la que estés, con pasos, consejos y errores frecuentes. ¡Listo para empezar!' }
];
function startTour(i = 0) {
  $$('.tour-hl,.tour-card,.tour-bg').forEach(x => x.remove());
  const st = TOUR[i]; if (!st) { S.settings.tourDone = true; save(); return; }
  const tgt = st.sel ? $(st.sel) : null;
  if (st.sel && !tgt) return startTour(i + 1);
  const bg = el('<div class="tour-bg"></div>'); document.body.appendChild(bg);
  let top = window.innerHeight / 2 - 90, left = window.innerWidth / 2 - 170;
  if (tgt) {
    tgt.scrollIntoView({ block: 'nearest' });
    const r = tgt.getBoundingClientRect();
    const hl = el(`<div class="tour-hl" style="top:${r.top - 4}px;left:${r.left - 4}px;width:${r.width + 8}px;height:${r.height + 8}px"></div>`); document.body.appendChild(hl);
    top = r.top + r.height / 2 - 70; left = r.right + 16;
    if (left + 340 > window.innerWidth) { left = Math.max(10, r.left - 350); }
    if (r.width > 400) { left = Math.min(r.left + 20, window.innerWidth - 350); top = r.bottom + 12; }
    top = Math.max(10, Math.min(top, window.innerHeight - 200));
  }
  const c = el(`<div class="tour-card" style="top:${top}px;left:${left}px"><div class="small muted">${i + 1} de ${TOUR.length}</div><h4>${st.t}</h4><p class="small">${st.d}</p>
    <div class="row"><button class="btn sm ghost" id="tSkip">Saltar</button><span class="sp"></span>${i ? `<button class="btn sm" id="tPrev">${ic('chevron-left')}</button>` : ''}<button class="btn sm pri" id="tNext">${i === TOUR.length - 1 ? 'Terminar' : 'Siguiente'} ${ic('chevron-right')}</button></div></div>`);
  document.body.appendChild(c); icons();
  const end = () => { $$('.tour-hl,.tour-card,.tour-bg').forEach(x => x.remove()); S.settings.tourDone = true; save(); document.removeEventListener('keydown', kh); };
  const kh = e => { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') { document.removeEventListener('keydown', kh); startTour(i + 1); } };
  document.addEventListener('keydown', kh);
  $('#tSkip', c).onclick = end; bg.onclick = end;
  $('#tNext', c).onclick = () => { document.removeEventListener('keydown', kh); if (i === TOUR.length - 1) end(); else startTour(i + 1); };
  const p = $('#tPrev', c); if (p) p.onclick = () => { document.removeEventListener('keydown', kh); startTour(i - 1); };
}
