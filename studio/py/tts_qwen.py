#!/usr/bin/env python3
"""Voix off naturelle (Qwen3-TTS, licence Apache-2.0, en local sur le processeur) -> videos/<id>/build/voice.wav + voice.json.
usage : <python du venv qwen> py/tts_qwen.py <video> [--only 3,7] [--seed 11]
script.json : {"engine":"qwen", "ref":"voix/qwen_homme_fr.wav" (texte lu dans voix/qwen_homme_fr.json), "tempo":1.08, "lead":.12, "tail":2.4,
               "lines":[{"s":"texte affiché","tts":"texte lu (chiffres en toutes lettres)","gap":.2,"fx":"phone"}]}
- clonage de la voix de référence (toujours la même voix d'une vidéo à l'autre) avec le modèle Qwen3-TTS-12Hz-1.7B-Base ;
- chaque phrase est vérifiée par Whisper : si elle est mal comprise ou anormalement longue, elle est refaite avec une autre graine (3 essais, la meilleure est gardée) ;
- cache dans build/qwen/ : une phrase dont le texte n'a pas changé n'est pas régénérée (--only force la régénération de certaines lignes) ;
- puis : python3 py/align.py <video> (instant de chaque mot, pour les sous-titres) ; les passages "fx":"phone" sont listés dans voice.json -> voicefx du montage.
Modèles (téléchargement unique) : Qwen/Qwen3-TTS-12Hz-1.7B-Base + Qwen/Qwen3-TTS-Tokenizer-12Hz (huggingface_hub.snapshot_download)."""
import json, os, sys, time, hashlib, subprocess, argparse
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import ROOT
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--only", default=""); ap.add_argument("--seed", type=int, default=11); ap.add_argument("--tries", type=int, default=3)
A = ap.parse_args()
V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build"); C = os.path.join(B, "qwen"); os.makedirs(C, exist_ok=True)
S = json.load(open(os.path.join(V, "script.json"))); LANG = {"fr": "French", "en": "English"}.get(S.get("lang", "fr"), "French")
REF = os.path.join(ROOT, S.get("ref", "voix/qwen_homme_fr.wav")); REF_TXT = json.load(open(os.path.splitext(REF)[0] + ".json"))["texte"]
ONLY = {int(x) for x in A.only.split(",") if x.strip()}
cache_f = os.path.join(C, "cache.json"); cache = json.load(open(cache_f)) if os.path.exists(cache_f) else {}
import asr
def key(i, txt): return hashlib.sha1(f"{txt}|{REF}|{S.get('voice_seed', A.seed)}".encode()).hexdigest()[:12]
def trim(a, sr, pad=.05):   # coupe les silences du début et de la fin (seuil relatif -42 dB)
    hop = int(.01 * sr); n = len(a) // hop
    if n < 3: return a
    e = np.array([np.sqrt((a[k * hop:(k + 1) * hop] ** 2).mean()) for k in range(n)]); db = 20 * np.log10(e / max(e.max(), 1e-9) + 1e-9); on = np.where(db > -42)[0]
    if not len(on): return a
    return a[max(0, on[0] * hop - int(pad * sr)): min(len(a), (on[-1] + 1) * hop + int(pad * 1.6 * sr))]
