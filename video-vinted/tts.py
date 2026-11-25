#!/usr/bin/env python3
"""Voix off française (Piper, voix locale gratuite) -> build/voice.wav + build/voice.json (timings)."""
import json, subprocess, wave, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, "build")
LINES = [
 "Cet hiver, il y a un produit niche que presque personne ne regarde : la veste de ski vintage des années quatre-vingt-dix.",
 "Tu la trouves en ressourcerie, en vide-grenier ou chez Emmaüs, souvent pour quelques euros seulement.",
 ("Cherche les marques de ski de l'époque : Killy, Fila, Rodeo, Columbia. Et surtout, les couleurs flashy !", "Cherche les marques de ski de l'époque : Killy, Fila, Rodéo, Columbia. Et surtout, les couleurs flashy !"),
 "Vérifie toujours l'état : la fermeture éclair, les coutures, les taches, et l'étiquette de taille.",
 "À la maison, prends tes photos en lumière naturelle, sur un cintre, et montre bien les petits défauts.",
 "Écris un titre précis : la marque, la taille, vintage, quatre-vingt-dix, ski. Ce sont les mots que les gens tapent.",
 "Regarde les annonces similaires pour fixer ton prix. Celles que j'ai vues vont de sept à quatre-vingts euros, selon la marque et l'état.",
 "Quand ça se vend, emballe bien, imprime l'étiquette, et dépose le colis en point relais.",
 "Exemple : achetée huit euros, revendue trente-cinq.",
 ("Sur Vinted, le vendeur particulier ne paie pas de commission : ce sont les acheteurs qui paient les frais.", "Sur Vinn-ted, le vendeur particulier ne paie pas de commission : ce sont les acheteurs qui paient les frais."),
 "Ça fait environ vingt-cinq euros de marge, emballage compris. Un exemple, pas une promesse.",
 "Mets en vente dès l'automne, avant la saison, et réponds vite aux messages.",
 "Attention : rien n'est garanti. Si tu vends souvent, renseigne-toi sur les règles fiscales.",
 "Choisis une niche, commence par un seul article, et apprends en vendant. Abonne-toi pour la suite !",
]
GAP = [.30, .30, .30, .30, .30, .30, .32, .30, .22, .26, .34, .30, .34, 1.6]
LS = "0.93"
os.makedirs(B, exist_ok=True)
segs, t = [], 0.35
params = None
frames = b""
for i, item in enumerate(LINES):
    text, spoken = (item, item) if isinstance(item, str) else item
    f = os.path.join(B, f"line{i:02d}.wav")
    subprocess.run([sys.executable, "-m", "piper", "-m", os.path.join(HERE, "voices/fr_FR-siwis-medium.onnx"), "-f", f, "--length-scale", LS, "--sentence-silence", "0.12"],
                   input=spoken.encode(), check=True, capture_output=True)
    with wave.open(f) as w:
        n, sr = w.getnframes(), w.getframerate(); params = w.getparams(); data = w.readframes(n)
    dur = n / sr
    segs.append(dict(i=i, text=text, tts=spoken, start=round(t, 3), dur=round(dur, 3)))
    t += dur + GAP[i]
total = t
sr = params.framerate
import numpy as np
out = np.zeros(int(total * sr) + sr, dtype=np.float32)
for s in segs:
    with wave.open(os.path.join(B, f"line{s['i']:02d}.wav")) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    k = int(s["start"] * sr); out[k:k + len(a)] += a
out = out[:int(total * sr)]
out = out / max(1e-6, np.abs(out).max()) * .92
with wave.open(os.path.join(B, "voice.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
json.dump(dict(total=round(total, 3), sr=sr, segs=segs), open(os.path.join(B, "voice.json"), "w"), ensure_ascii=False, indent=1)
print("durée totale", round(total, 1), "s ;", [round(s["dur"], 1) for s in segs])
