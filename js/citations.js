/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Citas y referencias: APA 7 y Vancouver ===== */
function refPool() {
  // estudios incluidos + referencias manuales
  const inc = includedRecords().map(r => ({ ...r, _kind: 'study' }));
  const man = S.refs.map(r => ({ ...r, _kind: 'manual' }));
  return [...inc, ...man];
}
function refById(id) { return S.refs.find(r => r.id === id) || S.records.find(r => r.id === id); }

function bibKey(r) {
  if (r.bibkey) return r.bibkey.replace(/[^\w:-]/g, '');
  const fam = slug(parseName((r.authors || [])[0] || 'anon').family).replace(/-/g, '') || 'anon';
  const w = slug((r.title || '').split(' ').find(x => x.length > 3) || 'ref').replace(/-/g, '');
  return `${fam}${r.year || 'sf'}${w}`.slice(0, 40) + '_' + r.id.slice(0, 3);
}

/* Orden de citación en el manuscrito (para Vancouver) */
function citationOrder() {
  const order = [];
  sectionsFor(S.project.type).forEach(s => {
    const html = S.manuscript[s.id] || '';
    const re = /data-ids="([^"]+)"/g; let m;
    while ((m = re.exec(html))) m[1].split(',').forEach(id => { if (!order.includes(id) && refById(id)) order.push(id); });
  });
  return order;
}
function citedRefs() {
  const order = citationOrder();
  let list = order.map(refById).filter(Boolean);
  if (S.settings.refsAllIncluded) includedRecords().forEach(r => { if (!list.find(x => x.id === r.id)) list.push(r); });
  if (S.settings.citeStyle === 'apa') list = list.slice().sort((a, b) => apaAuthorKey(a).localeCompare(apaAuthorKey(b), 'es') || String(a.year).localeCompare(String(b.year)));
  return list;
}
const apaAuthorKey = r => (r.authors || []).map(a => parseName(a).family).join(' ') || r.title || '';

/* Formato en texto */
function inText(ids, style = S.settings.citeStyle, order = null) {
  const refs = ids.map(refById).filter(Boolean);
  if (!refs.length) return '(cita)';
  if (style === 'vancouver') {
    order = order || citationOrder();
    const nums = refs.map(r => order.indexOf(r.id) + 1).filter(n => n > 0).sort((a, b) => a - b);
    return '[' + compressNums(nums) + ']';
  }
  const parts = refs.slice().sort((a, b) => apaAuthorKey(a).localeCompare(apaAuthorKey(b), 'es')).map(r => {
    const a = (r.authors || []).map(parseName);
    let who = !a.length ? (r.title || '').split(' ').slice(0, 4).join(' ') : a.length === 1 ? a[0].family : a.length === 2 ? `${a[0].family} y ${a[1].family}` : `${a[0].family} et al.`;
    return `${who}, ${r.year || 's.f.'}`;
  });
  return '(' + parts.join('; ') + ')';
}
function compressNums(n) {
  const out = []; let i = 0;
  while (i < n.length) { let j = i; while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++; out.push(j - i >= 2 ? `${n[i]}-${n[j]}` : j > i ? `${n[i]},${n[j]}` : `${n[i]}`); i = j + 1; }
  return out.join(',');
}

/* Referencia completa. fmt: 'html' | 'text' | 'runs' (array {t, i}) */
function formatRef(r, style = S.settings.citeStyle) {
  const runs = [];
  const T = (t, i = false) => runs.push({ t, i });
  const a = (r.authors || []).map(parseName).filter(x => x.family);
  const doi = r.doi ? cleanDoi(r.doi) : '';
  if (style === 'vancouver') {
    const names = a.map(x => `${x.family} ${initials(x.given, false)}`.trim());
    const au = names.length > 6 ? names.slice(0, 6).join(', ') + ', et al' : names.join(', ');
    if (au) T(au + '. ');
    T((r.title || '').replace(/\.$/, '') + '. ');
    if (r.journal) T(r.journal.replace(/\.$/, '') + '. ');
    let s = r.year || ''; if (r.volume) s += `;${r.volume}`; if (r.issue) s += `(${r.issue})`; if (r.pages) s += `:${r.pages}`;
    if (s) T(s + '. ');
    if (doi) T(`doi:${doi}`);
    else if (r.url) T(`Disponible en: ${r.url}`);
  } else {
    const names = a.map(x => `${x.family}${x.given ? ', ' + initials(x.given) : ''}`);
    let au = '';
    if (names.length === 1) au = names[0];
    else if (names.length > 1 && names.length <= 20) au = names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
    else if (names.length > 20) au = names.slice(0, 19).join(', ') + ', … ' + names[names.length - 1];
    if (au) T(au + (au.endsWith('.') ? ' ' : '. '));
    T(`(${r.year || 's.f.'}). `);
    T((r.title || '').replace(/\.$/, '') + '. ');
    if (r.journal) {
      T(r.journal, true);
      if (r.volume) { T(', '); T(r.volume, true); }
      if (r.issue) T(`(${r.issue})`);
      if (r.pages) T(`, ${r.pages.replace('-', '–')}`);
      T('. ');
    }
    if (doi) T(`https://doi.org/${doi}`);
    else if (r.url) T(r.url);
  }
  return runs;
}
const refHTML = (r, style) => formatRef(r, style).map(x => x.i ? `<i>${esc(x.t)}</i>` : esc(x.t)).join('');
const refText = (r, style) => formatRef(r, style).map(x => x.t).join('');

function refsToBibTeX(list) {
  const tex = s => String(s || '').replace(/([&%$#_{}])/g, '\\$1');
  return list.map(r => `@article{${bibKey(r)},\n  author = {${(r.authors || []).map(a => { const p = parseName(a); return p.given ? `${p.family}, ${p.given}` : p.family; }).map(tex).join(' and ')}},\n  title = {{${tex(r.title)}}},\n  journal = {${tex(r.journal)}},\n  year = {${r.year || ''}},${r.volume ? `\n  volume = {${r.volume}},` : ''}${r.issue ? `\n  number = {${r.issue}},` : ''}${r.pages ? `\n  pages = {${String(r.pages).replace('-', '--')}},` : ''}${r.doi ? `\n  doi = {${cleanDoi(r.doi)}},` : ''}${r.url && !r.doi ? `\n  url = {${r.url}},` : ''}\n}`).join('\n\n');
}
