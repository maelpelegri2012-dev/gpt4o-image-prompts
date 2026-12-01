#!/usr/bin/env python3
"""Voix fournie par l'utilisateur (mp3/wav, une seule prise) -> build/voice.wav + build/voice.json (instant de chaque mot).

usage : python3 py/align_full.py <video> <fichier audio> [lead=0.45] [tail=2.5]
 - transcrit tout le fichier (Whisper, mots horodatés) puis apparie chaque mot du script (script.json) à un mot entendu
   (alignement dynamique tolérant : « doro » entendu « dourots », etc.) ; les mots non appariés sont interpolés
 - ajoute `lead` secondes de silence avant la voix et `tail` après le dernier mot
 - la voix synthétique d'origine (Piper) est conservée dans voice_piper.json / voice_piper.wav (référence de temps
   de l'écriture de l'histoire : le lecteur recale l'histoire sur la nouvelle voix, cf. S.warp)."""
import json, os, re, shutil, subprocess, sys, unicodedata, wave
from difflib import SequenceMatcher
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import vdir, build
import asr

V = vdir(); B = build(); SRC = sys.argv[2]
LEAD = float(sys.argv[3]) if len(sys.argv) > 3 else .45; TAIL = float(sys.argv[4]) if len(sys.argv) > 4 else 2.5
SC = json.load(open(os.path.join(V, "script.json")))

def nz(w):
    w = unicodedata.normalize("NFD", w.lower()); w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)

def align(ref, hyp):
    n, m = len(ref), len(hyp); G = -.45
    S = [[0.0] * (m + 1) for _ in range(n + 1)]; P = [[None] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1): S[i][0] = i * G; P[i][0] = "u"
    for j in range(1, m + 1): S[0][j] = j * G; P[0][j] = "l"
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            r = SequenceMatcher(None, ref[i - 1], hyp[j - 1]).ratio() if ref[i - 1] and hyp[j - 1] else 0
            sc = (r * 2 - 1) if r >= .5 else -1.0
            S[i][j], P[i][j] = max((S[i - 1][j - 1] + sc, "d"), (S[i - 1][j] + G, "u"), (S[i][j - 1] + G, "l"))
    i, j, out = n, m, {}
    while i > 0 or j > 0:
        p = P[i][j]
        if p == "d":
            if SequenceMatcher(None, ref[i - 1], hyp[j - 1]).ratio() >= .5: out[i - 1] = j - 1
            i -= 1; j -= 1
        elif p == "u": i -= 1
        else: j -= 1
    return out

# ---- mots du script (affichage), répartis par ligne ; la ponctuation isolée se colle au mot précédent
lines = []
for i, ln in enumerate(SC["lines"]):
    disp = []
    for w in ln["s"].split():
        if re.fullmatch(r"[:;!?]", w) and disp: disp[-1] += " " + w
        else: disp.append(w)
    lines.append(disp)
flat = [(i, k, w) for i, d in enumerate(lines) for k, w in enumerate(d)]
ref = [nz(w) for _, _, w in flat]

segs = asr.transcribe(SRC, words=True, lang=SC.get("lang", "fr")); hw = [w for sg in segs for w in sg.words]
hyp = [nz(w.word) for w in hw]
mp = align(ref, hyp)
print(f"{len(mp)}/{len(ref)} mots du script appariés ({len(hw)} mots entendus)")

st = [None] * len(flat); en = [None] * len(flat)
for i, j in mp.items(): st[i], en[i] = hw[j].start, hw[j].end
# interpolation des mots non appariés (au prorata de la longueur) entre deux mots appariés
prev = hw[0].start if hw else 0.0; i = 0; end_all = hw[-1].end
while i < len(flat):
    if st[i] is not None: prev = en[i]; i += 1; continue
    k = i
    while k < len(flat) and st[k] is None: k += 1
    nxt = st[k] if k < len(flat) else end_all
    L = [len(flat[x][2]) + 2 for x in range(i, k)]; acc = 0; span = max(.05 * (k - i), nxt - prev)
    for x, l in zip(range(i, k), L): st[x] = prev + span * acc / sum(L); acc += l; en[x] = prev + span * acc / sum(L)
    print("  mots interpolés :", " ".join(flat[x][2] for x in range(i, k))); prev = en[k - 1]; i = k

# ---- audio : silence de tête + voix + silence de fin -> voice.wav (mono 44,1 kHz)
SR = 44100
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SRC, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy(); dur_src = len(x) / SR
total = round(LEAD + max(dur_src, en[-1]) + TAIL, 3)
out = np.zeros(int(total * SR) + SR, np.float32); k = int(LEAD * SR); out[k:k + len(x)] = x; out = out[:int(total * SR)]
pk = float(np.abs(out).max()) or 1.0; out = out / pk * .92
with wave.open(os.path.join(B, "voice_new.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())

# ---- on garde la voix de référence (Piper) une seule fois
for a, b in (("voice.wav", "voice_piper.wav"), ("voice.json", "voice_piper.json")):
    if not os.path.exists(os.path.join(B, b)) and os.path.exists(os.path.join(B, a)): shutil.copy(os.path.join(B, a), os.path.join(B, b))
os.replace(os.path.join(B, "voice_new.wav"), os.path.join(B, "voice.wav"))

segs_out = []
for i, d in enumerate(lines):
    idx = [x for x, (li, _, _) in enumerate(flat) if li == i]
    words = [dict(w=flat[x][2], a=round(LEAD + st[x], 3), b=round(LEAD + max(en[x], st[x] + .04), 3)) for x in idx]
    a0 = words[0]["a"] - .04; a1 = words[-1]["b"] + .05
    segs_out.append(dict(i=i, text=SC["lines"][i]["s"], tts=SC["lines"][i].get("tts", SC["lines"][i]["s"]), start=round(a0, 3), dur=round(a1 - a0, 3), words=words))
json.dump(dict(total=total, sr=SR, source="voix fournie", lead=LEAD, segs=segs_out), open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
print("durée totale", total, "s ; voix", round(dur_src, 2), "s ; lead", LEAD, "tail", TAIL)
for s in segs_out: print(f"  {s['i']:2d} {s['start']:6.2f}-{s['start'] + s['dur']:6.2f}  {s['text'][:58]}")
