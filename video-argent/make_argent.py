#!/usr/bin/env python3
"""Vidéo 68 s (1080x1920) : « Comment gagner de l'argent » avec personnages animés en rendu 3D
(ombrage, reflets), palette simple crème / noir / orange / vert. Aucun service payant."""
import math, os, sys
from functools import lru_cache
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "reels-semaine"))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from engine import W, H, F, Theme, Scene, Reel, ap, ease, pop, lerp, para, pill

INK = (30, 30, 36); ORANGE = (255, 128, 40); GOLD = (255, 196, 50); GREEN = (42, 170, 108)
BLUE = (56, 118, 232); WHITE = (255, 255, 255)

# ------------------------------------------------------------------ sprites 3D
@lru_cache(None)
def sphere(r, color):
    n = 2 * r
    ys, xs = np.mgrid[0:n, 0:n]
    x = (xs - r + .5) / r; y = (ys - r + .5) / r
    d2 = x * x + y * y
    z = np.sqrt(np.clip(1 - d2, 0, 1))
    L = np.array([-.45, -.55, .7]); L /= np.linalg.norm(L)
    lam = np.clip(x * L[0] + y * L[1] + z * L[2], 0, 1)
    shade = .55 + .6 * lam
    spec = lam ** 28 * .32
    rgb = np.clip(np.array(color, float)[None, None, :] * shade[..., None] + 255 * spec[..., None], 0, 255)
    alpha = np.clip((1 - np.sqrt(d2)) * r * 1.2, 0, 1) * 255
    return Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), "RGBA")

@lru_cache(None)
def ellipsoid(w, h, color):
    return sphere(max(w, h) // 2 + 1, color).resize((max(2, w), max(2, h)), Image.LANCZOS)

@lru_cache(None)
def hair_sprite(r, color):
    sp = sphere(r, color); n = 2 * r
    ys, xs = np.mgrid[0:n, 0:n]
    x = (xs - r + .5) / r; y = (ys - r + .5) / r
    keep = (y < .12) | ((np.abs(x) > .80) & (y < .55))
    window = ((x / .72) ** 2 + ((y - .30) / .80) ** 2) < 1
    keep &= ~window
    keep |= (y < -.30)
    m = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    a = np.asarray(sp.split()[3], np.float32) * np.asarray(m, np.float32) / 255
    sp = sp.copy(); sp.putalpha(Image.fromarray(a.astype(np.uint8)))
    return sp

@lru_cache(None)
def shadow_sprite(w):
    im = Image.new("RGBA", (int(w * 1.6), int(w * .5)), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse((w * .3, w * .12, w * 1.3, w * .38), fill=(40, 30, 20, 90))
    return im.filter(ImageFilter.GaussianBlur(w * .06))

@lru_cache(None)
def coin_sprite(r, ws=10):
    im = Image.new("RGBA", (2 * r, 2 * r), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 2 * r - 1, 2 * r - 1), fill=(214, 150, 20, 255))
    d.ellipse((r * .1, r * .1, 2 * r - 1 - r * .1, 2 * r - 1 - r * .1), fill=GOLD + (255,))
    d.ellipse((r * .32, r * .32, 2 * r - 1 - r * .32, 2 * r - 1 - r * .32), outline=(214, 150, 20, 255), width=max(2, int(r * .09)))
    d.text((r, r), "€", font=F(r, "Black"), fill=(170, 108, 10, 255), anchor="mm")
    if ws < 10: im = im.resize((max(2, int(2 * r * ws / 10)), 2 * r), Image.LANCZOS)
    return im

@lru_cache(None)
def box_sprite(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 10, fill=(190, 138, 84, 255))
    d.rounded_rectangle((0, 0, w - 1, h * .30), 10, fill=(226, 180, 120, 255))
    d.rectangle((0, h * .20, w - 1, h * .30), fill=(226, 180, 120, 255))
    d.rectangle((w * .42, 0, w * .58, h - 1), fill=(244, 226, 180, 255))
    d.rounded_rectangle((0, 0, w - 1, h - 1), 10, outline=(150, 104, 60, 255), width=3)
    return im

def blit(img, sp, cx, cy):
    x = int(round(cx - sp.width / 2)); y = int(round(cy - sp.height / 2))
    if x < 0 or y < 0 or x + sp.width > W or y + sp.height > H:
        l = max(0, -x); t = max(0, -y); r = min(sp.width, W - x); b = min(sp.height, H - y)
        if r <= l or b <= t: return
        sp = sp.crop((l, t, r, b)); x += l; y += t
    img.alpha_composite(sp, (x, y))

def limb(img, p0, p1, r, color):
    n = max(2, int(math.dist(p0, p1) / (r * .22)))
    sp = sphere(max(2, int(round(r))), color)
    for i in range(n + 1):
        k = i / n; blit(img, sp, lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k))

