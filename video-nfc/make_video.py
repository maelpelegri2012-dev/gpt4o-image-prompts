#!/usr/bin/env python3
"""Génère une vidéo verticale (1080x1920, 60 s) : business cartes NFC Google entre potes.
Usage : python3 make_video.py [--pseudo "TonPseudoVinted"]
"""
import argparse, math, subprocess, wave, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument("--pseudo", default="mon Vinted")
ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "video_cartes_nfc.mp4"))
args = ap.parse_args()

W, H, FPS, DUR = 1080, 1920, 30, 60
FD = "/usr/share/fonts/opentype/inter/"
def F(size, w="Black"): return ImageFont.truetype(f"{FD}InterDisplay-{w}.otf", size)

BG1, BG2 = (10, 12, 28), (28, 16, 60)
WHITE, GREY = (255, 255, 255), (170, 176, 200)
BLUE, RED, YEL, GRN = (66, 133, 244), (234, 67, 53), (251, 188, 5), (52, 168, 83)
VINTED = (9, 177, 186)

def ease(t): t = max(0, min(1, t)); return 1 - (1 - t) ** 3
def pop(t):
    t = max(0, min(1, t)); c = 1.70158
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2

# fond pré-calculé
yy = np.linspace(0, 1, H)[:, None, None]
BG = (np.array(BG1) * (1 - yy) + np.array(BG2) * yy) * np.ones((1, W, 1))
BG = BG.astype(np.uint8)

