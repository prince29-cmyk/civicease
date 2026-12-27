// Run: node tests/core.test.js
// Checks the hand-checked scheme rules in core.js against typical people.
require('../core.js');
require('../match.js');
const {SCHEMES, DOCS, PLACES} = globalThis.CivicCore;
const {derive} = globalThis.CivicMatch;

const base = {name: '', age: 0, g: '', mar: 'single', tn: true, rural: true, inc: null, fam: null, ration: 'none', cat: 'gen', occ: '', dis: 'none',
  land: false, pucca: false, lpg: false, tax: false, epf: false, preg: false, dau: false, exsvc: false, gs: false, fg: false};
const P = o => derive({...base, ...o});
const matches = p => SCHEMES.filter(s => s.t(p)).map(s => s.id);

const cases = [
  ['empty form matches nothing', P({}), {none: true}],
  ['farmer, 45, owns land, ₹1 lakh, PHH, village', P({age: 45, g: 'm', mar: 'married', occ: 'farmer', land: true, inc: 100000, ration: 'phh', lpg: true}),
    {has: ['pmkisan', 'pmfby', 'kcc', 'cmchis', 'pmjjby', 'pmsby', 'eshram'], check: ['pmjay', 'pmayg', 'vetriveedu'], not: ['mut', 'pmuy', 'apy']}],
  ['farmer who pays income tax gets no PM-KISAN', P({age: 45, occ: 'farmer', land: true, tax: true, inc: 900000}), {not: ['pmkisan', 'apy', 'eshram']}],
  ['tenant farmer without land gets crop insurance but not PM-KISAN', P({age: 40, occ: 'farmer', inc: 90000}), {has: ['pmfby', 'kcc'], not: ['pmkisan']}],
  ['woman, 35, ₹1.5 lakh, no LPG, PHH', P({age: 35, g: 'f', mar: 'married', inc: 150000, ration: 'phh', occ: 'homemaker'}),
    {has: ['mut', 'pmuy', 'freebus', 'apy', 'eshram'], check: ['cmchis']}],
  ['woman under 21 gets no Magalir Urimai Thogai', P({age: 20, g: 'f', inc: 100000}), {not: ['mut']}],
  ['woman with ₹2.5 lakh income gets no Magalir Urimai Thogai', P({age: 30, g: 'f', inc: 250000}), {not: ['mut']}],
  ['CMCHIS: ₹1.2 lakh is eligible now, ₹2 lakh needs the 2027 limit, ₹3 lakh is out', null, {custom: () =>
    !!SCHEMES.find(s => s.id === 'cmchis').t(P({inc: 120000})) && !SCHEMES.find(s => s.id === 'cmchis').t(P({inc: 120000})).check &&
    SCHEMES.find(s => s.id === 'cmchis').t(P({inc: 200000})).check === true && !SCHEMES.find(s => s.id === 'cmchis').t(P({inc: 300000}))}],
  ['CMCHIS: a disabled member removes the income limit', P({inc: 600000, dis: '40', age: 30}), {has: ['cmchis', 'udid', 'freebus'], not: ['dispen']}],
  ['pregnant woman, 24', P({age: 24, g: 'f', preg: true, inc: 80000}), {has: ['mrmbs', 'pmmvy']}],
  ['pregnant at 18 is too young for maternity benefits', P({age: 18, g: 'f', preg: true}), {not: ['mrmbs', 'pmmvy']}],
  ['girl student from government school', P({age: 19, g: 'f', occ: 'student', gs: true, cat: 'sc', inc: 120000}), {has: ['pudhumai', 'postmatric', 'naan'], not: ['pudhalvan']}],
  ['boy student from government school, first graduate', P({age: 18, g: 'm', occ: 'student', gs: true, fg: true, inc: 200000}), {has: ['pudhalvan', 'firstgrad', 'naan'], not: ['pudhumai', 'postmatric']}],
  ['general-category student gets no post-matric scholarship', P({age: 19, occ: 'student', cat: 'gen', inc: 100000}), {not: ['postmatric']}],
  ['widow, 62, low income', P({age: 62, g: 'f', mar: 'widow', inc: 50000}), {has: ['oap', 'widow', 'mut', 'cmchis']}],
  ['widower gets no widow pension', P({age: 62, g: 'm', mar: 'widow', inc: 50000}), {has: ['oap'], not: ['widow']}],
  ['80% disability, low income', P({age: 30, dis: '80', inc: 60000}), {has: ['dispen', 'udid']}],
  ['40% disability needs checking for the pension', P({age: 30, dis: '40', ration: 'aay'}), {check: ['dispen']}],
  ['street vendor', P({age: 30, occ: 'vendor', inc: 96000}), {has: ['svanidhi', 'mudra', 'pmsym', 'eshram']}],
  ['artisan', P({age: 40, occ: 'artisan', inc: 150000}), {check: ['vishwakarma'], has: ['mudra', 'pmegp', 'pmsym']}],
  ['woman starting a business, 30', P({age: 30, g: 'f', occ: 'business', inc: 300000}), {has: ['standup', 'mudra', 'pmegp'], check: ['needs']}],
  ['NEEDS: general-category man aged 40 is over the 35 limit', P({age: 40, g: 'm', occ: 'business'}), {not: ['needs']}],
  ['NEEDS: BC man aged 40 is within the 45 limit', P({age: 40, g: 'm', occ: 'business', cat: 'bc'}), {check: ['needs']}],
  ['70+ gets Ayushman Bharat regardless of income', P({age: 72, inc: 900000, tax: true}), {has: ['pmjay'], not: ['pmsby']}],
  ['Atal Pension: 41 is too old', P({age: 41}), {not: ['apy']}],
  ['city resident without a house, ₹5 lakh', P({age: 32, rural: false, inc: 500000}), {has: ['pmayu'], not: ['pmayg', 'vetriveedu']}],
  ['outside Tamil Nadu: no TN schemes', P({age: 35, g: 'f', tn: false, inc: 100000}), {not: ['mut', 'freebus', 'cmchis', 'vetriveedu']}],
  ['job seeker aged 22', P({age: 22, occ: 'unemployed', inc: 300000}), {check: ['pmis'], has: ['naan', 'pmegp']}],
  ['every scheme has documents, a place and Tamil text that exist', null, {custom: () =>
    SCHEMES.every(s => s.id && s.ta && s.b.en && s.b.ta && PLACES[s.w] && s.d.every(d => DOCS[d]) && /^https:\/\//.test(s.u))}],
  ['scheme ids are unique', null, {custom: () => new Set(SCHEMES.map(s => s.id)).size === SCHEMES.length}],
];

let pass = 0, fail = 0;
for (const [name, p, want] of cases) {
  const errs = [];
  if (want.custom) { if (!want.custom()) errs.push('custom check failed'); }
  else {
    const got = matches(p);
    if (want.none && got.length) errs.push(`expected no matches, got ${got.join(', ')}`);
    for (const id of want.has || []) { const r = SCHEMES.find(s => s.id === id).t(p); if (!r) errs.push(`missing ${id}`); else if (r.check) errs.push(`${id} should be a firm match, not "check"`); }
    for (const id of want.check || []) { const r = SCHEMES.find(s => s.id === id).t(p); if (!r || !r.check) errs.push(`${id} should be "check the list"`); }
    for (const id of want.not || []) if (got.includes(id)) errs.push(`should not match ${id}`);
  }
  if (errs.length) { fail++; console.log(`FAIL: ${name}\n   ${errs.join('; ')}`); } else pass++;
}
console.log(`\n${pass}/${cases.length} scheme rule checks passed`);
process.exit(fail ? 1 : 0);
