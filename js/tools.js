/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Herramientas de evaluación crítica, listas de chequeo, secciones y pasos ===== */

const J_ROB2 = [['low', 'Bajo'], ['some', 'Algunas preocupaciones'], ['high', 'Alto']];
const J_ROBINS = [['low', 'Bajo'], ['some', 'Moderado'], ['serious', 'Serio'], ['critical', 'Crítico'], ['ni', 'Sin información']];
const J_QUADAS = [['low', 'Bajo'], ['high', 'Alto'], ['unclear', 'Poco claro']];
const J_YN = [['yes', 'Sí'], ['no', 'No'], ['unclear', 'No se puede saber'], ['na', 'No aplica']];
const J_AMSTAR = [['yes', 'Sí'], ['partial', 'Sí parcial'], ['no', 'No'], ['na', 'No aplica']];
const J_NOS = [['star', '★ Cumple'], ['no', 'No cumple']];
const J_NOS2 = [['star2', '★★ Ambos'], ['star', '★ Uno'], ['no', 'Ninguno']];

const TOOLS = {
  rob2: {
    name: 'RoB 2', full: 'Cochrane Risk of Bias 2', for: 'Ensayos clínicos aleatorizados', kind: 'domain', icon: 'shuffle',
    url: 'https://www.riskofbias.info/welcome/rob-2-0-tool', judg: J_ROB2,
    items: [
      { id: 'D1', q: 'D1 · Sesgo del proceso de aleatorización', h: '¿Secuencia aleatoria? ¿Ocultamiento de la asignación? ¿Diferencias basales que sugieran problemas?' },
      { id: 'D2', q: 'D2 · Desviaciones de las intervenciones previstas', h: '¿Participantes/personal conscientes de la asignación? ¿Desviaciones por el contexto del ensayo? ¿Análisis apropiado (ITT)?' },
      { id: 'D3', q: 'D3 · Datos faltantes del desenlace', h: '¿Datos disponibles para casi todos los participantes? ¿La pérdida pudo depender del valor real?' },
      { id: 'D4', q: 'D4 · Medición del desenlace', h: '¿Método apropiado? ¿Igual entre grupos? ¿Evaluadores conocían la intervención?' },
      { id: 'D5', q: 'D5 · Selección del resultado reportado', h: '¿Análisis según plan preespecificado? ¿Selección entre múltiples medidas o análisis?' }],
    overall: a => worst(a, ['low', 'some', 'high'])
  },
  robinsi: {
    name: 'ROBINS-I', full: 'Risk Of Bias In Non-randomised Studies of Interventions', for: 'Estudios no aleatorizados de intervenciones', kind: 'domain', icon: 'git-branch',
    url: 'https://www.riskofbias.info/welcome/home/current-version-of-robins-i', judg: J_ROBINS,
    items: [
      { id: 'D1', q: 'D1 · Confusión', h: '¿Se controlaron los factores de confusión importantes?' },
      { id: 'D2', q: 'D2 · Selección de participantes', h: '¿Selección relacionada con la intervención y el desenlace?' },
      { id: 'D3', q: 'D3 · Clasificación de las intervenciones', h: '¿Grupos bien definidos? ¿Información registrada al inicio?' },
      { id: 'D4', q: 'D4 · Desviaciones de las intervenciones', h: '¿Hubo desviaciones más allá de la práctica habitual?' },
      { id: 'D5', q: 'D5 · Datos faltantes', h: '¿Proporción y razones de datos faltantes similares?' },
      { id: 'D6', q: 'D6 · Medición de desenlaces', h: '¿Medición comparable y sin influencia del conocimiento de la intervención?' },
      { id: 'D7', q: 'D7 · Selección del resultado reportado', h: '¿Selección entre múltiples medidas, análisis o subgrupos?' }],
    overall: a => worst(a, ['low', 'some', 'serious', 'critical'])
  },
  syrcle: {
    name: 'SYRCLE', full: 'SYRCLE’s Risk of Bias tool para estudios en animales (Hooijmans et al., 2014)', for: 'Estudios experimentales en animales', kind: 'domain', icon: 'rat',
    url: 'https://doi.org/10.1186/1471-2288-14-43', judg: [['low', 'Bajo'], ['high', 'Alto'], ['unclear', 'Poco claro']],
    items: [
      { id: 'D1', q: '1 · Generación de la secuencia (selección)', h: '¿Se generó y aplicó adecuadamente la secuencia de asignación?' },
      { id: 'D2', q: '2 · Características basales (selección)', h: '¿Los grupos eran similares al inicio o se ajustaron los factores de confusión (edad, peso, sexo)?' },
      { id: 'D3', q: '3 · Ocultamiento de la asignación (selección)', h: '¿Se ocultó adecuadamente la asignación?' },
      { id: 'D4', q: '4 · Alojamiento aleatorio (realización)', h: '¿Los animales se alojaron al azar durante el experimento (posición de jaulas, condiciones)?' },
      { id: 'D5', q: '5 · Cegamiento de cuidadores e investigadores (realización)', h: '¿Cuidadores e investigadores desconocían la intervención de cada animal?' },
      { id: 'D6', q: '6 · Evaluación aleatoria del desenlace (detección)', h: '¿Se seleccionaron los animales al azar para evaluar el desenlace?' },
      { id: 'D7', q: '7 · Cegamiento del evaluador (detección)', h: '¿El evaluador del desenlace estaba cegado?' },
      { id: 'D8', q: '8 · Datos de desenlace incompletos (desgaste)', h: '¿Se abordaron adecuadamente los datos incompletos (animales excluidos o fallecidos)?' },
      { id: 'D9', q: '9 · Notificación selectiva (notificación)', h: '¿El informe está libre de notificación selectiva de desenlaces?' },
      { id: 'D10', q: '10 · Otras fuentes de sesgo', h: '¿Libre de otros problemas (contaminación, influencia del financiador, unidad de análisis errónea)?' }],
    overall: a => worst(a, ['low', 'unclear', 'high'])
  },
  quadas2: {
    name: 'QUADAS-2', full: 'Quality Assessment of Diagnostic Accuracy Studies 2', for: 'Estudios de precisión diagnóstica', kind: 'domain', icon: 'scan-search',
    url: 'https://www.bristol.ac.uk/population-health-sciences/projects/quadas/quadas-2/', judg: J_QUADAS,
    items: [
      { id: 'D1', q: 'D1 · Selección de pacientes', h: '¿Muestra consecutiva o aleatoria? ¿Se evitó diseño caso-control? ¿Exclusiones inapropiadas?' },
      { id: 'D2', q: 'D2 · Prueba índice', h: '¿Interpretada sin conocer el estándar de referencia? ¿Umbral preespecificado?' },
      { id: 'D3', q: 'D3 · Estándar de referencia', h: '¿Clasifica correctamente la condición? ¿Interpretado sin conocer la prueba índice?' },
      { id: 'D4', q: 'D4 · Flujo y tiempos', h: '¿Intervalo apropiado? ¿Todos recibieron el mismo estándar? ¿Todos incluidos en el análisis?' }],
    overall: a => worst(a, ['low', 'unclear', 'high'])
  },
  nos_cohort: {
    name: 'NOS · Cohortes', full: 'Escala Newcastle-Ottawa (cohortes)', for: 'Estudios de cohortes', kind: 'stars', icon: 'star',
    url: 'https://www.ohri.ca/programs/clinical_epidemiology/oxford.asp', judg: J_NOS,
    items: [
      { id: 'S1', q: 'Selección · Representatividad de la cohorte expuesta', g: 'Selección' },
      { id: 'S2', q: 'Selección · Selección de la cohorte no expuesta (misma fuente)', g: 'Selección' },
      { id: 'S3', q: 'Selección · Determinación de la exposición (registro fiable/entrevista estructurada)', g: 'Selección' },
      { id: 'S4', q: 'Selección · El desenlace no estaba presente al inicio', g: 'Selección' },
      { id: 'C1', q: 'Comparabilidad · Control de factores (principal y adicional)', g: 'Comparabilidad', two: true },
      { id: 'O1', q: 'Desenlace · Evaluación del desenlace (ciega/registros)', g: 'Desenlace' },
      { id: 'O2', q: 'Desenlace · Seguimiento suficientemente largo', g: 'Desenlace' },
      { id: 'O3', q: 'Desenlace · Adecuación del seguimiento (pérdidas)', g: 'Desenlace' }],
    overall: a => nosOverall(a)
  },
  nos_cc: {
    name: 'NOS · Casos y controles', full: 'Escala Newcastle-Ottawa (casos y controles)', for: 'Estudios de casos y controles', kind: 'stars', icon: 'star',
    url: 'https://www.ohri.ca/programs/clinical_epidemiology/oxford.asp', judg: J_NOS,
    items: [
      { id: 'S1', q: 'Selección · Definición adecuada de casos' }, { id: 'S2', q: 'Selección · Representatividad de los casos' },
      { id: 'S3', q: 'Selección · Selección de controles (comunitarios)' }, { id: 'S4', q: 'Selección · Definición de controles (sin historia de la enfermedad)' },
      { id: 'C1', q: 'Comparabilidad · Control de factores (principal y adicional)', two: true },
      { id: 'E1', q: 'Exposición · Determinación de la exposición' }, { id: 'E2', q: 'Exposición · Mismo método para casos y controles' },
      { id: 'E3', q: 'Exposición · Tasa de no respuesta similar' }],
    overall: a => nosOverall(a)
  },
  casp_rct: {
    name: 'CASP · Ensayos', full: 'CASP / CASPe – Ensayo clínico', for: 'Lectura crítica de ensayos clínicos', kind: 'checklist', icon: 'clipboard-check',
    url: 'https://casp-uk.net/casp-tools-checklists/', judg: J_YN,
    items: [
      'La pregunta del estudio, ¿está claramente formulada (PICO)?', '¿Fue aleatoria la asignación de los participantes?',
      '¿Se tuvieron en cuenta todos los participantes al final (seguimiento completo, ITT)?', '¿Se mantuvo el cegamiento de participantes, clínicos y evaluadores?',
      '¿Eran los grupos similares al inicio del ensayo?', 'Aparte de la intervención, ¿se trató a los grupos de igual modo?',
      '¿Se informaron de forma exhaustiva los efectos de la intervención?', '¿Se informó la precisión del efecto (intervalos de confianza)?',
      '¿Los beneficios superan los perjuicios y los costes?', '¿Pueden aplicarse los resultados a tu población/contexto local?',
      '¿Proporcionaría la intervención mayor valor que las opciones existentes?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  casp_sr: {
    name: 'CASP · Revisiones', full: 'CASP / CASPe – Revisión sistemática', for: 'Revisiones sistemáticas y metaanálisis', kind: 'checklist', icon: 'clipboard-check',
    url: 'https://casp-uk.net/casp-tools-checklists/', judg: J_YN,
    items: [
      '¿Se hizo la revisión sobre un tema claramente definido?', '¿Buscaron los autores el tipo de artículos adecuado?',
      '¿Crees que estaban incluidos los estudios importantes y pertinentes?', '¿Se hizo suficiente esfuerzo para valorar la calidad de los estudios incluidos?',
      'Si se combinaron resultados, ¿era razonable hacerlo?', '¿Cuál es el resultado global de la revisión? ¿Se expresa con claridad?',
      '¿Cuál es la precisión del resultado?', '¿Se pueden aplicar los resultados en tu medio?',
      '¿Se han considerado todos los resultados importantes para tomar la decisión?', '¿Los beneficios merecen la pena frente a los perjuicios y costes?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  casp_cohort: {
    name: 'CASP · Cohortes', full: 'CASP / CASPe – Estudio de cohortes', for: 'Estudios de cohortes', kind: 'checklist', icon: 'clipboard-check',
    url: 'https://casp-uk.net/casp-tools-checklists/', judg: J_YN,
    items: [
      '¿El estudio se centra en un tema claramente definido?', '¿La cohorte se reclutó de manera aceptable?',
      '¿La exposición se midió de forma precisa para minimizar sesgos?', '¿El resultado se midió de forma precisa para minimizar sesgos?',
      '¿Se identificaron y tuvieron en cuenta los factores de confusión importantes?', '¿El seguimiento fue suficientemente largo y completo?',
      '¿Los resultados son claros y se presentan con precisión?', '¿Te crees los resultados?',
      '¿Los resultados se pueden aplicar en tu medio?', '¿Concuerdan los resultados con otra evidencia disponible?',
      '¿Qué implicaciones tiene el estudio para la práctica?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  casp_qual: {
    name: 'CASP · Cualitativa', full: 'CASP / CASPe – Investigación cualitativa', for: 'Estudios cualitativos', kind: 'checklist', icon: 'message-square-quote',
    url: 'https://casp-uk.net/casp-tools-checklists/', judg: J_YN,
    items: [
      '¿Se definieron claramente los objetivos de la investigación?', '¿Es congruente la metodología cualitativa?',
      '¿El diseño de la investigación es adecuado para alcanzar los objetivos?', '¿La estrategia de selección de participantes es adecuada?',
      '¿Las técnicas de recogida de datos son congruentes con la pregunta?', '¿Se ha reflexionado sobre la relación investigador–participantes (reflexividad)?',
      '¿Se han tenido en cuenta los aspectos éticos?', '¿Fue el análisis de datos suficientemente riguroso?',
      '¿Es clara la exposición de los resultados?', '¿Son aplicables y valiosos los resultados de la investigación?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  jbi_cross: {
    name: 'JBI · Transversal', full: 'JBI – Estudios transversales analíticos', for: 'Estudios transversales analíticos', kind: 'checklist', icon: 'clipboard-list',
    url: 'https://jbi.global/critical-appraisal-tools', judg: J_YN,
    items: [
      '¿Se definieron claramente los criterios de inclusión de la muestra?', '¿Se describieron en detalle los sujetos y el entorno?',
      '¿Se midió la exposición de forma válida y fiable?', '¿Se usaron criterios objetivos y estándar para medir la condición?',
      '¿Se identificaron factores de confusión?', '¿Se plantearon estrategias para abordar los factores de confusión?',
      '¿Se midieron los desenlaces de forma válida y fiable?', '¿Se usó un análisis estadístico apropiado?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  jbi_prev: {
    name: 'JBI · Prevalencia', full: 'JBI – Estudios de prevalencia', for: 'Estudios de prevalencia', kind: 'checklist', icon: 'clipboard-list',
    url: 'https://jbi.global/critical-appraisal-tools', judg: J_YN,
    items: [
      '¿El marco muestral fue adecuado para la población objetivo?', '¿Los participantes se muestrearon de manera apropiada?',
      '¿El tamaño de la muestra fue adecuado?', '¿Se describieron en detalle los sujetos y el entorno?',
      '¿El análisis tuvo suficiente cobertura de la muestra identificada?', '¿Se usaron métodos válidos para identificar la condición?',
      '¿Se midió la condición de forma estándar y fiable para todos?', '¿Hubo un análisis estadístico apropiado?',
      '¿La tasa de respuesta fue adecuada o se manejó apropiadamente?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  jbi_case: {
    name: 'JBI · Reporte de caso', full: 'JBI – Reportes de caso', for: 'Reportes y series de casos', kind: 'checklist', icon: 'user-round-search',
    url: 'https://jbi.global/critical-appraisal-tools', judg: J_YN,
    items: [
      '¿Se describieron claramente las características demográficas del paciente?', '¿Se describió claramente la historia y su cronología?',
      '¿Se describió claramente la condición clínica actual?', '¿Se describieron claramente las pruebas diagnósticas y sus resultados?',
      '¿Se describieron claramente la(s) intervención(es) o tratamiento(s)?', '¿Se describió claramente la condición posterior a la intervención?',
      '¿Se identificaron y describieron eventos adversos o imprevistos?', '¿El reporte proporciona lecciones para la práctica?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  },
  amstar2: {
    name: 'AMSTAR 2', full: 'A MeaSurement Tool to Assess systematic Reviews 2', for: 'Revisiones sistemáticas (revisión paraguas)', kind: 'checklist', icon: 'library',
    url: 'https://amstar.ca/Amstar-2.php', judg: J_AMSTAR, critical: ['Q2', 'Q4', 'Q7', 'Q9', 'Q11', 'Q13', 'Q15'],
    items: [
      '¿Pregunta y criterios de inclusión incluyen componentes PICO?', '¿Protocolo establecido antes de la revisión y desviaciones justificadas? (crítico)',
      '¿Se explicó la selección de los diseños incluidos?', '¿Búsqueda bibliográfica exhaustiva? (crítico)',
      '¿Selección de estudios por duplicado?', '¿Extracción de datos por duplicado?',
      '¿Lista de estudios excluidos con justificación? (crítico)', '¿Descripción detallada de los estudios incluidos?',
      '¿Técnica satisfactoria para evaluar el riesgo de sesgo? (crítico)', '¿Se informaron las fuentes de financiación de los estudios incluidos?',
      'Si hubo metaanálisis, ¿métodos estadísticos apropiados? (crítico)', 'Si hubo metaanálisis, ¿se evaluó el impacto del riesgo de sesgo?',
      '¿Se consideró el riesgo de sesgo al interpretar los resultados? (crítico)', '¿Se explicó y discutió la heterogeneidad?',
      'Si hubo síntesis cuantitativa, ¿se investigó el sesgo de publicación? (crítico)', '¿Se declararon conflictos de interés y financiación de la revisión?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => amstarOverall(a)
  },
  mmat: {
    name: 'MMAT 2018', full: 'Mixed Methods Appraisal Tool', for: 'Estudios de métodos mixtos y diseños variados', kind: 'checklist', icon: 'blend',
    url: 'http://mixedmethodsappraisaltoolpublic.pbworks.com/', judg: J_YN,
    items: [
      'S1 · ¿Hay preguntas de investigación claras?', 'S2 · ¿Los datos recogidos permiten responderlas?',
      '¿Hay una justificación adecuada para usar un diseño mixto?', '¿Los distintos componentes se integran eficazmente?',
      '¿Se interpretan adecuadamente los resultados de la integración?', '¿Se abordan las divergencias entre resultados cuantitativos y cualitativos?',
      '¿Cada componente cumple los criterios de calidad de su tradición metodológica?'].map((q, i) => ({ id: 'Q' + (i + 1), q })),
    overall: a => checklistOverall(a)
  }
};

function worst(a, order) {
  const vals = Object.values(a || {}).filter(v => order.includes(v));
  if (!vals.length) return '';
  return vals.reduce((m, v) => order.indexOf(v) > order.indexOf(m) ? v : m, order[0]);
}
function nosOverall(a) {
  let s = 0; Object.values(a || {}).forEach(v => { if (v === 'star') s += 1; if (v === 'star2') s += 2; });
  if (!Object.keys(a || {}).length) return '';
  return s >= 7 ? 'low' : s >= 4 ? 'some' : 'high';
}
function nosScore(a) { let s = 0; Object.values(a || {}).forEach(v => { if (v === 'star') s += 1; if (v === 'star2') s += 2; }); return s; }
function checklistOverall(a) {
  const v = Object.values(a || {}).filter(x => x && x !== 'na');
  if (!v.length) return '';
  const p = v.filter(x => x === 'yes').length / v.length;
  return p >= .7 ? 'low' : p >= .5 ? 'some' : 'high';
}
function amstarOverall(a) {
  const crit = TOOLS.amstar2.critical; if (!Object.keys(a || {}).length) return '';
  const critFlaws = crit.filter(c => a[c] === 'no').length;
  const nonCrit = Object.entries(a).filter(([k, v]) => !crit.includes(k) && v === 'no').length;
  if (critFlaws > 1) return 'critical';
  if (critFlaws === 1) return 'high';
  return nonCrit > 1 ? 'some' : 'low';
}
const OVERALL_LBL = { low: 'Bajo riesgo / alta calidad', some: 'Algunas preocupaciones / moderada', serious: 'Riesgo serio', high: 'Alto riesgo / baja calidad', critical: 'Crítico / críticamente baja', unclear: 'Poco claro', ni: 'Sin información' };
const OVERALL_TAG = { low: 'ok', some: 'warn', unclear: 'warn', serious: 'bad', high: 'bad', critical: 'crit', ni: '' };
const JCOLOR = { low: '#16a34a', yes: '#16a34a', star: '#16a34a', star2: '#16a34a', some: '#eab308', partial: '#eab308', unclear: '#eab308', serious: '#ea580c', high: '#dc2626', no: '#dc2626', critical: '#7f1d1d', ni: '#94a3b8', na: '#cbd5e1' };
const JSYM = { low: '+', yes: '+', star: '★', star2: '★★', some: '−', partial: '±', unclear: '?', serious: '!', high: '×', no: '×', critical: '!!', ni: '?', na: '·' };

function suggestTool(r) {
  const d = String((r.extraction || {}).diseno || r.type || '').toLowerCase() + ' ' + String(r.title || '').toLowerCase();
  const sp = String((r.extraction || {}).especie || '').toLowerCase();
  if ((sp && !/human|humano|person|paciente/.test(sp)) || /\b(rat|rats|ratas?|ratones?|mice|mouse|murine|murino|porcine|porcino|canine|canino|ovine|zebrafish|pez cebra|primates?|rabbits?|conejos?|in vivo|animal model|modelo animal)\b/.test(d)) return 'syrcle';
  if (/aleatori|randomi[sz]ed|ensayo cl|rct|trial/.test(d)) return 'rob2';
  if (/revisi[oó]n sistem|systematic review|meta-?an/.test(d)) return 'amstar2';
  if (/diagn[oó]st|accuracy|sensibilidad|sensitivity/.test(d)) return 'quadas2';
  if (/cohort/.test(d)) return 'nos_cohort';
  if (/casos y controles|case.?control/.test(d)) return 'nos_cc';
  if (/cualitativ|qualitative|entrevista|focus group/.test(d)) return 'casp_qual';
  if (/prevalen/.test(d)) return 'jbi_prev';
  if (/transversal|cross.?sectional/.test(d)) return 'jbi_cross';
  if (/reporte de caso|case report|serie de casos|case series/.test(d)) return 'jbi_case';
  if (/mixto|mixed.?method/.test(d)) return 'mmat';
  if (/no aleatori|non.?random|cuasi|quasi/.test(d)) return 'robinsi';
  return '';
}

/* ---------- GRADE ---------- */
const GRADE_DOMAINS = [
  { id: 'rob', n: 'Riesgo de sesgo' }, { id: 'inc', n: 'Inconsistencia' }, { id: 'ind', n: 'Evidencia indirecta' },
  { id: 'imp', n: 'Imprecisión' }, { id: 'pub', n: 'Sesgo de publicación' }];
const GRADE_LEVELS = ['Muy baja', 'Baja', 'Moderada', 'Alta'];
function gradeCertainty(o) {
  let lvl = o.design === 'rct' ? 3 : 1;
  GRADE_DOMAINS.forEach(d => { lvl -= (+o[d.id] || 0); });
  lvl += (+o.up || 0);
  lvl = Math.max(0, Math.min(3, lvl));
  return { lvl, txt: GRADE_LEVELS[lvl], sym: '⊕'.repeat(lvl + 1) + '◯'.repeat(3 - lvl) };
}

/* ---------- Secciones del manuscrito ---------- */
// types: sr, scr, nr ; tt: título por tipo
const MS_GROUPS = [
  { id: 'front', n: 'Portada y resumen', icon: 'file-text' },
  { id: 'intro', n: 'Introducción', icon: 'lightbulb' },
  { id: 'met', n: 'Métodos', icon: 'flask-conical' },
  { id: 'res', n: 'Resultados', icon: 'bar-chart-3' },
  { id: 'disc', n: 'Discusión', icon: 'messages-square' },
  { id: 'other', n: 'Otra información y declaraciones', icon: 'shield-check' }
];
const ALL = ['sr', 'scr', 'nr'];
const MS_SECTIONS = [
  { id: 'titulo', g: 'front', t: 'Título', types: ALL, auto: true, single: true, h: 'Identifique el informe como revisión sistemática, de alcance o narrativa. Incluya la población y la intervención/concepto. Evite preguntas o siglas no definidas.' },
  { id: 'autores', g: 'front', t: 'Autores y afiliaciones', types: ALL, auto: true, h: 'Nombre completo, ORCID, afiliación institucional y autor de correspondencia (correo).' },
  { id: 'resumen', g: 'front', t: 'Resumen estructurado', types: ALL, auto: true, h: 'PRISMA 2020 para resúmenes (12 ítems): Antecedentes/Objetivos, Métodos (criterios, fuentes con fecha, riesgo de sesgo, síntesis), Resultados (n estudios y participantes, resultados principales), Discusión (limitaciones, interpretación), Otros (financiación, registro). Típicamente 250–300 palabras.' },
  { id: 'palabras', g: 'front', t: 'Palabras clave', types: ALL, auto: true, single: true, h: '3–6 palabras clave, idealmente términos MeSH/DeCS.' },
  { id: 'intro_just', g: 'intro', t: 'Justificación', tt: { nr: 'Introducción' }, types: ALL, h: 'Describa la justificación de la revisión en el contexto del conocimiento existente: magnitud del problema, qué se sabe, qué falta (vacío) y por qué esta revisión es necesaria.' },
  { id: 'intro_obj', g: 'intro', t: 'Objetivos', types: ALL, auto: true, h: 'Formule explícitamente los objetivos o preguntas (PICO en sistemáticas; PCC en revisiones de alcance).' },
  { id: 'met_prot', g: 'met', t: 'Protocolo y registro', types: ['sr', 'scr'], auto: true, h: 'Indique si existe protocolo, dónde puede consultarse (PROSPERO, OSF, INPLASY) con número de registro, y cualquier modificación respecto al protocolo.' },
  { id: 'met_eleg', g: 'met', t: 'Criterios de elegibilidad', types: ALL, auto: true, h: 'Especifique criterios de inclusión y exclusión (características de estudios: PICO/PCC, diseño, idioma, años, tipo de publicación) y cómo se agruparon los estudios para la síntesis.' },
  { id: 'met_fuentes', g: 'met', t: 'Fuentes de información', types: ALL, auto: true, h: 'Todas las bases de datos, registros, sitios web, organizaciones, listas de referencias y otras fuentes consultadas, con la fecha de la última búsqueda de cada una.' },
  { id: 'met_busq', g: 'met', t: 'Estrategia de búsqueda', tt: { nr: 'Métodos de búsqueda bibliográfica' }, types: ALL, auto: true, h: 'Presente las estrategias de búsqueda completas de todas las bases (incluyendo filtros y límites). Se recomienda incluirlas como material suplementario (PRISMA-S).' },
  { id: 'met_sel', g: 'met', t: 'Proceso de selección', tt: { scr: 'Selección de las fuentes de evidencia' }, types: ALL, auto: true, h: 'Métodos para decidir la inclusión: número de revisores, independencia, resolución de discrepancias, herramientas de automatización utilizadas.' },
  { id: 'met_extr', g: 'met', t: 'Proceso de extracción de datos', tt: { scr: 'Proceso de representación (charting) de datos' }, types: ['sr', 'scr'], auto: true, h: 'Métodos de extracción: número de revisores, independencia, formularios piloto, contacto con autores, herramientas.' },
  { id: 'met_items', g: 'met', t: 'Ítems de datos', types: ['sr', 'scr'], auto: true, h: 'Liste y defina todos los desenlaces y otras variables extraídas (participantes, intervención, financiación) y cualquier supuesto sobre información faltante.' },
  { id: 'met_sesgo', g: 'met', t: 'Evaluación del riesgo de sesgo', tt: { scr: 'Evaluación crítica de las fuentes (opcional)', nr: 'Valoración de la calidad de la evidencia (opcional)' }, types: ALL, auto: true, h: 'Herramientas utilizadas (RoB 2, ROBINS-I, NOS, CASP, JBI…), número de revisores, independencia y uso de los resultados.' },
  { id: 'met_medidas', g: 'met', t: 'Medidas del efecto', types: ['sr'], auto: true, h: 'Para cada desenlace, la medida del efecto usada (RR, OR, DM, DME, HR…).' },
  { id: 'met_sint', g: 'met', t: 'Métodos de síntesis', tt: { scr: 'Síntesis de resultados' }, types: ['sr', 'scr'], auto: true, h: 'Proceso para decidir qué estudios se sintetizan, preparación de datos, tabulación/visualización, modelo de metaanálisis (efectos fijos/aleatorios), heterogeneidad (I², τ²), análisis de subgrupos y sensibilidad. Si no hubo metaanálisis, describa la síntesis narrativa (SWiM).' },
  { id: 'met_pub', g: 'met', t: 'Evaluación del sesgo de notificación', types: ['sr'], auto: true, h: 'Métodos para evaluar el riesgo de sesgo por resultados faltantes (gráfico de embudo, prueba de Egger, ROB-ME).' },
  { id: 'met_cert', g: 'met', t: 'Evaluación de la certeza de la evidencia', types: ['sr'], auto: true, h: 'Métodos para evaluar la certeza (p. ej., GRADE) para cada desenlace.' },
  { id: 'res_sel', g: 'res', t: 'Selección de los estudios', tt: { scr: 'Selección de las fuentes de evidencia' }, types: ALL, auto: true, h: 'Resultados de la búsqueda y selección, desde el número de registros identificados hasta los incluidos, idealmente con diagrama de flujo PRISMA. Cite estudios que parecían cumplir criterios pero fueron excluidos y por qué.' },
  { id: 'res_car', g: 'res', t: 'Características de los estudios', tt: { scr: 'Características de las fuentes de evidencia', nr: 'Desarrollo temático' }, types: ALL, auto: true, h: 'Cite cada estudio incluido y presente sus características (tabla de características).' },
  { id: 'res_sesgo', g: 'res', t: 'Riesgo de sesgo en los estudios', tt: { scr: 'Evaluación crítica de las fuentes (si se realizó)' }, types: ['sr', 'scr'], auto: true, h: 'Presente las evaluaciones del riesgo de sesgo de cada estudio (gráfico semáforo y resumen).' },
  { id: 'res_ind', g: 'res', t: 'Resultados de los estudios individuales', tt: { scr: 'Resultados de las fuentes individuales' }, types: ['sr', 'scr'], h: 'Para cada desenlace: estadísticos resumen por grupo y estimación del efecto con su precisión, idealmente en tablas o diagramas de bosque.' },
  { id: 'res_sint', g: 'res', t: 'Resultados de las síntesis', tt: { scr: 'Síntesis de resultados' }, types: ['sr', 'scr'], auto: true, h: 'Características y riesgo de sesgo de los estudios que contribuyen; resultados de metaanálisis (estimación, IC, heterogeneidad); análisis de heterogeneidad y sensibilidad.' },
  { id: 'res_pub', g: 'res', t: 'Sesgos de notificación', types: ['sr'], auto: true, h: 'Evaluación del riesgo de sesgo por resultados faltantes para cada síntesis.' },
  { id: 'res_cert', g: 'res', t: 'Certeza de la evidencia', types: ['sr'], auto: true, h: 'Certeza (o confianza) de la evidencia para cada desenlace (tabla resumen GRADE / Summary of Findings).' },
  { id: 'nr_temas', g: 'res', t: 'Síntesis temática / ejes de análisis', types: ['nr'], h: 'Organice la literatura por temas, ejes conceptuales o cronología. Use subtítulos (Encabezado) para cada eje y argumente críticamente con referencias.' },
  { id: 'disc_int', g: 'disc', t: 'Interpretación de los resultados', tt: { scr: 'Resumen de la evidencia' }, types: ALL, h: 'Interpretación general de los resultados en el contexto de otra evidencia; comparación con revisiones previas; mecanismos y plausibilidad (incluya perspectiva traslacional si aplica).' },
  { id: 'disc_lim_ev', g: 'disc', t: 'Limitaciones de la evidencia', types: ['sr', 'scr'], h: 'Limitaciones de la evidencia incluida (riesgo de sesgo, heterogeneidad, imprecisión, evidencia indirecta).' },
  { id: 'disc_lim_pr', g: 'disc', t: 'Limitaciones del proceso de revisión', tt: { nr: 'Limitaciones' }, types: ALL, h: 'Limitaciones de los procesos de revisión (restricciones de idioma, bases, revisor único, literatura gris).' },
  { id: 'disc_impl', g: 'disc', t: 'Implicaciones para la práctica, la política y la investigación', types: ALL, h: 'Implicaciones para la práctica, las políticas y la investigación futura (vacíos identificados).' },
  { id: 'conclusiones', g: 'disc', t: 'Conclusiones', types: ALL, h: 'Conclusiones concisas que se correspondan con los objetivos y la certeza de la evidencia.' },
  { id: 'o_fin', g: 'other', t: 'Financiación', types: ALL, auto: true, h: 'Fuentes de apoyo financiero o no financiero y el papel de los financiadores (PRISMA 25).' },
  { id: 'o_coi', g: 'other', t: 'Conflictos de interés', types: ALL, auto: true, h: 'Declare los intereses en competencia de los autores (PRISMA 26; formulario ICMJE).' },
  { id: 'o_datos', g: 'other', t: 'Disponibilidad de datos, código y materiales', types: ALL, auto: true, h: 'Indique qué está disponible públicamente y dónde: formularios de extracción, datos extraídos, código analítico (PRISMA 27).' },
  { id: 'o_etica', g: 'other', t: 'Consideraciones éticas', types: ALL, auto: true, h: 'Las revisiones de literatura con datos publicados generalmente no requieren aprobación de un comité de ética; declárelo explícitamente.' },
  { id: 'o_contrib', g: 'other', t: 'Contribución de los autores (CRediT)', types: ALL, auto: true, h: 'Taxonomía CRediT: Conceptualización, Metodología, Curación de datos, Análisis formal, Investigación, Redacción – borrador original, Redacción – revisión y edición, Supervisión…' },
  { id: 'o_ia', g: 'other', t: 'Declaración de uso de inteligencia artificial', types: ALL, auto: true, h: 'Muchas revistas (ICMJE, COPE, Elsevier, Springer) exigen declarar si se usaron herramientas de IA, para qué y la responsabilidad de los autores.' },
  { id: 'o_agr', g: 'other', t: 'Agradecimientos', types: ALL, h: 'Personas o instituciones que contribuyeron y no cumplen criterios de autoría (p. ej., bibliotecarios).' }
];
const secTitle = (s, type) => (s.tt && s.tt[type]) || s.t;
const sectionsFor = type => MS_SECTIONS.filter(s => s.types.includes(type));

/* ---------- Listas de chequeo ---------- */
const CHECKLISTS = {
  prisma2020: { name: 'PRISMA 2020', url: 'https://www.prisma-statement.org/prisma-2020-checklist', items: [
    [1, 'Título', 'Identificar el informe como revisión sistemática', ['titulo']],
    [2, 'Resumen', 'Resumen estructurado (PRISMA 2020 para resúmenes)', ['resumen']],
    [3, 'Justificación', 'Justificación en el contexto del conocimiento existente', ['intro_just']],
    [4, 'Objetivos', 'Objetivos o preguntas explícitas', ['intro_obj']],
    [5, 'Criterios de elegibilidad', 'Criterios de inclusión/exclusión y agrupación para la síntesis', ['met_eleg']],
    [6, 'Fuentes de información', 'Bases, registros y otras fuentes con fecha de búsqueda', ['met_fuentes']],
    [7, 'Estrategia de búsqueda', 'Estrategias completas de todas las bases', ['met_busq']],
    [8, 'Proceso de selección', 'Revisores, independencia, automatización', ['met_sel']],
    [9, 'Proceso de extracción', 'Métodos de recolección de datos', ['met_extr']],
    [10, 'Ítems de datos', 'Desenlaces y otras variables buscadas', ['met_items']],
    [11, 'Riesgo de sesgo', 'Métodos para evaluar el riesgo de sesgo', ['met_sesgo']],
    [12, 'Medidas del efecto', 'Medidas del efecto por desenlace', ['met_medidas']],
    [13, 'Métodos de síntesis', 'Elegibilidad para síntesis, preparación, métodos, heterogeneidad, sensibilidad', ['met_sint']],
    [14, 'Sesgo de notificación', 'Métodos para resultados faltantes', ['met_pub']],
    [15, 'Certeza de la evidencia', 'Métodos para evaluar la certeza', ['met_cert']],
    [16, 'Selección de estudios', 'Resultados de búsqueda y selección (diagrama de flujo)', ['res_sel']],
    [17, 'Características de los estudios', 'Citar cada estudio y presentar sus características', ['res_car']],
    [18, 'Riesgo de sesgo en los estudios', 'Evaluaciones por estudio', ['res_sesgo']],
    [19, 'Resultados individuales', 'Estadísticos resumen y efectos por estudio', ['res_ind']],
    [20, 'Resultados de las síntesis', 'Metaanálisis, heterogeneidad, sensibilidad', ['res_sint']],
    [21, 'Sesgos de notificación', 'Riesgo de sesgo por resultados faltantes', ['res_pub']],
    [22, 'Certeza de la evidencia', 'Certeza por desenlace', ['res_cert']],
    [23, 'Discusión', 'Interpretación, limitaciones de la evidencia y del proceso, implicaciones', ['disc_int', 'disc_lim_ev', 'disc_lim_pr', 'disc_impl']],
    [24, 'Registro y protocolo', 'Registro, acceso al protocolo, enmiendas', ['met_prot']],
    [25, 'Apoyo', 'Fuentes de financiación y papel del financiador', ['o_fin']],
    [26, 'Conflictos de interés', 'Intereses en competencia', ['o_coi']],
    [27, 'Disponibilidad de datos', 'Datos, código y otros materiales', ['o_datos']]] },
  prismascr: { name: 'PRISMA-ScR', url: 'https://www.acpjournals.org/doi/10.7326/M18-0850', items: [
    [1, 'Título', 'Identificar el informe como revisión de alcance', ['titulo']],
    [2, 'Resumen estructurado', 'Antecedentes, objetivos, criterios, fuentes, métodos de charting, resultados y conclusiones', ['resumen']],
    [3, 'Justificación', 'Qué se sabe y por qué un enfoque de alcance', ['intro_just']],
    [4, 'Objetivos', 'Preguntas y objetivos con elementos PCC', ['intro_obj']],
    [5, 'Protocolo y registro', 'Existencia de protocolo y dónde consultarlo', ['met_prot']],
    [6, 'Criterios de elegibilidad', 'Características de las fuentes como criterios', ['met_eleg']],
    [7, 'Fuentes de información', 'Bases, fechas de cobertura y última búsqueda', ['met_fuentes']],
    [8, 'Búsqueda', 'Estrategia electrónica completa de al menos una base', ['met_busq']],
    [9, 'Selección de fuentes', 'Proceso de cribado e inclusión', ['met_sel']],
    [10, 'Proceso de charting', 'Métodos de extracción/representación de datos', ['met_extr']],
    [11, 'Ítems de datos', 'Variables buscadas y supuestos', ['met_items']],
    [12, 'Evaluación crítica (opcional)', 'Justificación y métodos si se realizó', ['met_sesgo']],
    [13, 'Síntesis de resultados', 'Métodos de manejo y resumen de datos', ['met_sint']],
    [14, 'Selección de fuentes de evidencia', 'Números cribados, evaluados e incluidos (diagrama de flujo)', ['res_sel']],
    [15, 'Características de las fuentes', 'Características de cada fuente', ['res_car']],
    [16, 'Evaluación crítica en las fuentes', 'Si se realizó, datos de la evaluación', ['res_sesgo']],
    [17, 'Resultados de fuentes individuales', 'Datos relevantes por fuente', ['res_ind']],
    [18, 'Síntesis de resultados', 'Resumen y/o presentación de los resultados del charting', ['res_sint']],
    [19, 'Resumen de la evidencia', 'Resultados principales y relación con los objetivos', ['disc_int']],
    [20, 'Limitaciones', 'Limitaciones del proceso de revisión de alcance', ['disc_lim_ev', 'disc_lim_pr']],
    [21, 'Conclusiones', 'Interpretación general e implicaciones', ['conclusiones', 'disc_impl']],
    [22, 'Financiación', 'Fuentes de financiación y papel de los financiadores', ['o_fin']]] },
  prismas: { name: 'PRISMA-S', extra: true, url: 'https://doi.org/10.1186/s13643-020-01542-z', items: [
    [1, 'Nombre de cada base de datos', 'Bases consultadas y plataforma o proveedor (p. ej., Ovid, EBSCOhost)', ['met_fuentes', 'met_busq'], /PubMed|MEDLINE|Scopus|Web of Science|Embase|LILACS|CINAHL|Cochrane/i],
    [2, 'Búsqueda multibase', 'Si se buscaron varias bases a la vez en una misma plataforma', ['met_fuentes', 'met_busq'], /simult|plataforma|multibase|al mismo tiempo|por separado|individualmente/i],
    [3, 'Registros de estudios', 'Registros consultados (ClinicalTrials.gov, ICTRP…)', ['met_fuentes'], /registro|ClinicalTrials|ICTRP|trial regist/i],
    [4, 'Recursos en línea y navegación', 'Sitios web, buscadores, repositorios de preprints consultados', ['met_fuentes'], /sitio|web|Google|medRxiv|bioRxiv|repositorio|preprint/i],
    [5, 'Búsqueda de citas', 'Revisión de listas de referencias y búsqueda de citas hacia adelante', ['met_fuentes', 'met_busq'], /referencias|citas|snowball|hacia adelante|bola de nieve/i],
    [6, 'Contactos', 'Contacto con autores, expertos o fabricantes', ['met_fuentes'], /contact|expert|autores/i],
    [7, 'Otros métodos', 'Otros métodos de búsqueda adicionales', ['met_fuentes'], /otros métodos|literatura gris|búsqueda manual|congreso/i],
    [8, 'Estrategias completas', 'Estrategia completa de cada base, tal como se ejecutó', ['met_busq'], /suplement|estrategia completa|anexo|apéndice/i],
    [9, 'Límites y restricciones', 'Límites de fecha, idioma u otros y su justificación', ['met_busq'], /límite|restric|idioma|sin restric/i],
    [10, 'Filtros de búsqueda', 'Filtros validados utilizados y su fuente', ['met_busq'], /filtro/i],
    [11, 'Trabajos previos', 'Estrategias reutilizadas o adaptadas de revisiones previas', ['met_busq'], /adapt|previa|reutiliz/i],
    [12, 'Actualizaciones', 'Métodos para actualizar la búsqueda', ['met_busq', 'met_fuentes'], /actualiz|alerta|re-?ejecut/i],
    [13, 'Fechas de búsqueda', 'Fecha de la última búsqueda en cada fuente', ['met_fuentes', 'met_busq'], /\d{1,2} de [a-z]+ de \d{4}|\d{4}-\d{2}-\d{2}|hasta [a-z]+ (de )?\d{4}/i],
    [14, 'Revisión por pares', 'Revisión de la estrategia (PRESS) y por quién', ['met_busq'], /PRESS|revis(ada|ión) por (un )?(par|bibliotec)/i],
    [15, 'Total de registros', 'Total de registros de cada base y otras fuentes', ['res_sel', 'met_busq'], /\d+\s+registros/i],
    [16, 'Eliminación de duplicados', 'Proceso y software para eliminar duplicados', ['met_sel', 'met_busq'], /duplicad/i]] },
  prismaabs: { name: 'PRISMA 2020 para resúmenes', extra: true, url: 'https://www.prisma-statement.org/abstracts', items: [
    [1, 'Título', 'Identificar el informe como revisión sistemática', ['titulo'], /revisi[oó]n sistem|systematic review|metaan|meta-an|revisi[oó]n de alcance|scoping/i],
    [2, 'Objetivos', 'Objetivo(s) o pregunta(s) principal(es)', ['resumen'], /objetiv|evaluar|determinar/i],
    [3, 'Elegibilidad', 'Criterios de inclusión y exclusión', ['resumen'], /incluy|criterio|elegib/i],
    [4, 'Fuentes de información', 'Bases y fecha de la última búsqueda', ['resumen'], /(PubMed|Scopus|MEDLINE|Embase|Web of Science|LILACS).*?(\d{4})/i],
    [5, 'Riesgo de sesgo', 'Métodos para evaluar el riesgo de sesgo', ['resumen'], /sesgo|RoB|calidad metodol/i],
    [6, 'Síntesis de resultados', 'Métodos para presentar y sintetizar resultados', ['resumen'], /metaan|síntesis|efectos aleatorios|narrativ/i],
    [7, 'Estudios incluidos', 'Número de estudios y participantes y sus características', ['resumen'], /\d+\s+(estudios|ensayos|artículos)/i],
    [8, 'Síntesis de resultados', 'Resultados de los desenlaces principales con IC', ['resumen'], /IC\s*95|intervalo de confianza|CI/i],
    [9, 'Limitaciones', 'Limitaciones de la evidencia incluida', ['resumen'], /limitac|certeza|calidad de la evidencia|GRADE/i],
    [10, 'Interpretación', 'Interpretación general e implicaciones', ['resumen'], /conclu|implica/i],
    [11, 'Financiación', 'Fuente principal de financiación', ['resumen', 'o_fin'], /financ/i],
    [12, 'Registro', 'Nombre y número de registro', ['resumen'], /registr|PROSPERO|CRD\d|OSF|INPLASY/i]] },
  sanra: { name: 'SANRA', url: 'https://doi.org/10.1186/s41073-019-0064-8', items: [
    [1, 'Justificación de la importancia', 'Se justifica la importancia del artículo para los lectores', ['intro_just']],
    [2, 'Objetivos o preguntas', 'Se formulan objetivos concretos o preguntas', ['intro_obj']],
    [3, 'Búsqueda bibliográfica', 'Se describe la búsqueda (bases, términos, periodo)', ['met_busq', 'met_fuentes']],
    [4, 'Referencias', 'Las afirmaciones clave están respaldadas por referencias', ['__cites']],
    [5, 'Razonamiento científico', 'Se presenta evidencia adecuada (niveles de evidencia)', ['nr_temas', 'res_car']],
    [6, 'Presentación de los datos', 'Se presentan resultados relevantes y apropiados', ['nr_temas', 'disc_int']]] }
};

/* ---------- Pasos guiados ---------- */
function stepsFor(type) {
  const st = stats();
  const p = S.project;
  const ms = id => (S.manuscript[id] || '').replace(/<[^>]+>/g, '').trim().length > 30;
  const common = [
    { id: 'tipo', t: 'Define el tipo de revisión y la pregunta', d: type === 'scr' ? 'Formula la pregunta con PCC (Población, Concepto, Contexto).' : type === 'sr' ? 'Formula la pregunta con PICO / PICOS / PECO / SPIDER.' : 'Define el tema, el alcance y los objetivos.', tab: 'inicio', icon: 'target', done: () => !!p.question },
    { id: 'criterios', t: 'Establece criterios de inclusión y exclusión', d: 'Diseños, población, idioma, años, tipo de publicación.', tab: 'inicio', icon: 'list-checks', done: () => p.inclusion.length > 0 && p.exclusion.length > 0 },
  ];
  const reg = { id: 'registro', t: type === 'scr' ? 'Registra el protocolo (OSF / JBI)' : 'Registra el protocolo (PROSPERO / INPLASY / OSF)', d: 'Redacta el protocolo con los campos del registro, expórtalo y anota el número.', tab: 'protocolo', icon: 'badge-check', done: () => !!p.registration, tip: type === 'scr' ? 'PROSPERO no acepta revisiones de alcance: usa OSF Registries.' : 'PROSPERO es gratuito para revisiones con desenlaces de salud.' };
  const search = [
    { id: 'busqueda', t: 'Diseña y ejecuta la búsqueda en ≥2 bases de datos', d: 'Usa el constructor: genera la sintaxis de cada base y guárdala (PRISMA-S).', tab: 'busqueda', icon: 'search', done: () => p.searches.length > 0, tip: 'Combina términos controlados (MeSH/DeCS/Emtree) y texto libre con operadores booleanos. Considera la ayuda de un bibliotecario.' },
    { id: 'importar', t: 'Importa los resultados de las bases', d: 'CSV, BibTeX, RIS, PubMed (.nbib/.txt), XLS o PDF.', tab: 'datos', icon: 'upload', done: () => st.total > 0 },
    { id: 'dedup', t: 'Detecta y elimina duplicados', d: 'Revisa también los “posibles duplicados”.', tab: 'datos', icon: 'copy-x', done: () => S.dedup.run && st.possible === 0 },
    { id: 'cribado1', t: 'Cribado por título y resumen', d: type === 'nr' ? 'Selecciona la literatura pertinente.' : 'Activa el modo de dos revisores: conflictos por consenso y kappa automático.', tab: 'cribado', icon: 'filter', done: () => st.unique > 0 && st.taPending === 0 && st.taMaybe === 0 },
    { id: 'cribado2', t: 'Cribado a texto completo', d: 'Adjunta los PDF y registra los motivos de exclusión.', tab: 'cribado', icon: 'file-search', done: () => st.sought > 0 && st.ftPending === 0 },
    { id: 'prisma', t: 'Revisa el diagrama de flujo PRISMA', d: 'Se genera automáticamente a partir de tus decisiones.', tab: 'prisma', icon: 'workflow', done: () => st.included > 0 }
  ];
  const ext = { id: 'extraccion', t: type === 'scr' ? 'Representa (charting) los datos' : 'Extrae los datos de los estudios incluidos', d: 'Completa la tabla de características.', tab: 'extraccion', icon: 'table-2', done: () => includedRecords().length > 0 && includedRecords().every(r => Object.values(r.extraction || {}).some(v => v)) };
  const rob = { id: 'sesgo', t: type === 'sr' ? 'Evalúa el riesgo de sesgo' : 'Evaluación crítica (opcional)', d: 'RoB 2, ROBINS-I, NOS, CASP, JBI, QUADAS-2, AMSTAR 2…', tab: 'sesgo', icon: 'shield-alert', done: () => includedRecords().length > 0 && st.robDone === includedRecords().length };
  const synth = { id: 'sintesis', t: type === 'sr' ? 'Sintetiza: metaanálisis o SWiM' : 'Sintetiza los resultados', d: 'Forest plot, heterogeneidad, sensibilidad, Egger o dirección del efecto.', tab: 'sintesis', icon: 'sigma', done: () => S.meta.analyses.some(a => a.rows.length) || S.swim.outcomes.length > 0 };
  const grade = { id: 'grade', t: 'Evalúa la certeza de la evidencia (GRADE)', d: 'Para cada desenlace importante.', tab: 'sesgo', icon: 'gauge', done: () => S.grade.length > 0 };
  const write = [
    { id: 'redaccion', t: 'Redacta el manuscrito', d: `Sigue la lista ${REVIEW_TYPES[type].guide}; usa los borradores automáticos.`, tab: 'manuscrito', icon: 'pen-line', done: () => ms('intro_just') && ms('disc_int') && ms('met_eleg') },
    { id: 'refs', t: 'Revisa referencias (APA 7 / Vancouver)', d: 'Las citas se numeran o se ordenan automáticamente.', tab: 'referencias', icon: 'quote', done: () => Object.values(S.manuscript).some(h => /class="cite"/.test(h || '')) },
    { id: 'exportar', t: 'Exporta a Word o LaTeX', d: 'Incluye la lista de chequeo como anexo.', tab: 'manuscrito', icon: 'file-down', done: () => !!p.manualSteps.exportar }
  ];
  let list;
  if (type === 'sr') list = [...common, reg, ...search, ext, rob, synth, grade, ...write];
  else if (type === 'scr') list = [...common, reg, ...search, ext, rob, ...write];
  else list = [...common, ...search.filter(s => !['dedup'].includes(s.id) || true).filter(s => s.id !== 'cribado2' && s.id !== 'prisma'), ext, ...write];
  return list.map(s => ({ ...s, isDone: !!p.manualSteps[s.id] || s.done() }));
}
