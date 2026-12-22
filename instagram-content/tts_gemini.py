# Gemini text-to-speech (free tier of Google AI Studio): python3 -I tts_gemini.py <text> <voice> <out.mp3>
# The API key is never read here: the session's network proxy adds it to requests to
# generativelanguage.googleapis.com (a network secret, header x-goog-api-key), so a dummy is sent.
# Gemini gives no word timings, so they are estimated from each word's length and the pauses found
# in the audio, and written next to the mp3 as <out.mp3>.json in the same shape as tts.py.
import base64, json, os, subprocess, sys, urllib.request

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
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from align import align
json.dump(align(out, text), open(out + ".json", "w"), ensure_ascii=False)
