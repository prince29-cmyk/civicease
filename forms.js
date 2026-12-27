/* CivicEase application sheets: the extra details each scheme's application asks for,
   and the steps at each kind of office. Used to print a filled-in help sheet that the
   person takes along when filling the official form. */
(function (root) {
  const L = (en, ta) => ({en, ta});

  // Asked for every scheme. "from" copies a value already in the main form.
  const COMMON = [
    {k: 'name', l: L('Applicant’s full name', 'விண்ணப்பதாரர் முழுப் பெயர்'), from: 'name', req: true},
    {k: 'parent', l: L('Father’s or husband’s name', 'தந்தை / கணவர் பெயர்')},
    {k: 'dob', l: L('Date of birth', 'பிறந்த தேதி'), type: 'date'},
    {k: 'door', l: L('Door number and street', 'கதவு எண், தெரு')},
    {k: 'village', l: L('Village or town', 'கிராமம் / ஊர்')},
    {k: 'taluk', l: L('Taluk', 'வட்டம்')},
    {k: 'dist', l: L('District', 'மாவட்டம்'), from: 'dist'},
    {k: 'pin', l: L('PIN code', 'அஞ்சல் குறியீடு'), type: 'pin'},
    {k: 'mobile', l: L('Mobile number', 'கைபேசி எண்'), type: 'tel'},
  ];

  // Never typed into the page: printed as empty boxes to write by hand.
  const HANDWRITE = [
    {k: 'aadhaar', l: L('Aadhaar number', 'ஆதார் எண்'), boxes: 12},
    {k: 'acct', l: L('Bank account number', 'வங்கிக் கணக்கு எண்'), boxes: 16},
    {k: 'ifsc', l: L('Bank IFSC code', 'வங்கி IFSC குறியீடு'), boxes: 11},
  ];

  const F = {
    landNo: {k: 'landNo', l: L('Land survey number (from patta)', 'நில அளவை எண் (பட்டாவில் உள்ளது)')},
    acres: {k: 'acres', l: L('Land area (acres)', 'நிலப் பரப்பு (ஏக்கர்)'), type: 'number'},
    crop: {k: 'crop', l: L('Crop and season', 'பயிர் மற்றும் பருவம்')},
    inst: {k: 'inst', l: L('School or college name', 'பள்ளி / கல்லூரி பெயர்')},
    course: {k: 'course', l: L('Course and year of study', 'படிப்பு மற்றும் ஆண்டு')},
    trade: {k: 'trade', l: L('Trade or business', 'தொழில் / வணிகம்')},
    loan: {k: 'loan', l: L('Loan amount needed (₹)', 'தேவையான கடன் தொகை (₹)'), type: 'number'},
    bizAddr: {k: 'bizAddr', l: L('Where the business runs', 'தொழில் நடக்கும் இடம்')},
    edd: {k: 'edd', l: L('Expected delivery date, or child’s date of birth', 'பிரசவ எதிர்பார்ப்புத் தேதி / குழந்தையின் பிறந்த தேதி'), type: 'date'},
    picme: {k: 'picme', l: L('PICME registration number (from the VHN or PHC)', 'PICME பதிவு எண் (கிராம சுகாதார செவிலியர் / ஆரம்ப சுகாதார நிலையம்)')},
    dauName: {k: 'dauName', l: L('Daughter’s name', 'மகளின் பெயர்')},
    dauDob: {k: 'dauDob', l: L('Daughter’s date of birth', 'மகளின் பிறந்த தேதி'), type: 'date'},
    spouse: {k: 'spouse', l: L('Late husband’s name', 'மறைந்த கணவரின் பெயர்')},
    death: {k: 'death', l: L('Date of husband’s death', 'கணவர் இறந்த தேதி'), type: 'date'},
    disType: {k: 'disType', l: L('Type of disability', 'மாற்றுத்திறன் வகை')},
    disPct: {k: 'disPct', l: L('Disability percentage (from the medical certificate)', 'மாற்றுத்திறன் சதவீதம் (மருத்துவச் சான்றில்)'), type: 'number'},
    nominee: {k: 'nominee', l: L('Nominee’s name and relationship', 'வாரிசுதாரர் பெயர், உறவுமுறை')},
    pension: {k: 'pension', l: L('Pension you choose (₹1,000 to ₹5,000 a month)', 'தேர்ந்தெடுக்கும் ஓய்வூதியம் (மாதம் ₹1,000 – ₹5,000)'), type: 'select', opts: ['1000', '2000', '3000', '4000', '5000']},
    family: {k: 'family', l: L('Family members (name, age, relationship)', 'குடும்ப உறுப்பினர்கள் (பெயர், வயது, உறவு)'), type: 'textarea'},
    qual: {k: 'qual', l: L('Highest qualification', 'உயர் கல்வித் தகுதி')},
    vend: {k: 'vend', l: L('Vending place and town or city corporation', 'விற்பனை இடம், நகராட்சி / மாநகராட்சி')},
  };

  const BY = {
    pmjay: [F.family], cmchis: [F.family],
    pmayu: [F.family], pmayg: [F.family], vetriveedu: [F.landNo],
    pmkisan: [F.landNo, F.acres], pmfby: [F.landNo, F.acres, F.crop], kcc: [F.landNo, F.acres, F.crop],
    pmuy: [F.family], mut: [], freebus: [],
    mrmbs: [F.edd, F.picme], pmmvy: [F.edd],
    ssy: [F.dauName, F.dauDob],
    pudhumai: [F.inst, F.course], pudhalvan: [F.inst, F.course], postmatric: [F.inst, F.course], firstgrad: [F.inst, F.course],
    naan: [F.qual, F.inst], pmis: [F.qual],
    apy: [F.pension, F.nominee], pmsym: [F.nominee], eshram: [F.nominee], pmjjby: [F.nominee], pmsby: [F.nominee],
    oap: [], widow: [F.spouse, F.death],
    dispen: [F.disType, F.disPct], udid: [F.disType, F.disPct],
    svanidhi: [F.vend, F.loan], vishwakarma: [F.trade], mudra: [F.trade, F.loan, F.bizAddr],
    standup: [F.trade, F.loan, F.bizAddr], needs: [F.trade, F.loan, F.bizAddr, F.qual], pmegp: [F.trade, F.loan, F.bizAddr],
  };

  // What to do at each kind of office (keys match CivicCore.PLACES).
  const STEPS = {
    esevai: [L('Take the original documents and one photocopy of each.', 'அசல் ஆவணங்களும் ஒவ்வொன்றின் ஒரு நகலும் எடுத்துச் செல்லுங்கள்.'),
             L('At the e-Sevai centre, ask for this scheme by name. The operator fills the online form using this sheet.', 'இ-சேவை மையத்தில் இந்தத் திட்டத்தின் பெயரைச் சொல்லுங்கள். இந்தத் தாளைப் பார்த்து இயக்குநர் இணையப் படிவத்தை நிரப்புவார்.'),
             L('Pay the small service fee and keep the acknowledgement slip with the application number.', 'சிறிய சேவைக் கட்டணம் செலுத்தி, விண்ணப்ப எண் உள்ள ஒப்புகைச் சீட்டைப் பத்திரமாக வைத்திருங்கள்.'),
             L('Track the status with that number on the official site or at the centre.', 'அந்த எண்ணைக் கொண்டு அதிகாரப்பூர்வ தளத்தில் அல்லது மையத்தில் நிலையை அறியலாம்.')],
    csc: [L('Go to a Common Service Centre (CSC) with your Aadhaar card and the mobile linked to it.', 'ஆதார் அட்டை மற்றும் அதனுடன் இணைந்த கைபேசியுடன் பொதுச் சேவை மையத்துக்குச் செல்லுங்கள்.'),
          L('The operator registers you online; you may need your fingerprint or an OTP.', 'இயக்குநர் இணையத்தில் பதிவு செய்வார்; கைரேகை அல்லது OTP தேவைப்படலாம்.'),
          L('Keep the printed registration or card they give you.', 'அவர்கள் தரும் பதிவுச் சீட்டு அல்லது அட்டையைப் பத்திரமாக வைத்திருங்கள்.')],
    bank: [L('Go to the bank branch where you have a savings account.', 'உங்களுக்குச் சேமிப்புக் கணக்கு உள்ள வங்கிக் கிளைக்குச் செல்லுங்கள்.'),
           L('Ask for this scheme’s form, fill it using this sheet, and sign it.', 'இந்தத் திட்டத்தின் படிவத்தைக் கேட்டு, இந்தத் தாளைப் பார்த்து நிரப்பிக் கையெழுத்திடுங்கள்.'),
           L('Give the form with Aadhaar and passbook copies; the premium or contribution is taken from your account.', 'ஆதார், பாஸ்புக் நகல்களுடன் படிவத்தைக் கொடுங்கள்; கட்டணம் உங்கள் கணக்கிலிருந்து எடுக்கப்படும்.')],
    phc: [L('Register the pregnancy early at the PHC or with the village health nurse (VHN).', 'கர்ப்பத்தை ஆரம்ப சுகாதார நிலையத்தில் அல்லது கிராம சுகாதார செவிலியரிடம் முன்கூட்டியே பதிவு செய்யுங்கள்.'),
          L('Get your PICME number and mother-and-child card.', 'PICME எண் மற்றும் தாய்-சேய் அட்டையைப் பெறுங்கள்.'),
          L('Attend the check-ups; instalments are paid to your bank account after each stage.', 'பரிசோதனைகளுக்குச் செல்லுங்கள்; ஒவ்வொரு கட்டத்துக்கும் பின் தவணை வங்கிக் கணக்கில் வரும்.')],
    anganwadi: [L('Visit your nearest anganwadi centre.', 'அருகிலுள்ள அங்கன்வாடி மையத்துக்குச் செல்லுங்கள்.'),
                L('The anganwadi worker registers you and fills the form with you.', 'அங்கன்வாடிப் பணியாளர் உங்களைப் பதிவு செய்து படிவத்தை நிரப்ப உதவுவார்.'),
                L('Keep copies of everything you submit.', 'கொடுக்கும் அனைத்தின் நகல்களையும் வைத்திருங்கள்.')],
    panchayat: [L('Meet the village panchayat president, secretary or the Block Development Office.', 'ஊராட்சித் தலைவர், செயலர் அல்லது வட்டார வளர்ச்சி அலுவலகத்தைச் சந்தியுங்கள்.'),
                L('Ask whether your family is on the survey list, and ask to be added if it is not.', 'உங்கள் குடும்பம் கணக்கெடுப்புப் பட்டியலில் உள்ளதா எனக் கேளுங்கள்; இல்லையெனில் சேர்க்கக் கேளுங்கள்.'),
                L('Raise it at the Grama Sabha meeting if needed.', 'தேவைப்பட்டால் கிராம சபைக் கூட்டத்தில் எழுப்புங்கள்.')],
    college: [L('Ask your school or college scholarship section for the form or portal link.', 'உங்கள் பள்ளி / கல்லூரியின் உதவித்தொகைப் பிரிவிடம் படிவம் அல்லது இணைப்பைக் கேளுங்கள்.'),
              L('Apply online before the deadline with your marks, community and income certificates.', 'மதிப்பெண், சாதி, வருமானச் சான்றுகளுடன் கடைசித் தேதிக்கு முன் இணையத்தில் விண்ணப்பியுங்கள்.'),
              L('The institution verifies and forwards it; money comes to your bank account.', 'நிறுவனம் சரிபார்த்து அனுப்பும்; பணம் உங்கள் வங்கிக் கணக்கில் வரும்.')],
    online: [L('Open the official site from the scheme card.', 'திட்ட அட்டையிலுள்ள அதிகாரப்பூர்வ தளத்தைத் திறங்கள்.'),
             L('Register with your mobile number and fill the form using this sheet.', 'கைபேசி எண்ணுடன் பதிவு செய்து, இந்தத் தாளைப் பார்த்துப் படிவத்தை நிரப்புங்கள்.'),
             L('Upload the documents and save the application number.', 'ஆவணங்களைப் பதிவேற்றி, விண்ணப்ப எண்ணைச் சேமியுங்கள்.')],
    dic: [L('Prepare a short project report: what you will make or sell, the cost and the expected income.', 'சிறு திட்ட அறிக்கை தயாரியுங்கள்: என்ன செய்வீர்கள் / விற்பீர்கள், செலவு, எதிர்பார்க்கும் வருமானம்.'),
          L('Apply online or at the District Industries Centre (DIC).', 'இணையத்தில் அல்லது மாவட்டத் தொழில் மையத்தில் (DIC) விண்ணப்பியுங்கள்.'),
          L('Attend the interview and the training; the bank then sanctions the loan.', 'நேர்காணல், பயிற்சியில் கலந்துகொள்ளுங்கள்; பின் வங்கி கடன் அனுமதிக்கும்.')],
    gas: [L('Go to the nearest LPG distributor (Indane, Bharat Gas or HP Gas).', 'அருகிலுள்ள எரிவாயு விநியோகஸ்தரிடம் செல்லுங்கள் (இண்டேன், பாரத் கேஸ், HP கேஸ்).'),
          L('Fill the connection form using this sheet; the form is in the woman’s name.', 'இந்தத் தாளைப் பார்த்து இணைப்புப் படிவத்தை நிரப்புங்கள்; படிவம் பெண்ணின் பெயரில்.'),
          L('Give Aadhaar, ration card and bank details; keep the receipt.', 'ஆதார், குடும்ப அட்டை, வங்கி விவரங்களைக் கொடுத்து ரசீதை வைத்திருங்கள்.')],
    cmchis: [L('Get an income certificate from the VAO, if your ration card does not already qualify you.', 'குடும்ப அட்டை மட்டும் போதாவிட்டால், கிராம நிர்வாக அலுவலரிடம் வருமானச் சான்று பெறுங்கள்.'),
             L('Go to the CMCHIS desk at the Collectorate or a government hospital with the whole family’s documents.', 'குடும்பத்தினர் அனைவரின் ஆவணங்களுடன் ஆட்சியர் அலுவலகம் அல்லது அரசு மருத்துவமனையிலுள்ள CMCHIS பிரிவுக்குச் செல்லுங்கள்.'),
             L('Your photo and fingerprint are taken and the card is issued.', 'புகைப்படம், கைரேகை எடுக்கப்பட்டு அட்டை வழங்கப்படும்.')],
    bus: [L('Women and transgender persons: just board a town (white-board) government bus; no form is needed.', 'பெண்கள், திருநங்கையர்: நகரப் பேருந்தில் (வெள்ளைப் பலகை) ஏறினால் போதும்; படிவம் தேவையில்லை.'),
          L('Persons with disabilities: apply for the free pass at the district differently-abled welfare office with the UDID card.', 'மாற்றுத்திறனாளிகள்: UDID அட்டையுடன் மாவட்ட மாற்றுத்திறனாளிகள் நல அலுவலகத்தில் இலவச பயணச்சீட்டுக்கு விண்ணப்பியுங்கள்.')],
  };

  root.CivicForms = {COMMON, HANDWRITE, BY, STEPS, L};
})(typeof window !== 'undefined' ? window : globalThis);
