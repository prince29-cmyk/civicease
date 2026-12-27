// Run: node tests/parse.test.js
// Each case lists the fields the parser must get right. A field set to null must NOT be filled.
require('../parser.js');
const {parse} = globalThis.CivicParse;

const cases = [
  ['My name is Ramu. Age 45. I am a farmer with my own land. Income 1 lakh a year. I live in a village.',
    {name: 'Ramu', age: '45', occ: 'farmer', land: true, inc: '100000', area: 'rural'}],
  ['என் பெயர் ராமு. வயது 45. நான் விவசாயி. வருமானம் வருடம் 1 லட்சம்.',
    {name: 'ராமு', age: '45', occ: 'farmer', inc: '100000'}],
  ['என் பேர் முருகன். எனக்கு நாற்பத்தைந்து வயசு. விவசாயம் பண்றேன். வருஷத்துக்கு ஒன்றரை லட்சம் வருமானம்.',
    {name: 'முருகன்', age: '45', occ: 'farmer', inc: '150000'}],
  ['I am Lakshmi, 34 years old, a widow. I work as a daily wage labourer and earn 300 rupees a day. We are 3 people. We have a PHH card.',
    {name: 'Lakshmi', age: '34', mar: 'widow', gender: 'f', occ: 'labour', inc: '90000', fam: '3', ration: 'phh'}],
  ['I am a 19 year old girl studying in college. I studied in government school. Family income is 1,20,000. I am SC.',
    {age: '19', gender: 'f', occ: 'student', gs: true, inc: '120000', cat: 'sc', name: null}],
  ['My wife and 2 kids live with me in Madurai. I run a small tea shop. Monthly income around 15 thousand.',
    {gender: 'm', mar: 'married', fam: '4', state: 'tn', occ: 'business', inc: '180000'}],
  ['நான் ஒரு பெண். கணவர் இறந்துவிட்டார். வயது 62. மாதம் 5000 ரூபாய் வருமானம். குடிசை வீட்டில் வசிக்கிறேன்.',
    {gender: 'f', mar: 'widow', age: '62', inc: '60000', pucca: false}],
  ['I am forty two years old, a fisherman from Thoothukudi, earning about two lakh fifty thousand per year. I do not have a gas connection.',
    {age: '42', occ: 'fisher', state: 'tn', inc: '250000', lpg: false}],
  ['Age 70. Retired. My daughter is 8 years old.',
    {age: '70', occ: 'retired', dau: true}],
  ['My daughter is 8 years old and I am 36.',
    {age: '36', dau: true}],
  ['I am 28 and pregnant, a housewife. My husband earns 12000 per month.',
    {age: '28', preg: true, gender: 'f', occ: 'homemaker', mar: 'married', inc: '144000', name: null}],
  ['I am unemployed, looking for a government job. I am 23. I am the first graduate in my family.',
    {occ: 'unemployed', age: '23', fg: true, name: null}],
  ['நான் தையல் வேலை செய்கிறேன். வயது 38. மாத வருமானம் பத்தாயிரம். எம்பிசி.',
    {occ: 'artisan', age: '38', inc: '120000', cat: 'mbc'}],
  ['I have 80 percent disability and I am 30 years old. No income.',
    {dis: '80', age: '30', inc: '0'}],
  ['I am an ex-serviceman, 55, living in a town in Coimbatore, own a concrete house, pay income tax.',
    {exsvc: true, age: '55', area: 'urban', state: 'tn', pucca: true, tax: true}],
  ['Street vendor selling vegetables, income 8000 a month, 4 members in family, BC community.',
    {occ: 'vendor', inc: '96000', fam: '4', cat: 'bc'}],
  ['எனக்கு சொந்த நிலம் இல்லை. குத்தகை விவசாயம். கேஸ் இல்லை. அந்தியோதயா கார்டு இருக்கு.',
    {land: false, occ: 'farmer', lpg: false, ration: 'aay'}],
  ['I am a transgender person aged 27 from Chennai.',
    {gender: 't', age: '27', state: 'tn'}],
  ['My name is Priya Devi and I am 21.',
    {name: 'Priya Devi', age: '21'}],
  ['I live in Bangalore, Karnataka.',
    {state: 'other'}],
  ['I am a construction worker. I have EPF. Salary 18k per month.',
    {occ: 'labour', epf: true, inc: '216000'}],
  ['I am Kumar from Salem.',
    {name: 'Kumar', state: 'tn'}],
  ['I am a farmer.',
    {occ: 'farmer', name: null}],
  ['நான் ஒரு கல்லூரி மாணவி. வயது பத்தொன்பது.',
    {occ: 'student', age: '19', gender: 'f'}],
  ['I took a loan of 2 lakh. My income is 60000 a year.',
    {inc: '60000'}],
  ['ஆண்டுக்கு 2 லட்சம் வருமானம். நான் ஆண். கிராமத்தில் வசிக்கிறேன்.',
    {inc: '200000', gender: 'm', area: 'rural'}],
  ['மாசம் இருபதாயிரம் சம்பளம். தனியார் கம்பெனியில் வேலை. சென்னையில் வாடகை வீட்டில் இருக்கோம். நாலு பேர் குடும்பம்.',
    {inc: '240000', occ: 'private', state: 'tn', pucca: false, fam: '4'}],
  ['என் வயது அறுபத்தைந்து. கணவர் இல்லை. மகள் இருக்கிறாள். ரேஷன் கார்டு PHH.',
    {age: '65', mar: 'widow', gender: 'f', dau: true, ration: 'phh'}],
  ['I earn one lakh twenty thousand rupees a year, I am thirty five, married with three children, and I am a weaver.',
    {inc: '120000', age: '35', mar: 'married', fam: '5', occ: 'artisan'}],
  ['Daily I get 500 as coolie. Age 50. Scheduled caste. No gas, we use firewood.',
    {inc: '150000', age: '50', occ: 'labour', cat: 'sc', lpg: false}],
  ['I am a Muslim woman aged 40, my husband left me, I do tailoring at home.',
    {cat: 'min', gender: 'f', age: '40', mar: 'sep', occ: 'artisan'}],
  // ---- second batch: sentences written after the parser was tuned ----
  ['Hello, this is Selvi. I am fifty eight. I sell flowers on the roadside in Tirunelveli. I make around 6000 a month. I live in a rented house.',
    {name: 'Selvi', age: '58', occ: 'vendor', state: 'tn', inc: '72000', pucca: false}],
  ['வணக்கம். என்னுடைய பெயர் கார்த்திக். இருபத்திரண்டு வயது. பொறியியல் படிக்கிறேன். அப்பாவின் வருமானம் வருடத்துக்கு மூன்று லட்சம்.',
    {name: 'கார்த்திக்', age: '22', occ: 'student', inc: '300000'}],
  ['I have 2 acres of land and grow paddy. 47 years. OBC. Family of five. Priority ration card.',
    {land: true, occ: 'farmer', age: '47', cat: 'bc', fam: '5', ration: 'phh'}],
  ['நான் மீனவர். வயசு முப்பத்தேழு. ஒரு நாளைக்கு 700 ரூபாய் கிடைக்கும். ராமநாதபுரம்.',
    {occ: 'fisher', age: '37', inc: '210000', state: 'tn'}],
  ['I am a widower, 72 years old, pensioner, my pension is 3000 rupees per month.',
    {gender: 'm', mar: 'widow', age: '72', occ: 'retired', inc: '36000'}],
  ['I am a 45 year old woman, I work as a maid in houses, I earn 9,000 per month, and I belong to scheduled tribe.',
    {age: '45', gender: 'f', occ: 'domestic', inc: '108000', cat: 'st'}],
  ['என் கணவர் விவசாயக் கூலி. நான் இல்லத்தரசி. எங்களுக்கு மூணு குழந்தைகள். கிராமத்தில் ஓலை வீட்டில் இருக்கோம்.',
    {gender: 'f', mar: 'married', fam: '5', area: 'rural', pucca: false}],
  ['I am deaf and 25, looking for work, no income at the moment.',
    {dis: '40', age: '25', occ: 'unemployed', inc: '0'}],
  ['Myself Arun, age twenty six, software engineer in a private company, salary 6 lakh per annum, I pay tax, I have PF.',
    {name: 'Arun', age: '26', occ: 'private', inc: '600000', tax: true, epf: true}],
  ['I own a small shop in Erode town and earn about 25000 rupees per month. I am 39 and married.',
    {occ: 'business', state: 'tn', area: 'urban', inc: '300000', age: '39', mar: 'married'}],
];

