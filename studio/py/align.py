#!/usr/bin/env python3
"""Ajoute à build/voice.json l'instant exact de chaque mot (mesuré par reconnaissance vocale Whisper)."""
import json, os, re, sys, unicodedata
from difflib import SequenceMatcher
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import build
B = build()
import asr
V = json.load(open(os.path.join(B, "voice.json")))
def nz(w):
    w = unicodedata.normalize("NFD", w.lower()); w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)
def merge_punct(text):
    return [w for w in text.split()]
def align(ref, hyp):
    n, m = len(ref), len(hyp); G = -.45
    S = [[0.0] * (m + 1) for _ in range(n + 1)]; P = [[None] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1): S[i][0] = i * G; P[i][0] = "u"
    for j in range(1, m + 1): S[0][j] = j * G; P[0][j] = "l"
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            r = SequenceMatcher(None, ref[i - 1], hyp[j - 1]).ratio() if ref[i - 1] and hyp[j - 1] else 0
            sc = (r * 2 - 1) if r >= .5 else -1.0
            best = max((S[i - 1][j - 1] + sc, "d"), (S[i - 1][j] + G, "u"), (S[i][j - 1] + G, "l")); S[i][j], P[i][j] = best
    i, j, out = n, m, {}
    while i > 0 or j > 0:
        p = P[i][j]
        if p == "d":
            if SequenceMatcher(None, ref[i - 1], hyp[j - 1]).ratio() >= .5: out[i - 1] = j - 1
            i -= 1; j -= 1
        elif p == "u": i -= 1
        else: j -= 1
    return out
for s in V["segs"]:
    wav = os.path.join(B, f"line{s['i']:02d}.wav")
    segs = asr.transcribe(wav, words=True); hw = [w for sg in segs for w in sg.words]
    ref_words = merge_punct(s["text"]); rn = [nz(w) for w in ref_words]
    # les jetons de ponctuation isolés (« : », « ! ») se collent au mot précédent pour l'affichage
    disp = []
    for w in ref_words:
        if re.fullmatch(r"[:;!?]", w) and disp: disp[-1] += " " + w
        else: disp.append(w)
    dn = [nz(w) for w in disp]
    hn = [nz(w.word) for w in hw]
    mp = align(dn, hn)
    st = [None] * len(disp); en = [None] * len(disp)
    for i, j in mp.items(): st[i], en[i] = hw[j].start, hw[j].end
    # interpolation des mots non appariés
    tot = s["dur"]; idx = [i for i in range(len(disp)) if st[i] is not None]
    if not idx:
        L = [len(w) + 2 for w in disp]; acc = 0
        for i, l in enumerate(L): st[i] = tot * acc / sum(L); acc += l; en[i] = tot * acc / sum(L)
    else:
        prev = 0.0
        i = 0
        while i < len(disp):
            if st[i] is not None: prev = en[i]; i += 1; continue
            k = i
            while k < len(disp) and st[k] is None: k += 1
            nxt = st[k] if k < len(disp) else tot
            L = [len(disp[x]) + 2 for x in range(i, k)]; acc = 0; span = max(.05, nxt - prev)
            for x, l in zip(range(i, k), L): st[x] = prev + span * acc / sum(L); acc += l; en[x] = prev + span * acc / sum(L)
            prev = en[k - 1]; i = k
    s["words"] = [dict(w=disp[i], a=round(s["start"] + st[i], 3), b=round(s["start"] + max(en[i], st[i] + .04), 3)) for i in range(len(disp))]
    matched = len(mp); print(s["i"], f"{matched}/{len(disp)} mots appariés")
json.dump(V, open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