def star_poly(d, cx, cy, r, fill):
    pts = [(cx + (r if k % 2 == 0 else r * .45) * math.cos(-math.pi / 2 + k * math.pi / 5),
            cy + (r if k % 2 == 0 else r * .45) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)]
    d.polygon(pts, fill=fill)

# ------------------------------------------------------------------ personnage
LOOKS = {
    "hero": dict(shirt=ORANGE, pants=(52, 60, 84), skin=(244, 200, 165), hair=(58, 40, 32), long=False),
    "friend": dict(shirt=BLUE, pants=INK, skin=(196, 140, 104), hair=(24, 20, 22), long=True),
}
U_ARM, L_ARM = 84, 80

def ik(sh, tgt, bend=-1):
    dx, dy = tgt[0] - sh[0], tgt[1] - sh[1]
    dist = max(1e-3, min(math.hypot(dx, dy), U_ARM + L_ARM - .5))
    base = math.degrees(math.atan2(dx, dy))
    cA = (U_ARM ** 2 + dist ** 2 - L_ARM ** 2) / (2 * U_ARM * dist)
    sa = base + bend * math.degrees(math.acos(max(-1, min(1, cA))))
    ex = sh[0] + U_ARM * math.sin(math.radians(sa)); ey = sh[1] + U_ARM * math.cos(math.radians(sa))
    return sa, math.degrees(math.atan2(tgt[0] - ex, tgt[1] - ey))

def reach(x, fy, s, tgt, side=1, lean=0, bob=0):
    sh = (side * 76 + lean, -158 + bob - 165)
    return ik(sh, ((tgt[0] - x) / s, (tgt[1] - fy) / s))

