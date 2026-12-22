# Gemini text-to-speech (free tier of Google AI Studio): python3 -I tts_gemini.py <text> <voice> <out.mp3>
# The API key is never read here: the session's network proxy adds it to requests to
# generativelanguage.googleapis.com (a network secret, header x-goog-api-key), so a dummy is sent.
# Gemini gives no word timings, so they are estimated from each word's length and the pauses found
# in the audio, and written next to the mp3 as <out.mp3>.json in the same shape as tts.py.
import base64, json, os, re, subprocess, sys, urllib.request

text, voice, out = sys.argv[1:4]
model = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
style = ("اقرأ النص التالي بالعربية الفصحى بنطق سليم واضح، بصوت راوٍ هادئ خاشع، "
         "مع مراعاة التشكيل كما هو، وتوقف قصير عند الفواصل:\n")
body = {"contents": [{"parts": [{"text": style + text}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
                             "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
req = urllib.request.Request(
    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "proxy-injects-key"})
res = json.load(urllib.request.urlopen(req, timeout=120))
pcm = base64.b64decode(res["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])

# 24 kHz 16-bit mono PCM -> trimmed mp3
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-",
                "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                "-ar", "44100", "-b:a", "192k", out], input=pcm, check=True)
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).decode())
sil = subprocess.run(["ffmpeg", "-i", out, "-af", "silencedetect=n=-38dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", sil)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", sil)]
pauses = [(s, e) for s, e in zip(starts, ends) if 0.05 < s < dur - 0.05]

# words grouped into phrases at punctuation; each phrase is matched to the speech between pauses
words = text.split()
plain = lambda w: re.sub(r"[\u064B-\u0652\u0670.،,:؛!?…]", "", w)
groups, cur = [], []
for w in words:
    cur.append(w)
    if re.search(r"[.،,:؛!?…]$", w): groups.append(cur); cur = []
if cur: groups.append(cur)
spans, t0 = [], 0.0
for s, e in pauses: spans.append((t0, s)); t0 = e
spans.append((t0, dur))
if len(spans) != len(groups):   # pauses do not line up with the punctuation: treat it as one stretch
    spans, groups = [(0.0, dur)], [words]
timed = []
for (a, b), g in zip(spans, groups):
    w8 = [max(1, len(plain(w))) for w in g]; tot = sum(w8); t = a
    for w, k in zip(g, w8):
        d = (b - a) * k / tot; timed.append({"t": round(t, 3), "d": round(d, 3), "w": plain(w)}); t += d
json.dump(timed, open(out + ".json", "w"), ensure_ascii=False)
