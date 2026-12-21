/* RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only */
/* ===== Motor estadístico: metaanálisis, heterogeneidad, Egger, kappa, gráficos ===== */
const MATH = (() => {
  function gammaln(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp); let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function gammp(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return sum * Math.exp(-x + a * Math.log(x) - gammaln(a)); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
    return 1 - Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
  }
  function betacf(a, b, x) {
    const FP = 1e-300; const qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 3e-15) break;
    }
    return h;
  }
  function ibeta(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const chi2p = (q, df) => df > 0 ? Math.max(0, 1 - gammp(df / 2, q / 2)) : NaN;
  const tp2 = (t, df) => ibeta(df / 2, 0.5, df / (df + t * t));
  function tinv(p2, df) { let lo = 0, hi = 1e4; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tp2(m, df) > p2) lo = m; else hi = m; } return (lo + hi) / 2; }
  // Φ(z) = ½[1 + erf(z/√2)], erf(x) = P(½, x²): precisión ~1e-15 (antes: aproximación de Abramowitz-Stegun, 7e-8)
  function normcdf(z) { const e = gammp(0.5, z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
  const np2 = z => Math.abs(z) < 5 ? 2 * (1 - normcdf(Math.abs(z))) : 1 - gammp(0.5, z * z / 2);
  function signTest(k, n) { if (!n) return NaN; const m = Math.min(k, n - k); let s = 0; for (let i = 0; i <= m; i++) s += Math.exp(gammaln(n + 1) - gammaln(i + 1) - gammaln(n - i + 1) - n * Math.LN2); return Math.min(1, 2 * s); }
  return { gammaln, chi2p, tp2, tinv, normcdf, np2, signTest };
})();

/* ---------- formato numérico ---------- */
const dv = x => S.settings.lang === 'en' ? String(x ?? '') : String(x ?? '').replace('.', ',');
function nf(x, d = 2) { if (x == null || !isFinite(x)) return '—'; const s = (+x).toFixed(d); return S.settings.lang === 'en' ? s : s.replace('.', ','); }
function pf(p) { if (p == null || !isFinite(p)) return '—'; if (p < 0.001) return 'p < ' + nf(0.001, 3); return 'p = ' + nf(p, 3); }

/* ---------- tamaños del efecto ---------- */
const MEASURES = {
  bin: [['RR', 'Riesgo relativo (RR)'], ['OR', 'Odds ratio (OR)'], ['RD', 'Diferencia de riesgos (DR)']],
  cont: [['MD', 'Diferencia de medias (DM)'], ['SMD', 'Diferencia de medias estandarizada (DME, g de Hedges)']],
  gen: [['HR', 'Hazard ratio (HR)'], ['RR', 'Riesgo relativo (RR)'], ['OR', 'Odds ratio (OR)'], ['MD', 'Diferencia de medias'], ['SMD', 'DME'], ['OTHER', 'Otra (escala de diferencias)']]
};
const isRatio = an => ['RR', 'OR', 'HR'].includes(an.measure);
const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : NaN; };

