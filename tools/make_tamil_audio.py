"""Record every Tamil sentence CivicEase can speak, for browsers that have no Tamil voice (such as Chrome on Windows).

Steps:
  1. Open the site, run  JSON.stringify(window.__civicTamilTexts())  in the browser console and save the result
     as tools/tamil_texts.json  (or pass another path as the first argument).
  2. pip install edge-tts
  3. python tools/make_tamil_audio.py

Writes audio/ta/<hash>.mp3 and audio/ta/clips.js (sentence -> file). Existing files are reused, and files no
longer needed are deleted. Uses Microsoft's online neural voice ta-IN-PallaviNeural; only the page's fixed
sentences are sent, never anything a person typed or said.
"""
import asyncio, hashlib, json, os, sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'tools', 'tamil_texts.json')
OUT = os.path.join(ROOT, 'audio', 'ta')
VOICE = 'ta-IN-PallaviNeural'


def name_for(text):
    return hashlib.sha1(text.encode('utf-8')).hexdigest()[:12] + '.mp3'


async def record(text, path, sem):
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, rate='-5%').save(path + '.part')
                os.replace(path + '.part', path)
                return True
            except Exception as e:  # network hiccups: retry a few times
                if attempt == 3:
                    print('failed:', text[:60], e)
                await asyncio.sleep(1 + attempt * 2)
        return False


async def main():
    with open(SRC, encoding='utf-8') as f:
        texts = sorted(set(t.strip() for t in json.load(f) if t.strip()))
    os.makedirs(OUT, exist_ok=True)
    clips = {t: name_for(t) for t in texts}
    todo = [(t, os.path.join(OUT, n)) for t, n in clips.items() if not os.path.exists(os.path.join(OUT, n))]
    print(f'{len(texts)} sentences, {len(todo)} to record')
    sem = asyncio.Semaphore(6)
    results = await asyncio.gather(*(record(t, p, sem) for t, p in todo))
    failed = {t for (t, _), ok in zip(todo, results) if not ok}
    clips = {t: n for t, n in clips.items() if t not in failed}
    keep = set(clips.values())
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f not in keep:
            os.remove(os.path.join(OUT, f))
    with open(os.path.join(OUT, 'clips.js'), 'w', encoding='utf-8') as f:
        f.write('/* Made by tools/make_tamil_audio.py: Tamil sentence -> recorded audio file. */\n')
        f.write('window.CIVIC_TA_CLIPS=' + json.dumps(clips, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + ';\n')
    size = sum(os.path.getsize(os.path.join(OUT, n)) for n in keep)
    print(f'done: {len(clips)} clips, {size / 1e6:.1f} MB, {len(failed)} failed')


asyncio.run(main())