def char(img, x, fy, s, look, pose=None, flip=1, t=0.0, shadow=True):
    L = LOOKS[look]
    P = dict(bob=0, lean=0, armR=(12, 10), armL=(-12, -10), legR=(4, 2), legL=(-4, -2), tilt=0,
             smile=1.0, open=0.0, look=0.0, thumbR=False, thumbL=False)
    P.update(pose or {})
    d = flip
    hip = -158 + P["bob"]
    def pt(ox, oy): return (x + d * ox * s, fy + oy * s)
    def ang(p, a, ln):
        a = math.radians(a); return (p[0] + d * ln * math.sin(a) * s, p[1] + ln * math.cos(a) * s)
    if shadow: blit(img, shadow_sprite(int(190 * s)), x, fy + 6 * s)
    shoe = ellipsoid(int(84 * s), int(42 * s), (250, 250, 250))
    for side, key in ((-1, "legL"), (1, "legR")):
        hp = pt(side * 28 + P["lean"] * .3, hip); a1, a2 = P[key]
        kn = ang(hp, a1, 80); ft = ang(kn, a2, 78)
        limb(img, hp, kn, 27 * s, L["pants"]); limb(img, kn, ft, 24 * s, L["pants"])
        blit(img, shoe, ft[0] + d * 14 * s, min(ft[1] + 14 * s, fy + 10 * s))
    blit(img, sphere(int(52 * s), L["pants"]), *pt(P["lean"] * .4, hip - 4))
    blit(img, ellipsoid(int(158 * s), int(196 * s), L["shirt"]), *pt(P["lean"], hip - 88))
    sh_y = hip - 165
    joints = {}
    for side, key, thumb, nm in ((-1, "armL", P["thumbL"], "handL"), (1, "armR", P["thumbR"], "handR")):
        sh = pt(side * 76 + P["lean"], sh_y); sa, fa = P[key]
        el = ang(sh, sa, U_ARM); wr = ang(el, fa, L_ARM)
        limb(img, sh, el, 23 * s, L["shirt"]); limb(img, el, wr, 20 * s, L["skin"])
        blit(img, sphere(int(22 * s), L["skin"]), *wr)
        if thumb: blit(img, sphere(int(11 * s), L["skin"]), wr[0] + d * 4 * s, wr[1] - 24 * s)
        joints[nm] = wr
    hx, hy = pt(P["lean"] * 1.2 + P["tilt"] * 6, hip - 258)
    blit(img, sphere(int(28 * s), L["skin"]), hx, hy + 56 * s)
    if L["long"]: blit(img, sphere(int(72 * s), L["hair"]), hx, hy + 16 * s)
    blit(img, sphere(int(62 * s), L["skin"]), hx, hy)
    blit(img, hair_sprite(int(69 * s), L["hair"]), hx, hy - 9 * s)
    dr = ImageDraw.Draw(img)
    blink = (t % 3.4) < .12
    for sx in (-1, 1):
        ex, ey = hx + sx * 24 * s + P["look"] * 5 * s, hy - 2 * s
        if blink: dr.line([(ex - 8 * s, ey), (ex + 8 * s, ey)], fill=INK, width=max(2, int(4 * s)))
        else:
            dr.ellipse((ex - 8 * s, ey - 12 * s, ex + 8 * s, ey + 12 * s), fill=INK)
            dr.ellipse((ex - 3 * s, ey - 8 * s, ex + 1 * s, ey - 3 * s), fill=WHITE)
        dr.ellipse((hx + sx * 41 * s - 9 * s, hy + 16 * s - 6 * s, hx + sx * 41 * s + 9 * s, hy + 16 * s + 6 * s), fill=(255, 160, 150))
    mx, my = hx + P["look"] * 3 * s, hy + 22 * s
    if P["open"] > .05:
        dr.ellipse((mx - 15 * s, my - 4 * s, mx + 15 * s, my + (10 + 22 * P["open"]) * s), fill=(150, 50, 55))
    dr.arc((mx - 20 * s, my - 14 * s, mx + 20 * s, my + (10 + 10 * P["smile"]) * s), 20, 160, fill=INK, width=max(3, int(5 * s)))
    return joints

def walk(t, amp=22):
    a = math.sin(t * 9) * amp
    return dict(legR=(a, a * .4), legL=(-a, -a * .4), bob=-abs(math.sin(t * 9)) * 6)

# ------------------------------------------------------------------ décor + thème
class Light(Theme):
    def __init__(self):
        super().__init__((250, 246, 238), (238, 230, 216), [ORANGE, GREEN, BLUE, GOLD], text=INK, muted=(95, 90, 84))
        yy = np.linspace(0, 1, H)[:, None, None]
        base = (np.array((250, 246, 238)) * (1 - yy) + np.array((238, 230, 216)) * yy) * np.ones((1, W, 1))
        im = Image.fromarray(base.astype(np.uint8)).convert("RGBA")
        bl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(bl)
        d.ellipse((-260, 300, 520, 1080), fill=(255, 128, 40, 26)); d.ellipse((640, 120, 1300, 780), fill=(255, 196, 50, 30))
        im.alpha_composite(bl); d = ImageDraw.Draw(im)
        d.rectangle((0, 1400, W, H), fill=(226, 214, 194, 255)); d.rectangle((0, 1400, W, 1410), fill=(210, 196, 172, 255))
        self._bg = im
    def bg(self, t): return self._bg.copy()

TH = Light()

# ------------------------------------------------------------------ UI commune
FLOOR = 1430
def head_ui(img, lt, num, title, color):
    s = pop(lt / .45)
    if s > .05: pill(img, W / 2, 290, f"N°{num}", F(54), color, INK, scale=s)
    para(img, 455, title, F(74), INK, alpha=ap(lt, .2), maxw=W - 120)

def foot_ui(img, lt, cap, punch=None, t_cap=1.2, t_punch=5.5, color=ORANGE):
    para(img, 1612, cap, F(43, "Bold"), INK, alpha=ap(lt, t_cap), maxw=W - 130)
    if punch:
        k = (lt - t_punch) / .5
        if k > 0: pill(img, W / 2, 1782, punch, F(44), color, INK, scale=max(.4, pop(k)))