function effectSizes(an) {
  return an.rows.map(r => {
    const o = { row: r, ok: false, err: '' };
    if (an.type === 'bin') {
      let a = num(r.e1), n1 = num(r.n1), c = num(r.e2), n2 = num(r.n2);
      if ([a, n1, c, n2].some(isNaN)) { o.err = 'Faltan datos'; return o; }
      if (a > n1 || c > n2) { o.err = 'Eventos > total'; return o; }
      o.n = n1 + n2;
      if (an.measure !== 'RD' && ((a === 0 && c === 0) || (a === n1 && c === n2))) { o.err = 'Sin eventos en ambos grupos (excluido)'; return o; }
      let b = n1 - a, d = n2 - c;
      if (an.measure === 'RD') { const p1 = a / n1, p2 = c / n2; o.yi = p1 - p2; o.vi = Math.max(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2, 1e-8); }
      else {
        if ([a, b, c, d].includes(0)) { a += .5; b += .5; c += .5; d += .5; o.cc = true; }
        if (an.measure === 'RR') { o.yi = Math.log((a / (a + b)) / (c / (c + d))); o.vi = 1 / a - 1 / (a + b) + 1 / c - 1 / (c + d); }
        else { o.yi = Math.log((a * d) / (b * c)); o.vi = 1 / a + 1 / b + 1 / c + 1 / d; }
      }
    } else if (an.type === 'cont') {
      const m1 = num(r.m1), s1 = num(r.sd1), n1 = num(r.n1), m2 = num(r.m2), s2 = num(r.sd2), n2 = num(r.n2);
      if ([m1, s1, n1, m2, s2, n2].some(isNaN)) { o.err = 'Faltan datos'; return o; }
      if (s1 <= 0 || s2 <= 0 || n1 < 2 || n2 < 2) { o.err = 'DE o n no válidos'; return o; }
      o.n = n1 + n2;
      if (an.measure === 'MD') { o.yi = m1 - m2; o.vi = s1 * s1 / n1 + s2 * s2 / n2; }
      else { const sp = Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2)); const mm = n1 + n2 - 2; const J = Math.exp(MATH.gammaln(mm / 2) - 0.5 * Math.log(mm / 2) - MATH.gammaln((mm - 1) / 2)); /* corrección exacta de Hedges (igual que metafor) */ const g = J * (m1 - m2) / sp; o.yi = g; o.vi = (n1 + n2) / (n1 * n2) + g * g / (2 * (n1 + n2)); }
    } else {
      const est = num(r.est), lo = num(r.lo), hi = num(r.hi);
      if ([est, lo, hi].some(isNaN)) { o.err = 'Faltan datos'; return o; }
      if (isRatio(an)) { if (est <= 0 || lo <= 0 || hi <= 0) { o.err = 'Valores ≤ 0'; return o; } o.yi = Math.log(est); const se = (Math.log(hi) - Math.log(lo)) / 3.919928; o.vi = se * se; }
      else { o.yi = est; const se = (hi - lo) / 3.919928; o.vi = se * se; }
      o.n = num(r.n) || 0;
      if (!(o.vi > 0)) { o.err = 'IC no válido'; return o; }
    }
    o.se = Math.sqrt(o.vi); o.lo = o.yi - 1.959964 * o.se; o.hi = o.yi + 1.959964 * o.se; o.ok = isFinite(o.yi) && o.vi > 0;
    return o;
  });
}

