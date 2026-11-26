#!/usr/bin/env python3
"""Synchro labiale : phonèmes (espeak/Piper) répartis sur les mots mesurés par Whisper + énergie de la voix -> build/lipsync.json (60 images/s)."""
import json, os, re, sys, wave, unicodedata
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import build
B = build(); V = json.load(open(os.path.join(B, "voice.json"))); FPS = 60
with wave.open(os.path.join(B, "voice.wav")) as w:
    sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
N = int(V["total"] * FPS) + 2
win = int(sr * .026); env = np.zeros(N)
for k in range(N):
    c = int(k / FPS * sr); seg = x[max(0, c - win // 2):c + win // 2]
    env[k] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0
db = 20 * np.log10(env + 1e-6); ref = np.percentile(db[db > -50], 90) if (db > -50).any() else -20
en = np.clip((db - (ref - 30)) / 30, 0, 1)
VOW = {'a': (.80, .15, 0, .25), 'ɑ': (.80, .10, 0, .15), 'æ': (.7, .3, 0, .3), 'e': (.46, .75, 0, .6), 'ɛ': (.58, .55, 0, .45), 'ə': (.30, .15, .1, .15), 'ɐ': (.5, .1, 0, .2),
       'i': (.26, 1.0, 0, .85), 'y': (.28, -.2, .8, .15), 'ø': (.38, -.1, .75, .15), 'œ': (.52, -.1, .6, .15), 'o': (.52, -.45, .85, .1), 'ɔ': (.62, -.25, .7, .1), 'u': (.28, -.6, 1.0, .1), 'ɪ': (.3, .8, 0, .6), 'ʊ': (.3, -.4, .8, .1)}
CON = {'m': (0, 0, 0, 0), 'b': (0, 0, 0, 0), 'p': (0, 0, 0, 0), 'f': (.12, .25, 0, 1.0), 'v': (.12, .25, 0, 1.0), 's': (.14, .85, 0, .95), 'z': (.14, .85, 0, .95), 't': (.18, .4, 0, .75), 'd': (.18, .4, 0, .75),
       'n': (.18, .4, 0, .7), 'l': (.22, .4, 0, .6), 'ʃ': (.22, -.2, .6, .5), 'ʒ': (.22, -.2, .6, .5), 'k': (.26, .1, 0, .2), 'g': (.26, .1, 0, .2), 'ɡ': (.26, .1, 0, .2), 'ʁ': (.24, .1, 0, .1),
       'j': (.22, .9, 0, .6), 'w': (.22, -.6, .9, .1), 'ɥ': (.22, -.5, .85, .1), 'ɲ': (.2, .3, 0, .3), 'ŋ': (.2, .3, 0, .3), 'h': (.2, .2, 0, .2)}
def toks(group):
    out = []; 
    for ch in group:
        if unicodedata.category(ch) in ("Mn",) or ch in "ːˈˌ‿": 
            if out and ch == '̃': out[-1] += ch
            continue
        if ch in ",.;:!?…—-\"«»()": continue
        out.append(ch)
    return out
def shape(p):
    nas = '̃' in p; b = p.replace('̃', '')
    if b in VOW: o, wd, rd, tt = VOW[b]; return (min(1, o + (.1 if nas else 0)), wd, rd, tt, 1.0)
    if b in CON: o, wd, rd, tt = CON[b]; return (o, wd, rd, tt, .55)
    return (.2, .3, 0, .3, .55)
T = np.zeros((N, 4)); cov = np.zeros(N, bool)
for s in V["segs"]:
    ws = s.get("words") or []; groups = []
    for chunk in s.get("ph", []):
        groups += [g for g in "".join(chunk).split(" ") if g]
    if not ws: continue
    if len(groups) != len(ws):                     # repli : répartition par longueur des mots
        letters = "".join(w["w"] for w in ws); allp = toks("".join(groups)); L = [len(re.sub(r"\W", "", w["w"])) + 1 for w in ws]; tot = sum(L); groups = []; k = 0
        for l in L: n = max(1, round(len(allp) * l / tot)); groups.append("".join(allp[k:k + n])); k += n
    for g, w in zip(groups, ws):
        ps = toks(g); 
        if not ps: continue
        sh = [shape(p) for p in ps]; wt = np.array([a[4] for a in sh]); a0 = w["a"] + .01; b0 = max(a0 + .05, w["b"] - .005); cum = np.concatenate([[0], np.cumsum(wt)]) / wt.sum()
        for j, a in enumerate(sh):
            k0 = int((a0 + (b0 - a0) * cum[j]) * FPS); k1 = max(k0 + 1, int((a0 + (b0 - a0) * cum[j + 1]) * FPS))
            T[k0:k1] = a[:4]; cov[k0:k1] = True
# amplitude selon l'énergie ; fermeture dans les silences
amp = np.clip(.55 + .6 * en, 0, 1.15); T[:, 0] *= amp; T[~cov, 0] = 0; T[en < .06, 0] = 0
O = np.zeros_like(T); prev = np.zeros(4)
for k in range(N):
    for c, (up, dn) in enumerate([(.62, .42), (.45, .45), (.45, .45), (.5, .5)]):
        a = up if T[k, c] > prev[c] else dn; prev[c] += (T[k, c] - prev[c]) * a
    O[k] = prev
# légère avance de la bouche sur le son (≈ 1 image) pour un rendu naturel
O = np.roll(O, -1, axis=0)
R = lambda a: [round(float(v), 3) for v in a]
json.dump(dict(fps=FPS, open=R(np.clip(O[:, 0], 0, 1)), wide=R(np.clip(O[:, 1], -1, 1)), round=R(np.clip(O[:, 2], 0, 1)), teeth=R(np.clip(O[:, 3], 0, 1))), open(os.path.join(B, "lipsync.json"), "w"))
print("lipsync.json", N, "échantillons ; mots couverts", int(cov.sum() / FPS * 10) / 10, "s")