def coin_burst(img, lt, t0, x, y, n=6, r=30):
    for i in range(n):
        age = lt - t0 - i * .05
        if 0 < age < 1.5:
            vx = (i - (n - 1) / 2) * 90; px = x + vx * age; py = y - 520 * age + 900 * age * age
            sp = coin_sprite(r, max(2, int(abs(math.cos(age * 10 + i)) * 10)))
            blit(img, sp, px, py)

def float_text(img, lt, t0, x, y, s, color=GREEN):
    a = lt - t0
    if 0 < a < 1.6:
        k = min(1, a / .2) * (1 - max(0, a - 1.1) / .5)
        para(img, y - 90 * ease(a / 1.2), s, F(64), color, alpha=max(0, k), dy=0)

def draw_box(img, cx, cy, w=170, h=112, sc=1.0):
    sp = box_sprite(int(w * sc), int(h * sc)); blit(img, sp, cx, cy)

def draw_table(img, x0, x1, top):
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((x0, top, x1, top + 26), 8, fill=(176, 124, 78, 255))
    d.rectangle((x0 + 14, top + 26, x0 + 40, FLOOR), fill=(150, 104, 64, 255))
    d.rectangle((x1 - 40, top + 26, x1 - 14, FLOOR), fill=(150, 104, 64, 255))

# ------------------------------------------------------------------ scènes
def s_hook(img, lt, t, th):
    x = lerp(-180, 540, ease(lt / .9)); moving = lt < .9
    P = walk(t) if moving else dict(bob=3 * math.sin(t * 5))
    P.update(armR=(158, 165 + 28 * math.sin(lt * 9)), armL=(-12, -10), open=.5 + .5 * math.sin(lt * 10) ** 2,
             tilt=math.sin(lt * 3), smile=1)
    char(img, x, FLOOR, 1.3, "hero", P, t=t)
    para(img, 400, "Comment gagner", F(88), INK, alpha=ap(lt, .15)); para(img, 530, "de l'argent ?", F(100), ORANGE, alpha=ap(lt, .55))
    pill(img, W / 2, 690, "5 idées simples 👇", F(54), GOLD, INK, alpha=ap(lt, 1.6))
    coin_burst(img, lt, 2.0, 540, 900, 6); coin_burst(img, lt, 3.2, 700, 880, 5)

def s_vendre(img, lt, t, th):
    head_ui(img, lt, 1, "Vends ce que tu n'utilises plus", ORANGE)
    draw_table(img, 470, 760, 1262)
    slots = [(.7, 2.8, 12), (3.2, 5.3, 25), (5.7, 7.8, 8)]
    stack = (905, 1374)
    total = 0
    for i, (a, b, val) in enumerate(slots):
        if lt < a: continue
        if lt < b - .5:
            draw_box(img, 600, 1196, sc=max(.2, pop((lt - a) / .4)))
        elif lt < b:
            k = ease((lt - (b - .5)) / .5)
            draw_box(img, lerp(600, stack[0], k), lerp(1196, stack[1] - i * 108, k) - math.sin(math.pi * k) * 160)
        else:
            draw_box(img, stack[0], stack[1] - i * 108)
            total += val
        if lt >= b: coin_burst(img, lt, b, stack[0], stack[1] - i * 108 - 40, 4, 26); float_text(img, lt, b, 905, 1130 - i * 40, f"+{val} €")
    typing = 8 * math.sin(lt * 6)
    tgtR = (600, 1192 + typing); tgtL = (520, 1192 - typing)
    P = dict(armR=reach(380, FLOOR, 1.25, tgtR), armL=reach(380, FLOOR, 1.25, tgtL, side=-1), bob=2 * math.sin(t * 4), smile=1,
             open=.3 * (math.sin(lt * 3) > .5))
    char(img, 380, FLOOR, 1.25, "hero", P, t=t)
    pill(img, W / 2, 700, f"Total : {total} €", F(66), GREEN, WHITE, alpha=ap(lt, 1.5), padx=50)
    foot_ui(img, lt, "Vêtements, jeux, livres… ce qui dort dans ton placard peut valoir de l'argent.", "Sites de seconde main 📦", 6.0)