function pool(es, model = 'random', method = 'REML', hk = false) {
  es = es.filter(e => e.ok); const k = es.length; if (!k) return null;
  const w = es.map(e => 1 / e.vi); const sw = w.reduce((a, b) => a + b, 0);
  const muF = es.reduce((a, e, i) => a + w[i] * e.yi, 0) / sw;
  const Q = es.reduce((a, e, i) => a + w[i] * (e.yi - muF) ** 2, 0); const df = k - 1;
  let tau2 = 0;
  if (k > 1) {
    const C = sw - w.reduce((a, b) => a + b * b, 0) / sw;
    tau2 = Math.max(0, (Q - df) / C);
    if (method === 'REML') {
      for (let it = 0; it < 200; it++) {
        const wi = es.map(e => 1 / (e.vi + tau2)); const swi = wi.reduce((a, b) => a + b, 0);
        const mu = es.reduce((a, e, i) => a + wi[i] * e.yi, 0) / swi;
        const num_ = es.reduce((a, e, i) => a + wi[i] * wi[i] * ((e.yi - mu) ** 2 - e.vi), 0);
        const sw2 = wi.reduce((a, b) => a + b * b, 0);
        const nt = Math.max(0, num_ / sw2 + 1 / swi);
        if (Math.abs(nt - tau2) < 1e-10) { tau2 = nt; break; } tau2 = nt;
      }
    }
  }
  const ws = model === 'random' ? es.map(e => 1 / (e.vi + tau2)) : w;
  const sws = ws.reduce((a, b) => a + b, 0);
  const mu = es.reduce((a, e, i) => a + ws[i] * e.yi, 0) / sws; const se = Math.sqrt(1 / sws);
  const z = mu / se;
  const res = { k, mu, se, lo: mu - 1.959964 * se, hi: mu + 1.959964 * se, z, p: MATH.np2(z), Q, df, hk: false, pQ: k > 1 ? MATH.chi2p(Q, df) : NaN, I2: k > 1 && Q > 0 ? Math.max(0, (Q - df) / Q) * 100 : 0, tau2, model, method,
    weights: ws.map(x => 100 * x / sws), n: es.reduce((a, e) => a + (e.n || 0), 0), ids: es.map(e => e.row.id) };
  // I² de Higgins y Thompson (Q − gl)/Q, como RevMan. metafor usa τ²/(τ² + s²): coinciden con DL y difieren levemente con REML.
  if (model === 'random' && hk && k >= 2) { // Hartung-Knapp-Sidik-Jonkman: EE escalado y distribución t con k − 1 gl
    const qh = es.reduce((a, e, i) => a + ws[i] * (e.yi - mu) ** 2, 0) / (k - 1); const seh = Math.sqrt(qh / sws); const tc = MATH.tinv(0.05, k - 1);
    Object.assign(res, { hk: true, se: seh, z: mu / seh, tdf: k - 1, lo: mu - tc * seh, hi: mu + tc * seh, p: MATH.tp2(Math.abs(mu / seh), k - 1) });
  }
  if (model === 'random' && k >= 3) { const t = MATH.tinv(0.05, k - 2); const h = t * Math.sqrt(tau2 + res.se * res.se); res.pil = mu - h; res.pih = mu + h; }
  return res;
}
function egger(es) {
  es = es.filter(e => e.ok); const n = es.length; if (n < 3) return null;
  const x = es.map(e => 1 / e.se), y = es.map(e => e.yi / e.se);
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  const sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0); if (sxx === 0) return null;
  const b1 = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / sxx; const b0 = my - b1 * mx;
  const s2 = y.reduce((a, v, i) => a + (v - b0 - b1 * x[i]) ** 2, 0) / (n - 2);
  const seb0 = Math.sqrt(s2 * (1 / n + mx * mx / sxx)); const t = b0 / seb0;
  return { b0, seb0, t, df: n - 2, p: MATH.tp2(Math.abs(t), n - 2), n };
}
function subgroupAnalysis(an, es) {
  const groups = {}; es.filter(e => e.ok).forEach(e => { const g = (e.row.subgroup || '').trim(); if (g) (groups[g] = groups[g] || []).push(e); });
  const names = Object.keys(groups); if (names.length < 2) return null;
  const res = names.map(g => ({ g, r: pool(groups[g], an.model, an.method, an.hk) }));
  const w = res.map(x => 1 / x.r.se ** 2); const sw = w.reduce((a, b) => a + b, 0);
  const m = res.reduce((a, x, i) => a + w[i] * x.r.mu, 0) / sw;
  const Qb = res.reduce((a, x, i) => a + w[i] * (x.r.mu - m) ** 2, 0);
  return { groups: res, Qb, df: names.length - 1, p: MATH.chi2p(Qb, names.length - 1) };
}
function leaveOneOut(an, es) {
  const ok = es.filter(e => e.ok); if (ok.length < 3) return [];
  return ok.map(e => ({ study: e.row.study, r: pool(ok.filter(x => x !== e), an.model, an.method, an.hk) }));
}
const disp = (an, v) => isRatio(an) ? Math.exp(v) : v;
const effTxt = (an, y, lo, hi) => `${nf(disp(an, y))} [${nf(disp(an, lo))}; ${nf(disp(an, hi))}]`;
function analyze(an) {
  const es = effectSizes(an); const P = pool(es, an.model, an.method, an.hk);
  return { es, P, eg: egger(es), sub: subgroupAnalysis(an, es), loo: leaveOneOut(an, es) };
}
function metaSummaryText(an, A) {
  const P = A.P; if (!P) return '';
  const het = P.k > 1 ? `; I² = ${nf(P.I2, 0)} %, τ² = ${nf(P.tau2, 3)}, Q(${P.df}) = ${nf(P.Q, 2)}, ${pf(P.pQ)}` : '';
  return `Para ${an.outcome || 'el desenlace'}, el metaanálisis de ${P.k} estudios${P.n ? ` (${P.n} participantes)` : ''} mediante un modelo de efectos ${P.model === 'random' ? 'aleatorios' : 'fijos'} mostró un ${an.measure} combinado de ${nf(disp(an, P.mu))} (IC 95 %: ${nf(disp(an, P.lo))} a ${nf(disp(an, P.hi))}; ${pf(P.p)}${het})${P.pil != null ? `, con un intervalo de predicción de ${nf(disp(an, P.pil))} a ${nf(disp(an, P.pih))}` : ''}.`;
}

