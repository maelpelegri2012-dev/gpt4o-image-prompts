#!/usr/bin/env python3
"""Reel 60 s (1080x1920) : pourquoi tu restes autant de temps chez IKEA."""
import math, os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reel_ikea.mp4")
W, H, FPS, DUR = 1080, 1920, 30, 60
FD = "/usr/share/fonts/opentype/inter/"
def F(size, w="Black"): return ImageFont.truetype(f"{FD}InterDisplay-{w}.otf", size)
EF = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)

CREAM, MUTED = (250, 240, 225), (185, 170, 150)
ORANGE, MINT, PINK, SKY = (255, 138, 61), (88, 222, 172), (255, 105, 140), (120, 180, 255)
WOOD = (196, 150, 100)

def ease(t): t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def pop(t):
    t = max(0.0, min(1.0, t)); c = 1.70158
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
def ap(lt, s, d=0.4): return ease((lt - s) / d)

# ---------- texte + emojis ----------
def is_emoji(c): o = ord(c); return o >= 0x1F000 or 0x2600 <= o <= 0x27BF or 0x2300 <= o <= 0x23FF
_ec = {}
def emoji(c, size):
    if (c, size) not in _ec:
        im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((10, 10), c, font=EF, embedded_color=True)
        im = im.crop(im.getbbox()); r = size / im.height
        _ec[(c, size)] = im.resize((max(1, int(im.width * r)), size), Image.LANCZOS)
    return _ec[(c, size)]
def runs(s):
    s = s.replace("️", ""); out, cur = [], ""
    for c in s:
        if is_emoji(c):
            if cur: out.append(("t", cur)); cur = ""
            out.append(("e", c))
        else: cur += c
    if cur: out.append(("t", cur))
    return out
def rlen(s, f): return sum(f.getlength(v) if k == "t" else f.size * 1.12 for k, v in runs(s))
def rwrap(s, f, maxw):
    lines, cur = [], ""
    for w in s.split(" "):
        t = (cur + " " + w).strip()
        if rlen(t, f) <= maxw or not cur: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
def rdraw(img, x, y, s, f, fill=CREAM, center=False):
    d = ImageDraw.Draw(img)
    if center: x -= rlen(s, f) / 2
    for k, v in runs(s):
        if k == "t": d.text((x, y), v, font=f, fill=fill, anchor="la"); x += f.getlength(v)
        else:
            img.alpha_composite(emoji(v, int(f.size * .95)), (int(x + f.size * .06), int(y + f.size * .12))); x += f.size * 1.12
def fade(lay, a):
    if a < 1: lay.putalpha(lay.split()[3].point(lambda v: int(v * max(0, a))))
def para(img, cy, s, f, fill=CREAM, alpha=1.0, maxw=W - 160, lh=1.18, dy=0):
    if alpha <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); ls = rwrap(s, f, maxw)
    y = cy - len(ls) * f.size * lh / 2 + dy * (1 - alpha)
    for i, l in enumerate(ls): rdraw(lay, W / 2, y + i * f.size * lh, l, f, fill, center=True)
    fade(lay, alpha); img.alpha_composite(lay)
