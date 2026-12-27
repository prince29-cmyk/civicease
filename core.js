/* CivicEase hand-checked schemes: rules, Tamil text, documents and where to apply.
   Facts reviewed on 26 December 2026 against official portals (myscheme.gov.in, pmaymis.gov.in,
   pfrda.org.in, PIB, Tamil Nadu department sites) and news reports of 2026 changes.
   Each rule t(p) returns null, ok(...reasons) or chk(...reasons) ("check the list").
   Tested by tests/core.test.js. */
(function (root) {
  const L = (en, ta) => ({en, ta});
  const ok = (...why) => ({why});
  const chk = (...why) => ({why, check: true});
  const inr = n => '₹' + Number(n).toLocaleString('en-IN');
  const LOW = L('Low-income household', 'குறைந்த வருமானக் குடும்பம்');

  const DOCS = {
    aadhaar: L('Aadhaar card', 'ஆதார் அட்டை'),
    ration: L('Ration card', 'குடும்ப அட்டை'),
    bank: L('Bank passbook', 'வங்கிக் கணக்குப் புத்தகம்'),
    income: L('Income certificate (VAO / Tahsildar)', 'வருமானச் சான்றிதழ் (VAO / வட்டாட்சியர்)'),
    community: L('Community certificate', 'சாதிச் சான்றிதழ்'),
    land: L('Land records (patta / chitta)', 'நில ஆவணங்கள் (பட்டா / சிட்டா)'),
    photo: L('Passport-size photo', 'பாஸ்போர்ட் அளவு புகைப்படம்'),
    age: L('Age proof (birth or school certificate)', 'வயதுச் சான்று (பிறப்பு / பள்ளிச் சான்றிதழ்)'),
    mobile: L('Mobile number linked to Aadhaar', 'ஆதாருடன் இணைக்கப்பட்ட கைபேசி எண்'),
    disability: L('Disability certificate or UDID card', 'மாற்றுத்திறன் சான்றிதழ் அல்லது UDID அட்டை'),
    death: L('Spouse’s death certificate', 'வாழ்க்கைத் துணையின் இறப்புச் சான்றிதழ்'),
    school: L('School certificates for classes 6–12', '6–12 வகுப்புப் பள்ளிச் சான்றிதழ்கள்'),
    college: L('College admission proof or ID card', 'கல்லூரிச் சேர்க்கைச் சான்று / அடையாள அட்டை'),
    marks: L('Mark sheets', 'மதிப்பெண் சான்றிதழ்கள்'),
    fg: L('First graduate certificate (Tahsildar)', 'முதல் பட்டதாரிச் சான்றிதழ் (வட்டாட்சியர்)'),
    picme: L('PICME registration number', 'PICME பதிவு எண்'),
    mcp: L('Mother and child protection (MCP) card', 'தாய்-சேய் நல (MCP) அட்டை'),
    birth: L('Daughter’s birth certificate', 'மகளின் பிறப்புச் சான்றிதழ்'),
    pan: L('PAN card', 'பான் அட்டை'),
    project: L('Project report or quotation', 'திட்ட அறிக்கை அல்லது விலைப்புள்ளி'),
    qual: L('Degree, diploma or ITI certificate', 'பட்டம், டிப்ளமோ அல்லது ITI சான்றிதழ்'),
    vending: L('Vending certificate or ULB recommendation letter', 'விற்பனைச் சான்று அல்லது உள்ளாட்சிப் பரிந்துரைக் கடிதம்'),
    job: L('MGNREGA job card', '100 நாள் வேலைத் திட்ட அட்டை'),
    sowing: L('Sowing certificate (VAO)', 'விதைப்புச் சான்று (VAO)'),
    electricity: L('Electricity bill', 'மின் கட்டண ரசீது'),
    nohouse: L('Self-declaration of not owning a pucca house', 'பக்கா வீடு இல்லை என்ற சுய உறுதிமொழி'),
  };

  const PLACES = {
    esevai: L('Tamil Nadu e-Sevai centre (or tnesevai.tn.gov.in)', 'இ-சேவை மையம் (அல்லது tnesevai.tn.gov.in)'),
    csc: L('Common Service Centre (CSC) or the official website', 'பொது சேவை மையம் (CSC) அல்லது அதிகாரப்பூர்வ இணையதளம்'),
    bank: L('Your bank or post office', 'உங்கள் வங்கி அல்லது அஞ்சல் அலுவலகம்'),
    phc: L('Government health centre (register on PICME through your village health nurse)', 'அரசு சுகாதார நிலையம் (கிராம சுகாதார செவிலியர் மூலம் PICME பதிவு)'),
    anganwadi: L('Anganwadi centre', 'அங்கன்வாடி மையம்'),
    panchayat: L('Village panchayat office or Block Development Office', 'கிராம ஊராட்சி அலுவலகம் அல்லது வட்டார வளர்ச்சி அலுவலகம்'),
    college: L('Your school or college', 'உங்கள் பள்ளி அல்லது கல்லூரி'),
    online: L('The scheme’s official website', 'திட்டத்தின் அதிகாரப்பூர்வ இணையதளம்'),
    dic: L('District Industries Centre', 'மாவட்டத் தொழில் மையம்'),
    gas: L('Nearest LPG gas distributor', 'அருகிலுள்ள LPG எரிவாயு விநியோகஸ்தர்'),
    cmchis: L('CMCHIS desk at the Collectorate or a government hospital', 'ஆட்சியர் அலுவலகம் / அரசு மருத்துவமனையில் உள்ள CMCHIS மையம்'),
    bus: L('No application: just board a government town bus', 'விண்ணப்பம் தேவையில்லை: அரசு நகரப் பேருந்தில் ஏறினால் போதும்'),
  };

  const S = [
    {id: 'pmjay', n: 'Ayushman Bharat PM-JAY', ta: 'ஆயுஷ்மான் பாரத் (PM-JAY)', by: 'c', c: 'health', u: 'https://pmjay.gov.in', w: 'csc', d: ['aadhaar', 'ration'],
     b: L('Free hospital treatment up to ₹5 lakh per family per year', 'குடும்பத்துக்கு ஆண்டுக்கு ₹5 லட்சம் வரை இலவச மருத்துவமனை சிகிச்சை'),
     t: p => p.age >= 70 ? ok(L('You are 70 or older: all seniors aged 70+ are covered whatever their income (Ayushman Vay Vandana card)', 'நீங்கள் 70 வயது அல்லது அதற்கு மேற்பட்டவர்: வருமானம் எதுவாயினும் 70+ வயதினர் அனைவருக்கும் காப்பீடு (ஆயுஷ்மான் வய வந்தனா அட்டை)'))
       : (p.bpl || p.low) ? chk(LOW, L('Families are picked from the SECC and ration lists: check your name on the beneficiary site', 'SECC மற்றும் குடும்ப அட்டைப் பட்டியலிலிருந்து குடும்பங்கள் தேர்வு செய்யப்படுகின்றன: பயனாளர் தளத்தில் உங்கள் பெயரைச் சரிபார்க்கவும்')) : null},

    {id: 'cmchis', n: 'Chief Minister’s Comprehensive Health Insurance (CMCHIS)', ta: 'முதலமைச்சரின் விரிவான மருத்துவக் காப்பீட்டுத் திட்டம்', by: 'tn', c: 'health', u: 'https://www.cmchistn.com', w: 'cmchis', d: ['ration', 'income', 'aadhaar'],
     b: L('Cashless treatment up to ₹5 lakh per family per year in listed hospitals; costlier treatment up to ₹25 lakh is met from the scheme fund (announced 2026)', 'பட்டியலிடப்பட்ட மருத்துவமனைகளில் குடும்பத்துக்கு ஆண்டுக்கு ₹5 லட்சம் வரை பணமில்லா சிகிச்சை; ₹25 லட்சம் வரையிலான கூடுதல் செலவு திட்ட நிதியிலிருந்து (2026 அறிவிப்பு)'),
     t: p => {
       if (!p.tn) return null;
       if (p.dis !== 'none') return ok(L('Families with a differently-abled member are enrolled without an income limit', 'மாற்றுத்திறனாளி உள்ள குடும்பங்கள் வருமான வரம்பின்றிச் சேர்க்கப்படுகின்றன'));
       if (p.inc == null) return null;
       if (p.inc <= 120000) return ok(L(`Family income ${inr(p.inc)} is within ₹1,20,000`, `குடும்ப வருமானம் ${inr(p.inc)}, ₹1,20,000 வரம்புக்குள் உள்ளது`));
       if (p.inc <= 250000) return chk(L(`Family income ${inr(p.inc)} is above today’s ₹1,20,000 limit, but the limit rises to ₹2,50,000 under the 2027 scheme contract (from January 2027)`, `குடும்ப வருமானம் ${inr(p.inc)} தற்போதைய ₹1,20,000 வரம்புக்கு மேல் உள்ளது; ஆனால் 2027 ஒப்பந்தத்தில் (ஜனவரி 2027 முதல்) வரம்பு ₹2,50,000 ஆக உயர்கிறது`));
       return null;
     }},

    {id: 'pmayu', n: 'PM Awas Yojana – Urban 2.0', ta: 'பிரதமர் வீட்டுவசதித் திட்டம் – நகர்ப்புறம் 2.0', by: 'c', c: 'housing', u: 'https://pmay-urban.gov.in', w: 'online', d: ['aadhaar', 'income', 'nohouse'],
     b: L('Help to build or buy a house: central assistance, or an interest subsidy of up to ₹1.8 lakh on a home loan', 'வீடு கட்ட / வாங்க உதவி: மத்திய அரசு நிதியுதவி அல்லது வீட்டுக் கடனுக்கு ₹1.8 லட்சம் வரை வட்டி மானியம்'),
     t: p => !p.rural && !p.pucca && p.inc != null && p.inc <= 900000 && p.age >= 18 ? ok(L('Lives in a town or city without a pucca house', 'பக்கா வீடு இல்லாமல் நகரத்தில் வசிக்கிறீர்கள்'),
       p.inc <= 300000 ? L('Income fits the EWS group (up to ₹3 lakh)', 'வருமானம் EWS பிரிவில் (₹3 லட்சம் வரை)') : p.inc <= 600000 ? L('Income fits the LIG group (₹3–6 lakh)', 'வருமானம் LIG பிரிவில் (₹3–6 லட்சம்)') : L('Income fits the MIG group (₹6–9 lakh)', 'வருமானம் MIG பிரிவில் (₹6–9 லட்சம்)')) : null},

    {id: 'pmayg', n: 'PM Awas Yojana – Gramin', ta: 'பிரதமர் வீட்டுவசதித் திட்டம் – கிராமப்புறம்', by: 'c', c: 'housing', u: 'https://pmayg.nic.in', w: 'panchayat', d: ['aadhaar', 'bank', 'job'],
     b: L('Money to build a pucca house in a village, paid in instalments', 'கிராமத்தில் பக்கா வீடு கட்டத் தவணைகளாக நிதியுதவி'),
     t: p => p.rural && !p.pucca && p.age >= 18 && (p.bpl || (p.inc != null && p.inc <= 300000)) ? chk(L('Lives in a village without a pucca house', 'பக்கா வீடு இல்லாமல் கிராமத்தில் வசிக்கிறீர்கள்'), LOW,
       L('Selection is from the Awaas+ survey list kept by the panchayat', 'ஊராட்சியின் Awaas+ கணக்கெடுப்புப் பட்டியலிலிருந்து தேர்வு')) : null},

    {id: 'vetriveedu', n: 'Vetri Veedu (formerly Kalaignar Kanavu Illam)', ta: 'வெற்றி வீடு (முன்பு கலைஞரின் கனவு இல்லம்)', by: 'tn', c: 'housing', u: 'https://www.tnrd.tn.gov.in', w: 'panchayat', d: ['aadhaar', 'ration', 'land'],
     b: L('A concrete house in place of a hut in rural Tamil Nadu', 'கிராமப்புறத் தமிழ்நாட்டில் குடிசைக்குப் பதிலாகக் கான்கிரீட் வீடு'),
     t: p => p.tn && p.rural && !p.pucca && p.age >= 18 ? chk(L('Rural Tamil Nadu, no pucca house', 'கிராமப்புறத் தமிழ்நாடு, பக்கா வீடு இல்லை'),
       L('Renamed in the 2026–27 budget; families are chosen through the panchayat hut survey', '2026–27 நிதிநிலை அறிக்கையில் பெயர் மாற்றம்; ஊராட்சி குடிசைக் கணக்கெடுப்பு மூலம் தேர்வு')) : null},

    {id: 'pmkisan', n: 'PM-KISAN', ta: 'பிரதமர் கிசான் நிதி', by: 'c', c: 'farm', u: 'https://pmkisan.gov.in', w: 'csc', d: ['aadhaar', 'land', 'bank'],
     b: L('₹6,000 a year, paid in three instalments straight to your bank', 'ஆண்டுக்கு ₹6,000, மூன்று தவணைகளாக நேரடியாக வங்கிக் கணக்கில்'),
     t: p => p.occ === 'farmer' && p.land && !p.tax ? ok(L('Farmer who owns cultivable land', 'சொந்த விவசாய நிலம் உள்ள விவசாயி'), L('Not an income-tax payer', 'வருமான வரி செலுத்துபவர் அல்ல')) : null},

    {id: 'pmfby', n: 'PM Fasal Bima Yojana', ta: 'பிரதமர் பயிர்க் காப்பீட்டுத் திட்டம்', by: 'c', c: 'farm', u: 'https://pmfby.gov.in', w: 'bank', d: ['aadhaar', 'land', 'sowing', 'bank'],
     b: L('Low-premium crop insurance against drought, flood and pests', 'வறட்சி, வெள்ளம், பூச்சித் தாக்குதலுக்குக் குறைந்த பிரீமியம் பயிர்க் காப்பீடு'),
     t: p => p.occ === 'farmer' ? ok(L('Farmer (owner or tenant) growing notified crops', 'அறிவிக்கப்பட்ட பயிர் செய்யும் விவசாயி (சொந்த / குத்தகை)')) : null},

    {id: 'kcc', n: 'Kisan Credit Card', ta: 'கிசான் கடன் அட்டை', by: 'c', c: 'farm', u: 'https://pmkisan.gov.in', w: 'bank', d: ['aadhaar', 'land', 'photo'],
     b: L('Crop loans at low interest, with a rebate for paying on time', 'குறைந்த வட்டியில் பயிர்க் கடன்; உரிய நேரத்தில் திருப்பிச் செலுத்தினால் கூடுதல் சலுகை'),
     t: p => p.occ === 'farmer' || p.occ === 'fisher' ? ok(p.occ === 'fisher' ? L('Fishers can get a Kisan Credit Card too', 'மீனவர்களும் கிசான் கடன் அட்டை பெறலாம்') : L('Farmer, tenant farmer or sharecropper', 'விவசாயி, குத்தகை விவசாயி அல்லது பங்குதாரர்')) : null},

    {id: 'pmuy', n: 'PM Ujjwala Yojana', ta: 'பிரதமர் உஜ்வாலா திட்டம்', by: 'c', c: 'women', u: 'https://www.pmuy.gov.in', w: 'gas', d: ['aadhaar', 'ration', 'bank'],
     b: L('Free LPG connection with the first refill and a stove', 'இலவச LPG இணைப்பு, முதல் சிலிண்டர் மற்றும் அடுப்பு'),
     t: p => p.g === 'f' && p.age >= 18 && !p.lpg && (p.bpl || (p.inc != null && p.inc <= 200000)) ? ok(L('Woman aged 18 or older', '18 வயது அல்லது அதற்கு மேற்பட்ட பெண்'), L('No LPG connection at home', 'வீட்டில் LPG இணைப்பு இல்லை'), LOW) : null},

    {id: 'mut', n: 'Magalir Urimai Thogai (formerly Kalaignar Magalir Urimai Thogai)', ta: 'மகளிர் உரிமைத் தொகை', by: 'tn', c: 'women', u: 'https://kmut.tn.gov.in', w: 'esevai', d: ['ration', 'aadhaar', 'bank', 'electricity'],
     b: L('₹1,000 a month to the woman head of the family (the promised rise to ₹2,500 had not started by December 2026)', 'குடும்பத் தலைவிக்கு மாதம் ₹1,000 (வாக்குறுதியளிக்கப்பட்ட ₹2,500 உயர்வு டிசம்பர் 2026 வரை தொடங்கவில்லை)'),
     t: p => p.tn && p.g === 'f' && p.age >= 21 && p.inc != null && p.inc < 250000 && !p.tax && p.occ !== 'govt' ? ok(L('Woman aged 21+ in Tamil Nadu', 'தமிழ்நாட்டில் 21 வயதுக்கு மேற்பட்ட பெண்'),
       L(`Family income ${inr(p.inc)} is below ₹2,50,000`, `குடும்ப வருமானம் ${inr(p.inc)}, ₹2,50,000-க்குக் கீழ்`),
       L('Also needs: under 5 acres of wet or 10 acres of dry land, under 3,600 units of electricity a year, one woman per ration card', 'மேலும்: 5 ஏக்கர் நன்செய் / 10 ஏக்கர் புன்செய்க்குக் குறைவு, ஆண்டுக்கு 3,600 யூனிட்டுக்குக் குறைவான மின்சாரம், ஒரு அட்டைக்கு ஒரு பெண்')) : null},

    {id: 'freebus', n: 'Free bus travel for women (formerly Vidiyal Payanam)', ta: 'மகளிருக்கு இலவசப் பேருந்துப் பயணம் (முன்பு விடியல் பயணம்)', by: 'tn', c: 'women', u: 'https://www.tn.gov.in', w: 'bus', d: [],
     b: L('Free travel on Tamil Nadu government town buses', 'தமிழ்நாடு அரசு நகரப் பேருந்துகளில் இலவசப் பயணம்'),
     t: p => p.tn && (p.g === 'f' || p.g === 't' || p.dis !== 'none') ? ok(p.g === 'f' ? L('Women travel free', 'பெண்களுக்கு இலவசம்') : p.g === 't' ? L('Transgender persons travel free', 'திருநங்கையருக்கு இலவசம்') : L('Persons with disabilities travel free', 'மாற்றுத்திறனாளிகளுக்கு இலவசம்')) : null},

    {id: 'mrmbs', n: 'Dr. Muthulakshmi Reddy Maternity Benefit', ta: 'டாக்டர் முத்துலட்சுமி ரெட்டி மகப்பேறு நிதியுதவித் திட்டம்', by: 'tn', c: 'women', u: 'https://picme.tn.gov.in', w: 'phc', d: ['picme', 'aadhaar', 'bank'],
     b: L('₹18,000 per child for the first two births: ₹14,000 in cash and a ₹4,000 nutrition kit', 'முதல் இரண்டு பிரசவங்களுக்குக் குழந்தைக்கு ₹18,000: ₹14,000 பணம் + ₹4,000 ஊட்டச்சத்துப் பெட்டகம்'),
     t: p => p.tn && p.preg && p.age >= 19 ? ok(L('Pregnant, aged 19 or older', 'கர்ப்பிணி, 19 வயது அல்லது அதற்கு மேல்'), L('Register on PICME at your nearest government health centre', 'அருகிலுள்ள அரசு சுகாதார நிலையத்தில் PICME-இல் பதிவு செய்யுங்கள்')) : null},

    {id: 'pmmvy', n: 'PM Matru Vandana Yojana', ta: 'பிரதமர் மாத்ரு வந்தனா திட்டம்', by: 'c', c: 'women', u: 'https://pmmvy.wcd.gov.in', w: 'anganwadi', d: ['aadhaar', 'mcp', 'bank'],
     b: L('₹5,000 for the first child; ₹6,000 for a second child if it is a girl', 'முதல் குழந்தைக்கு ₹5,000; இரண்டாவது பெண் குழந்தைக்கு ₹6,000'),
     t: p => p.preg && p.age >= 19 ? ok(L('Pregnant, aged 19 or older', 'கர்ப்பிணி, 19 வயது அல்லது அதற்கு மேல்')) : null},

    {id: 'ssy', n: 'Sukanya Samriddhi Yojana', ta: 'செல்வமகள் சேமிப்புத் திட்டம்', by: 'c', c: 'women', u: 'https://www.indiapost.gov.in', w: 'bank', d: ['birth', 'aadhaar', 'pan'],
     b: L('High-interest, tax-free savings account for your daughter', 'உங்கள் மகளுக்கு அதிக வட்டி, வரிவிலக்கு உள்ள சேமிப்புக் கணக்கு'),
     t: p => p.dau ? ok(L('You have a daughter under 10', '10 வயதுக்குட்பட்ட மகள் உள்ளார்')) : null},

    {id: 'pudhumai', n: 'Pudhumai Penn', ta: 'புதுமைப் பெண்', by: 'tn', c: 'edu', u: 'https://www.myscheme.gov.in/schemes/pudhumai-penn-scheme', w: 'college', d: ['school', 'college', 'aadhaar', 'bank'],
     b: L('₹1,000 a month while you study after class 12', '12-ஆம் வகுப்புக்குப் பின் படிக்கும் காலத்தில் மாதம் ₹1,000'),
     t: p => p.tn && (p.g === 'f' || p.g === 't') && p.occ === 'student' && p.gs ? ok(L('Girl student in higher education', 'உயர்கல்வி பயிலும் மாணவி'), L('Studied classes 6–12 in a government or government-aided (Tamil-medium) school', '6–12 வகுப்பு அரசு / அரசு உதவி பெறும் (தமிழ்வழி) பள்ளியில் படித்தவர்')) : null},

    {id: 'pudhalvan', n: 'Tamil Pudhalvan', ta: 'தமிழ்ப் புதல்வன்', by: 'tn', c: 'edu', u: 'https://dte.tn.gov.in/tamil-pudhalvan', w: 'college', d: ['school', 'college', 'aadhaar', 'bank'],
     b: L('₹1,000 a month while you study after class 12 (apply on the UMIS portal)', '12-ஆம் வகுப்புக்குப் பின் படிக்கும் காலத்தில் மாதம் ₹1,000 (UMIS தளத்தில் விண்ணப்பம்)'),
     t: p => p.tn && p.g === 'm' && p.occ === 'student' && p.gs ? ok(L('Boy student in higher education', 'உயர்கல்வி பயிலும் மாணவர்'), L('Studied classes 6–12 in a government or government-aided (Tamil-medium) school', '6–12 வகுப்பு அரசு / அரசு உதவி பெறும் (தமிழ்வழி) பள்ளியில் படித்தவர்')) : null},

    {id: 'postmatric', n: 'Post-matric scholarship (SC / ST / BC / MBC / minority)', ta: 'பத்தாம் வகுப்புக்குப் பிந்தைய கல்வி உதவித்தொகை', by: 'c', c: 'edu', u: 'https://scholarships.gov.in', w: 'online', d: ['community', 'income', 'marks', 'bank'],
     b: L('Tuition fees and a monthly maintenance allowance for studies after class 10', '10-ஆம் வகுப்புக்குப் பிந்தைய படிப்புக்குக் கல்விக் கட்டணமும் மாதாந்திரப் பராமரிப்புத் தொகையும்'),
     t: p => p.occ === 'student' && ['sc', 'st', 'bc', 'mbc', 'min'].includes(p.cat) && p.inc != null && p.inc <= 250000 ? ok(L('Student from an eligible community', 'தகுதியுள்ள சமூகப் பிரிவைச் சேர்ந்த மாணவர்'),
       L(`Family income ${inr(p.inc)} is within ₹2,50,000 (some minority schemes use ₹2 lakh; a rise to ₹4.5 lakh is planned)`, `குடும்ப வருமானம் ${inr(p.inc)}, ₹2,50,000-க்குள் (சில சிறுபான்மைத் திட்டங்களுக்கு ₹2 லட்சம்; ₹4.5 லட்சமாக உயர்த்தத் திட்டம்)`)) : null},

    {id: 'firstgrad', n: 'First graduate tuition fee concession', ta: 'முதல் பட்டதாரி கல்விக் கட்டணச் சலுகை', by: 'tn', c: 'edu', u: 'https://www.tn.gov.in', w: 'college', d: ['fg', 'community'],
     b: L('Tuition fee waiver for the first graduate in a family, in counselling-based admissions', 'கலந்தாய்வு மூலம் சேர்ந்த, குடும்பத்தின் முதல் பட்டதாரிக்குக் கல்விக் கட்டண விலக்கு'),
     t: p => p.tn && p.occ === 'student' && p.fg ? ok(L('First graduate in your family', 'உங்கள் குடும்பத்தின் முதல் பட்டதாரி')) : null},

    {id: 'naan', n: 'Naan Mudhalvan', ta: 'நான் முதல்வன்', by: 'tn', c: 'edu', u: 'https://www.naanmudhalvan.tn.gov.in', w: 'online', d: ['aadhaar'],
     b: L('Free skill courses, career guidance and placement support', 'இலவசத் திறன் பயிற்சி, வேலைவாய்ப்பு வழிகாட்டல் மற்றும் வேலைவாய்ப்பு உதவி'),
     t: p => p.tn && ['student', 'unemployed'].includes(p.occ) && p.age >= 16 && p.age <= 35 ? ok(L('Student or job seeker aged 16–35 in Tamil Nadu', 'தமிழ்நாட்டில் 16–35 வயது மாணவர் / வேலை தேடுபவர்')) : null},

    {id: 'pmis', n: 'PM Internship Scheme', ta: 'பிரதமர் உள்ளகப் பயிற்சித் திட்டம்', by: 'c', c: 'work', u: 'https://pminternship.mca.gov.in', w: 'online', d: ['aadhaar', 'marks'],
     b: L('12-month internship in a top company, with a monthly stipend and a one-time grant', 'முன்னணி நிறுவனத்தில் 12 மாத உள்ளகப் பயிற்சி, மாத உதவித்தொகை மற்றும் ஒருமுறை மானியம்'),
     t: p => p.age >= 18 && p.age <= 25 && ['unemployed', 'student'].includes(p.occ) && p.inc != null && p.inc <= 800000 ? chk(
       p.age >= 21 && p.age <= 24 ? L('Aged 21–24', '21–24 வயது') : L('Eligibility was widened in 2026 (reported as 18–25): check the portal', '2026-இல் தகுதி விரிவாக்கப்பட்டது (18–25 என அறிவிப்பு): தளத்தில் சரிபார்க்கவும்'),
       L(`Family income ${inr(p.inc)} is within ₹8 lakh`, `குடும்ப வருமானம் ${inr(p.inc)}, ₹8 லட்சத்துக்குள்`), L('Must not be in full-time study or a full-time job', 'முழுநேரப் படிப்பிலோ முழுநேர வேலையிலோ இருக்கக்கூடாது')) : null},

    {id: 'apy', n: 'Atal Pension Yojana', ta: 'அடல் ஓய்வூதியத் திட்டம்', by: 'c', c: 'money', u: 'https://www.pfrda.org.in', w: 'bank', d: ['aadhaar', 'bank'],
     b: L('Guaranteed pension of ₹1,000 to ₹5,000 a month after age 60', '60 வயதுக்குப் பின் மாதம் ₹1,000 முதல் ₹5,000 வரை உறுதியான ஓய்வூதியம்'),
     t: p => p.age >= 18 && p.age <= 40 && !p.tax ? ok(L('Aged 18–40', '18–40 வயது'), L('Not an income-tax payer (required since October 2022)', 'வருமான வரி செலுத்துபவர் அல்ல (அக்டோபர் 2022 முதல் கட்டாயம்)')) : null},

    {id: 'pmsym', n: 'PM Shram Yogi Maandhan', ta: 'பிரதமர் ஷ்ரம் யோகி மான்தன்', by: 'c', c: 'money', u: 'https://maandhan.in', w: 'csc', d: ['aadhaar', 'bank'],
     b: L('₹3,000 a month pension after 60; the government matches your contribution', '60 வயதுக்குப் பின் மாதம் ₹3,000 ஓய்வூதியம்; உங்கள் பங்களிப்புக்குச் சமமாக அரசும் செலுத்தும்'),
     t: p => p.age >= 18 && p.age <= 40 && p.unorg && p.inc != null && p.inc <= 180000 && !p.epf && !p.tax ? ok(L('Unorganised worker aged 18–40', '18–40 வயது அமைப்புசாரா தொழிலாளர்'), L('Income up to ₹15,000 a month', 'மாத வருமானம் ₹15,000 வரை'), L('Not in EPF, ESIC or NPS', 'EPF, ESIC, NPS உறுப்பினர் அல்ல')) : null},

    {id: 'eshram', n: 'e-Shram card', ta: 'இ-ஷ்ரம் அட்டை', by: 'c', c: 'work', u: 'https://eshram.gov.in', w: 'csc', d: ['aadhaar', 'mobile', 'bank'],
     b: L('Registration as an unorganised worker, with ₹2 lakh accident cover and access to welfare schemes', 'அமைப்புசாரா தொழிலாளர் பதிவு; ₹2 லட்சம் விபத்துக் காப்பீடு மற்றும் நலத்திட்டங்கள்'),
     t: p => p.age >= 16 && (p.unorg || ['farmer', 'business', 'homemaker'].includes(p.occ)) && !p.epf && !p.tax
       ? (p.age <= 59 ? ok(L('Aged 16–59 in unorganised work', '16–59 வயது, அமைப்புசாரா வேலை'), L('Not in EPF or ESIC', 'EPF / ESIC உறுப்பினர் அல்ல'))
         : chk(L('In unorganised work; a 2026 government note says workers over 59 can also register', 'அமைப்புசாரா வேலை; 59 வயதுக்கு மேற்பட்டோரும் பதியலாம் என 2026 அரசுக் குறிப்பு கூறுகிறது'))) : null},

    {id: 'pmjjby', n: 'PM Jeevan Jyoti Bima Yojana', ta: 'பிரதமர் ஜீவன் ஜோதி காப்பீட்டுத் திட்டம்', by: 'c', c: 'insure', u: 'https://jansuraksha.gov.in', w: 'bank', d: ['bank', 'aadhaar'],
     b: L('₹2 lakh life cover for ₹436 a year', 'ஆண்டுக்கு ₹436-க்கு ₹2 லட்சம் ஆயுள் காப்பீடு'),
     t: p => p.age >= 18 && p.age <= 50 ? ok(L('Aged 18–50', '18–50 வயது')) : null},

    {id: 'pmsby', n: 'PM Suraksha Bima Yojana', ta: 'பிரதமர் சுரக்ஷா காப்பீட்டுத் திட்டம்', by: 'c', c: 'insure', u: 'https://jansuraksha.gov.in', w: 'bank', d: ['bank', 'aadhaar'],
     b: L('₹2 lakh accident cover for ₹20 a year', 'ஆண்டுக்கு ₹20-க்கு ₹2 லட்சம் விபத்துக் காப்பீடு'),
     t: p => p.age >= 18 && p.age <= 70 ? ok(L('Aged 18–70', '18–70 வயது')) : null},

    {id: 'oap', n: 'Old age pension (IGNOAPS / TN social security)', ta: 'முதியோர் ஓய்வூதியம்', byFn: p => p.tn ? 'tn' : 'c', c: 'money', u: 'https://nsap.nic.in', w: 'esevai', d: ['age', 'aadhaar', 'ration', 'bank'],
     b: L('Monthly pension for elderly people without enough support: ₹1,200 a month in Tamil Nadu (central share ₹200, or ₹500 from age 80)', 'போதிய ஆதரவற்ற முதியோருக்கு மாதாந்திர ஓய்வூதியம்: தமிழ்நாட்டில் மாதம் ₹1,200 (மத்திய பங்கு ₹200; 80 வயது முதல் ₹500)'),
     t: p => p.age >= 60 && (p.bpl || p.low) ? ok(L('Aged 60 or older', '60 வயது அல்லது அதற்கு மேல்'), LOW) : null},

    {id: 'widow', n: 'Widow pension (IGNWPS / TN destitute widow pension)', ta: 'விதவை ஓய்வூதியம்', byFn: p => p.tn ? 'tn' : 'c', c: 'money', u: 'https://nsap.nic.in', w: 'esevai', d: ['death', 'aadhaar', 'income', 'bank'],
     b: L('Monthly pension for widowed women with low income', 'குறைந்த வருமானமுள்ள கைம்பெண்களுக்கு மாதாந்திர ஓய்வூதியம்'),
     t: p => p.mar === 'widow' && p.g !== 'm' && p.age >= 18 && (p.bpl || p.low) ? ok(L('Widowed', 'கணவரை இழந்தவர்'), LOW) : null},

    {id: 'dispen', n: 'Disability pension / maintenance allowance', ta: 'மாற்றுத்திறனாளி ஓய்வூதியம் / பராமரிப்பு உதவித்தொகை', byFn: p => p.tn ? 'tn' : 'c', c: 'money', u: 'https://nsap.nic.in', w: 'esevai', d: ['disability', 'aadhaar', 'bank'],
     b: L('Monthly assistance for persons with disabilities', 'மாற்றுத்திறனாளிகளுக்கு மாதாந்திர உதவித்தொகை'),
     t: p => p.dis !== 'none' && (p.bpl || p.low) ? (p.dis === '80' ? ok(L('Disability of 80% or more', '80% அல்லது அதற்கு மேல் மாற்றுத்திறன்'), LOW)
       : chk(L('Disability of 40–79%', '40–79% மாற்றுத்திறன்'), LOW, L('The central pension needs 80%; Tamil Nadu’s allowance covers more categories', 'மத்திய ஓய்வூதியத்துக்கு 80% தேவை; தமிழ்நாட்டு உதவித்தொகை மேலும் பல பிரிவுகளுக்கு'))) : null},

    {id: 'udid', n: 'UDID card (Unique Disability ID)', ta: 'UDID அட்டை (தனித்துவ மாற்றுத்திறன் அடையாள அட்டை)', by: 'c', c: 'money', u: 'https://www.swavlambancard.gov.in', w: 'online', d: ['disability', 'photo', 'aadhaar'],
     b: L('One national disability card that unlocks concessions, pensions and reservations', 'சலுகைகள், ஓய்வூதியம், இடஒதுக்கீடு பெற ஒரே தேசிய மாற்றுத்திறன் அட்டை'),
     t: p => p.dis !== 'none' ? ok(L('Has a disability of 40% or more', '40% அல்லது அதற்கு மேல் மாற்றுத்திறன்')) : null},

    {id: 'svanidhi', n: 'PM SVANidhi', ta: 'பிரதமர் ஸ்வநிதி', by: 'c', c: 'work', u: 'https://pmsvanidhi.mohua.gov.in', w: 'online', d: ['vending', 'aadhaar'],
     b: L('Collateral-free loans of ₹15,000, then ₹25,000, then ₹50,000, with interest subsidy and digital cashback (extended to 2030)', 'பிணையில்லாக் கடன்: ₹15,000, பின் ₹25,000, பின் ₹50,000; வட்டி மானியம், டிஜிட்டல் கேஷ்பேக் (2030 வரை நீட்டிப்பு)'),
     t: p => p.occ === 'vendor' ? ok(L('Street vendor', 'தெருவோர வியாபாரி')) : null},

    {id: 'vishwakarma', n: 'PM Vishwakarma', ta: 'பிரதமர் விஸ்வகர்மா', by: 'c', c: 'work', u: 'https://pmvishwakarma.gov.in', w: 'csc', d: ['aadhaar', 'bank', 'ration'],
     b: L('Training with stipend, ₹15,000 toolkit help and loans up to ₹3 lakh at 5%', 'உதவித்தொகையுடன் பயிற்சி, ₹15,000 கருவிப் பெட்டி உதவி, 5% வட்டியில் ₹3 லட்சம் வரை கடன்'),
     t: p => p.occ === 'artisan' && p.age >= 18 ? chk(L('Artisan aged 18 or older', '18 வயதுக்கு மேற்பட்ட கைவினைஞர்'), L('Covers 18 trades such as carpenter, blacksmith, potter, tailor, cobbler and goldsmith', 'தச்சர், கொல்லர், குயவர், தையல், செருப்புத் தைப்பவர், பொற்கொல்லர் உள்ளிட்ட 18 தொழில்கள்')) : null},

    {id: 'mudra', n: 'PM Mudra Yojana', ta: 'பிரதமர் முத்ரா கடன் திட்டம்', by: 'c', c: 'work', u: 'https://www.mudra.org.in', w: 'bank', d: ['aadhaar', 'pan', 'project'],
     b: L('Business loans without collateral, up to ₹10 lakh (up to ₹20 lakh for those who repaid an earlier Tarun loan)', 'பிணையில்லாத் தொழில் கடன் ₹10 லட்சம் வரை (முந்தைய தருண் கடனைத் திருப்பிச் செலுத்தியவர்களுக்கு ₹20 லட்சம் வரை)'),
     t: p => ['business', 'vendor', 'artisan'].includes(p.occ) && p.age >= 18 ? ok(L('Runs or wants to start a small non-farm business', 'சிறு (விவசாயம் அல்லாத) தொழில் நடத்துகிறீர்கள் / தொடங்க விரும்புகிறீர்கள்')) : null},

    {id: 'standup', n: 'Stand-Up India', ta: 'ஸ்டாண்ட்-அப் இந்தியா', by: 'c', c: 'work', u: 'https://www.standupmitra.in', w: 'bank', d: ['aadhaar', 'pan', 'project', 'community'],
     b: L('Bank loans from ₹10 lakh to ₹1 crore for a new enterprise', 'புதிய தொழிலுக்கு ₹10 லட்சம் முதல் ₹1 கோடி வரை வங்கிக் கடன்'),
     t: p => p.occ === 'business' && p.age >= 18 && (p.g === 'f' || p.cat === 'sc' || p.cat === 'st') ? ok(p.g === 'f' ? L('Woman entrepreneur', 'பெண் தொழில்முனைவோர்') : L('SC/ST entrepreneur', 'SC/ST தொழில்முனைவோர்'), L('For a first (greenfield) enterprise', 'முதல் (புதிய) தொழிலுக்கு')) : null},

    {id: 'needs', n: 'NEEDS (New Entrepreneur-cum-Enterprise Development)', ta: 'புதிய தொழில்முனைவோர் மற்றும் நிறுவன மேம்பாட்டுத் திட்டம் (NEEDS)', by: 'tn', c: 'work', u: 'https://www.myscheme.gov.in/schemes/needs', w: 'dic', d: ['qual', 'aadhaar', 'project'],
     b: L('25% capital subsidy (up to ₹75 lakh) and 3% interest subvention, for projects of ₹10 lakh to ₹5 crore', '₹10 லட்சம் முதல் ₹5 கோடி வரையிலான திட்டங்களுக்கு 25% மூலதன மானியம் (₹75 லட்சம் வரை), 3% வட்டி மானியம்'),
     t: p => { const sp = p.g === 'f' || p.g === 't' || ['sc', 'st', 'bc', 'mbc', 'min'].includes(p.cat) || p.dis !== 'none' || p.exsvc; const max = sp ? 45 : 35;
       return p.tn && ['business', 'unemployed'].includes(p.occ) && p.age >= 21 && p.age <= max ? chk(L(`Aged 21–${max}${sp ? ' (special category)' : ''}`, `21–${max} வயது${sp ? ' (சிறப்புப் பிரிவு)' : ''}`),
         L('Needs a degree, diploma or ITI qualification and a first-generation enterprise', 'பட்டம் / டிப்ளமோ / ITI தகுதியும் முதல் தலைமுறைத் தொழிலும் தேவை')) : null; }},

    {id: 'pmegp', n: 'PMEGP', ta: 'பிரதமர் வேலைவாய்ப்பு உருவாக்கத் திட்டம் (PMEGP)', by: 'c', c: 'work', u: 'https://www.kviconline.gov.in/pmegpeportal', w: 'online', d: ['aadhaar', 'project', 'community'],
     b: L('15–35% subsidy on a loan to start a manufacturing or service unit', 'உற்பத்தி / சேவை அலகு தொடங்கக் கடனுக்கு 15–35% மானியம்'),
     t: p => p.age >= 18 && ['business', 'unemployed', 'artisan'].includes(p.occ) ? ok(L('Aged 18 or older, starting a new unit', '18 வயதுக்கு மேல், புதிய அலகு தொடங்குபவர்')) : null},
  ];

  root.CivicCore = {SCHEMES: S, DOCS, PLACES, CHECKED: '26 December 2026'};
})(typeof window !== 'undefined' ? window : globalThis);