def blobs(img, t):
    layer = Image.new("RGB", (W // 4, H // 4), (0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, col in enumerate([BLUE, RED, YEL, GRN]):
        cx = W / 8 + math.sin(t * 0.4 + i * 1.7) * W / 7 + (i % 2) * W / 8
        cy = H / 8 + math.cos(t * 0.3 + i * 2.1) * H / 6 + (i // 2) * H / 10
        r = 70
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=tuple(int(c * 0.35) for c in col))
    layer = layer.filter(ImageFilter.GaussianBlur(40)).resize((W, H))
    return Image.fromarray(np.clip(np.asarray(img, np.int16) + np.asarray(layer, np.int16), 0, 255).astype(np.uint8))

def text(d, xy, s, font, fill=WHITE, anchor="mm", alpha=1.0, stroke=0):
    if alpha <= 0: return
    col = tuple(int(c * alpha) for c in fill)
    d.text(xy, s, font=font, fill=col, anchor=anchor, stroke_width=stroke, stroke_fill=(0, 0, 0))

def wrap(s, font, maxw):
    words, lines, cur = s.split(), [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if font.getlength(test) <= maxw: cur = test
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def para(d, y, s, font, fill=WHITE, alpha=1.0, lh=1.15, maxw=W - 140):
    for i, line in enumerate(wrap(s, font, maxw)):
        text(d, (W / 2, y + i * font.size * lh), line, font, fill, alpha=alpha)
    return y + len(wrap(s, font, maxw)) * font.size * lh

def rrect(d, box, r, fill, outline=None, width=0):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

def appear(lt, start, dur=0.45): return ease((lt - start) / dur)

def nfc_card(img, cx, cy, scale=1.0, rot=0.0):
    cw, ch = int(560 * scale), int(350 * scale)
    card = Image.new("RGBA", (cw + 40, ch + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    rrect(d, (20, 20, cw + 20, ch + 20), int(36 * scale), (250, 250, 252, 255))
    sw = cw / 4
    for i, c in enumerate([BLUE, RED, YEL, GRN]):
        d.rectangle((20 + i * sw, ch + 20 - 18 * scale, 20 + (i + 1) * sw, ch + 20), fill=c + (255,))
    d.text((50 * scale + 20, 60 * scale + 20), "Laisse-nous", font=F(int(40 * scale), "Bold"), fill=(40, 40, 50, 255))
    d.text((50 * scale + 20, 108 * scale + 20), "un avis Google", font=F(int(40 * scale), "Black"), fill=(20, 20, 30, 255))
    sy = 190 * scale + 20
    for i in range(5):
        x0 = 52 * scale + 20 + i * 52 * scale
        star(d, x0 + 20 * scale, sy + 20 * scale, 20 * scale, YEL + (255,))
    # symbole NFC
    nx, ny = cw - 90 * scale + 20, ch / 2 + 20
    for k in range(3):
        r = (30 + k * 26) * scale
        d.arc((nx - r, ny - r, nx + r, ny + r), -50, 50, fill=(60, 60, 70, 255), width=int(9 * scale))
    card = card.rotate(rot, resample=Image.BICUBIC, expand=True)
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 140), mask=card.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    img.paste(sh, (int(cx - card.width / 2 + 10), int(cy - card.height / 2 + 24)), sh)
    img.paste(card, (int(cx - card.width / 2), int(cy - card.height / 2)), card)

def star(d, cx, cy, r, fill):
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)

def phone(img, cx, cy, s=1.0, screen_txt=None, ok=0.0):
    pw, ph = int(300 * s), int(600 * s)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    x0, y0 = cx - pw / 2, cy - ph / 2
    rrect(d, (x0, y0, x0 + pw, y0 + ph), int(46 * s), (25, 25, 32, 255), outline=(90, 90, 110, 255), width=6)
    rrect(d, (x0 + 14, y0 + 14, x0 + pw - 14, y0 + ph - 14), int(36 * s), (245, 246, 250, 255))
    if ok > 0:
        text(d, (cx, cy - 120 * s), "Google", F(int(44 * s), "Bold"), (60, 60, 70))
        for i in range(5):
            fillc = YEL + (255,) if i < int(ok * 5.99) else (210, 210, 215, 255)
            star(d, cx - 104 * s + i * 52 * s, cy, 22 * s, fillc)
        if ok >= 1:
            text(d, (cx, cy + 110 * s), "Avis publié !", F(int(34 * s), "Bold"), GRN)
    img.alpha_composite(lay)

def pill(d, cx, cy, s, font, fill, txtcol=WHITE, alpha=1.0, padx=40, pady=22):
    w = font.getlength(s) + padx * 2
    h = font.size + pady * 2
    col = tuple(int(c * alpha) for c in fill)
    rrect(d, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, col)
    text(d, (cx, cy + 2), s, font, txtcol, alpha=alpha)

# ---------------- scènes ----------------
SCENES = []
def scene(start, end):
    def deco(fn): SCENES.append((start, end, fn)); return fn
    return deco

@scene(0, 5)
def s_hook(img, d, lt):
    text(d, (W / 2, 560), "T'as 15 ans", F(130), alpha=appear(lt, 0.1))
    text(d, (W / 2, 720), "et 0 € ?", F(150), YEL, alpha=appear(lt, 0.6))
    a = appear(lt, 1.6)
    para(d, 1000 - 30 * (1 - a), "Voilà un business simple à lancer avec tes potes cette semaine.", F(70, "Bold"), alpha=a)
    a = appear(lt, 3.0)
    d.polygon([(W/2 - 50, 1420 + 20*math.sin(lt*6)), (W/2 + 50, 1420 + 20*math.sin(lt*6)), (W/2, 1490 + 20*math.sin(lt*6))], fill=tuple(int(c*a) for c in WHITE))

@scene(5, 14)
def s_produit(img, d, lt):
    text(d, (W / 2, 260), "LE PRODUIT", F(60, "Bold"), GREY, alpha=appear(lt, 0))
    text(d, (W / 2, 370), "La carte NFC", F(110), alpha=appear(lt, 0.2))
    text(d, (W / 2, 490), "avis Google", F(110), BLUE, alpha=appear(lt, 0.4))
    # carte qui arrive puis le téléphone tape la carte
    p = pop((lt - 0.6) / 0.7)
    if lt > 0.6:
        nfc_card(img, W / 2, 920, 1.05 * max(0.01, p), rot=-6 * (1 - ease((lt - 0.6))))
    if lt > 3.0:
        tap = ease((lt - 3.0) / 0.8)
        py = 1900 - 650 * tap
        ok = max(0, min(1, (lt - 4.0) / 1.5))
        phone(img, W / 2 + 180, py, 0.9, ok=ok)
        if 3.8 < lt < 5.0:
            for k in range(3):
                r = 60 + ((lt - 3.8) * 300 + k * 60) % 180
                d.ellipse((W/2+180-r, 1100-r, W/2+180+r, 1100+r), outline=BLUE, width=6)
    a = appear(lt, 5.8)
    if a > 0:
        rrect(d, (60, 1560, W - 60, 1800), 40, tuple(int(c * a) for c in (30, 34, 70)))
        para(d, 1625, "Le client approche son téléphone → il laisse un avis en 2 secondes.", F(54, "Bold"), alpha=a, maxw=W - 200)

@scene(14, 23)
def s_pourquoi(img, d, lt):
    text(d, (W / 2, 300), "POURQUOI ÇA SE VEND", F(60, "Bold"), GREY, alpha=appear(lt, 0))
    text(d, (W / 2, 420), "Les commerçants", F(105), alpha=appear(lt, 0.2))
    text(d, (W / 2, 540), "veulent des avis", F(105), YEL, alpha=appear(lt, 0.4))
    items = [("+ d'avis = + de clients", GRN), ("Pas d'abonnement, pas d'appli", BLUE),
             ("Restos, coiffeurs, kebabs, salles de sport, boulangeries...", RED)]
    y = 800
    for i, (s, c) in enumerate(items):
        a = appear(lt, 1.2 + i * 1.3)
        x = 90 + 80 * (1 - a)
        if a > 0:
            d.ellipse((x, y - 22, x + 44, y + 22), fill=tuple(int(v * a) for v in c))
            lines = wrap(s, F(60, "Bold"), W - 260)
            for j, l in enumerate(lines):
                text(d, (x + 80, y + j * 72), l, F(60, "Bold"), alpha=a, anchor="lm")
            y += 72 * len(lines) + 110
        else:
            y += 72 * len(wrap(s, F(60, "Bold"), W - 260)) + 110

@scene(23, 34)
def s_plan(img, d, lt):
    text(d, (W / 2, 260), "LE PLAN À 3 POTES", F(60, "Bold"), GREY, alpha=appear(lt, 0))
    steps = [("1", "Vous achetez les cartes", f"5 € pièce sur {args.pseudo}", VINTED),
             ("2", "Vous les configurez", "avec le lien avis Google du commerce", BLUE),
             ("3", "Vous faites la démo", "en direct au commerçant", RED),
             ("4", "Vous la revendez", "20 à 30 € la carte", GRN)]
    y = 450
    for i, (n, t1, t2, c) in enumerate(steps):
        a = appear(lt, 0.5 + i * 2.2, 0.5)
        if a <= 0: y += 330; continue
        off = 120 * (1 - a)
        rrect(d, (60 + off, y, W - 60 + off, y + 280), 40, tuple(int(v * a) for v in (26, 30, 62)))
        d.ellipse((100 + off, y + 70, 240 + off, y + 210), fill=tuple(int(v * a) for v in c))
        text(d, (170 + off, y + 142), n, F(80), alpha=a)
        text(d, (280 + off, y + 100), t1, F(58, "Black"), alpha=a, anchor="lm")
        for j, l in enumerate(wrap(t2, F(44, "SemiBold"), W - 400)):
            text(d, (280 + off, y + 170 + j * 52), l, F(44, "SemiBold"), GREY if i != 3 else YEL, alpha=a, anchor="lm")
        y += 330

@scene(34, 44)
def s_calcul(img, d, lt):
    text(d, (W / 2, 300), "LE CALCUL", F(60, "Bold"), GREY, alpha=appear(lt, 0))
    a1, a2, a3 = appear(lt, 0.4), appear(lt, 1.4), appear(lt, 2.6)
    text(d, (W / 2 - 230, 560), "Achat", F(60, "Bold"), GREY, alpha=a1)
    text(d, (W / 2 - 230, 680), "5 €", F(140), RED, alpha=a1)
    text(d, (W / 2, 620), "→", F(120), alpha=a2)
    text(d, (W / 2 + 230, 560), "Revente", F(60, "Bold"), GREY, alpha=a2)
    text(d, (W / 2 + 230, 680), "25 €", F(140), GRN, alpha=a2)
    if a3 > 0:
        s = pop((lt - 2.6) / 0.6)
        pill(d, W / 2, 930, "= 20 € de marge / carte", F(int(70 * max(0.3, s))), (40, 120, 60), alpha=a3)
    # compteur
    a4 = appear(lt, 4.0)
    if a4 > 0:
        n = int(min(10, max(0, (lt - 4.0) * 4)))
        text(d, (W / 2, 1200), f"{n} cartes vendues", F(80, "Bold"), alpha=a4)
        text(d, (W / 2, 1380), f"{n * 20} €", F(200), YEL, alpha=a4)
        text(d, (W / 2, 1530), "à partager entre potes", F(56, "Bold"), GREY, alpha=a4)
    text(d, (W / 2, 1780), "Exemple indicatif, ton prix de revente dépend de toi.", F(36, "Medium"), (120, 125, 150), alpha=appear(lt, 5))

@scene(44, 52)
def s_tips(img, d, lt):
    text(d, (W / 2, 300), "3 CONSEILS", F(60, "Bold"), GREY, alpha=appear(lt, 0))
    tips = [("Commence par ton quartier", "Les commerces où tu vas déjà"),
            ("Montre, ne raconte pas", "Fais-leur tester avec leur téléphone"),
            ("Soyez carrés", "Une carte bien configurée = un client qui te recommande")]
    y = 520
    for i, (t1, t2) in enumerate(tips):
        a = appear(lt, 0.4 + i * 1.8)
        if a > 0:
            text(d, (W / 2, y - 30 * (1 - a)), t1, F(72), [YEL, BLUE, GRN][i], alpha=a)
            para(d, y + 95, t2, F(48, "SemiBold"), GREY, alpha=a)
        y += 380

@scene(52, 60)
def s_cta(img, d, lt):
    text(d, (W / 2, 330), "Tes cartes NFC Google", F(82), alpha=appear(lt, 0))
    p = pop((lt - 0.4) / 0.7)
    if lt > 0.4:
        nfc_card(img, W / 2, 720, 0.95 * max(0.01, p), rot=4 * math.sin(lt * 2))
    a = appear(lt, 1.2)
    if a > 0:
        s = 1 + 0.04 * math.sin(lt * 6)
        pill(d, W / 2, 1100, "5 € seulement", F(int(110 * s)), YEL, (20, 20, 30), alpha=a, padx=60, pady=30)
    a = appear(lt, 2.0)
    pill(d, W / 2, 1340, f"Dispo sur {args.pseudo}", F(64, "Black"), VINTED, alpha=a, padx=50)
    text(d, (W / 2, 1500), "Lien en bio • Commande avant tes potes", F(50, "Bold"), alpha=appear(lt, 2.8))
    text(d, (W / 2, 1800), "Mineur ? Lance-toi avec l'accord de tes parents.", F(36, "Medium"), (140, 145, 170), alpha=appear(lt, 3.5))

# ---------------- rendu ----------------
def render(t):
    img = blobs(Image.fromarray(BG), t).convert("RGBA")
    for st, en, fn in SCENES:
        if st <= t < en:
            lt = t - st
            layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            fn(layer, d, lt)
            # fondu de sortie
            fo = min(1, (en - t) / 0.35)
            if fo < 1:
                al = layer.split()[3].point(lambda v: int(v * fo))
                layer.putalpha(al)
            img.alpha_composite(layer)
    d = ImageDraw.Draw(img)
    # barre de progression
    d.rectangle((0, 0, W * t / DUR, 12), fill=YEL)
    return img.convert("RGB")

# ---------------- musique ----------------
def music(path):
    sr, bpm = 44100, 110
    n = sr * DUR
    out = np.zeros(n)
    beat = 60 / bpm
    tt = np.arange(int(sr * 0.4)) / sr
    kick = np.sin(2 * np.pi * (50 + 120 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 8)
    hat_t = np.arange(int(sr * 0.05)) / sr
    rng = np.random.default_rng(1)
    hat = rng.uniform(-1, 1, len(hat_t)) * np.exp(-hat_t * 90) * 0.25
    clap_t = np.arange(int(sr * 0.2)) / sr
    clap = rng.uniform(-1, 1, len(clap_t)) * np.exp(-clap_t * 25) * 0.45
    roots = [55.0, 43.65, 65.41, 49.0]  # A1 F1 C2 G1
    nb = int(DUR / beat)
    for b in range(nb):
        s = int(b * beat * sr)
        def add(sig, at, g=1.0):
            e = min(n, at + len(sig)); out[at:e] += sig[:e - at] * g
        add(kick, s, 0.9)
        add(hat, s + int(beat * sr / 2))
        if b % 2 == 1: add(clap, s)
        # basse
        root = roots[(b // 4) % 4]
        bt = np.arange(int(beat * sr)) / sr
        bass = np.sign(np.sin(2 * np.pi * root * bt)) * 0.12 * np.exp(-bt * 3)
        add(bass, s)
        # pad accord
        pad = sum(np.sin(2 * np.pi * root * 4 * m * bt) for m in (1, 1.26, 1.5)) * 0.03
        add(pad, s)
    # whoosh aux transitions
    for st, _, _ in SCENES[1:]:
        wt = np.arange(int(sr * 0.5)) / sr
        wh = rng.uniform(-1, 1, len(wt)) * np.sin(np.pi * wt / 0.5) ** 2 * 0.25
        a = int((st - 0.25) * sr); out[a:a + len(wh)] += wh
    # fade in/out
    f = int(sr * 1.5)
    out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
    out = out / np.max(np.abs(out)) * 0.85
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

if __name__ == "__main__":
    wav = args.out.replace(".mp4", ".wav")
    music(wav)
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
                          "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", args.out],
                         stdin=subprocess.PIPE)
    for i in range(FPS * DUR):
        p.stdin.write(render(i / FPS).tobytes())
    p.stdin.close(); p.wait()
    os.remove(wav)
    print("OK ->", args.out)
