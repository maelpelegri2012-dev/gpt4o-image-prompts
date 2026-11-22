#!/usr/bin/env python3
"""Vidéo format "histoire" (conversation père/fils + défi d'une semaine), 1080x1920, ~53 s.
Usage : python3 make_story.py [--pseudo "@TonPseudo"]
"""
import argparse, math, os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument("--pseudo", default="mon Vinted")
ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "video_histoire_nfc.mp4"))
args = ap.parse_args()

W, H, FPS = 1080, 1920, 30
FD = "/usr/share/fonts/opentype/inter/"
def F(size, w="Black"): return ImageFont.truetype(f"{FD}InterDisplay-{w}.otf", size)
EF = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)

WHITE, GREY = (255, 255, 255), (165, 170, 190)
BLUE, RED, YEL, GRN = (66, 133, 244), (234, 67, 53), (251, 188, 5), (52, 168, 83)
VINTED = (9, 177, 186)
ME_BUB, DAD_BUB = (38, 110, 245), (52, 52, 58)

def ease(t): t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def pop(t):
    t = max(0.0, min(1.0, t)); c = 1.70158
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2

# ---------- texte avec emojis ----------
def is_emoji(c):
    o = ord(c); return o >= 0x1F000 or 0x2600 <= o <= 0x27BF
_ecache = {}
def emoji_img(c, size):
    k = (c, size)
    if k not in _ecache:
        im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((10, 10), c, font=EF, embedded_color=True)
        im = im.crop(im.getbbox())
        r = size / im.height
        _ecache[k] = im.resize((max(1, int(im.width * r)), size), Image.LANCZOS)
    return _ecache[k]

def runs(s):
    s = s.replace("️", "")
    out, cur = [], ""
    for c in s:
        if is_emoji(c):
            if cur: out.append(("t", cur)); cur = ""
            out.append(("e", c))
        else: cur += c
    if cur: out.append(("t", cur))
    return out

def rich_len(s, font):
    return sum(font.getlength(v) if k == "t" else font.size * 1.12 for k, v in runs(s))

def rich_wrap(s, font, maxw):
    lines, cur = [], ""
    for w in s.split(" "):
        test = (cur + " " + w).strip()
        if rich_len(test, font) <= maxw or not cur: cur = test
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def rich_draw(img, x, y, s, font, fill=WHITE, center=False):
    """y = haut de la ligne."""
    d = ImageDraw.Draw(img)
    if center: x = x - rich_len(s, font) / 2
    for k, v in runs(s):
        if k == "t":
            d.text((x, y), v, font=font, fill=fill, anchor="la"); x += font.getlength(v)
        else:
            e = emoji_img(v, int(font.size * 0.95))
            img.alpha_composite(e, (int(x + font.size * 0.06), int(y + font.size * 0.12))); x += font.size * 1.12

def rich_para(img, cy, s, font, fill=WHITE, maxw=W - 160, lh=1.18, alpha=1.0):
    if alpha <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    lines = rich_wrap(s, font, maxw)
    y = cy - len(lines) * font.size * lh / 2
    for i, l in enumerate(lines):
        rich_draw(lay, W / 2, y + i * font.size * lh, l, font, fill, center=True)
    fade(lay, alpha); img.alpha_composite(lay)

def fade(layer, a):
    if a < 1: layer.putalpha(layer.split()[3].point(lambda v: int(v * max(0, a))))

def rrect(d, box, r, fill, outline=None, width=0): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

def star(d, cx, cy, r, fill):
    pts = [(cx + (r if k % 2 == 0 else r * .45) * math.cos(-math.pi / 2 + k * math.pi / 5),
            cy + (r if k % 2 == 0 else r * .45) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)]
    d.polygon(pts, fill=fill)