let pass = 0, fail = 0;
for (const [text, want] of cases) {
  const got = parse(text).values;
  const bad = Object.entries(want).filter(([k, v]) => v === null ? got[k] !== undefined : got[k] !== v);
  if (bad.length) {
    fail++;
    console.log(`FAIL: ${text}\n   ${bad.map(([k, v]) => `${k}: want ${JSON.stringify(v)} got ${JSON.stringify(got[k])}`).join('; ')}`);
  } else pass++;
}
console.log(`\n${pass}/${cases.length} sentences parsed correctly`);

// ---- scanned documents (OCR text, including typical OCR noise) ----
const {parseDocument} = globalThis.CivicParse;
const today = new Date(2026, 11, 26);
const docs = [
  ['Government of India\nLakshmi Devi\nDOB: 12/03/1985\nFEMALE\n1234 5678 9012\nMera Aadhaar, Meri Pehchaan',
    {name: 'Lakshmi Devi', age: '41', gender: 'f'}, {kind: 'aadhaar', aadhaarIgnored: true}],
  ['இந்திய அரசு\nGovernment of India\nமுருகன்\nMurugan K\nபிறந்த தேதி/DOB: 01/07/1990\nஆண் / MALE\n4321 8765 2109',
    {name: 'Murugan K', age: '36', gender: 'm'}, {kind: 'aadhaar'}],
  ['GOVERNMENT OF TAMIL NADU\nREVENUE DEPARTMENT\nINCOME CERTIFICATE\nThis is to certify that the annual income of the family of Selvi, Madurai district, from all sources is Rs. 72,000/- (Rupees Seventy Two Thousand only).',
    {inc: '72000', state: 'tn'}, {kind: 'income'}],
  ['COMMUNITY CERTIFICATE\nThis is to certify that Thiru Ravi son of Kannan of Salem district belongs to Adi Dravidar community, which is recognised as a Scheduled Caste.',
    {cat: 'sc', state: 'tn'}, {kind: 'community'}],
  ['Tamil Nadu Smart Ration Card\nFamily card type: PHH\nHead of family: Meena',
    {ration: 'phh', state: 'tn'}, {kind: 'ration'}],
];
let dpass = 0;
for (const [text, want, wantNotes] of docs) {
  const {values, notes} = parseDocument(text, today);
  const bad = Object.entries(want).filter(([k, v]) => values[k] !== v).concat(Object.entries(wantNotes).filter(([k, v]) => notes[k] !== v).map(([k, v]) => ['notes.' + k, v]));
  if (JSON.stringify(values).match(/\d{4} ?\d{4} ?\d{4}/)) bad.push(['aadhaar number leaked', null]);
  if (bad.length) { fail++; console.log(`FAIL (document): ${text.slice(0, 50)}…\n   ${bad.map(([k, v]) => `${k}: want ${JSON.stringify(v)} got ${JSON.stringify(k.startsWith('notes.') ? notes[k.slice(6)] : values[k])}`).join('; ')}`); }
  else dpass++;
}
console.log(`${dpass}/${docs.length} documents read correctly`);

// ---- districts ----
const dcases = [['I live in Trichy, age 40', 'tiruchirappalli'], ['நான் நெல்லை மாவட்டம், வயது 50', 'tirunelveli'], ['my village is near Ooty', 'nilgiris'],
  ['I am from Tirupur district', 'tiruppur'], ['சென்னையில் வேலை செய்கிறேன்', 'chennai'], ['I live in Bangalore', undefined], ['வயது 30, விவசாயி', undefined]];
let dpassD = 0;
for (const [t, want] of dcases) { const got = globalThis.CivicParse.parse(t).values.dist; if (got === want) dpassD++; else { fail++; console.log(`FAIL (district): ${t}: want ${want} got ${got}`); } }
console.log(`${dpassD}/${dcases.length} districts recognised`);


process.exit(fail ? 1 : 0);
