// Prints N synthetic profiles with their real eligibility (from core.js), one JSON per line.
// Used only by `python server.py --seed N` to make demo data for the dashboard.
require('../core.js');
require('../match.js');
require('../parser.js');
const {SCHEMES} = globalThis.CivicCore;
const {derive, core} = globalThis.CivicMatch;
const DIST = globalThis.CivicParse.DISTRICTS.map(d => d.k);

let seed = 11;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (arr, w) => { if (!w) return arr[Math.floor(rnd() * arr.length)]; let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < arr.length; i++) if ((r -= w[i]) < 0) return arr[i]; return arr[arr.length - 1]; };

const n = +process.argv[2] || 500;
// Rough district weights so bigger districts have more records (made up for the demo).
const dw = DIST.map(d => ({chennai: 6, coimbatore: 4, madurai: 3.5, tiruchirappalli: 3, salem: 3.2, tiruppur: 2.6, vellore: 2.5, tirunelveli: 2.4, erode: 2.3}[d] || 1.5));
const OCC = ['farmer', 'agrilab', 'fisher', 'labour', 'domestic', 'vendor', 'artisan', 'business', 'private', 'govt', 'student', 'homemaker', 'unemployed', 'retired'];
const OW = [14, 12, 3, 14, 5, 5, 5, 7, 8, 3, 10, 8, 4, 2];
const out = [];
for (let i = 0; i < n; i++) {
  const dist = pick(DIST, dw);
  const occ = pick(OCC, OW);
  const age = occ === 'student' ? 17 + Math.floor(rnd() * 7) : occ === 'retired' ? 60 + Math.floor(rnd() * 20) : 20 + Math.floor(rnd() * 50);
  const g = pick(['f', 'm', 't'], [49, 50, 1]);
  const rural = !['chennai'].includes(dist) && rnd() < 0.6;
  const inc = Math.round((occ === 'govt' || occ === 'private' ? 180000 + rnd() * 600000 : 30000 + rnd() * 250000) / 1000) * 1000;
  const p = derive({name: '', age, g, mar: age > 24 && rnd() < 0.75 ? (g === 'f' && age > 55 && rnd() < 0.3 ? 'widow' : 'married') : 'single', tn: true, rural,
    inc, fam: 4, ration: inc < 120000 ? pick(['phh', 'aay'], [8, 2]) : pick(['nphh', 'phh'], [7, 3]), cat: pick(['gen', 'bc', 'mbc', 'sc', 'st', 'min'], [10, 38, 22, 20, 2, 8]),
    occ, dis: rnd() < 0.05 ? '40' : 'none', land: occ === 'farmer' && rnd() < 0.7, pucca: rnd() < 0.45, lpg: rnd() < 0.8, tax: inc > 700000, epf: occ === 'private' && rnd() < 0.6,
    preg: g === 'f' && age < 35 && rnd() < 0.08, dau: rnd() < 0.15, exsvc: rnd() < 0.02, gs: occ === 'student' && rnd() < 0.6, fg: occ === 'student' && rnd() < 0.4});
  const eligible = core(p, SCHEMES).filter(x => x.r).map(x => x.s.id);
  const band = age < 18 ? '0-17' : age < 30 ? '18-29' : age < 45 ? '30-44' : age < 60 ? '45-59' : '60+';
  out.push(JSON.stringify({dist, age: band, g, cat: p.cat, area: rural ? 'rural' : 'urban', occ, inc: inc <= 120000 ? 'low' : inc <= 300000 ? 'mid' : 'high', eligible, applied: [], nat: 0}));
}
process.stdout.write(out.join('\n') + '\n');
