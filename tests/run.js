/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* RevisaLab · ejecutor de pruebas automatizadas (Node ≥ 18, sin dependencias)
   Uso:  node tests/run.js
   Carga los módulos de la app en un contexto aislado (sin navegador) y ejecuta tests/*.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const results = [];
const ctx = {
  console, setTimeout, clearTimeout, Promise, Math, JSON, Date, Map, Set, Intl,
  // mínimos de navegador que tocan los módulos al cargarse (no se usan en las pruebas)
  document: { querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), addEventListener() { } }, addEventListener() { }, pdfjsLib: { GlobalWorkerOptions: {} },
  indexedDB: null, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, navigator: {},
  __results: results
};
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);

const HELPERS = `
function test(name, fn) { try { fn(); __results.push({ name, ok: true }); } catch (e) { __results.push({ name, ok: false, err: e && e.message || String(e) }); } }
function eq(a, b, msg) { if (a !== b) throw new Error((msg ? msg + ': ' : '') + 'esperado ' + JSON.stringify(b) + ', obtenido ' + JSON.stringify(a)); }
function near(a, b, tol, msg) { if (!(Math.abs(a - b) <= tol)) throw new Error((msg ? msg + ': ' : '') + 'esperado ' + b + ' ± ' + tol + ', obtenido ' + a); }
function ok(c, msg) { if (!c) throw new Error(msg || 'condición falsa'); }
function fixture(name) { return __fixtures[name]; }
`;

// librerías de terceros necesarias (copias locales en vendor/)
ctx.__fixtures = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'fixtures')).map(f => [f, read('tests/fixtures/' + f)]));
// resultados de metafor: los guardados o, en GitHub Actions, los recién calculados con R
ctx.__metaforRef = read(process.env.METAFOR_REF || 'tests/metafor/referencia.json');
const libs = ['vendor/papaparse.min.js'];
// los mismos módulos y en el mismo orden que index.html (salvo el arranque)
const app = [...read('index.html').matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]).filter(f => f !== 'js/main.js');
const tests = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort();

libs.forEach(l => vm.runInContext(read(l), ctx, { filename: l }));
const src = app.map(f => `/* ${f} */\n` + read(f)).join('\n;\n') + '\n' + HELPERS + '\n' +
  tests.map(t => `/* ${t} */\n__results.push({ group: ${JSON.stringify(t)} });\n` + read('tests/' + t)).join('\n;\n');
vm.runInContext(src, ctx, { filename: 'revisalab-tests' });

let pass = 0, fail = 0;
results.forEach(r => {
  if (r.group) { console.log('\n▸ ' + r.group); return; }
  if (r.ok) { pass++; console.log('  ✓ ' + r.name); } else { fail++; console.log('  ✗ ' + r.name + '\n      ' + r.err); }
});
console.log(`\n${pass} pruebas superadas, ${fail} fallidas.`);
process.exit(fail ? 1 : 0);