def s_service(img, lt, t, th):
    head_ui(img, lt, 2, "Rends de petits services", GREEN)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((420, 1190, 1040, 1392), 60, fill=(70, 140, 225, 255))
    d.rounded_rectangle((540, 1066, 920, 1210), 56, fill=(70, 140, 225, 255))
    d.rounded_rectangle((572, 1092, 740, 1196), 22, fill=(176, 214, 240, 255)); d.rounded_rectangle((758, 1092, 892, 1196), 22, fill=(176, 214, 240, 255))
    for cx in (560, 900):
        d.ellipse((cx - 66, 1332, cx + 66, 1464), fill=(36, 36, 42, 255)); d.ellipse((cx - 28, 1370, cx + 28, 1426), fill=(190, 190, 200, 255))
    hx = lerp(250, 700, ease((lt - .8) / 8.2))
    spots = [(470, 1260), (560, 1330), (650, 1250), (740, 1325), (830, 1255), (930, 1320), (640, 1130), (790, 1135)]
    for (sx, sy) in spots:
        if hx + 190 < sx + 40: d.ellipse((sx - 26, sy - 16, sx + 26, sy + 16), fill=(120, 90, 60, 170))
    tgt = (hx + 175, 1230 + 55 * math.sin(lt * 7))
    P = dict(armR=reach(hx, FLOOR, 1.25, tgt), armL=(-14, -6), smile=1, tilt=math.sin(lt * 3))
    P.update(walk(t, 14) if 0.8 < lt < 9 else dict(bob=2 * math.sin(t * 4)))
    pos = char(img, hx, FLOOR, 1.25, "hero", P, t=t)["handR"]
    sp = ellipsoid(70, 46, (255, 214, 70)); blit(img, sp, pos[0] + 12, pos[1])
    for i in range(5):
        a = (lt * .9 + i * .21) % 1; bx = pos[0] + 20 + 40 * math.sin(i * 2 + lt * 3); by = pos[1] - 130 * a
        r = 10 + 6 * (i % 3); d.ellipse((bx - r, by - r, bx + r, by + r), outline=(255, 255, 255, 255), fill=(255, 255, 255, 120), width=3)
    if lt > 8.6:
        coin_burst(img, lt, 8.6, 800, 1000, 6); float_text(img, lt, 8.6, 800, 960, "+10 €")
    foot_ui(img, lt, "Laver une voiture, promener un chien, aider un voisin : demande, et annonce un prix clair.", "Avec l'accord de tes parents 🙂", 6.5, color=GOLD)

def s_competence(img, lt, t, th):
    head_ui(img, lt, 3, "Apprends une compétence qui se vend", BLUE)
    draw_table(img, 540, 960, 1272)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((620, 1030, 880, 1236), 16, fill=(40, 40, 48, 255)); d.rectangle((636, 1046, 864, 1220), fill=(250, 250, 252, 255))
    d.rounded_rectangle((600, 1236, 900, 1264), 12, fill=(190, 190, 200, 255))
    p = ease(lt / 9.5)
    d.rectangle((652, 1058, 848, 1076), fill=(225, 225, 230, 255))
    for i in range(4):
        w = int(160 * min(1, max(0, (lt - .5 - i * .9) / .8))); d.rectangle((652, 1100 + i * 26, 652 + w, 1112 + i * 26), fill=(190, 195, 205, 255))
    d.rectangle((652, 1058, 652 + 196 * p, 1076), fill=ORANGE + (255,))
    ty = 6 * math.sin(lt * 14)
    P = dict(armR=reach(440, FLOOR, 1.25, (770, 1234 + ty)), armL=reach(440, FLOOR, 1.25, (690, 1234 - ty), side=-1),
             bob=2 * math.sin(t * 3), look=.8, smile=.8, lean=4)
    char(img, 440, FLOOR, 1.25, "hero", P, t=t)
    lv = (lt > 3.2) + (lt > 6.4) + (lt > 9.4)
    for i in range(3):
        a0 = 3.2 + i * 3.2 if i < 2 else 9.4; k = max(0, pop((lt - a0) / .4))
        if lt > a0 - .01:
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); star_poly(ImageDraw.Draw(lay), 360 + i * 180, 760, 62 * k, GOLD + (255,)); img.alpha_composite(lay)
    foot_ui(img, lt, "Montage vidéo, dessin, langues, code : un petit tuto gratuit par jour, puis propose ton aide.", "30 minutes par jour ⏱️", 6.0, color=GOLD)

