# Estimated word timings for a narrated mp3 that came without them (ElevenLabs, Gemini):
#   python3 -I align.py <file.mp3> <text>   ->  writes <file.mp3>.json like tts.py ([{t, d, w}])
# Words are grouped into phrases at punctuation; when the pauses found in the audio line up with the
# phrases, each phrase gets its own stretch of speech, and inside it the time is shared by word length.
import json, re, subprocess, sys

def align(path, text):
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).decode())
    sil = subprocess.run(["ffmpeg", "-i", path, "-af", "silencedetect=n=-38dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", sil)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", sil)]
    lead = ends[0] if starts and starts[0] <= 0.02 and ends else 0.0          # silence before the first word
    tail = starts[-1] if starts and len(starts) > len(ends) else dur          # silence after the last word
    if starts and len(ends) == len(starts) and ends[-1] >= dur - 0.02: tail = starts[-1]
    pauses = [(s, e) for s, e in zip(starts, ends) if lead + 0.05 < s and e < tail - 0.05]
    plain = lambda w: re.sub(r"[\u064B-\u0652\u0670.،,:؛!?…]", "", w)
    words = text.split(); groups, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.،,:؛!?…]$", w): groups.append(cur); cur = []
    if cur: groups.append(cur)
    spans, t0 = [], lead
    for s, e in pauses: spans.append((t0, s)); t0 = e
    spans.append((t0, tail))
    if len(spans) != len(groups): spans, groups = [(lead, tail)], [words]
    timed = []
    for (a, b), g in zip(spans, groups):
        w8 = [max(1, len(plain(w))) for w in g]; tot = sum(w8); t = a
        for w, k in zip(g, w8):
            d = (b - a) * k / tot; timed.append({"t": round(t, 3), "d": round(d, 3), "w": plain(w)}); t += d
    return timed

if __name__ == "__main__":
    p, text = sys.argv[1], sys.argv[2]
    json.dump(align(p, text), open(p + ".json", "w"), ensure_ascii=False)
