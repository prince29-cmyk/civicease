/* CivicEase matching: pure functions, no page access. Used by index.html, tested by tests/match.test.js.
   A profile p has: name, age (0 = unknown), g ('', f, m, t), mar, tn (bool), rural (bool), inc (null = unknown),
   fam, ration, cat, occ, dis, and the flags land, pucca, lpg, tax, epf, preg, dau, exsvc, gs, fg. */
(function (root) {
  const UNORG = ['agrilab', 'labour', 'domestic', 'vendor', 'artisan', 'fisher'];
  const OCCS = ['farmer', 'agrilab', 'fisher', 'labour', 'domestic', 'vendor', 'artisan', 'business', 'private', 'govt', 'student', 'homemaker', 'unemployed', 'retired'];

  // Fields worked out from the others.
  function derive(p) {
    return {...p, bpl: p.ration === 'phh' || p.ration === 'aay', low: p.inc != null && p.inc <= 120000, unorg: UNORG.includes(p.occ)};
  }
  const by = (s, p) => s.byFn ? s.byFn(p) : s.by;

  // Hand-checked schemes: [{s, r}] where r is null or {why, check}.
  function core(p, schemes) {
    return schemes.map(s => ({s, r: s.t(p), by: by(s, p)}));
  }

  /* National-list scheme against a profile, using the tags build.py wrote. Every tag is a requirement.
     Returns {why: [[code, ...args]], sc} or null. Age or income alone is too weak a match. */
  function fit(s, p) {
    if (s.niche || (s.lv === 'tn' && !p.tn)) return null;
    const why = []; let sc = 0;
    const add = (pts, ...code) => { sc += pts; why.push(code); };
    if (s.tr) { if (p.g !== 't') return null; add(3, 'tr'); }
    if (s.g === 'f') { if (p.g !== 'f') return null; add(2, 'g'); }
    if (s.a0 != null || s.a1 != null) { if (!p.age || (s.a0 != null && p.age < s.a0) || (s.a1 != null && p.age > s.a1)) return null; add(1, 'age', s.a0, s.a1); }
    if (s.inc) { if (p.inc == null || p.inc > s.inc) return null; add(1, 'inc', s.inc); }
    if (s.cs) { if (!s.cs.includes(p.cat)) return null; add(2, 'cs'); }
    if (s.oc) { if (!s.oc.includes(p.occ)) return null; add(3, 'oc', p.occ); }
    if (s.dis) { if (p.dis === 'none') return null; add(3, 'dis'); }
    if (s.wid) { if (!['widow', 'sep'].includes(p.mar)) return null; add(3, 'wid'); }
    if (s.preg) { if (!p.preg) return null; add(3, 'preg'); }
    if (s.dau) { if (!p.dau) return null; add(2, 'dau'); }
    if (s.bpl) { if (!(p.bpl || p.low)) return null; add(1, 'bpl'); }
    if (s.ex) { if (!p.exsvc) return null; add(3, 'ex'); }
    return sc >= 2 ? {why, sc} : null;
  }

  function count(p, schemes, big) {
    let n = 0;
    for (const s of schemes) if (s.t(p)) n++;
    for (const s of big) if (fit(s, p)) n++;
    return n;
  }

  /* "Answer this to see more": for each unanswered key question, the most extra schemes any answer could add. */
  const TRY = {
    age: [19, 23, 30, 45, 62, 72],
    g: ['f', 'm', 't'],
    occ: OCCS,
    inc: [0, 60000, 100000, 150000, 240000, 500000],
  };
  const missing = p => ({age: !p.age, g: !p.g, occ: !p.occ, inc: p.inc == null});
  function unlocks(p, schemes, big) {
    const base = count(p, schemes, big), out = [];
    for (const [field, vals] of Object.entries(TRY)) {
      if (!missing(p)[field]) continue;
      let best = 0;
      for (const v of vals) best = Math.max(best, count(derive({...p, [field]: v}), schemes, big) - base);
      if (best > 0) out.push({field, extra: best});
    }
    return out.sort((a, b) => b.extra - a.extra);
  }

  /* "Almost a match": hand-checked schemes that one different answer would unlock. */
  const FLIPS = [['land', true, p => p.occ === 'farmer'], ['pucca', false], ['lpg', false], ['tax', false], ['epf', false],
                 ['gs', true, p => p.occ === 'student'], ['fg', true, p => p.occ === 'student'], ['ration', 'phh']];
  const INC_STEPS = [250000, 200000, 180000, 120000, 100000];
  function nearMisses(p, schemes, limit = 6) {
    const out = [];
    for (const s of schemes) {
      if (s.t(p)) continue;
      let change = null;
      for (const [field, v, when] of FLIPS) {
        if (p[field] === v || (when && !when(p))) continue;
        if (s.t(derive({...p, [field]: v}))) { change = {field, value: v}; break; }
      }
      if (!change && p.inc != null) {
        for (const v of INC_STEPS) if (v < p.inc && s.t(derive({...p, inc: v}))) { change = {field: 'inc', value: v}; break; }
      }
      if (change) out.push({s, change});
      if (out.length >= limit) break;
    }
    return out;
  }

  /* Documents and places for the matched hand-checked schemes. */
  function checklist(matched) {
    const docs = new Map(), places = new Map();
    for (const {s} of matched) {
      for (const d of s.d) docs.set(d, [...(docs.get(d) || []), s]);
      places.set(s.w, [...(places.get(s.w) || []), s]);
    }
    return {
      docs: [...docs.entries()].sort((a, b) => b[1].length - a[1].length).map(([key, list]) => ({key, list})),
      places: [...places.entries()].map(([key, list]) => ({key, list})),
    };
  }

  root.CivicMatch = {derive, core, fit, count, unlocks, nearMisses, checklist, OCCS, UNORG};
})(typeof window !== 'undefined' ? window : globalThis);