/* ---------- Forest plot ---------- */
function niceTicks(a, b, n = 5) {
  const span = b - a || 1; const step0 = span / n; const mag = 10 ** Math.floor(Math.log10(step0)); const st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => span / x <= n) || mag * 10;
  const out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10)); return out;
}
function forestSVG(an) {
  const A = analyze(an); const ratio = isRatio(an); const es = A.es;
  const lblCols = an.type === 'bin' ? [['Eventos/Total', 'e'], ['Eventos/Total', 'c']] : an.type === 'cont' ? [['Media (DE) n', 'e'], ['Media (DE) n', 'c']] : [];
  const cw = an.type === 'cont' ? 135 : 95; const L = 230 + lblCols.length * cw; const WW = 62, PW = 300, EW = 175;
  const W = L + WW + PW + EW + 10, rh = 22;
  const sub = A.sub; const groups = sub ? sub.groups.map(g => g.g) : [null];
  // filas
  const rows = []; groups.forEach(g => {
    if (g) rows.push({ kind: 'hdr', t: g });
    es.filter(e => !g || (e.row.subgroup || '').trim() === g).forEach(e => rows.push({ kind: 'st', e }));
    if (g) { const gr = sub.groups.find(x => x.g === g).r; rows.push({ kind: 'sub', r: gr, t: `Subtotal (I² = ${nf(gr.I2, 0)} %)` }); }
  });
  if (sub) es.filter(e => !(e.row.subgroup || '').trim()).forEach(e => rows.push({ kind: 'st', e }));
  if (A.P) rows.push({ kind: 'tot', r: A.P });
  const top = 58; const H = top + rows.length * rh + 120;
  // escala
  const vals = []; es.filter(e => e.ok).forEach(e => vals.push(e.lo, e.hi)); if (A.P) vals.push(A.P.lo, A.P.hi); vals.push(0);
  let mn = Math.min(...vals), mx = Math.max(...vals);
  if (ratio) { mn = Math.max(mn, Math.log(0.01)); mx = Math.min(mx, Math.log(100)); }
  const pad = (mx - mn) * .05 || .5; mn -= pad; mx += pad;
  const X = v => L + WW + (Math.max(mn, Math.min(mx, v)) - mn) / (mx - mn) * PW;
  const maxW = A.P ? Math.max(...A.P.weights) : 1;
  const wOf = e => { if (!A.P) return 0; const i = A.P.ids.indexOf(e.row.id); return i > -1 ? A.P.weights[i] : 0; };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>`;
  s += `<text x="10" y="18" font-weight="bold" font-size="13">${xmlEsc(an.outcome || 'Desenlace')} · ${xmlEsc(an.measure)} (${an.model === 'random' ? 'efectos aleatorios, ' + an.method + (an.hk ? ' + HKSJ' : '') : 'efectos fijos'})</text>`;
  s += `<text x="10" y="${top - 10}" font-weight="bold">Estudio</text>`;
  lblCols.forEach(([t, g], i) => { s += `<text x="${230 + i * cw + cw / 2}" y="${top - 24}" text-anchor="middle" font-weight="bold">${xmlEsc(g === 'e' ? (an.labE || 'Intervención') : (an.labC || 'Control'))}</text><text x="${230 + i * cw + cw / 2}" y="${top - 10}" text-anchor="middle" fill="#555" font-size="11">${t}</text>`; });
  s += `<text x="${L + WW / 2}" y="${top - 10}" text-anchor="middle" font-weight="bold">Peso</text><text x="${L + WW + PW / 2}" y="${top - 10}" text-anchor="middle" font-weight="bold">${xmlEsc(an.measure)} [IC 95 %]</text><text x="${L + WW + PW + 10}" y="${top - 10}" font-weight="bold">${xmlEsc(an.measure)} [IC 95 %]</text>`;
  s += `<line x1="10" y1="${top - 4}" x2="${W - 10}" y2="${top - 4}" stroke="#999"/>`;
  rows.forEach((row, i) => {
    const y = top + i * rh + rh / 2;
    if (row.kind === 'hdr') { s += `<text x="10" y="${y + 4}" font-weight="bold" font-style="italic">${xmlEsc(row.t)}</text>`; return; }
    if (row.kind === 'st') {
      const e = row.e; const r = e.row;
      s += `<text x="${row.e.row.subgroup && sub ? 20 : 10}" y="${y + 4}">${xmlEsc(String(r.study || '').slice(0, 32))}</text>`;
      if (an.type === 'bin') { s += `<text x="${230 + cw / 2}" y="${y + 4}" text-anchor="middle">${xmlEsc(`${r.e1 ?? ''}/${r.n1 ?? ''}`)}</text><text x="${230 + cw * 1.5}" y="${y + 4}" text-anchor="middle">${xmlEsc(`${r.e2 ?? ''}/${r.n2 ?? ''}`)}</text>`; }
      if (an.type === 'cont') { s += `<text x="${230 + cw / 2}" y="${y + 4}" text-anchor="middle" font-size="11">${xmlEsc(`${dv(r.m1)} (${dv(r.sd1)}) ${r.n1 ?? ''}`)}</text><text x="${230 + cw * 1.5}" y="${y + 4}" text-anchor="middle" font-size="11">${xmlEsc(`${dv(r.m2)} (${dv(r.sd2)}) ${r.n2 ?? ''}`)}</text>`; }
      if (!e.ok) { s += `<text x="${L + WW + 10}" y="${y + 4}" fill="#999" font-size="11">${xmlEsc(e.err)}</text>`; return; }
      const w = wOf(e); const sz = 4 + 10 * Math.sqrt(w / maxW);
      s += `<text x="${L + WW / 2}" y="${y + 4}" text-anchor="middle">${nf(w, 1)}%</text>`;
      s += `<line x1="${X(e.lo)}" y1="${y}" x2="${X(e.hi)}" y2="${y}" stroke="#333"/>`;
      if (e.lo < mn) s += `<path d="M${X(mn)},${y} l6,-4 v8 z" fill="#333"/>`; if (e.hi > mx) s += `<path d="M${X(mx)},${y} l-6,-4 v8 z" fill="#333"/>`;
      s += `<rect x="${X(e.yi) - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" fill="#4f46e5"/>`;
      s += `<text x="${L + WW + PW + 10}" y="${y + 4}">${effTxt(an, e.yi, e.lo, e.hi)}</text>`;
      return;
    }
    const r = row.r; const tot = row.kind === 'tot';
    s += `<text x="10" y="${y + 4}" font-weight="bold">${xmlEsc(tot ? `Total (${an.model === 'random' ? 'efectos aleatorios' : 'efectos fijos'})` : row.t)}</text>`;
    if (tot && r.n) s += `<text x="${L - 6}" y="${y + 4}" text-anchor="end" fill="#555" font-size="11">n = ${r.n}</text>`;
    s += `<text x="${L + WW / 2}" y="${y + 4}" text-anchor="middle" font-weight="bold">${tot ? '100%' : ''}</text>`;
    s += `<polygon points="${X(r.lo)},${y} ${X(r.mu)},${y - 7} ${X(r.hi)},${y} ${X(r.mu)},${y + 7}" fill="${tot ? '#111827' : '#6b7280'}"/>`;
    s += `<text x="${L + WW + PW + 10}" y="${y + 4}" font-weight="bold">${effTxt(an, r.mu, r.lo, r.hi)}</text>`;
    if (tot && r.pil != null) { const yy = y + 12; s += `<line x1="${X(r.pil)}" y1="${yy}" x2="${X(r.pih)}" y2="${yy}" stroke="#b91c1c" stroke-width="2"/><text x="${L + WW + PW + 10}" y="${yy + 4}" fill="#b91c1c" font-size="10">IP: ${nf(disp(an, r.pil))}; ${nf(disp(an, r.pih))}</text>`; }
  });
  const yb = top + rows.length * rh + 18;
  const nullX = X(0);
  s += `<line x1="${nullX}" y1="${top - 2}" x2="${nullX}" y2="${yb - 8}" stroke="#555" stroke-dasharray="0"/>`;
  if (A.P) s += `<line x1="${X(A.P.mu)}" y1="${top - 2}" x2="${X(A.P.mu)}" y2="${yb - 8}" stroke="#888" stroke-dasharray="3,3"/>`;
  s += `<line x1="${L + WW}" y1="${yb - 8}" x2="${L + WW + PW}" y2="${yb - 8}" stroke="#333"/>`;
  const ticks = ratio ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].map(Math.log).filter(v => v >= mn && v <= mx) : niceTicks(mn, mx);
  ticks.forEach(t => { s += `<line x1="${X(t)}" y1="${yb - 8}" x2="${X(t)}" y2="${yb - 3}" stroke="#333"/><text x="${X(t)}" y="${yb + 9}" text-anchor="middle" font-size="11">${nf(disp(an, t), ratio && Math.exp(t) < 1 ? 2 : (ratio ? 0 : (Math.abs(t) < 10 ? 1 : 0)))}</text>`; });
  s += `<text x="${nullX - 6}" y="${yb + 26}" text-anchor="end" font-size="11" fill="#333">← ${xmlEsc(an.favL || 'A favor de intervención')}</text><text x="${nullX + 6}" y="${yb + 26}" font-size="11" fill="#333">${xmlEsc(an.favR || 'A favor de control')} →</text>`;
  if (A.P) {
    const P = A.P; let ty = yb + 48;
    if (P.k > 1) { s += `<text x="10" y="${ty}" font-size="11">Heterogeneidad: τ² = ${nf(P.tau2, 3)}; Q = ${nf(P.Q)}, gl = ${P.df} (${esc(pf(P.pQ))}); I² = ${nf(P.I2, 0)} %</text>`; ty += 16; }
    s += `<text x="10" y="${ty}" font-size="11">Prueba de efecto global: Z = ${nf(P.z)} (${esc(pf(P.p))})</text>`; ty += 16;
    if (sub) s += `<text x="10" y="${ty}" font-size="11">Diferencias entre subgrupos: Q = ${nf(sub.Qb)}, gl = ${sub.df} (${esc(pf(sub.p))})</text>`;
  }
  return s + '</svg>';
}

/* ---------- Funnel plot ---------- */
function funnelSVG(an) {
  const A = analyze(an); const es = A.es.filter(e => e.ok); const ratio = isRatio(an);
  const W = 560, H = 400, L = 60, T = 36, PW = 470, PH = 300;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>`;
  s += `<text x="10" y="20" font-weight="bold" font-size="13">Gráfico de embudo · ${xmlEsc(an.outcome || '')} (${xmlEsc(an.measure)})</text>`;
  if (!A.P || es.length < 2) return s + `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#888">Se necesitan al menos 2 estudios</text></svg>`;
  const mu = A.P.mu; const maxSe = Math.max(...es.map(e => e.se)) * 1.1;
  const xs = es.map(e => e.yi).concat([mu - 1.96 * maxSe, mu + 1.96 * maxSe]);
  let mn = Math.min(...xs), mx = Math.max(...xs); const pad = (mx - mn) * .05; mn -= pad; mx += pad;
  const X = v => L + (v - mn) / (mx - mn) * PW, Y = se => T + se / maxSe * PH;
  s += `<polygon points="${X(mu)},${Y(0)} ${X(mu - 1.96 * maxSe)},${Y(maxSe)} ${X(mu + 1.96 * maxSe)},${Y(maxSe)}" fill="#f3f4f6" stroke="#9ca3af" stroke-dasharray="4,3"/>`;
  s += `<line x1="${X(mu)}" y1="${Y(0)}" x2="${X(mu)}" y2="${Y(maxSe)}" stroke="#374151"/>`;
  const nullV = 0; if (nullV > mn && nullV < mx) s += `<line x1="${X(nullV)}" y1="${Y(0)}" x2="${X(nullV)}" y2="${Y(maxSe)}" stroke="#9ca3af" stroke-dasharray="2,2"/>`;
  es.forEach(e => s += `<circle cx="${X(e.yi)}" cy="${Y(e.se)}" r="5" fill="#4f46e5" fill-opacity=".8" stroke="#fff"/>`);
  s += `<line x1="${L}" y1="${T + PH}" x2="${L + PW}" y2="${T + PH}" stroke="#333"/><line x1="${L}" y1="${T}" x2="${L}" y2="${T + PH}" stroke="#333"/>`;
  const ticks = ratio ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].map(Math.log).filter(v => v >= mn && v <= mx) : niceTicks(mn, mx);
  ticks.forEach(t => s += `<line x1="${X(t)}" y1="${T + PH}" x2="${X(t)}" y2="${T + PH + 5}" stroke="#333"/><text x="${X(t)}" y="${T + PH + 18}" text-anchor="middle" font-size="11">${nf(disp(an, t), ratio && Math.exp(t) < 1 ? 2 : 1)}</text>`);
  niceTicks(0, maxSe, 4).forEach(t => s += `<line x1="${L - 5}" y1="${Y(t)}" x2="${L}" y2="${Y(t)}" stroke="#333"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" font-size="11">${nf(t, 2)}</text>`);
  s += `<text x="${L + PW / 2}" y="${H - 18}" text-anchor="middle">${xmlEsc(an.measure)}${ratio ? ' (escala logarítmica)' : ''}</text><text transform="translate(16 ${T + PH / 2}) rotate(-90)" text-anchor="middle">Error estándar</text>`;
  const eg = A.eg; if (eg) s += `<text x="${L + PW}" y="${T + 14}" text-anchor="end" font-size="11">Egger: intercepto = ${nf(eg.b0)}, ${esc(pf(eg.p))}${eg.n < 10 ? ' (k &lt; 10: interpretar con cautela)' : ''}</text>`;
  return s + '</svg>';
}

