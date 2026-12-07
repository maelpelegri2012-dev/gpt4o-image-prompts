#!/usr/bin/env python3
"""Prépare les calques « relief » d'une vidéo de montage : python3 py/relief_prep.py <video> [nom…]
Lit videos/<v>/assets.json : {"nom": {"src": "src/fichier.jpg", "subject": true, "crop": [x0,y0,x1,y1] (fractions, facultatif),
                                       "stroke": 0 (contour blanc en px), "maxh": 1700, "keep": [x0,y0,x1,y1] (zone du sujet à garder, facultatif)}}
Écrit videos/<v>/img/<nom>_bg.jpg (fond sans le sujet, comblé puis adouci), <nom>_fg.png (sujet détouré), <nom>_depth.png (volume du sujet),
<nom>_shadow.png (ombre portée floue). Détourage : rembg (u2net), comblement : OpenCV (inpaint)."""
import json, os, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir

V = vdir(); A = json.load(open(os.path.join(V, "assets.json"))); OUT = os.path.join(V, "img"); os.makedirs(OUT, exist_ok=True)
only = set(sys.argv[2:]); _sess = {}
def session(model):
    from rembg import new_session
    if model not in _sess: _sess[model] = new_session(model)
    return _sess[model]

for name, a in A.items():
    if only and name not in only: continue
    im = Image.open(os.path.join(V, a["src"])).convert("RGB")
    if a.get("crop"):
        x0, y0, x1, y1 = a["crop"]; W0, H0 = im.size; im = im.crop((int(x0 * W0), int(y0 * H0), int(x1 * W0), int(y1 * H0)))
    mh = a.get("maxh", 1700)
    if im.height > mh: im = im.resize((round(im.width * mh / im.height), mh), Image.LANCZOS)
    if a.get("minh") and im.height < a["minh"]: im = im.resize((round(im.width * a["minh"] / im.height), a["minh"]), Image.LANCZOS)
    rgb = np.array(im); h, w = rgb.shape[:2]
    if a.get("subject", True):
        from rembg import remove
        cut = np.array(remove(im, session=session(a.get("model", "u2net")), post_process_mask=True))
        alpha = cut[..., 3].astype(np.float32) / 255
        if a.get("keep"):                                     # garde seulement la zone du sujet principal
            x0, y0, x1, y1 = a["keep"]; m = np.zeros_like(alpha); m[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 1; alpha *= m
        mask = (alpha > .5).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(mask)            # retire les petits morceaux isolés
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < .02 * mask.sum(): alpha[lab == i] = 0; mask[lab == i] = 0
        # fond : on efface le sujet puis on comble (à basse résolution, c'est flou de toute façon)
        r = max(4, int(.025 * max(h, w))); dil = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        s = 640 / max(h, w); sm = cv2.resize(rgb, (max(8, int(w * s)), max(8, int(h * s))), interpolation=cv2.INTER_AREA); dm = cv2.resize(dil * 255, (sm.shape[1], sm.shape[0]), interpolation=cv2.INTER_NEAREST)
        fill = cv2.inpaint(cv2.cvtColor(sm, cv2.COLOR_RGB2BGR), dm, 9, cv2.INPAINT_TELEA); fill = cv2.cvtColor(cv2.resize(fill, (w, h), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
        d3 = cv2.GaussianBlur(dil.astype(np.float32), (0, 0), r * .6)[..., None]; bg = (rgb * (1 - d3) + cv2.GaussianBlur(fill, (0, 0), 3) * d3).astype(np.uint8)
        bg = cv2.GaussianBlur(bg, (0, 0), a.get("bgblur", 1.6))
        # volume : distance au bord, arrondie
        dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5); dist = dist / (dist.max() + 1e-6); depth = np.sqrt(dist); depth = cv2.GaussianBlur(depth, (0, 0), max(2, .012 * max(h, w))) * (alpha > .05)
        Image.fromarray((np.clip(depth, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, f"{name}_depth.png"))
        # sujet (contour blanc facultatif)
        fg = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
        if a.get("stroke"):
            k = int(a["stroke"]); ring = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))).astype(np.float32)
            ring = cv2.GaussianBlur(ring, (0, 0), 1.2); base = np.dstack([np.full_like(rgb, 255), (ring * 255).astype(np.uint8)]).astype(np.float32) / 255
            f = fg.astype(np.float32) / 255; a1 = f[..., 3:]; out = np.concatenate([f[..., :3] * a1 + base[..., :3] * (1 - a1), np.maximum(a1, base[..., 3:])], 2); fg = (out * 255).astype(np.uint8)
        Image.fromarray(fg, "RGBA").save(os.path.join(OUT, f"{name}_fg.png"))
        sha = cv2.GaussianBlur((fg[..., 3].astype(np.float32) / 255), (0, 0), .02 * max(h, w)); Image.fromarray(np.dstack([np.zeros((h, w, 3), np.uint8), (sha * 200).astype(np.uint8)]), "RGBA").save(os.path.join(OUT, f"{name}_shadow.png"))
        print(f"{name}: {w}x{h} sujet {mask.mean() * 100:.0f} % de l'image")
    else:
        bg = rgb; print(f"{name}: {w}x{h} (fond seul)")
    Image.fromarray(bg).save(os.path.join(OUT, f"{name}_bg.jpg"), quality=92)
