#!/usr/bin/env python3
"""Prépare les plans « court-métrage 2,5D » : python3 py/depth_prep.py <video> [nom…]
Pour chaque image videos/<v>/src/<nom>.png|jpg : écrit videos/<v>/img/<nom>.jpg (couleur, agrandie si besoin)
et videos/<v>/img/<nom>_depth.png (profondeur relative, 1 = proche) estimée par Depth-Anything-V2-Small (ONNX, CPU).
Le modèle est téléchargé une fois depuis Hugging Face (onnx-community/depth-anything-v2-small, licence Apache-2.0)
dans le cache Hugging Face habituel (ou HF_HOME). img/ est régénérable (ignoré par git)."""
import glob, os, sys
import numpy as np, cv2
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir

V = vdir(); SRC = os.path.join(V, "src"); OUT = os.path.join(V, "img"); os.makedirs(OUT, exist_ok=True)
only = set(sys.argv[2:]); MINH = int(os.environ.get("MINH", 2016))

def model_path():
    if os.environ.get("DEPTH_ONNX"): return os.environ["DEPTH_ONNX"]
    from huggingface_hub import hf_hub_download
    return hf_hub_download("onnx-community/depth-anything-v2-small", "onnx/model.onnx")

import onnxruntime as ort
sess = ort.InferenceSession(model_path(), providers=["CPUExecutionProvider"])
MEAN = np.array([.485, .456, .406], np.float32); STD = np.array([.229, .224, .225], np.float32)

def depth_of(rgb):
    h, w = rgb.shape[:2]; s = 518 / min(h, w); th, tw = int(round(h * s / 14) * 14), int(round(w * s / 14) * 14)
    x = cv2.resize(rgb, (tw, th), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None]
    d = sess.run(None, {"pixel_values": x})[0][0]                     # disparité relative : grand = proche
    lo, hi = np.percentile(d, 1.5), np.percentile(d, 99.5); d = np.clip((d - lo) / max(1e-6, hi - lo), 0, 1)
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    # bords nets mais sans marches : filtre guidé par l'image (version simple : bilatéral sur la profondeur)
    d = cv2.bilateralFilter(d.astype(np.float32), 9, .08, 7)
    return np.clip(d, 0, 1)

files = sorted(glob.glob(os.path.join(SRC, "*.png")) + glob.glob(os.path.join(SRC, "*.jpg")))
for f in files:
    name = os.path.splitext(os.path.basename(f))[0]
    if only and name not in only: continue
    im = Image.open(f).convert("RGB")
    if im.height < MINH:                                               # agrandissement doux + léger piqué
        k = MINH / im.height; im = im.resize((round(im.width * k), MINH), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    rgb = np.array(im); d = depth_of(rgb)
    im.save(os.path.join(OUT, f"{name}.jpg"), quality=93)
    Image.fromarray((d * 255).astype(np.uint8)).save(os.path.join(OUT, f"{name}_depth.png"))
    print(f"{name}: {im.width}x{im.height}, profondeur moyenne {d.mean():.2f}")