def s_epargne(img, lt, t, th):
    head_ui(img, lt, 4, "Mets un peu de côté chaque semaine", ORANGE)
    draw_table(img, 600, 940, 1330)
    d = ImageDraw.Draw(img, "RGBA")
    jx0, jx1, jy0, jy1 = 655, 885, 1040, 1330
    drops = [1.2 + 1.8 * k for k in range(5)]
    n = sum(1 for a in drops if lt > a + .45)
    d.rounded_rectangle((jx0, jy0, jx1, jy1), 26, fill=(205, 228, 244, 255), outline=(120, 170, 200, 255), width=6)
    for i in range(n):
        yy = jy1 - 24 - i * 24
        d.ellipse((jx0 + 30, yy - 12, jx1 - 30, yy + 12), fill=GOLD + (255,), outline=(214, 150, 20, 255), width=3)
    d.rounded_rectangle((jx0 - 12, jy0 - 22, jx1 + 12, jy0 + 6), 10, fill=(150, 104, 64, 255))
    hand_rest = (610, 1180); hand_up = (770, 940)
    ph = 0.0; coin_pos = None
    for a in drops:
        if a - .7 <= lt < a: ph = ease((lt - (a - .7)) / .7)
        elif a <= lt < a + .6: ph = 1 - ease((lt - a) / .6)
        if a <= lt < a + .45: coin_pos = (770, lerp(940, jy1 - 24 - sum(1 for b in drops if b < a) * 24 - 40, ease((lt - a) / .45)))
        if a - .7 <= lt < a: coin_pos = (hand_up[0] + 6, hand_up[1] - 10)
    tg = (lerp(hand_rest[0], hand_up[0], ph), lerp(hand_rest[1], hand_up[1], ph))
    P = dict(armR=reach(470, FLOOR, 1.25, tg), armL=(-14, -8), smile=1, bob=2 * math.sin(t * 3), lean=int(6 * ph))
    char(img, 470, FLOOR, 1.25, "hero", P, t=t)
    if coin_pos: blit(img, coin_sprite(30, 10), *coin_pos)
    wk = n
    if lt < 9.3: pill(img, W / 2, 700, f"Semaine {max(1, wk)} : {10 * max(1, wk)} €" if wk else "10 € par semaine", F(62), GREEN, WHITE, alpha=ap(lt, .6), padx=50)
    else: pill(img, W / 2, 700, "10 € × 52 semaines = 520 € par an", F(52), GREEN, WHITE, alpha=ap(lt, 9.3), padx=44)
    foot_ui(img, lt, "Dix euros par semaine, ça fait cinq cent vingt euros au bout d'un an.", "Petit, mais régulier 💪", 6.0)

def s_grandir(img, lt, t, th):
    head_ui(img, lt, 5, "Fais grandir ton argent", GREEN)
    d = ImageDraw.Draw(img, "RGBA")
    d.rounded_rectangle((90, 590, 990, 800), 30, fill=(255, 255, 255, 190))
    pts = [(130 + i * 80, 770 - (i * 8 + 18 * math.sin(i * .9) ** 2 + i * i * 1.1)) for i in range(11)]
    k = ease(lt / 8.5); m = max(2, int(len(pts) * k) + 1)
    d.line(pts[:m], fill=ORANGE + (255,), width=10, joint="curve")
    for p in pts[:m]: d.ellipse((p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9), fill=GREEN + (255,))
    px, py = 790, 1330
    gp = ease((lt - .6) / 8.4); H_PLANT = 360 * gp
    d.polygon([(px - 105, py), (px + 105, py), (px + 80, py + 100), (px - 80, py + 100)], fill=(196, 104, 60, 255))
    d.rounded_rectangle((px - 118, py - 14, px + 118, py + 16), 8, fill=(214, 120, 70, 255))
    d.line([(px, py), (px, py - H_PLANT)], fill=GREEN + (255,), width=14)
    for i, f in enumerate([.28, .48, .68, .88]):
        if gp > f:
            lk = min(1, (gp - f) / .15); sd = -1 if i % 2 else 1
            blit(img, ellipsoid(int(120 * lk) + 2, int(60 * lk) + 2, GREEN), px + sd * 60 * lk, py - H_PLANT * f - 10)
    if lt > 8.0:
        for i in range(3):
            if lt > 8.0 + i * .35:
                blit(img, coin_sprite(26, 10), px + (i - 1) * 62, py - H_PLANT - 34 - 20 * abs(i - 1) * -1 + (i % 2) * 18)
    can = reach(380, FLOOR, 1.25, (600, 1130 + 8 * math.sin(lt * 3)))
    P = dict(armR=can, armL=(-14, -8), smile=1, bob=2 * math.sin(t * 3), lean=6)
    jn = char(img, 380, FLOOR, 1.25, "hero", P, t=t)["handR"]
    blit(img, ellipsoid(110, 84, BLUE), jn[0] + 30, jn[1] - 6)
    d.line([(jn[0] + 70, jn[1] - 14), (jn[0] + 128, jn[1] + 14)], fill=BLUE + (255,), width=14)
    for i in range(7):
        a = (lt * 1.3 + i * .14) % .9; wx = jn[0] + 128 + 40 * a; wy = jn[1] + 14 + 400 * a * a
        if wy < py - 20 + H_PLANT * 0: d.ellipse((wx - 6, wy - 9, wx + 6, wy + 9), fill=(110, 180, 250, 230))
    foot_ui(img, lt, "Réinvestis une partie dans ton projet : du matériel, une formation. Les promesses de gains faciles, fuis-les.", "« 100 € par jour sans rien faire » = piège ⚠️", 6.2, color=GOLD)