/* ---------- SWiM: dirección del efecto ---------- */
const SWIM_SYM = { up: '▲', down: '▼', none: '◄►' };
const SWIM_LBL = { up: 'Beneficio', down: 'Perjuicio', none: 'Sin cambio / mixto' };
function swimRows() {
  const sw = S.swim; const inc = includedRecords();
  const head = ['Estudio', 'Diseño', 'n', 'Riesgo de sesgo', ...sw.outcomes.map(o => o.name)];
  const rows = inc.map(r => [studyLabel(r), (r.extraction || {}).diseno || '', (sw.n || {})[r.id] || '', r.rob && r.rob.overall ? OVERALL_LBL[r.rob.overall].split(' /')[0] : '—', ...sw.outcomes.map(o => SWIM_SYM[((sw.cells || {})[r.id] || {})[o.id]] || '')]);
  const sum = ['Resumen (▲/total; prueba de signos)', '', '', '', ...sw.outcomes.map(o => { const v = inc.map(r => ((sw.cells || {})[r.id] || {})[o.id]).filter(Boolean); const up = v.filter(x => x === 'up').length, dn = v.filter(x => x === 'down').length; return v.length ? `${up}/${v.length}; ${pf(MATH.signTest(up, up + dn))}` : ''; })];
  return [head, ...rows, sum];
}