def squeeze(a, sr, maxp):   # raccourcit les silences internes trop longs (rythme « qui enchaîne »), avec fondus de 15 ms
    hop = int(.01 * sr); n = len(a) // hop
    if n < 10 or maxp <= 0: return a
    e = np.array([np.sqrt((a[k * hop:(k + 1) * hop] ** 2).mean()) for k in range(n)]); q = 20 * np.log10(e / max(e.max(), 1e-9) + 1e-9) < -38
    out = []; last = 0; k = 0; f = int(.015 * sr); keep = int(maxp * 100)
    while k < n:
        if q[k]:
            j = k
            while j < n and q[j]: j += 1
            if j - k > keep and k > 3 and j < n - 3:
                c0 = (k + keep // 2) * hop; c1 = (j - keep // 2) * hop
                seg = a[last:c0].copy(); seg[-f:] *= np.linspace(1, 0, f); out.append(seg); last = c1
                a = a.copy(); a[c1:c1 + f] *= np.linspace(0, 1, f)
            k = j
        else: k += 1
    out.append(a[last:]); return np.concatenate(out)
def flat(x):   # minuscules sans accents, espaces ni ponctuation (« 8 h 14 » = « 8h14 »)
    import re, unicodedata
    x = unicodedata.normalize("NFD", x.lower()); return re.sub(r"[^a-z0-9]", "", "".join(c for c in x if unicodedata.category(c) != "Mn"))
def score(path, ln):   # taux d'erreur en caractères, le plus favorable entre texte affiché et texte lu (Whisper écrit les nombres en chiffres)
    from difflib import SequenceMatcher
    hyp = " ".join(s.text.strip() for s in asr.transcribe(path, lang=S.get("lang", "fr")))
    return min(1 - SequenceMatcher(None, flat(r), flat(hyp)).ratio() for r in (ln["s"], ln.get("tts", ln["s"]))), hyp
todo = []
for i, ln in enumerate(S["lines"]):
    txt = ln.get("tts", ln["s"]); k = key(i, txt); c = cache.get(str(i))
    if i in ONLY or not c or c.get("key") != k or not os.path.exists(os.path.join(C, c["file"])): todo.append(i)
model = None
if todo:
    import torch
    from huggingface_hub import snapshot_download
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(int(os.environ.get("TTS_THREADS", os.cpu_count() or 4)))
    path = os.environ.get("QWEN_BASE") or snapshot_download("Qwen/Qwen3-TTS-12Hz-1.7B-Base", local_files_only=bool(os.environ.get("HF_OFFLINE")))
    t = time.time(); model = Qwen3TTSModel.from_pretrained(path, dtype=torch.bfloat16, device_map="cpu"); print("modèle chargé en", round(time.time() - t), "s", flush=True)
    prompt = model.create_voice_clone_prompt(ref_audio=REF, ref_text=REF_TXT, x_vector_only_mode=False)
    for i in todo:
        ln = S["lines"][i]; txt = ln.get("tts", ln["s"]); best = None
        prev = cache.get(str(i), {}).get("tries", 0)
        for k in range(A.tries):
            seed = A.seed + 1000 * i + 17 * (k + (prev if i in ONLY else 0)); torch.manual_seed(seed); t = time.time()
            wavs, sr = model.generate_voice_clone(text=[txt], language=[LANG], voice_clone_prompt=prompt)
            a = trim(np.asarray(wavs[0], np.float32), sr); f = f"l{i:02d}_s{seed}.wav"; sf.write(os.path.join(C, f), a, sr)
            w, hyp = score(os.path.join(C, f), ln); cps = len(txt) / max(.2, len(a) / sr)
            bad = w + (0.5 if cps < 8 or cps > 24 else 0)   # trop lent = blanc ou bafouillage, trop rapide = mots avalés
            print(f"ligne {i} essai {k} graine {seed} : {len(a)/sr:.2f} s, {cps:.1f} car/s, erreurs {w:.2f} [{hyp}] ({time.time()-t:.0f} s)", flush=True)
            if best is None or bad < best[0]: best = (bad, f, w, hyp, seed)
            if bad <= .06: break
        cache[str(i)] = dict(key=key(i, txt), file=best[1], wer=round(best[2], 3), hyp=best[3], seed=best[4], tries=prev + A.tries); json.dump(cache, open(cache_f, "w"), ensure_ascii=False, indent=1)
# assemblage : accélération légère (sans changer la hauteur), niveau constant, silences du script
tempo = float(S.get("tempo", 1.0)); SR = 24000; segs = []; chunks = []; t = S.get("lead", .12); fx = []
for i, ln in enumerate(S["lines"]):
    src = os.path.join(C, cache[str(i)]["file"]); dst = os.path.join(B, f"line{i:02d}.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", f"atempo={tempo:.4f}", "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", dst], check=True)
    a, _ = sf.read(dst, dtype="float32"); a = squeeze(a, SR, float(ln.get("maxpause", S.get("maxpause", 0)))); sp = np.abs(a) > .02; r = float(np.sqrt((a[sp] ** 2).mean())) if sp.any() else 1.0; a = a * (.2 / r); a = np.clip(a, -.98, .98)
    sf.write(dst, a, SR, subtype="PCM_16"); dur = len(a) / SR
    segs.append(dict(i=i, text=ln["s"], tts=ln.get("tts", ln["s"]), start=round(t, 3), dur=round(dur, 3)))
    if ln.get("fx"): fx.append(dict(t0=round(t - .05, 2), t1=round(t + dur + .08, 2), k=ln["fx"]))
    chunks.append(a); t += dur + ln.get("gap", .2)
total = t - S["lines"][-1].get("gap", .2) + S.get("tail", 2.0)
out = np.zeros(int(total * SR) + SR, np.float32)
for s, a in zip(segs, chunks): k = int(s["start"] * SR); out[k:k + len(a)] += a
out = out[:int(total * SR)]; out = out / max(1e-6, np.abs(out).max()) * .95
sf.write(os.path.join(B, "voice.wav"), out, SR, subtype="PCM_16")
json.dump(dict(total=round(total, 3), sr=SR, source="voix fournie", engine="qwen3-tts", segs=segs, voicefx=fx), open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
print("durée totale", round(total, 2), "s ;", [round(s["dur"], 2) for s in segs]); print("voicefx", fx)
print("lignes à surveiller :", [(i, c["wer"], c["hyp"]) for i, c in sorted(cache.items(), key=lambda x: int(x[0])) if c["wer"] > .06])