def make_card(scale=1.0):
    cw, ch = int(560 * scale), int(350 * scale)
    card = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    rrect(d, (0, 0, cw, ch), int(34 * scale), (250, 250, 252, 255))
    sw = cw / 4
    m = Image.new("L", (cw, ch), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, cw, ch), int(34 * scale), fill=255)
    strip = Image.new("RGBA", (cw, ch), (0, 0, 0, 0)); sd = ImageDraw.Draw(strip)
    for i, c in enumerate([BLUE, RED, YEL, GRN]):
        sd.rectangle((i * sw, ch - 20 * scale, (i + 1) * sw, ch), fill=c + (255,))
    card.paste(strip, (0, 0), Image.composite(strip.split()[3], Image.new("L", (cw, ch), 0), m))
    d.text((48 * scale, 52 * scale), "Laisse-nous", font=F(int(40 * scale), "Bold"), fill=(40, 40, 50, 255))
    d.text((48 * scale, 100 * scale), "un avis Google", font=F(int(40 * scale), "Black"), fill=(20, 20, 30, 255))
    for i in range(5): star(d, 70 * scale + i * 52 * scale, 205 * scale, 20 * scale, YEL + (255,))
    nx, ny = cw - 90 * scale, ch / 2
    for k in range(3):
        r = (30 + k * 26) * scale
        d.arc((nx - r, ny - r, nx + r, ny + r), -50, 50, fill=(60, 60, 70, 255), width=max(2, int(9 * scale)))
    return card

