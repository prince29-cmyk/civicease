/* CivicEase speech parser: turns a spoken or typed sentence (English, Tamil or a mix)
   into form values. Exposes window.CivicParse.parse(text) -> {values, notes}.
   Tested by tests/parse.test.js (run: node tests/parse.test.js). */
(function (root) {
  const TA = '\\u0B80-\\u0BFF';
  const B = `(?<![${TA}a-z0-9])`;            // word start that also works for Tamil
  const E = `(?![${TA}a-z0-9])`;             // word end
  const W = (s) => new RegExp(s, 'g');

  /* ---------- Number words -> digits ---------- */
  const EN_UNITS = {zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12,
    thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19};
  const EN_TENS = {twenty:20, thirty:30, forty:40, fourty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90};
  const enWord = Object.keys(EN_UNITS).concat(Object.keys(EN_TENS), ['hundred']).join('|');

  function englishNumbers(t) {
    t = t.replace(/\b(a|one)\s+and\s+a\s+half\b/g, '1.5').replace(/\bhalf\s+a\s+(lakh|lac)/g, '0.5 $1');
    t = t.replace(W(`\\b((?:${enWord})(?:[\\s-]+(?:and[\\s-]+)?(?:${enWord}))*)\\b`), (run) => {
      let total = 0, cur = 0;
      for (const w of run.split(/[\s-]+/)) {
        if (w === 'and') continue;
        if (w === 'hundred') cur = (cur || 1) * 100;
        else cur += EN_UNITS[w] ?? EN_TENS[w] ?? 0;
      }
      return String(total + cur);
    });
    return t.replace(/(\d+)\s+point\s+(\d+)/g, '$1.$2').replace(/(\d+)\s+and\s+(?:a\s+)?half\b/g, (m, n) => String(+n + 0.5))
            .replace(/\b(\d+(?:\.\d+)?)\s?k\b/g, '$1 thousand');
  }

  // Tamil number words, including fused forms like நாற்பத்தைந்து (45) and ஐம்பதாயிரம் (50,000).
  const TA_NUM = {'ஒன்று':1, 'ஒன்னு':1, 'ஒரு':1, 'இரண்டு':2, 'ரெண்டு':2, 'மூன்று':3, 'மூணு':3, 'நான்கு':4, 'நாலு':4, 'ஐந்து':5, 'அஞ்சு':5,
    'ஆறு':6, 'ஏழு':7, 'எட்டு':8, 'ஒன்பது':9, 'பத்து':10, 'பதினொன்று':11, 'பதினொரு':11, 'பன்னிரண்டு':12, 'பன்னெண்டு':12, 'பதிமூன்று':13,
    'பதினான்கு':14, 'பதினாலு':14, 'பதினைந்து':15, 'பதினஞ்சு':15, 'பதினாறு':16, 'பதினேழு':17, 'பதினெட்டு':18, 'பத்தொன்பது':19,
    'இருபது':20, 'முப்பது':30, 'நாற்பது':40, 'நாப்பது':40, 'ஐம்பது':50, 'அம்பது':50, 'அறுபது':60, 'எழுபது':70, 'எண்பது':80, 'தொண்ணூறு':90, 'நூறு':100};
  const TA_STEM = {'இருபத்':20, 'முப்பத்':30, 'நாற்பத்':40, 'நாப்பத்':40, 'ஐம்பத்':50, 'அம்பத்':50, 'அறுபத்':60, 'எழுபத்':70, 'எண்பத்':80};
  const TA_FUSED = {'தொன்று':1, 'தொன்னு':1, 'தொரு':1, 'திரண்டு':2, 'தி ரெண்டு':2, 'திரெண்டு':2, 'துமூன்று':3, 'துமூணு':3, 'து மூணு':3,
    'துநான்கு':4, 'துநாலு':4, 'து நாலு':4, 'தைந்து':5, 'தஞ்சு':5, 'தாறு':6, 'தேழு':7, 'தெட்டு':8, 'தொன்பது':9};
  const TA_HALF = {'ஒன்றரை':1.5, 'ஒன்னரை':1.5, 'இரண்டரை':2.5, 'ரெண்டரை':2.5, 'மூன்றரை':3.5, 'மூணரை':3.5, 'நாலரை':4.5, 'அரை':0.5};
  const TA_TABLE = (() => {
    const m = {...TA_NUM};
    for (const [s, v] of Object.entries(TA_STEM)) {
      for (const [u, uv] of Object.entries(TA_FUSED)) m[s + u] = v + uv;
      for (const [u, uv] of Object.entries(TA_NUM)) if (uv < 10) m[s + 'து ' + u] = v + uv;
    }
    const out = [];
    for (const [w, v] of Object.entries(m)) {
      out.push([w, String(v)]);
      out.push([w.replace(/ு$/, '') + 'ாயிரம்', v + ' ஆயிரம்']);   // பத்து -> பத்தாயிரம் = 10 thousand
    }
    out.push(['ஐயாயிரம்', '5 ஆயிரம்'], ['மூவாயிரம்', '3 ஆயிரம்']);
    for (const [w, v] of Object.entries(TA_HALF)) out.push([w, String(v)]);
    return out.sort((a, b) => b[0].length - a[0].length);
  })();
  const TA_RX = new RegExp(B + '(' + TA_TABLE.map(x => x[0].replace(/ /g, '\\s+')).join('|') + ')' + E, 'g');
  const TA_MAP = new Map(TA_TABLE.map(([w, v]) => [w.replace(/\s+/g, ' '), v]));
  const tamilNumbers = (t) => t.replace(TA_RX, (m) => TA_MAP.get(m.replace(/\s+/g, ' ')) ?? m);

  /* ---------- Money ---------- */
  const LAKH = 'lakhs?|lacs?|லட்சம்|லட்சத்து|லட்ச|லகரம்|லாக்';
  const THOU = 'thousands?|ஆயிரம்|ஆயிரத்து';
  const NUM = '\\d+(?:\\.\\d+)?';
  const MONEY = new RegExp(
    `(${NUM})\\s*(?:${LAKH})(?:\\s*(?:and\\s*)?(${NUM})\\s*(?:${THOU}))?` +
    `|(${NUM})\\s*(?:${THOU})(?:\\s*(?:and\\s*)?(\\d{1,3})(?!\\d|\\s*(?:years?|members|people|வயது)))?` +
    `|(?:₹|rs\\.?|inr|ரூ\\.?)\\s*(\\d[\\d,]*(?:\\.\\d+)?)` +
    `|(\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:rupees|rupee|rs\\b|ரூபாய்|ரூபா|ரூ)` +
    `|(?<![\\d.])(\\d{1,2},\\d{2},\\d{3}|\\d{1,3},\\d{3}|\\d{4,7})(?![\\d,]|\\s*(?:%|percent|சதவீத))`, 'g');
  const INCOME_WORD = /income|earn|salary|wage|makes?\b|gets?\b|வருமானம்|வருவாய்|சம்பளம்|சம்பாதி|சம்பாத்தியம்|கூலி|இன்கம்|சேலரி|வருது|கிடைக்கு/g;
  const MONTH = /month|மாத|மாச|மன்த்/, DAY = /\bday\b|daily|per day|நாள்|நாளைக்கு|தினம்|தினசரி|டெய்லி/, WEEK = /week|வாரம்|வாரத்துக்கு/;

  function clauseAround(t, i, j) {
    const left = t.slice(0, i).search(/(?:[.;!?\n]|,(?!\d))[^.;!?\n]*$/);
    const rightRel = t.slice(j).search(/[.;!?\n]|,(?!\d)/);
    return t.slice(left < 0 ? 0 : left, rightRel < 0 ? t.length : j + rightRel);
  }

  function findIncome(t) {
    const found = [];
    for (const m of t.matchAll(MONEY)) {
      let v;
      if (m[1]) v = +m[1] * 1e5 + (m[2] ? +m[2] * 1e3 : 0);
      else if (m[3]) v = +m[3] * 1e3 + (m[4] ? +m[4] : 0);
      else v = +(m[5] || m[6] || m[7]).replace(/,/g, '');
      const before = t.slice(Math.max(0, m.index - 25), m.index);
      if (/loan|கடன்|lakh of|acres?|ஏக்கர்/.test(before) && !/income|salary|வருமான/.test(before)) continue;
      found.push({v, i: m.index, j: m.index + m[0].length});
    }
    if (!found.length) {
      const k = t.match(/(?:get|gets|getting|earn|earns|earning|wage|salary|கூலி|சம்பளம்|வருமானம்)\s*(?:of|is|about|around|rs\.?|₹)?\s*(\d{2,6})(?!\d|\s*(?:years?|members|people|%))/);
      if (k) found.push({v: +k[1], i: k.index + k[0].length - k[1].length, j: k.index + k[0].length});
    }
    if (!found.length) return null;
    const kw = [...t.matchAll(INCOME_WORD)].map(k => k.index);
    let best = null;
    if (kw.length) {
      for (const f of found) {
        const d = Math.min(...kw.map(k => k < f.i ? f.i - k : k - f.j + 10));
        if (d <= 70 && (!best || d < best.d)) best = {...f, d};
      }
    }
    if (!best) best = found.find(f => f.v >= 1000);
    if (!best) return null;
    const c = clauseAround(t, best.i, best.j);
    let v = best.v, per = 'year';
    if (DAY.test(c)) { v *= 300; per = 'day'; }
    else if (WEEK.test(c)) { v *= 52; per = 'week'; }
    else if (MONTH.test(c)) { v *= 12; per = 'month'; }
    return {v: Math.round(v), per, raw: best.v, span: [best.i, best.j], all: found};
  }

  /* ---------- Occupation ---------- */
  const OCC = [
    ['unemployed', /unemployed|no job|jobless|not working|looking for (?:a |any )?(?:job|work)|searching for (?:a )?job|வேலை இல்லை|வேலையில்லை|வேலை தேடு|சும்மா இருக்கேன்/],
    ['agrilab', /agricultural labou?r|farm (?:labou?r|worker|coolie)|field work|விவசாயக் ?கூலி|விவசாய ?கூலி|வயல் வேலை|காட்டு வேலை|நாத்து நடு/],
    ['fisher', /fisher|fishing|fishermen|மீனவ|மீன்பிடி|மீன் பிடி|கடல் தொழில்/],
    ['farmer', /farmer|farming|agricultur|cultivat|paddy|விவசாய|உழவ|ஃபார்மர்|பார்மர்|வேளாண்/],
    ['student', /student|studying|i study|pursuing|in college|college student|மாணவ|படிக்கிறேன்|படிக்கிறேன்|படிச்சுட்டு இருக்கேன்|காலேஜ் படிக்|ஸ்டூடன்ட்|ஸ்டுடென்ட்/],
    ['vendor', /street vendor|vendor|hawker|roadside|push ?cart|selling .{0,30}(?:on the street|road)|sell vegetables|selling vegetables|தெருவோர|தள்ளுவண்டி|ரோட்டோர|காய்கறி விற்/],
    ['artisan', /tailor|carpenter|potter|weaver|blacksmith|goldsmith|cobbler|artisan|handloom|stitching|தையல்|டெய்லர்|தச்சர்|தச்சு|நெசவ|மண்பாண்ட|கைவினை|கொல்லர்|செருப்பு தை/],
    ['domestic', /domestic (?:work|help)|maid|house ?keeping|housemaid|வீட்டு வேலை/],
    ['labour', /daily wage|daily labou?r|construction|labou?rer|coolie|mason|painter|load ?man|helper|கூலி|கட்டுமான|கொத்தனார்|சித்தாள்|மேஸ்திரி/],
    ['business', /business|shop|self.employed|run a|own a .{0,15}(?:shop|hotel|stall)|entrepreneur|கடை|தொழில் செய்|சுயதொழில்|பிசினஸ்|வியாபாரம்|வியாபாரி/],
    ['govt', /government (?:job|employee|servant|staff|teacher)|govt\.? (?:job|employee)|அரசு ஊழியர்|அரசு வேலை|கவர்ன்மென்ட் வேலை/],
    ['private', /private (?:job|company|sector)|software|it company|in a company|office job|தனியார்|கம்பெனி/],
    ['homemaker', /house ?wife|homemaker|home maker|இல்லத்தரசி|வீட்டில் இருக்கிறேன்|வீட்ல இருக்கேன்|ஹவுஸ் ?வைஃப்/],
    ['retired', /retired|pensioner|ஓய்வு|ரிட்டையர்/],
  ];
  function findOcc(t) {
    let best = null;
    for (const [v, rx] of OCC) {
      const m = t.match(rx);
      if (m && (!best || m.index < best.i || (m.index === best.i && m[0].length > best.len))) best = {v, i: m.index, len: m[0].length};
    }
    // "looking for a government job" is still unemployed
    if (best && best.v === 'govt' && OCC[0][1].test(t)) return 'unemployed';
    return best && best.v;
  }

  /* ---------- Places ---------- */
  // The 38 districts of Tamil Nadu: key, English, Tamil, other spellings.
  const DISTRICTS = [
    ['ariyalur','Ariyalur','அரியலூர்'], ['chengalpattu','Chengalpattu','செங்கல்பட்டு'], ['chennai','Chennai','சென்னை','madras'],
    ['coimbatore','Coimbatore','கோயம்புத்தூர்','kovai|கோவை'], ['cuddalore','Cuddalore','கடலூர்'], ['dharmapuri','Dharmapuri','தர்மபுரி'],
    ['dindigul','Dindigul','திண்டுக்கல்'], ['erode','Erode','ஈரோடு'], ['kallakurichi','Kallakurichi','கள்ளக்குறிச்சி'],
    ['kanchipuram','Kanchipuram','காஞ்சிபுரம்','kancheepuram'], ['kanyakumari','Kanyakumari','கன்னியாகுமரி','nagercoil|நாகர்கோவில்'],
    ['karur','Karur','கரூர்'], ['krishnagiri','Krishnagiri','கிருஷ்ணகிரி'], ['madurai','Madurai','மதுரை'],
    ['mayiladuthurai','Mayiladuthurai','மயிலாடுதுறை'], ['nagapattinam','Nagapattinam','நாகப்பட்டினம்','நாகை'],
    ['namakkal','Namakkal','நாமக்கல்'], ['nilgiris','Nilgiris','நீலகிரி','ooty|ஊட்டி'], ['perambalur','Perambalur','பெரம்பலூர்'],
    ['pudukkottai','Pudukkottai','புதுக்கோட்டை'], ['ramanathapuram','Ramanathapuram','ராமநாதபுரம்','ramnad'],
    ['ranipet','Ranipet','ராணிப்பேட்டை'], ['salem','Salem','சேலம்'], ['sivaganga','Sivaganga','சிவகங்கை'],
    ['tenkasi','Tenkasi','தென்காசி'], ['thanjavur','Thanjavur','தஞ்சாவூர்','tanjore|தஞ்சை'], ['theni','Theni','தேனி'],
    ['thoothukudi','Thoothukudi','தூத்துக்குடி','tuticorin'], ['tiruchirappalli','Tiruchirappalli','திருச்சிராப்பள்ளி','trichy|tiruchi|திருச்சி'],
    ['tirunelveli','Tirunelveli','திருநெல்வேலி','நெல்லை'], ['tirupathur','Tirupathur','திருப்பத்தூர்','tirupattur'],
    ['tiruppur','Tiruppur','திருப்பூர்','tirupur'], ['tiruvallur','Tiruvallur','திருவள்ளூர்','thiruvallur'],
    ['tiruvannamalai','Tiruvannamalai','திருவண்ணாமலை','thiruvannamalai'], ['tiruvarur','Tiruvarur','திருவாரூர்','thiruvarur'],
    ['vellore','Vellore','வேலூர்'], ['villupuram','Villupuram','விழுப்புரம்','viluppuram'], ['virudhunagar','Virudhunagar','விருதுநகர்'],
  ].map(([k, en, ta, alt]) => ({k, en, ta, rx: new RegExp([k, en.toLowerCase(), ta, alt].filter(Boolean).join('|'))}));
  function findDistrict(t) {
    let best = null;
    for (const d of DISTRICTS) { const m = d.rx.exec(t); if (m && (!best || m.index < best.i)) best = {k: d.k, i: m.index}; }
    return best && best.k;
  }

  const TN = /tamil ?nadu|தமிழ்நாடு|தமிழகம்|ariyalur|chengalpattu|chennai|madras|coimbatore|kovai|cuddalore|dharmapuri|dindigul|erode|kallakurichi|kanchipuram|kanyakumari|nagercoil|karur|krishnagiri|madurai|mayiladuthurai|nagapattinam|namakkal|nilgiris|ooty|perambalur|pudukkottai|ramanathapuram|ranipet|salem|sivaganga|tenkasi|thanjavur|tanjore|theni|thoothukudi|tuticorin|trichy|tiruchirappalli|tirunelveli|tirupathur|tiruppur|tiruvallur|tiruvannamalai|tiruvarur|vellore|villupuram|viluppuram|virudhunagar|அரியலூர்|செங்கல்பட்டு|சென்னை|கோயம்புத்தூர்|கோவை|கடலூர்|தர்மபுரி|திண்டுக்கல்|ஈரோடு|கள்ளக்குறிச்சி|காஞ்சிபுரம்|கன்னியாகுமரி|நாகர்கோவில்|கரூர்|கிருஷ்ணகிரி|மதுரை|மயிலாடுதுறை|நாகப்பட்டினம்|நாகை|நாமக்கல்|நீலகிரி|ஊட்டி|பெரம்பலூர்|புதுக்கோட்டை|ராமநாதபுரம்|ராணிப்பேட்டை|சேலம்|சிவகங்கை|தென்காசி|தஞ்சாவூர்|தஞ்சை|தேனி|தூத்துக்குடி|திருச்சி|திருச்சிராப்பள்ளி|திருநெல்வேலி|நெல்லை|திருப்பத்தூர்|திருப்பூர்|திருவள்ளூர்|திருவண்ணாமலை|திருவாரூர்|வேலூர்|விழுப்புரம்|விருதுநகர்/;
  const OTHER_STATE = /kerala|karnataka|andhra|telangana|bangalore|bengaluru|hyderabad|mumbai|delhi|kolkata|puducherry|pondicherry|கேரளா|கர்நாடகா|ஆந்திரா|பெங்களூர்|புதுச்சேரி/;

  /* ---------- Helpers ---------- */
  const STOP = new Set('a an the from in at to and living working doing not very also just married unmarried single widow widowed divorced separated pregnant disabled retired unemployed looking farmer student studying housewife homemaker fisherman fisher tailor vendor labourer laborer worker transgender male female woman man girl boy here years year old aged age going sc st bc mbc obc oc muslim christian hindu sikh jain buddhist general from i my me we our is was age'.split(' '));
  const title = (s) => s.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const flag = (t, pos, neg) => neg.test(t) ? false : pos.test(t) ? true : undefined;

  function parse(text) {
    const r = {}, notes = {};
    let t = ' ' + String(text || '').toLowerCase().replace(/[“”"]/g, ' ').replace(/\s+/g, ' ') + ' ';
    t = tamilNumbers(englishNumbers(t));

    // Income first, then blank its digits so they are not read as an age.
    const inc = /no income|zero income|not earning|வருமானம் இல்லை|வருமானம் எதுவும் இல்லை/.test(t) ? {v: 0, per: 'year', span: null} : findIncome(t);
    let t2 = t;
    if (inc) {
      r.inc = String(inc.v); notes.per = inc.per; notes.raw = inc.raw;
      for (const f of inc.all || []) t2 = t2.slice(0, f.i) + ' '.repeat(f.j - f.i) + t2.slice(f.j);
    }

    // Name
    let m;
    if ((m = t.match(/(?:my name is|my name's|name is|i am called|people call me|call me|this is|myself)\s+([a-z]+)(?:[ ]([a-z]+))?/)) && !STOP.has(m[1])) {
      r.name = title([m[1], m[2] && !STOP.has(m[2]) ? m[2] : ''].filter(Boolean).join(' '));
    } else if ((m = t.match(new RegExp(`(?:என்(?:னுடைய)?|எனது|என்னோட|என்)\\s*(?:பெயர்|பேர்|பேரு)\\s*:?\\s*([${TA}]+)`)) || t.match(new RegExp(`பெயர்\\s*:?\\s*([${TA}]+)`)))) {
      r.name = m[1].replace(/(ங்க|ங்கோ|ஆகும்|தான்)$/, '');
    } else if ((m = t.match(/\b(?:i am|i'm)\s+([a-z]{2,})(?=\s*(?:[,.]|$|\s(?:and|from|aged?|i|my|\d)))/)) && !STOP.has(m[1])) {
      r.name = title(m[1]);
    }

    // Age
    const ageOk = (n) => n >= 1 && n <= 110;
    if ((m = t2.match(/(?:\bage|\baged|வயது|வயசு|ஏஜ்)\s*(?:is|:|-|=|of)?\s*(?:about|around|சுமார்)?\s*(\d{1,3})(?!\d)/)) && ageOk(+m[1])) r.age = m[1];
    else if ((m = t2.match(/\b(?:i am|i'm|im)\s+(?:a\s+)?(\d{1,3})\b(?!\s*(?:members|people|acres?|children|kids|%|percent))/)) && ageOk(+m[1])) r.age = m[1];
    else {
      for (const mm of t2.matchAll(/(\d{1,3})\s*(?:years?|yrs?|year-old|வயது|வயசு|வயதாகிறது|வயசாகுது|வயதான)/g)) {
        const before = t2.slice(Math.max(0, mm.index - 30), mm.index);
        if (/daughter|son\b|child|kid|baby|மகள்|மகன்|குழந்தை|பொண்ணு|பையன்/.test(before)) continue;
        if (ageOk(+mm[1]) && +mm[1] >= 15) { r.age = mm[1]; break; }
      }
      // "an ex-serviceman, 55, living in…": a lone number set off by commas
      if (!r.age && (m = t2.match(/(?:^|[,.;]\s*|\band\s+)(\d{2})\s*(?=[,.;]|\band\b|$)/)) && +m[1] >= 15 && +m[1] <= 100) r.age = m[1];
    }

    // Family size
    if ((m = t2.match(/(\d{1,2})\s*(?:members|people|persons|of us|பேர்|பேரு|நபர்|உறுப்பினர்)|family of (\d{1,2})|we are (\d{1,2})\b|குடும்பத்தில் (\d{1,2})/))) r.fam = m[1] || m[2] || m[3] || m[4];

    // Gender
    if (/transgender|third gender|திருநங்கை|திருநம்பி/.test(t)) r.gender = 't';
    else if (/\bi am a (?:man|male|boy)\b|\bi'm a (?:man|boy)\b|widower|ஆண்(?![\u0B80-\u0BFF])|\bmy wife\b|மனைவி|மனைவியும்/.test(t)) r.gender = 'm';
    else if (/\b(?:woman|female|girl|lady|housewife|widow|mother of)\b|my husband|husband (?:passed|died|is no more|expired)|பெண்|கணவர்|கணவன்|விதவை|கைம்பெண்|இல்லத்தரசி|மாணவி|pregnant|கர்ப்ப/.test(t)) r.gender = 'f';

    // Marital status
    if (/widow|husband (?:passed away|died|expired|is no more)|wife (?:passed away|died|expired|is no more)|கணவர் இறந்|கணவன் இறந்|கணவர் இல்லை|விதவை|கைம்பெண்|மனைவி இறந்/.test(t)) r.mar = 'widow';
    else if (/divorc|separated|left me|விவாகரத்து|பிரிந்து/.test(t)) r.mar = 'sep';
    else if (/unmarried|not married|single|திருமணம் ஆகாத|கல்யாணம் ஆகல|கல்யாணம் ஆகவில்லை/.test(t)) r.mar = 'single';
    else if (/married|my wife|my husband|திருமணம் ஆன|கல்யாணம் ஆச்சு|மனைவி|கணவர்/.test(t)) r.mar = 'married';
    if (!r.fam && (m = t2.match(/(\d{1,2})\s*(?:children|kids|sons|daughters|குழந்தைகள்|பிள்ளைகள்|பசங்க)/))) {
      r.fam = String((r.mar === 'married' ? 2 : 1) + +m[1]);
    }

    // Work
    const occ = findOcc(t);
    if (occ) r.occ = occ;

    // Place
    if (/village|rural|\bgram\b|கிராம|பட்டி(?![\u0B80-\u0BFF])/.test(t)) r.area = 'rural';
    else if (/\b(?:city|town|urban)\b|நகர|டவுன்|சிட்டி|மாநகர/.test(t)) r.area = 'urban';
    if (TN.test(t)) r.state = 'tn'; else if (OTHER_STATE.test(t)) r.state = 'other';
    const dist = findDistrict(t);
    if (dist) { r.dist = dist; r.state = 'tn'; }

    // Ration card and community
    if (/non.?priority|nphh|முன்னுரிமை அல்லாத|முன்னுரிமையற்ற/.test(t)) r.ration = 'nphh';
    else if (/\baay\b|antyodaya|அந்தியோதயா|அந்த்யோதயா/.test(t)) r.ration = 'aay';
    else if (/\bphh\b|priority|\bbpl\b|முன்னுரிமை|பிஎச்எச்/.test(t)) r.ration = 'phh';
    else if (/no ration card|ரேஷன் கார்டு இல்லை|குடும்ப அட்டை இல்லை/.test(t)) r.ration = 'none';
    if (/\bmbc\b|most backward|மிகவும் பிற்படுத்த|எம்பிசி|எம்.பி.சி/.test(t)) r.cat = 'mbc';
    else if (/\bobc\b|\bbc\b|backward|பிற்படுத்த|(?<![\u0B80-\u0BFF])பிசி(?![\u0B80-\u0BFF])|ஓபிசி/.test(t)) r.cat = 'bc';
    else if (/\bsc\b|scheduled caste|dalit|adi ?dravidar|ஆதி ?திராவிட|தாழ்த்தப்பட்ட|பட்டியல் சாதி|எஸ்சி|எஸ்.சி/.test(t)) r.cat = 'sc';
    else if (/\bst\b|scheduled tribe|tribal|பழங்குடி|எஸ்டி|எஸ்.டி/.test(t)) r.cat = 'st';
    else if (/muslim|christian|minority|sikh|jain|buddhist|சிறுபான்மை|இஸ்லாமிய|முஸ்லிம்|கிறிஸ்தவ/.test(t)) r.cat = 'min';
    else if (/general category|\bgeneral\b|\boc\b|பொதுப் ?பிரிவு/.test(t)) r.cat = 'gen';

    // Yes / no facts (a "no" phrase wins over a "yes" phrase)
    const f = {
      land: flag(t, /own (?:farm ?)?land|have (?:\d+(?:\.\d+)? )?acres?|my land|\d+(?:\.\d+)? acres?|ஏக்கர்|சொந்த நிலம்|நிலம் (?:இருக்கு|உள்ளது)|சொந்த வயல்/,
                    /no land|(?:don't|do not|dont) (?:have|own) (?:any )?land|landless|leased land|tenant|குத்தகை|நிலம் இல்லை|சொந்த நிலம் இல்லை/),
      pucca: flag(t, /own (?:a )?(?:pucca |concrete |own )?house|concrete house|pucca house|சொந்த வீடு|கான்கிரீட் வீடு|மாடி வீடு/,
                     /hut|kutcha|thatched|no (?:own )?house|(?:don't|do not) (?:have|own) (?:a )?house|rented|on rent|rent house|குடிசை|ஓலை வீ|வாடகை வீ|வாடகைக்கு|சொந்த வீடு இல்லை|வீடு இல்லை/),
      lpg: flag(t, /have (?:a |an )?(?:gas|lpg)|gas connection|lpg connection|கேஸ் இருக்கு|சிலிண்டர் இருக்கு|கேஸ் இணைப்பு உள்ளது/,
                   /no (?:gas|lpg|cylinder)|(?:don't|do not|dont) have (?:a |an )?(?:gas|lpg)|cook with (?:fire)?wood|firewood|விறகு|கேஸ் இல்லை|gas இல்லை|சிலிண்டர் இல்லை|எரிவாயு இல்லை/),
      tax: flag(t, /pay (?:income )?tax|income tax payer|tax payer|வருமான வரி (?:கட்டு|செலுத்து)/, /(?:don't|do not|dont|never) pay (?:any )?(?:income )?tax|no tax|not a tax ?payer|வரி கட்டுவதில்லை|வரி கட்டல/),
      epf: flag(t, /\bepf\b|\bpf\b|\besi\b|\besic\b|provident fund|பிஎஃப்|பி\.எஃப்/, /no (?:epf|pf|esi)|(?:don't|do not) have (?:epf|pf)/),
      preg: flag(t, /pregnant|expecting (?:a )?baby|கர்ப்ப|மாசமா இருக்கேன்/, /not pregnant/),
      dau: flag(t, /daughter|மகள்|பொண்ணு|பெண் குழந்தை/, /no daughter|மகள் இல்லை/),
      exsvc: flag(t, /ex-?service|ex-?army|retired (?:soldier|army|from the army)|served in the (?:army|navy|air force)|முன்னாள் ராணுவ|ராணுவத்தில் (?:பணி|வேலை)/, /^$/),
      gs: flag(t, /government school|govt\.? school|அரசுப் ?பள்ளி|அரசு பள்ளி|கவர்ன்மென்ட் ஸ்கூல்/, /private school|தனியார் பள்ளி/),
      fg: flag(t, /first graduate|first (?:person )?in (?:my )?family to (?:study|go to college|graduate)|முதல் பட்டதாரி/, /^$/),
    };
    for (const [k, v] of Object.entries(f)) if (v !== undefined) r[k] = v;

    // Disability, with a percentage if given
    if (/disab|handicap|\bblind|\bdeaf|wheelchair|polio|differently.abled|மாற்றுத்திறன்|ஊனம்|ஊனமுற்ற|கண் தெரியாது|காது கேட்காது/.test(t)) {
      m = t.match(/(\d{2,3})\s*(?:%|percent|per cent|சதவீத)/);
      r.dis = m && +m[1] >= 80 ? '80' : '40';
    }
    return {values: r, notes};
  }

  /* ---------- Scanned documents (OCR text) ---------- */
  // Reads Aadhaar cards, income, community and ration cards. The Aadhaar number is never returned.
  function ageFrom(d, m, y, today) {
    const now = today || new Date();
    let a = now.getFullYear() - y;
    if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) a--;
    return a;
  }
  function parseDocument(text, today) {
    const raw = String(text || '');
    const t = ' ' + raw.toLowerCase().replace(/[|]/g, ' ') + ' ';
    const r = {}, notes = {};
    const lines = raw.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const isAadhaar = /aadhaa?r|unique identification|ஆதார்|आधार|\b\d{4}\s\d{4}\s\d{4}\b/i.test(raw);
    const isIncome = /income certificate|வருமானச் ?சான்று|annual income|ஆண்டு வருமானம்/i.test(raw);
    const isCommunity = /community certificate|சாதிச் ?சான்று|belongs? to .{0,40}community/i.test(raw);
    const isRation = /ration|smart ?card|குடும்ப அட்டை|\b(?:phh|nphh|aay)\b/i.test(raw);
    notes.kind = isAadhaar ? 'aadhaar' : isIncome ? 'income' : isCommunity ? 'community' : isRation ? 'ration' : 'other';
    if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(raw)) notes.aadhaarIgnored = true;

    // Date or year of birth -> age
    let m = raw.match(/(?:dob|d\.o\.b|date of birth|birth|பிறந்த ?தேதி|जन्म)\D{0,15}(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/i);
    if (m) { const a = ageFrom(+m[1], +m[2], +m[3], today); if (a > 0 && a < 120) r.age = String(a); }
    else if ((m = raw.match(/(?:year of birth|yob|பிறந்த ஆண்டு)\D{0,6}(\d{4})/i))) {
      const a = (today || new Date()).getFullYear() - +m[1]; if (a > 0 && a < 120) r.age = String(a);
    }
    // Gender (check female first: "female" contains "male")
    if (/\bfemale\b|பெண்|महिला/i.test(raw)) r.gender = 'f';
    else if (/\bmale\b|ஆண்(?![஀-௿])|पुरुष/i.test(raw)) r.gender = 'm';
    else if (/transgender|திருநங்கை/i.test(raw)) r.gender = 't';
    // Name: an explicit "Name:" line, else on an Aadhaar card the line above the date of birth
    if ((m = raw.match(/(?:^|\n)\s*(?:name|பெயர்)\s*[:\-]\s*([A-Za-z][A-Za-z .]{1,40}|[஀-௿][஀-௿ .]{1,40})\s*(?:\n|$)/i))) r.name = m[1].trim();
    else if (isAadhaar) {
      const i = lines.findIndex(l => /dob|date of birth|year of birth|பிறந்த/i.test(l));
      for (let k = i - 1; k >= 0 && k >= i - 3; k--) {
        const l = lines[k].replace(/[^A-Za-z .]/g, '').trim();
        if (/^[A-Za-z][A-Za-z .]{2,40}$/.test(l) && !/government|india|aadhaar|unique|authority|father|husband/i.test(l)) { r.name = l.replace(/\s+/g, ' '); break; }
      }
    }
    // Income (income certificates give a yearly figure)
    if (isIncome || /income/i.test(raw)) {
      const n = tamilNumbers(englishNumbers(t));
      const am = n.match(/income[^₹\d]{0,140}(?:rs\.?|₹|rupees)?\s*([\d,]+)(?:\s*\/-)?/) || n.match(/(?:rs\.?|₹)\s*([\d,]{4,})/);
      if (am) { const v = +am[1].replace(/,/g, ''); if (v >= 1000 && v <= 5e7) r.inc = String(v); }
    }
    // Community, ration card and district: reuse the sentence rules but keep only these fields.
    const g = parse(raw).values;
    for (const k of ['cat', 'ration', 'state', 'dist']) if (g[k] && (k !== 'cat' || isCommunity || isRation || isIncome)) r[k] = g[k];
    if (/adi ?dravidar|ஆதி ?திராவிட/i.test(raw)) r.cat = 'sc';
    return {values: r, notes};
  }

  root.CivicParse = {parse, parseDocument, DISTRICTS: DISTRICTS.map(({k, en, ta}) => ({k, en, ta})), _norm: (s) => tamilNumbers(englishNumbers(' ' + s.toLowerCase() + ' '))};
})(typeof window !== 'undefined' ? window : globalThis);
