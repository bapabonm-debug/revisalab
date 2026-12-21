/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* Importadores, deduplicación y cuentas del diagrama PRISMA */
const T_EN = 'Aerobic exercise and blood pressure in adults with hypertension: a randomized controlled trial';
const DOI = '10.1097/HJH.0000000000002345';

test('Detección de formato por extensión y contenido', () => {
  eq(detectFormat('x.ris', fixture('sample.ris')), 'ris'); eq(detectFormat('export.txt', fixture('sample.ris')), 'ris');
  eq(detectFormat('pubmed.nbib', fixture('sample.nbib')), 'medline'); eq(detectFormat('pubmed-export.txt', fixture('sample.nbib')), 'medline');
  eq(detectFormat('refs.txt', fixture('sample.bib')), 'bibtex'); eq(detectFormat('savedrecs.txt', fixture('wos.txt')), 'wos');
  eq(detectFormat('scopus.csv', fixture('scopus.csv')), 'csv');
});

test('RIS: campos, DOI con URL, líneas de continuación y etiquetas alternativas (T1, A1, Y1, JO)', () => {
  const r = parseRIS(fixture('sample.ris')); eq(r.length, 2);
  eq(r[0].title, T_EN); eq(r[0].authors.length, 2); eq(r[0].authors[0], 'García, María José'); eq(r[0].year, '2020');
  eq(r[0].doi, DOI, 'DOI sin https://doi.org/'); eq(r[0].pages, '712-720'); ok(/continues the abstract/.test(r[0].abstract), 'resumen multilínea');
  eq(r[1].title, 'Efecto del ejercicio acuático en la presión arterial de adultos mayores'); eq(r[1].year, '2019'); eq(r[1].journal, 'Revista Médica de Chile');
});

test('BibTeX: acentos LaTeX, @comment ignorado, comillas y números sin llaves', () => {
  const r = parseBibTeX(fixture('sample.bib')); eq(r.length, 2);
  eq(r[0].authors[0], 'García, María José'); eq(r[0].pages, '712-720'); eq(r[0].volume, '38'); eq(r[0].doi, DOI);
  eq(r[1].title, 'Revisión de la literatura sobre ejercicio'); eq(r[1].authors[0], 'Núñez, Ana'); eq(r[1].year, '2018'); eq(r[1].journal, 'Congreso Iberoamericano');
});

test('PubMed MEDLINE/NBIB: títulos multilínea, DOI en LID y AID, tipo ECA', () => {
  const r = parseMedline(fixture('sample.nbib')); eq(r.length, 2);
  eq(r[0].pmid, '31234567'); eq(r[0].title, T_EN + '.'); eq(r[0].doi, DOI); eq(r[0].year, '2020'); eq(r[0].type, 'Ensayo clínico aleatorizado');
  eq(r[1].doi, '10.1000/xyz.2018.1'); eq(r[1].authors[0], 'Lee, Kim');
});

test('Web of Science (texto plano): autores y título en varias líneas', () => {
  const r = parseWoS(fixture('wos.txt')); eq(r.length, 1); eq(r[0].authors.length, 2); eq(r[0].title, T_EN); eq(r[0].pages, '712-720'); eq(r[0].doi, DOI);
});

test('Scopus CSV: autores "Apellido I.", páginas inicio-fin, "[No abstract available]"', () => {
  const r = parseCSV(fixture('scopus.csv')); eq(r.length, 2);
  eq(r[0].authors.length, 2); eq(r[0].pages, '712-720'); eq(r[0].doi, DOI); eq(r[1].abstract, '');
  eq(guessDb('csv', fixture('scopus.csv'), 'export.csv'), 'Scopus');
});

test('BVS/LILACS CSV en español: columnas, descriptores DeCS, cita en "Fuente" y base detectada', () => {
  const t = fixture('bvs_lilacs.csv'); const r = parseCSV(t); eq(r.length, 2);
  eq(r[0].title, 'Efecto del ejercicio acuático en la presión arterial de adultos mayores'); eq(r[0].authors.length, 2);
  eq(r[0].year, '2019'); eq(r[0].journal, 'Rev. méd. Chile'); eq(r[0].volume, '147'); eq(r[0].issue, '3'); eq(r[0].pages, '301-309');
  ok(/Ejercicio Físico/.test(r[0].keywords), 'descriptores DeCS como palabras clave'); ok(/ejercicio acuático/.test(r[0].abstract));
  eq(r[1].volume, '40'); eq(guessDb('csv', t, 'export.csv'), 'LILACS');
});