def pill(img, cx, cy, s, f, fill, txt=(25, 20, 18), alpha=1.0, padx=40, pady=22):
    if alpha <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    w = rlen(s, f) + 2 * padx; h = f.size + 2 * pady
    d.rounded_rectangle((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill=fill)
    rdraw(lay, cx, cy - f.size * .62, s, f, txt, center=True); fade(lay, alpha); img.alpha_composite(lay)
def big_emoji(img, c, cx, cy, size, alpha=1.0):
    if alpha <= 0 or size < 4: return
    e = emoji(c, int(size)).copy(); fade(e, alpha)
    img.alpha_composite(e, (int(cx - e.width / 2), int(cy - e.height / 2)))
def title(img, lt, num, s, color):
    pill(img, W / 2, 250, num, F(46), color, alpha=ap(lt, 0))
    para(img, 380, s, F(84), alpha=ap(lt, .15), dy=30)

# ---------- fond ----------
yy = np.linspace(0, 1, H)[:, None, None]
BG = ((np.array((22, 19, 18)) * (1 - yy) + np.array((48, 34, 28)) * yy) * np.ones((1, W, 1))).astype(np.uint8)
def bg(t):
    l = Image.new("RGB", (W // 4, H // 4)); d = ImageDraw.Draw(l)
    for i, c in enumerate([ORANGE, MINT, PINK, SKY]):
        cx = W / 8 + math.sin(t * .35 + i * 1.7) * W / 7 + (i % 2) * W / 8
        cy = H / 8 + math.cos(t * .27 + i * 2.1) * H / 6 + (i // 2) * H / 10
        d.ellipse([cx - 65, cy - 65, cx + 65, cy + 65], fill=tuple(int(v * .22) for v in c))
    l = l.filter(ImageFilter.GaussianBlur(40)).resize((W, H))
    return Image.fromarray(np.clip(BG.astype(np.int16) + np.asarray(l, np.int16), 0, 255).astype(np.uint8)).convert("RGBA")

# ---------- plan du magasin ----------
X0, X1, PY0 = 100, 980, 600
ROWS = [PY0 + 70 + i * 140 for i in range(6)]
PY1 = ROWS[-1] + 70
LABELS = ["Salons 🛋️", "Cuisines 🍳", "Chambres 🛏️", "Restaurant 🍽️", "Libre-service 🕯️", "Entrepôt + caisses 📦"]
L, R = 165, 915
PATH = [(40, ROWS[0])]
for i, y in enumerate(ROWS):
    a, b = (L, R) if i % 2 == 0 else (R, L)
    if i: PATH.append((a, y))
    PATH.append((b, y))
    if i < 5: PATH.append((b, ROWS[i + 1]))
PATH = [p for j, p in enumerate(PATH) if j == 0 or p != PATH[j - 1]]
PATH.append((L, PY1 + 80))
SEG = [math.dist(PATH[i], PATH[i + 1]) for i in range(len(PATH) - 1)]
TOT = sum(SEG)

def path_upto(p):
    dist, pts = p * TOT, [PATH[0]]
    for i, s in enumerate(SEG):
        if dist <= s:
            a, b = PATH[i], PATH[i + 1]; k = dist / s if s else 0
            head = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            pts.append(head); return pts, head, (b[0] - a[0], b[1] - a[1])
        dist -= s; pts.append(PATH[i + 1])
    return pts, PATH[-1], (0, 1)

def plan(img, p, shortcuts=0.0, spot=False, t=0.0, alpha=1.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle((X0, PY0, X1, PY1), 30, fill=(36, 30, 28, 255), outline=CREAM, width=6)
    for i in range(5):
        y = (ROWS[i] + ROWS[i + 1]) / 2
        gx = (X1 - 130, X1) if i % 2 == 0 else (X0, X0 + 130)
        d.line([(X0, y), (gx[0], y)] if i % 2 == 0 else [(gx[1], y), (X1, y)], fill=CREAM, width=6)
    d.rectangle((X0 - 4, ROWS[0] - 40, X0 + 4, ROWS[0] + 40), fill=(36, 30, 28))
    d.rectangle((L - 40, PY1 - 4, L + 40, PY1 + 4), fill=(36, 30, 28))
    for i, lb in enumerate(LABELS): rdraw(lay, 540, ROWS[i] - 58, lb, F(32, "SemiBold"), MUTED, center=True)
    d.text((40, PY0 - 40), "ENTRÉE", font=F(34, "Bold"), fill=MINT, anchor="lm")
    d.text((L + 60, PY1 + 50), "SORTIE", font=F(34, "Bold"), fill=PINK, anchor="lm")
    # chemin
    pts, head, dv = path_upto(p)
    if len(pts) > 1: d.line(pts, fill=ORANGE, width=14, joint="curve")
    # flèches sur le chemin parcouru
    acc = 0
    for i, s in enumerate(SEG):
        a, b = PATH[i], PATH[i + 1]
        k = 70
        while k < s - 40:
            if (acc + k) / TOT < p - 0.01:
                ux, uy = (b[0] - a[0]) / s, (b[1] - a[1]) / s
                cx, cy = a[0] + ux * k, a[1] + uy * k
                d.polygon([(cx + ux * 14, cy + uy * 14), (cx - ux * 10 - uy * 12, cy - uy * 10 + ux * 12), (cx - ux * 10 + uy * 12, cy - uy * 10 - ux * 12)], fill=(40, 25, 15))
            k += 170
        acc += s
    # raccourcis
    if shortcuts > 0:
        blink = .55 + .45 * math.sin(t * 7)
        col = tuple(int(c * shortcuts * blink) for c in MINT) + (int(255 * shortcuts),)
        for x in (420, 660):
            for y in range(ROWS[0] + 20, ROWS[-1] - 10, 34):
                d.line([(x, y), (x, y + 18)], fill=col, width=10)
    # toi
    if p > 0:
        r = 26 + 4 * math.sin(t * 8)
        d.ellipse((head[0] - r - 10, head[1] - r - 10, head[0] + r + 10, head[1] + r + 10), fill=(255, 255, 255, 60))
        d.ellipse((head[0] - r, head[1] - r, head[0] + r, head[1] + r), fill=(255, 255, 255, 255))
        d.text((head[0], head[1] - 2), "toi", font=F(20, "Black"), fill=(30, 20, 15), anchor="mm")
    if spot:
        m = Image.new("L", (W, H), 235); ImageDraw.Draw(m).ellipse((head[0] - 190, head[1] - 190, head[0] + 190, head[1] + 190), fill=0)
        m = m.filter(ImageFilter.GaussianBlur(50))
        dark = Image.new("RGBA", (W, H), (12, 10, 9, 255)); dark.putalpha(m)
        box = Image.new("L", (W, H), 0); ImageDraw.Draw(box).rectangle((0, PY0 - 80, W, PY1 + 120), fill=255)
        dark.putalpha(Image.fromarray(np.minimum(np.asarray(m), np.asarray(box))))
        lay.alpha_composite(dark)
    fade(lay, alpha); img.alpha_composite(lay)
    return head

# ---------- scènes ----------
def s_hook(img, lt, t):
    para(img, 470, "Tu viens chez IKEA pour acheter 1 lampe…", F(84), alpha=ap(lt, .1), dy=30)
    a = ap(lt, 1.4)
    if a > 0:
        cx, cy, r = W / 2, 900, 150
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(40, 34, 30, 255), outline=CREAM, width=12)
        for k in range(12):
            an = k * math.pi / 6
            d.line([(cx + .82 * r * math.cos(an), cy + .82 * r * math.sin(an)), (cx + .92 * r * math.cos(an), cy + .92 * r * math.sin(an))], fill=CREAM, width=6)
        sp = (lt - 1.4) * 9
        for ln, ang, wd in ((.75, sp, 10), (.5, sp / 12, 14)):
            d.line([(cx, cy), (cx + ln * r * math.sin(ang), cy - ln * r * math.cos(ang))], fill=ORANGE, width=wd)
        fade(lay, a); img.alpha_composite(lay)
    para(img, 1190, "…tu ressors 3 heures plus tard", F(76), ORANGE, alpha=ap(lt, 2.0), dy=30)
    para(img, 1420, "avec 14 bougies et une plante 🫠", F(66, "Bold"), alpha=ap(lt, 3.0), dy=30)

def s_intro(img, lt, t):
    para(img, 600, "C'est pas un hasard.", F(100), alpha=ap(lt, .1), dy=30)
    para(img, 900, "Le magasin est pensé pour te garder le plus longtemps possible.", F(66, "Bold"), MUTED, alpha=ap(lt, .9), dy=30)
    pill(img, W / 2, 1200, "6 astuces cachées 👇", F(64), ORANGE, alpha=ap(lt, 1.9))

def s_chemin(img, lt, t):
    title(img, lt, "1", "Un seul chemin", ORANGE)
    plan(img, min(1, max(0, (lt - .5) / 6.5)), t=t, alpha=ap(lt, .2))
    para(img, 1690, "Un parcours fléché à sens unique qui passe devant presque tous les rayons.", F(52, "Bold"), alpha=ap(lt, 1.2), maxw=W - 140)

def s_sortie(img, lt, t):
    title(img, lt, "2", "Tu ne vois jamais la sortie", MINT)
    p = .18 + .5 * ease(lt / 7)
    plan(img, p, spot=True, t=t, alpha=ap(lt, .1))
    para(img, 1700, "Ça tourne sans arrêt : tu ne vois pas la suite… et tu as peur de rater un truc.", F(52, "Bold"), alpha=ap(lt, 1.0), maxw=W - 140)

def s_raccourcis(img, lt, t):
    title(img, lt, "3", "Les raccourcis sont cachés", SKY)
    plan(img, .45, shortcuts=ap(lt, .8, .6), t=t, alpha=ap(lt, .1))
    para(img, 1700, "Ils existent ! Mais ce sont de simples passages entre deux rayons, presque invisibles.", F(52, "Bold"), alpha=ap(lt, 1.4), maxw=W - 140)

def s_showroom(img, lt, t):
    title(img, lt, "4", "Des pièces toutes prêtes", PINK)
    a = ap(lt, .4)
    if a > 0:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        d.rectangle((110, 620, 970, 1200), fill=(235, 222, 200, 255))
        d.polygon([(110, 1200), (970, 1200), (1040, 1430), (40, 1430)], fill=WOOD + (255,))
        d.ellipse((260, 1270, 820, 1400), fill=(230, 120, 90, 255))
        d.rounded_rectangle((300, 660, 520, 880), 8, fill=(80, 60, 50, 255)); d.rectangle((318, 678, 502, 862), fill=(140, 190, 220, 255))
        d.polygon([(318, 862), (400, 760), (450, 820), (502, 740), (502, 862)], fill=(90, 150, 110, 255))
        s1 = pop((lt - .7) / .5)
        if s1 > 0.05:
            sy = 1250 - 0 * s1
            d.rounded_rectangle((250, sy - 230 * s1, 760, sy), 40, fill=(70, 110, 160, 255))
            d.rounded_rectangle((220, sy - 150 * s1, 300, sy + 10), 30, fill=(60, 95, 140, 255))
            d.rounded_rectangle((710, sy - 150 * s1, 790, sy + 10), 30, fill=(60, 95, 140, 255))
            d.rounded_rectangle((300, sy - 120 * s1, 500, sy - 30 * s1), 24, fill=(90, 135, 190, 255))
            d.rounded_rectangle((510, sy - 120 * s1, 710, sy - 30 * s1), 24, fill=(90, 135, 190, 255))
        s2 = ap(lt, 1.2)
        if s2 > 0:
            d.line([(880, 1290), (880, 1290 - 500 * s2)], fill=(40, 40, 40, 255), width=10)
            if s2 > .9:
                d.polygon([(810, 840), (950, 840), (915, 750), (845, 750)], fill=(255, 215, 120, 255))
        fade(lay, a); img.alpha_composite(lay)
        big_emoji(img, "🪴", 160, 1160, 230 * pop((lt - 1.6) / .5), ap(lt, 1.6))
    para(img, 1660, "Une cuisine, une chambre, un salon déjà meublés : tu t'imagines déjà chez toi.", F(52, "Bold"), alpha=ap(lt, 2.0), maxw=W - 140)

def s_resto(img, lt, t):
    title(img, lt, "5", "Le resto sur le parcours", ORANGE)
    big_emoji(img, "🍽️", W / 2, 900, 380 * pop((lt - .4) / .6), ap(lt, .4))
    # batterie qui se recharge
    a = ap(lt, 1.2)
    if a > 0:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        bx, by = 340, 1220
        d.rounded_rectangle((bx, by, bx + 380, by + 150), 24, outline=CREAM, width=10)
        d.rectangle((bx + 380, by + 45, bx + 405, by + 105), fill=CREAM)
        lvl = .15 + .85 * ease((lt - 1.4) / 2.5)
        col = PINK if lvl < .4 else (ORANGE if lvl < .75 else MINT)
        d.rounded_rectangle((bx + 18, by + 18, bx + 18 + 344 * lvl, by + 132), 12, fill=col)
        fade(lay, a); img.alpha_composite(lay)
    para(img, 1600, "Tu recharges les batteries… et tu repars pour un tour.", F(56, "Bold"), alpha=ap(lt, 2.0), maxw=W - 140)

ITEMS = ["🕯️", "🖼️", "💡", "🪴", "🧺", "🍽️"]
def s_market(img, lt, t):
    title(img, lt, "6", "Les petits prix à la fin", MINT)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    a = ap(lt, .3)
    for i in range(3):
        x = 130 + i * 290
        d.rounded_rectangle((x, 640, x + 240, 820), 24, fill=(70, 55, 45, int(255 * a)), outline=CREAM + (int(255 * a),), width=5)
        pill(lay, x + 120, 620, "petit prix", F(28, "Bold"), ORANGE, alpha=a, padx=18, pady=10)
        for j in range(2): big_emoji(lay, ITEMS[(i * 2 + j) % 6], x + 70 + j * 100, 745, 90, a)
    # chariot
    cx, cy = W / 2, 1230
    d.polygon([(cx - 230, cy - 130), (cx + 230, cy - 130), (cx + 180, cy + 60), (cx - 180, cy + 60)], outline=CREAM + (int(255 * a),), width=10)
    d.line([(cx - 230, cy - 130), (cx - 300, cy - 200)], fill=CREAM + (int(255 * a),), width=10)
    for wx in (cx - 140, cx + 140): d.ellipse((wx - 26, cy + 80, wx + 26, cy + 132), fill=CREAM + (int(255 * a),))
    img.alpha_composite(lay)
    for i in range(10):
        s0 = .8 + i * .4; k = ease((lt - s0) / .7)
        if lt < s0: continue
        sx, sy = 250 + (i % 3) * 290, 720
        ex, ey = cx - 120 + (i % 5) * 60, cy - 60 - (i // 5) * 50
        x = sx + (ex - sx) * k; y = sy + (ey - sy) * k - math.sin(math.pi * k) * 260
        big_emoji(img, ITEMS[i % len(ITEMS)], x, y, 110)
    para(img, 1520, "Tu es fatigué, tout est en vrac dans des grands bacs… et le chariot se remplit.", F(50, "Bold"), alpha=ap(lt, 1.2), maxw=W - 140)
    pill(img, W / 2, 1760, "≈ 60 % des achats ne sont pas prévus*", F(46), ORANGE, alpha=ap(lt, 3.5))

def s_bonus(img, lt, t):
    pill(img, W / 2, 330, "BONUS", F(56), PINK, alpha=ap(lt, 0))
    big_emoji(img, "🌭", W / 2, 820, 400 * pop((lt - .3) / .6), ap(lt, .3))
    para(img, 1230, "Le hot-dog pas cher juste après les caisses", F(70), alpha=ap(lt, .8), dy=30)
    para(img, 1480, "Tu repars sur une bonne note… et tu reviendras 😉", F(56, "Bold"), MUTED, alpha=ap(lt, 1.8), dy=30)

def s_fin(img, lt, t):
    para(img, 420, "IKEA, lui, dit que c'est pour t'inspirer 😇", F(64, "Bold"), MUTED, alpha=ap(lt, 0))
    para(img, 720, "La prochaine fois :", F(84), alpha=ap(lt, .6))
    for i, s in enumerate(["📝 fais une liste", "🔍 cherche les raccourcis", "⏱️ fixe-toi une heure de sortie"]):
        pill(img, W / 2, 900 + i * 150, s, F(56), [ORANGE, MINT, SKY][i], alpha=ap(lt, 1.0 + i * .5))
    para(img, 1460, "Abonne-toi pour d'autres secrets de magasins 🛒", F(60), alpha=ap(lt, 2.6))

SCENES = [(0, 5, s_hook), (5, 9, s_intro), (9, 17, s_chemin), (17, 24, s_sortie), (24, 30, s_raccourcis),
          (30, 37, s_showroom), (37, 43, s_resto), (43, 50.5, s_market), (50.5, 55, s_bonus), (55, 60, s_fin)]
NOTES = {s_market: "*estimation du chercheur Alan Penn (UCL)"}

def render(t):
    img = bg(t)
    for st, en, fn in SCENES:
        if st <= t < en:
            lt = t - st; lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            fn(lay, lt, t)
            note = NOTES.get(fn, "Vidéo indépendante, non affiliée à IKEA")
            para(lay, 1855, note, F(32, "Medium"), (140, 128, 112))
            fade(lay, min(1, (en - t) / .3)); img.alpha_composite(lay)
    ImageDraw.Draw(img).rectangle((0, 0, W * t / DUR, 12), fill=ORANGE)
    return img.convert("RGB")

def audio(path):
    sr = 44100; n = sr * DUR; out = np.zeros(n); rng = np.random.default_rng(7)
    def add(sig, t, g=1.0):
        a = int(t * sr); e = min(n, a + len(sig))
        if 0 <= a < n: out[a:e] += sig[:e - a] * g
    bpm = 104; beat = 60 / bpm
    tt = np.arange(int(sr * .35)) / sr
    kick = np.sin(2 * np.pi * (48 + 110 * np.exp(-tt * 32)) * tt) * np.exp(-tt * 9)
    ht = np.arange(int(sr * .04)) / sr; hat = rng.uniform(-1, 1, len(ht)) * np.exp(-ht * 110) * .18
    ct = np.arange(int(sr * .15)) / sr; snap = rng.uniform(-1, 1, len(ct)) * np.exp(-ct * 35) * .35
    prog = [(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)]
    mel = [523.3, 659.3, 784.0, 659.3, 587.3, 523.3, 440.0, 523.3]
    for b in range(int(DUR / beat)):
        t0 = b * beat; ch = prog[(b // 4) % 4]
        add(kick, t0, .5); add(hat, t0 + beat / 2)
        if b % 2: add(snap, t0)
        bt = np.arange(int(beat * sr)) / sr
        add(sum(np.sin(2 * np.pi * f * bt) for f in ch) * .025 * np.exp(-bt * 1.5), t0)
        add(np.sin(2 * np.pi * ch[0] / 2 * bt) * .1 * np.exp(-bt * 3), t0)
        if b % 2 == 0 and b > 8:
            mt = np.arange(int(beat * .45 * sr)) / sr
            add(np.sin(2 * np.pi * mel[(b // 2) % 8] * mt) * np.exp(-mt * 9) * .07, t0)
    wt = np.arange(int(sr * .5)) / sr; wh = rng.uniform(-1, 1, len(wt)) * np.sin(np.pi * wt / .5) ** 2 * .2
    for st, _, _ in SCENES[1:]: add(wh, st - .25)
    pt = np.arange(int(sr * .08)) / sr
    for i in range(10): add(np.sin(2 * np.pi * (900 + i * 60) * pt) * np.exp(-pt * 40) * .25, 43 + .8 + i * .4 + .7)
    f = int(sr * 1.2); out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
    out = out / np.max(np.abs(out)) * .85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())

if __name__ == "__main__":
    wav = OUT.replace(".mp4", ".wav"); audio(wav)
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                          "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", OUT],
                         stdin=subprocess.PIPE)
    for i in range(FPS * DUR): p.stdin.write(render(i / FPS).tobytes())
    p.stdin.close(); p.wait(); os.remove(wav); print("OK ->", OUT)
