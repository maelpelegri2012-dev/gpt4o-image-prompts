#!/usr/bin/env python3
"""Ajoute à build/voice.json l'instant exact de chaque mot (mesuré par reconnaissance vocale Whisper)."""
import json, os, re, sys, unicodedata
import numpy as np
from difflib import SequenceMatcher
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import build
B = build()
import asr
V = json.load(open(os.path.join(B, "voice.json"))); LANG = json.load(open(os.path.join(os.path.dirname(B), "script.json"))).get("lang", "fr")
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
    segs = asr.transcribe(wav, words=True, lang=LANG); hw = [w for sg in segs for w in sg.words]
    ref_words = merge_punct(s["text"]); rn = [nz(w) for w in ref_words]
    # les jetons de ponctuation isolés (« : », « ! ») se collent au mot précédent pour l'affichage
    disp = []
    for w in ref_words:
        if re.fullmatch(r"[:;!?]", w) and disp: disp[-1] += " " + w
        elif re.fullmatch(r"\d{3}[.,…:;!?]?", w) and disp and re.fullmatch(r"\d{1,3}", disp[-1]): disp[-1] += "\u00a0" + w   # « 2 977 » reste un seul mot (milliers)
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
    # silences réels (énergie) : chaque pause franche entre deux mots recale la frontière de mots la plus proche (Whisper se trompe parfois de 0,5 s)
    try:
        import wave
        with wave.open(wav) as wv: xs = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(np.float32) / 32768; srw = wv.getframerate()
        hop = int(.01 * srw); nn = len(xs) // hop; en_ = np.array([np.sqrt((xs[k * hop:(k + 1) * hop] ** 2).mean()) for k in range(nn)]); dbs = 20 * np.log10(en_ / max(en_.max(), 1e-9) + 1e-9); quiet = dbs < -36
        gaps = []; k = 0
        while k < nn:
            if quiet[k]:
                j = k
                while j < nn and quiet[j]: j += 1
                if j - k >= 9 and k > 5 and j < nn - 5: gaps.append((k / 100, j / 100))
                k = j
            else: k += 1
        ww = s["words"]; base0 = s["start"]; used = set(); snapped = 0
        for ga, gb in gaps:
            gc = (ga + gb) / 2 + base0; best = None
            for bi in range(len(ww) - 1):
                if bi in used: continue
                bt = (ww[bi]["b"] + ww[bi + 1]["a"]) / 2; dd = abs(bt - gc)
                if dd < .7 and (best is None or dd < best[0]): best = (dd, bi)
            if best:
                bi = best[1]; lo = ww[bi]["a"] + .05; hi = ww[bi + 1]["b"] - .05
                if base0 + ga > lo and base0 + gb < hi:
                    ww[bi]["b"] = round(base0 + ga, 3); ww[bi + 1]["a"] = round(base0 + gb, 3); used.add(bi); snapped += 1
        if snapped: print("   pauses recalées :", snapped)
    except Exception as ex: print("   recalage par énergie impossible :", ex)
    # mots à début identique (horodatage Whisper imprécis) : on les répartit jusqu'au début du mot suivant
    ws = s["words"]; i = 0
    while i < len(ws):
        j = i
        while j + 1 < len(ws) and abs(ws[j + 1]["a"] - ws[i]["a"]) < .03: j += 1
        if j > i:
            nxt = ws[j + 1]["a"] if j + 1 < len(ws) else ws[j]["b"]; base = ws[i]["a"]; span = max(.1 * (j - i + 1), nxt - base)
            L = [len(ws[x]["w"]) + 2 for x in range(i, j + 1)]; tot = sum(L); acc = 0
            for x, l in zip(range(i, j + 1), L): ws[x]["a"] = round(base + span * acc / tot, 3); acc += l; ws[x]["b"] = round(base + span * acc / tot, 3)
        i = j + 1
    matched = len(mp); print(s["i"], f"{matched}/{len(disp)} mots appariés")
json.dump(V, open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
