#!/usr/bin/env python3
"""Voix off (Piper, voix française locale) -> videos/<id>/build/voice.wav + voice.json (+ phonèmes pour la synchro labiale).
script.json : {"voice":"fr_FR-siwis-medium" (ou "en_US-ryan-high"), "lang":"fr" (ou "en"), "lines":[{"s":"texte affiché","tts":"texte lu (facultatif)","gap":0.3}], "length_scale":0.95, "lead":0.35, "tail":1.6}"""
import json, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir, build, ROOT
from piper import PiperVoice, SynthesisConfig
V = vdir(); B = build(); S = json.load(open(os.path.join(V, "script.json")))
voice = PiperVoice.load(os.path.join(ROOT, "voices", S.get("voice", "fr_FR-siwis-medium") + ".onnx"))
cfg = SynthesisConfig(length_scale=S.get("length_scale", .95), noise_scale=S.get("noise_scale", .6), noise_w_scale=S.get("noise_w", .7), normalize_audio=False)
sr = voice.config.sample_rate; t = S.get("lead", .35); segs = []; chunks = []
for i, ln in enumerate(S["lines"]):
    text = ln["s"]; spoken = ln.get("tts", text); aud = []; phs = []
    for ch in voice.synthesize(spoken, cfg):
        a = ch.audio_float_array.astype(np.float32); aud.append(a); aud.append(np.zeros(int(sr * .11), np.float32)); phs.append(list(ch.phonemes))
    a = np.concatenate(aud)[:-int(sr * .11)]; dur = len(a) / sr
    segs.append(dict(i=i, text=text, tts=spoken, start=round(t, 3), dur=round(dur, 3), ph=phs)); chunks.append(a)
    wav = os.path.join(B, f"line{i:02d}.wav"); pk = np.abs(a).max() or 1; w16 = (a / pk * .9 * 32767).astype(np.int16)
    with wave.open(wav, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(w16.tobytes())
    t += dur + ln.get("gap", .30)
total = t - ln.get("gap", .30) + S.get("tail", 1.6)
out = np.zeros(int(total * sr) + sr, np.float32)
for s, a in zip(segs, chunks):
    k = int(s["start"] * sr); out[k:k + len(a)] += a
out = out[:int(total * sr)]; out = out / max(1e-6, np.abs(out).max()) * .92
with wave.open(os.path.join(B, "voice.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
json.dump(dict(total=round(total, 3), sr=sr, segs=segs), open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
print("durée totale", round(total, 1), "s ;", [round(s["dur"], 1) for s in segs])
