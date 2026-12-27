// Run: node tests/match.test.js
// Checks national-list matching, "answer this to see more", "almost a match" and the checklist.
require('../core.js');
require('../match.js');
const fs = require('fs'), path = require('path');
const {SCHEMES} = globalThis.CivicCore;
const {derive, fit, unlocks, nearMisses, checklist, core} = globalThis.CivicMatch;

// The generated national list, if present
let BIG = [];
const js = path.join(__dirname, '..', 'schemes.js');
if (fs.existsSync(js)) { const w = {}; new Function('window', fs.readFileSync(js, 'utf8'))(w); BIG = w.SCHEMES || []; }

const base = {name: '', age: 0, g: '', mar: 'single', tn: true, rural: true, inc: null, fam: null, ration: 'none', cat: 'gen', occ: '', dis: 'none',
  land: false, pucca: false, lpg: false, tax: false, epf: false, preg: false, dau: false, exsvc: false, gs: false, fg: false};
const P = o => derive({...base, ...o});

const checks = [
  ['tags are requirements: a women-only scheme does not match a man', () => !fit({lv: 'c', g: 'f', oc: ['farmer']}, P({g: 'm', occ: 'farmer'}))],
  ['a women-only farmer scheme matches a woman farmer', () => !!fit({lv: 'c', g: 'f', oc: ['farmer']}, P({g: 'f', occ: 'farmer'}))],
  ['an age-only tag is too weak to show', () => !fit({lv: 'c', a0: 18, a1: 60}, P({age: 30}))],
  ['a Tamil Nadu scheme needs a Tamil Nadu resident', () => !fit({lv: 'tn', oc: ['fisher']}, P({occ: 'fisher', tn: false})) && !!fit({lv: 'tn', oc: ['fisher']}, P({occ: 'fisher'}))],
  ['schemes for organisations never match', () => !fit({lv: 'c', niche: 1, oc: ['farmer']}, P({occ: 'farmer'}))],
  ['income limit is respected', () => !fit({lv: 'c', inc: 100000, oc: ['labour']}, P({occ: 'labour', inc: 150000})) && !!fit({lv: 'c', inc: 100000, oc: ['labour']}, P({occ: 'labour', inc: 90000}))],
  ['unanswered income would unlock more schemes for a farmer', () => unlocks(P({age: 45, occ: 'farmer'}), SCHEMES, BIG).some(u => u.field === 'inc' && u.extra > 0)],
  ['answered fields are not offered as unlocks', () => !unlocks(P({age: 45, g: 'm', occ: 'farmer', inc: 100000}), SCHEMES, BIG).length],
  ['near miss: owning a pucca house is what blocks PM Awas Yojana', () => nearMisses(P({age: 40, inc: 150000, pucca: true, ration: 'phh'}), SCHEMES).some(n => n.s.id === 'pmayg' && n.change.field === 'pucca')],
  ['near miss: income just above the CMCHIS limit', () => nearMisses(P({age: 40, inc: 300000}), SCHEMES).some(n => n.s.id === 'cmchis' && n.change.field === 'inc' && n.change.value === 250000)],
  ['near miss: farmer without land is told about PM-KISAN', () => nearMisses(P({age: 40, occ: 'farmer', inc: 100000}), SCHEMES).some(n => n.s.id === 'pmkisan' && n.change.field === 'land')],
  ['checklist merges documents and counts schemes', () => {
    const m = core(P({age: 45, occ: 'farmer', land: true, inc: 100000, ration: 'phh'}), SCHEMES).filter(x => x.r);
    const c = checklist(m);
    const aadhaar = c.docs.find(d => d.key === 'aadhaar');
    return aadhaar && aadhaar.list.length >= 5 && c.docs[0].list.length >= c.docs[c.docs.length - 1].list.length && c.places.length >= 2;
  }],
  ['national list loads and has central and Tamil Nadu schemes', () => BIG.length > 700 && BIG.some(s => s.lv === 'tn') && BIG.some(s => s.lv === 'c')],
  ['a farmer matches some national-list schemes, an empty profile none', () => BIG.filter(s => fit(s, P({age: 45, occ: 'farmer', inc: 100000, ration: 'phh'}))).length > 10 && !BIG.some(s => fit(s, P({})))],
];

let pass = 0;
for (const [name, fn] of checks) { let ok = false; try { ok = fn(); } catch (e) { console.log(e); } if (ok) pass++; else console.log(`FAIL: ${name}`); }
console.log(`\n${pass}/${checks.length} matching checks passed`);
process.exit(pass === checks.length ? 0 : 1);