def put_card(img, cx, cy, scale=1.0, rot=0.0):
    card = make_card(scale).rotate(rot, resample=Image.BICUBIC, expand=True)
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0)); sh.paste((0, 0, 0, 150), mask=card.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    img.alpha_composite(sh, (int(cx - card.width / 2 + 8), int(cy - card.height / 2 + 22)))
    img.alpha_composite(card, (int(cx - card.width / 2), int(cy - card.height / 2)))

def phone(img, cx, cy, s, ok):
    d = ImageDraw.Draw(img)
    pw, ph = 300 * s, 600 * s
    x0, y0 = cx - pw / 2, cy - ph / 2
    rrect(d, (x0, y0, x0 + pw, y0 + ph), int(46 * s), (25, 25, 32, 255), outline=(90, 90, 110, 255), width=6)
    rrect(d, (x0 + 14, y0 + 14, x0 + pw - 14, y0 + ph - 14), int(36 * s), (245, 246, 250, 255))
    if ok > 0:
        d.text((cx, cy - 120 * s), "Google", font=F(int(44 * s), "Bold"), fill=(60, 60, 70), anchor="mm")
        for i in range(5):
            star(d, cx - 104 * s + i * 52 * s, cy, 22 * s, YEL + (255,) if i < int(ok * 5.99) else (210, 210, 215, 255))
        if ok >= 1: d.text((cx, cy + 110 * s), "Avis publié !", font=F(int(34 * s), "Bold"), fill=GRN, anchor="mm")

def pill(img, cx, cy, s, font, fill, txt=WHITE, alpha=1.0, padx=44, pady=24):
    if alpha <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    w = rich_len(s, font) + 2 * padx; h = font.size + 2 * pady
    rrect(d, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill)
    rich_draw(lay, cx, cy - font.size * 0.62, s, font, txt, center=True)
    fade(lay, alpha); img.alpha_composite(lay)

# ---------- conversation ----------
T_HOOK, T_CHAT1 = 0.0, 3.4
CHAT1_END = 18.8
T_CHAT2, CHAT2_END = 34.8, 45.4
END = 53.0

BF = F(46, "SemiBold")
MSGS = []  # (t, who, kind, content, typing_from)
def msg(t, who, content, kind="txt", typing=None): MSGS.append((t, who, kind, content, typing))

c1 = T_CHAT1
msg(c1 + 0.3, "me", "Papa regarde 👀")
msg(c1 + 1.3, "me", None, kind="card")
msg(c1 + 2.9, "me", "Les commerçants paient pour ça. Moi je les trouve à 5 € sur Vinted")
msg(c1 + 5.2, "dad", "Même pas en rêve.", typing=c1 + 4.3)
msg(c1 + 6.5, "dad", "Concentre-toi sur l'école.")
msg(c1 + 8.2, "me", "Laisse-moi 1 semaine. Avec Théo, après les cours.")
msg(c1 + 10.8, "dad", "1 semaine. Si tes notes tiennent et que ça rapporte vraiment, on en reparle.", typing=c1 + 9.8)
msg(c1 + 13.0, "dad", "Sinon c'est fini.")
msg(c1 + 14.2, "me", "Deal 🤝")
c2 = T_CHAT2
msg(c2 + 0.7, "me", "Papa. 125 € de bénéfice cette semaine 💰")
msg(c2 + 2.2, "me", "Et le coiffeur veut 2 cartes de plus pour son autre salon")
msg(c2 + 4.6, "dad", "😳", typing=c2 + 3.7)
msg(c2 + 5.7, "dad", "OK. Je suis fier de toi.")
msg(c2 + 7.1, "dad", "Mais les devoirs d'abord 😅")
msg(c2 + 8.6, "me", "Déjà faits 😎")

def bubble(who, kind, content):
    padx, pady, lh = 36, 24, 58
    col = ME_BUB if who == "me" else DAD_BUB
    if kind == "card":
        card = make_card(0.82)
        bw, bh = card.width + 28, card.height + 28
        im = Image.new("RGBA", (bw, bh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        rrect(d, (0, 0, bw, bh), 40, col); im.alpha_composite(card, (14, 14))
        return im
    if kind == "typing":
        im = Image.new("RGBA", (170, 96), (0, 0, 0, 0)); rrect(ImageDraw.Draw(im), (0, 0, 170, 96), 48, col); return im
    if content == "😳":  # gros emoji seul
        im = Image.new("RGBA", (140, 130), (0, 0, 0, 0)); im.alpha_composite(emoji_img("😳", 120), (6, 4)); return im
    lines = rich_wrap(content, BF, 660)
    bw = int(max(rich_len(l, BF) for l in lines) + 2 * padx); bh = int(len(lines) * lh + 2 * pady - 8)
    im = Image.new("RGBA", (bw, bh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rrect(d, (0, 0, bw, bh), 40, col)
    if who == "me": d.rectangle((bw - 26, bh - 26, bw, bh), fill=col)
    else: d.rectangle((0, bh - 26, 26, bh), fill=col)
    for i, l in enumerate(lines): rich_draw(im, padx, pady + i * lh - 4, l, BF)
    return im

BUBS = [bubble(w, k, c) for (_, w, k, c, _) in MSGS]
TYPING = bubble("dad", "typing", None)
Y0, Y1 = 300, 1690

def chat_frame(t):
    img = Image.new("RGBA", (W, H), (12, 12, 16, 255)); d = ImageDraw.Draw(img)
    # pile de messages
    items, prev = [], None
    for i, (ti, who, kind, content, typ) in enumerate(MSGS):
        start = typ if typ is not None else ti
        if t < start: break
        gap = 14 if who == prev else 40
        prev = who
        if typ is not None and t < ti:
            e = ease((t - typ) / 0.25); h = TYPING.height
            items.append((who, TYPING, (gap + h) * e, "typing", t - typ))
        else:
            hb = BUBS[i].height
            if typ is not None:
                e = ease((t - ti) / 0.25); h = TYPING.height + (hb - TYPING.height) * e; slot = gap + h
            else:
                slot = (gap + hb) * ease((t - ti) / 0.25)
            items.append((who, BUBS[i], slot, "msg", t - ti))
    total = sum(it[2] for it in items)
    avail = Y1 - Y0 - 30
    off = max(0, total - avail)
    y = Y0 + 10 - off
    for who, im, slot, kind, age in items:
        y += slot
        top = y - im.height
        if top > Y1 or y < Y0 - 40: continue
        if kind == "typing":
            x = 40
            img.alpha_composite(im, (x, int(top)))
            for k in range(3):
                b = 0.5 + 0.5 * math.sin(age * 8 - k * 0.9)
                cx, cy = x + 45 + k * 40, top + 48 - 8 * b
                g = int(120 + 100 * b)
                d.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=(g, g, g + 6))
            continue
        s = 0.75 + 0.25 * pop(age / 0.3)
        b = im if s >= 0.999 else im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BICUBIC)
        x = W - 40 - b.width if who == "me" else 40
        img.alpha_composite(b, (int(x), int(y - b.height)))
    # en-tête + barre de saisie (par-dessus)
    rrect(d, (0, 0, W, Y0 - 20), 0, (24, 24, 30, 255))
    d.text((60, 62), "18:07", font=F(40, "Bold"), fill=WHITE, anchor="lm")
    for k in range(3): d.rectangle((W - 170 + k * 18, 70 - k * 8, W - 160 + k * 18, 82), fill=WHITE)
    rrect(d, (W - 100, 58, W - 50, 82), 6, None, outline=WHITE, width=3); d.rectangle((W - 96, 62, W - 70, 78), fill=WHITE)
    d.line([(78, 190), (52, 165), (78, 140)], fill=(80, 150, 255), width=8)
    d.ellipse((W / 2 - 50, 110, W / 2 + 50, 210), fill=(110, 120, 150))
    d.text((W / 2, 160), "P", font=F(54, "Bold"), fill=WHITE, anchor="mm")
    d.text((W / 2, 243), "Papa", font=F(36, "SemiBold"), fill=WHITE, anchor="mm")
    d.rectangle((0, Y1 + 20, W, H), fill=(12, 12, 16))
    rrect(d, (130, Y1 + 60, W - 50, Y1 + 150), 45, None, outline=(70, 70, 80), width=3)
    d.text((170, Y1 + 105), "Message", font=F(40, "Medium"), fill=(110, 110, 120), anchor="lm")
    d.ellipse((40, Y1 + 65, 120, Y1 + 145), fill=(45, 45, 52)); d.text((80, Y1 + 103), "+", font=F(60, "Medium"), fill=GREY, anchor="mm")
    return img

# ---------- fond des cartons ----------
yy = np.linspace(0, 1, H)[:, None, None]
BG = ((np.array((10, 12, 28)) * (1 - yy) + np.array((30, 16, 62)) * yy) * np.ones((1, W, 1))).astype(np.uint8)
def bg(t):
    layer = Image.new("RGB", (W // 4, H // 4)); d = ImageDraw.Draw(layer)
    for i, col in enumerate([BLUE, RED, YEL, GRN]):
        cx = W / 8 + math.sin(t * .4 + i * 1.7) * W / 7 + (i % 2) * W / 8
        cy = H / 8 + math.cos(t * .3 + i * 2.1) * H / 6 + (i // 2) * H / 10
        d.ellipse([cx - 70, cy - 70, cx + 70, cy + 70], fill=tuple(int(c * .35) for c in col))
    layer = layer.filter(ImageFilter.GaussianBlur(40)).resize((W, H))
    a = np.clip(BG.astype(np.int16) + np.asarray(layer, np.int16), 0, 255).astype(np.uint8)
    return Image.fromarray(a).convert("RGBA")

def text(img, xy, s, font, fill=WHITE, alpha=1.0):
    if alpha <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    rich_draw(lay, xy[0], xy[1] - font.size * 0.6, s, font, fill, center=True)
    fade(lay, alpha); img.alpha_composite(lay)

def ap_(lt, s, d=0.4): return ease((lt - s) / d)

def hook(img, lt):
    text(img, (W / 2, 640), "Mon père m'a donné", F(86), alpha=ap_(lt, 0.05))
    a = ap_(lt, 0.5); s = pop((lt - 0.5) / 0.5)
    if a > 0: text(img, (W / 2, 820), "1 SEMAINE", F(int(170 * max(.3, s))), YEL, alpha=a)
    rich_para(img, 1040, "pour lui prouver que j'avais raison 😳", F(76, "Bold"), alpha=ap_(lt, 1.3))

def day_label(img, lt, day):
    pill(img, W / 2, 330, day, F(64), YEL, (20, 20, 30), alpha=ap_(lt, 0))

def d_lundi(img, lt):
    day_label(img, lt, "LUNDI")
    rich_para(img, 520, "On commande 10 cartes sur Vinted", F(76), alpha=ap_(lt, .2))
    a = ap_(lt, .7)
    if a > 0:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        y = 760 + 60 * (1 - a)
        rrect(d, (110, y, W - 110, y + 640), 40, (250, 250, 252, 255))
        d.text((170, y + 70), "Récapitulatif", font=F(44, "Bold"), fill=(30, 30, 40), anchor="lm")
        put_card(lay, 330, y + 260, 0.5)
        d.text((560, y + 220), "10 × Carte NFC", font=F(40, "Bold"), fill=(30, 30, 40), anchor="lm")
        d.text((560, y + 275), "avis Google", font=F(40, "Bold"), fill=(30, 30, 40), anchor="lm")
        d.line([(170, y + 420), (W - 170, y + 420)], fill=(220, 220, 228), width=3)
        d.text((170, y + 480), "Total", font=F(46, "Bold"), fill=(30, 30, 40), anchor="lm")
        d.text((W - 170, y + 480), "50 €", font=F(56), fill=(30, 30, 40), anchor="rm")
        fade(lay, a); img.alpha_composite(lay)
    pill(img, W / 2, 1560, "Commande confirmée ✅", F(54), VINTED, alpha=ap_(lt, 1.5))

def d_mercredi(img, lt):
    day_label(img, lt, "MERCREDI")
    rich_para(img, 510, "1er client : le coiffeur du coin ✂️", F(72), alpha=ap_(lt, .2))
    if lt > .4: put_card(img, W / 2 - 120, 930, 0.85 * max(.01, pop((lt - .4) / .6)), rot=-8)
    if lt > 1.0:
        tap = ease((lt - 1.0) / .6)
        phone(img, W / 2 + 200, 1950 - 900 * tap, 0.85, max(0, min(1, (lt - 1.6) / 1.0)))
    pill(img, W / 2, 1700, "Vendue 25 € 💸", F(66), GRN, alpha=ap_(lt, 2.4))

def d_jeudi(img, lt):
    day_label(img, lt, "JEUDI")
    rich_para(img, 520, "On fait la démo dans toute la rue", F(72), alpha=ap_(lt, .2))
    rows = [("La boulangerie 🥐", "+25 €"), ("Le kebab 🌯", "+25 €"), ("La salle de sport 💪", "+25 €")]
    for i, (a_, b_) in enumerate(rows):
        a = ap_(lt, .7 + i * .6)
        if a <= 0: continue
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        y = 800 + i * 240; x = 80 * (1 - a)
        rrect(d, (80 + x, y, W - 80 + x, y + 190), 36, (28, 32, 66, 255))
        rich_draw(lay, 130 + x, y + 66, a_, F(58, "Bold"))
        d.text((W - 130 + x, y + 95), b_, font=F(60), fill=GRN, anchor="rm")
        fade(lay, a); img.alpha_composite(lay)

def d_samedi(img, lt):
    day_label(img, lt, "SAMEDI")
    rich_para(img, 540, "Le marché du quartier", F(80), alpha=ap_(lt, .2))
    a = ap_(lt, .6); s = pop((lt - .6) / .6)
    if a > 0: text(img, (W / 2, 900), "+3", F(int(300 * max(.3, s))), YEL, alpha=a)
    rich_para(img, 1130, "cartes vendues 🔥", F(80), alpha=ap_(lt, .9))
    for i in range(3):
        if lt > 1.2 + i * .25: put_card(img, W / 2 - 260 + i * 260, 1500, .42 * pop((lt - 1.2 - i * .25) / .5), rot=(-10, 0, 10)[i])

def d_bilan(img, lt):
    day_label(img, lt, "DIMANCHE : LE BILAN")
    text(img, (W / 2, 560), "7 cartes × 25 € = 175 €", F(74), alpha=ap_(lt, .3))
    text(img, (W / 2, 720), "− 50 € de cartes", F(74), RED, alpha=ap_(lt, 1.0))
    a = ap_(lt, 1.8); s = pop((lt - 1.8) / .6)
    if a > 0: text(img, (W / 2, 1000), "125 €", F(int(250 * max(.3, s))), GRN, alpha=a)
    rich_para(img, 1220, "de bénéfice à deux, en 1 semaine 🔥", F(66, "Bold"), alpha=ap_(lt, 2.2))

def cta(img, lt):
    rich_para(img, 330, "Toi aussi, lance-toi avec tes potes 👇", F(76), alpha=ap_(lt, 0))
    if lt > .4: put_card(img, W / 2, 760, .95 * max(.01, pop((lt - .4) / .7)), rot=4 * math.sin(lt * 2))
    a = ap_(lt, 1.2)
    if a > 0: pill(img, W / 2, 1130, "5 € seulement", F(int(108 * (1 + .04 * math.sin(lt * 6)))), YEL, (20, 20, 30), alpha=a, padx=60, pady=30)
    pill(img, W / 2, 1370, f"Dispo sur {args.pseudo}", F(64), VINTED, alpha=ap_(lt, 2.0))
    text(img, (W / 2, 1530), "Lien en bio", F(54, "Bold"), alpha=ap_(lt, 2.8))

DAYS = [(18.8, 21.8, d_lundi), (21.8, 25.4, d_mercredi), (25.4, 28.6, d_jeudi), (28.6, 31.4, d_samedi), (31.4, T_CHAT2, d_bilan)]
SEGS = [(T_HOOK, T_CHAT1, "hook"), (T_CHAT1, CHAT1_END, "chat"), *[(a, b, f) for a, b, f in DAYS],
        (T_CHAT2, CHAT2_END, "chat"), (CHAT2_END, END, "cta")]

def small(img, s, alpha=1.0):
    text(img, (W / 2, 1830), s, F(34, "Medium"), (150, 155, 180), alpha=alpha)

def render(t):
    for st, en, kind in SEGS:
        if st <= t < en: break
    lt = t - st
    if kind == "chat":
        img = chat_frame(t)
    else:
        img = bg(t); lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if kind == "hook": hook(lay, lt)
        elif kind == "cta":
            cta(lay, lt); small(lay, "Mineur ? Lance-toi avec l'accord de tes parents.", ap_(lt, 3.2))
        else:
            kind(lay, lt); small(lay, "Histoire fictive • résultats non garantis")
        fade(lay, min(1, (en - t) / .3)); img.alpha_composite(lay)
    # fondu d'entrée de segment
    if lt < .25 and st > 0:
        k = 1 - lt / .25
        img = Image.blend(img.convert("RGB"), Image.new("RGB", (W, H), (0, 0, 0)), k * .6)
    return img.convert("RGB")

# ---------- audio ----------
def audio(path):
    sr = 44100; n = int(sr * END); out = np.zeros(n); rng = np.random.default_rng(3)
    def add(sig, t, g=1.0):
        a = int(t * sr); e = min(n, a + len(sig))
        if a < n: out[a:e] += sig[:e - a] * g
    bpm = 96; beat = 60 / bpm
    tt = np.arange(int(sr * .4)) / sr
    kick = np.sin(2 * np.pi * (50 + 110 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
    ht = np.arange(int(sr * .04)) / sr; hat = rng.uniform(-1, 1, len(ht)) * np.exp(-ht * 100) * .2
    roots = [55.0, 43.65, 65.41, 49.0]
    for b in range(int(END / beat)):
        t0 = b * beat
        add(kick, t0, .55); add(hat, t0 + beat / 2)
        bt = np.arange(int(beat * sr)) / sr; r = roots[(b // 4) % 4]
        add(sum(np.sin(2 * np.pi * r * 4 * m * bt) for m in (1, 1.26, 1.5)) * .028, t0)
        add(np.sin(2 * np.pi * r * 2 * bt) * .09 * np.exp(-bt * 3), t0)
    # sons de messages
    st_ = np.arange(int(sr * .09)) / sr
    send = np.sin(2 * np.pi * (700 + 5000 * st_) * st_) * np.exp(-st_ * 25) * .5
    recv = np.concatenate([np.sin(2 * np.pi * 988 * st_) * np.exp(-st_ * 40), np.sin(2 * np.pi * 1319 * st_) * np.exp(-st_ * 30)]) * .45
    for ti, who, *_ in MSGS: add(send if who == "me" else recv, ti)
    # whoosh aux transitions
    wt = np.arange(int(sr * .5)) / sr; wh = rng.uniform(-1, 1, len(wt)) * np.sin(np.pi * wt / .5) ** 2 * .22
    for st, _, _ in SEGS[1:]: add(wh, st - .25)
    # caisse au bilan + à la vente
    ct = np.arange(int(sr * .18)) / sr
    for t0 in (21.8 + 2.4, 31.4 + 1.8):
        for k, f in enumerate((1047, 1319, 1568, 2093)): add(np.sin(2 * np.pi * f * ct) * np.exp(-ct * 14) * .3, t0 + k * .07)
    f = int(sr * 1.2); out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
    out = out / np.max(np.abs(out)) * .85
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())

if __name__ == "__main__":
    wav = args.out.replace(".mp4", ".wav"); audio(wav)
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                          "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", args.out],
                         stdin=subprocess.PIPE)
    for i in range(int(FPS * END)): p.stdin.write(render(i / FPS).tobytes())
    p.stdin.close(); p.wait(); os.remove(wav)
    print("OK ->", args.out)
