# CivicEase

Find the central and Tamil Nadu government schemes you qualify for, by speaking, typing, or scanning a document, in Tamil or English.

Built by team #BADDAD.

## What it does

- **Answer by voice, one question at a time.** The page reads each question aloud in Tamil or English, and you answer by speaking, tapping or typing. You can say "repeat", "skip", "back", "stop" or "change age". At the end it reads your answers back so you can check them.
- **Fewer questions.** Pick a sector (health, housing, farming, education…) and only the questions that matter for it are asked.
- **Results read one by one.** Say "next", "more", "how do I apply" or "stop".
- **35 hand-checked schemes** with reasons, documents, where to apply and step-by-step help, plus about 835 more from the national scheme list.
- **Scan a document** (Aadhaar card, income or community certificate, ration card). It is read on the device and never uploaded, and the Aadhaar number is ignored.
- **Application help sheets** to print, deadline reminders for your calendar, and sharing by WhatsApp, SMS or a QR code.
- **Kiosk mode for e-Sevai centres** (`?kiosk=1`): bigger buttons, and details are cleared after 2 minutes without use.
- **Coverage dashboard** (`dashboard.html`) showing where schemes aren't reaching people, from anonymous counts that people choose to share. Counts under 3 are hidden.

## Run it

Needs Python 3 (standard library only).

```
python server.py
```

Then open http://localhost:8765. Use Chrome or Edge for voice input.

To try the dashboard with made-up demo data, run `python server.py --seed 900`. The demo records are labelled on the dashboard, and `--clear-demo` removes them.

## Tests

```
npm test
```

## Tamil speech

Chrome on Windows has no Tamil voice, so `audio/ta/` holds recordings of every fixed Tamil sentence the page speaks. After changing spoken Tamil text, rebuild them:

1. In the browser console, run `JSON.stringify(window.__civicTamilTexts())` and save the result as `tools/tamil_texts.json`.
2. Run `pip install edge-tts`.
3. Run `python tools/make_tamil_audio.py`.

## Notes

Eligibility rules are simplified from public scheme guidelines and can change. A match means you are likely eligible, not approved, so always confirm on the official site or at an e-Sevai centre. Application sheets are help sheets, not official government forms. CivicEase is a student project and is not part of the government.

## Credits

- **OCR:** [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0).
- **QR codes:** [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).
- **Extended scheme list:** built from a scraped copy of myScheme.gov.in ([GovtScheme_AI dataset](https://huggingface.co/datasets/pramanikkunal65/GovtScheme_AI), MIT).
- **Tamil voice recordings:** made with Microsoft's ta-IN-PallaviNeural voice.