def s_fin(img, lt, t, th):
    for i in range(9):
        a = (lt * .45 + i * .137) % 1; blit(img, coin_sprite(26, max(2, int(abs(math.cos(lt * 6 + i)) * 10))), 80 + (i * 119) % 920, 360 + a * 1100)
    hero = char(img, 330, FLOOR, 1.15, "hero", dict(armR=(120, 172), thumbR=True, armL=(-12, -8), bob=3 * math.sin(t * 4), smile=1, open=.4), t=t)
    char(img, 760, FLOOR, 1.15, "friend", dict(armR=(120, 172), thumbR=True, armL=(-12, -8), bob=3 * math.sin(t * 4 + 1), smile=1, open=.4), flip=-1, t=t)
    para(img, 430, "Choisis UNE idée", F(92), INK, alpha=ap(lt, .2)); para(img, 560, "et commence aujourd'hui", F(66), ORANGE, alpha=ap(lt, .6))
    pill(img, W / 2, 700, "Aucun gain garanti 🙂", F(44), GOLD, INK, alpha=ap(lt, 1.5))
    para(img, 1615, "Abonne-toi pour la suite 🔔", F(58), INK, alpha=ap(lt, 2.4))
    para(img, 1735, "Conseils généraux. Si tu es mineur, demande l'accord de tes parents.", F(32, "Medium"), th.muted, alpha=ap(lt, 3.0), dy=0)

SCENES = [Scene(5.0, s_hook, [(.2, "pop"), (2.0, "ding"), (3.2, "ding")]),
          Scene(11.0, s_vendre, [(.4, "pop"), (2.8, "ding"), (5.3, "ding"), (7.8, "ding"), (6.0, "pop")]),
          Scene(11.0, s_service, [(.4, "pop"), (8.6, "ding"), (6.5, "pop")]),
          Scene(11.0, s_competence, [(.4, "pop"), (3.2, "ding"), (6.4, "ding"), (9.4, "ding"), (6.0, "pop")]),
          Scene(11.0, s_epargne, [(.4, "pop")] + [(1.2 + 1.8 * k, "ding") for k in range(5)] + [(6.0, "pop"), (9.3, "ding")]),
          Scene(11.0, s_grandir, [(.4, "pop"), (8.0, "ding"), (6.2, "pop")]),
          Scene(8.0, s_fin, [(.2, "pop"), (2.4, "ding")])]

REEL = Reel("video_argent_3d", "COMMENT GAGNER DE L'ARGENT", TH, SCENES, bpm=108,
            prog=[(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)],
            mel=[523.3, 659.3, 784.0, 659.3, 587.3, 659.3, 523.3, 440.0], seed=9)

if __name__ == "__main__":
    out = os.path.join(HERE, "video_argent_3d.mp4")
    REEL.build(out); print(f"OK {REEL.dur:.1f} s -> {out}")