test('Deduplicación: mismo artículo en PubMed, Scopus, WoS y RIS → 1 registro; LILACS se conserva', () => {
  S = defaultState();
  const add = (list, src) => list.forEach(r => { r.source = src; S.records.push(r); });
  add(parseMedline(fixture('sample.nbib')), 'PubMed/MEDLINE'); add(parseCSV(fixture('scopus.csv')), 'Scopus');
  add(parseWoS(fixture('wos.txt')), 'Web of Science'); add(parseRIS(fixture('sample.ris')), 'Embase'); add(parseCSV(fixture('bvs_lilacs.csv')), 'LILACS');
  eq(S.records.length, 9);
  const res = runDedup();
  // García 2020 ×4 → 3 duplicados; Lee 2018 (PubMed + Scopus) → 1; ejercicio acuático (RIS + LILACS, mismo DOI) → 1
  eq(res.dups, 5, 'duplicados'); eq(uniqueRecords().length, 4, 'registros únicos');
  const keep = uniqueRecords().find(r => normDoi(r.doi) === DOI.toLowerCase()); ok(keep.abstract, 'el registro conservado tiene resumen');
  ok((keep.alsoIn || []).length >= 2, 'recuerda en qué otras bases aparecía');
});

test('Deduplicación: títulos casi iguales con DOI distinto NO se fusionan', () => {
  S = defaultState();
  S.records.push(newRecord({ title: 'Exercise and blood pressure: a meta-analysis', doi: '10.1/a', year: '2020' }), newRecord({ title: 'Exercise and blood pressure: a meta-analysis', doi: '10.1/b', year: '2020' }));
  eq(runDedup().dups, 0);
});

test('Deduplicación: la decisión manual "no es duplicado" se respeta al repetir', () => {
  S = defaultState();
  const a = newRecord({ title: 'Aerobic exercise for hypertension in older adults: randomized trial', year: '2020', authors: ['Smith, J'] });
  const b = newRecord({ title: 'Aerobic exercise for hypertension in older adult: a randomised trial', year: '2021', authors: ['Doe, K'] });
  S.records.push(a, b); const r1 = runDedup(); ok(r1.dups + r1.possible >= 1, 'detecta el par');
  S.dedup.decisions[[a.id, b.id].sort().join('|')] = 'notdup'; const r2 = runDedup(); eq(r2.dups, 0); eq(r2.possible, 0);
});

test('Cuentas PRISMA 2020 coherentes con las decisiones de cribado', () => {
  S = defaultState();
  const mk = (o) => S.records.push(newRecord(Object.assign({ title: 'Registro ' + S.records.length + ' sobre ejercicio y presión arterial', origin: 'database', source: 'PubMed/MEDLINE' }, o)));
  for (let i = 0; i < 6; i++) mk({ ta: 'exclude' });
  mk({ ta: 'include', ft: 'include' }); mk({ ta: 'include', ft: 'include' });
  mk({ ta: 'include', ft: 'exclude', ftReason: 'Diseño de estudio no elegible' }); mk({ ta: 'include', ft: 'notretrieved' });
  mk({ dup: 'duplicate', ta: null }); mk({ origin: 'other', source: 'Búsqueda de citas', ft: 'include' });
  const s = stats();
  eq(s.dbN, 11); eq(s.dups, 1); eq(s.screened, 10); eq(s.taExc, 6); eq(s.sought, 4); eq(s.notRetrieved, 1); eq(s.assessed, 3);
  eq(s.ftExc, 1); eq(s.reasons['Diseño de estudio no elegible'], 1); eq(s.ftInc, 2); eq(s.other.inc, 1); eq(s.included, 3);
  eq(s.screened - s.taExc, s.sought, 'cribados − excluidos = buscados'); eq(s.assessed - s.ftExc, s.ftInc, 'evaluados − excluidos = incluidos');
});

test('Exportación RIS → importación RIS conserva los datos (ida y vuelta)', () => {
  const orig = parseMedline(fixture('sample.nbib')); const back = parseRIS(recordsToRIS(orig));
  eq(back.length, 2); eq(back[0].title, orig[0].title); eq(back[0].doi, orig[0].doi); eq(back[0].pages, orig[0].pages); eq(back[0].authors.join('|'), orig[0].authors.join('|'));
});

test('Rendimiento: deduplicar 10 000 registros en menos de 5 s', () => {
  S = defaultState(); const words = 'exercise blood pressure hypertension adults trial aerobic resistance older women men cohort study effect training diet salt'.split(' ');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 10000; i++) { const t = Array.from({ length: 9 }, () => words[Math.floor(rnd() * words.length)]).join(' ') + ' ' + i; S.records.push(newRecord({ title: t, year: String(2000 + (i % 25)), doi: i % 10 === 0 ? '10.9/' + (i % 500) : '' })); }
  const t0 = Date.now(); runDedup(); const ms = Date.now() - t0; ok(ms < 5000, 'tardó ' + ms + ' ms');
});