/* ---------- Kappa de Cohen ---------- */
function kappaStats(stage) {
  const pool_ = screenPool(stage).filter(r => { const v = (r.votes || {})[stage] || {}; return v[0] && v[1]; });
  const n = pool_.length; if (!n) return { n: 0 };
  const cats = [...new Set(pool_.flatMap(r => [r.votes[stage][0], r.votes[stage][1]]))];
  const agree = pool_.filter(r => r.votes[stage][0] === r.votes[stage][1]).length; const po = agree / n;
  const pe = cats.reduce((a, c) => a + (pool_.filter(r => r.votes[stage][0] === c).length / n) * (pool_.filter(r => r.votes[stage][1] === c).length / n), 0);
  const kappa = pe >= 1 ? 1 : (po - pe) / (1 - pe);
  const lbl = kappa < 0 ? 'pobre' : kappa <= .2 ? 'leve' : kappa <= .4 ? 'aceptable' : kappa <= .6 ? 'moderado' : kappa <= .8 ? 'sustancial' : 'casi perfecto';
  return { n, agree, po, pe, kappa, lbl, conflicts: pool_.filter(r => isConflict(r, stage)).length };
}
function isConflict(r, k) { const v = (r.votes || {})[k] || {}; return !!(v[0] && v[1] && v[0] !== v[1] && !(r.res && r.res[k])); }
function resolveVotes(r, k) {
  if (r.res && r.res[k]) return;
  const v = (r.votes || {})[k] || {}; const rs = (r.votes || {})[k + 'Reason'] || {};
  if (!(v[0] && v[1]) && r.pre && r.pre[k]) return; // decisión previa al modo dual: se mantiene hasta que vote el segundo revisor
  if (v[0] && v[1] && v[0] === v[1]) { r[k] = v[0]; if (k === 'ft' && v[0] === 'exclude') r.ftReason = rs[0] || rs[1] || ''; }
  else r[k] = null;
  if (k === 'ta') { if (r.ta !== 'include') r.ft = null; else if (((r.votes || {}).ft || {})[0]) resolveVotes(r, 'ft'); }
}
function setVote(r, k, A, d, reason) {
  r.votes = r.votes || {}; r.votes[k] = r.votes[k] || {};
  if (d) r.votes[k][A] = d; else delete r.votes[k][A];
  if (k === 'ta') delete r.auto; // una decisión humana sustituye al cierre automático
  if (k === 'ft') { r.votes.ftReason = r.votes.ftReason || {}; r.votes.ftReason[A] = reason || ''; }
  if (r.res && r.res[k] && !d) delete r.res[k];
  resolveVotes(r, k);
}
