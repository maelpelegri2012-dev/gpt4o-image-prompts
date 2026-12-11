#!/usr/bin/env python3
"""Carte simplifiée pour le moteur film.js (plan « kind: 'map' ») :
  python3 py/make_map.py <sortie.json> --bounds LON0 LAT0 LON1 LAT1 --admin ne_50m_admin_1_states_provinces.geojson
         [--lakes ne_50m_lakes.geojson] [--names noms.json] [--canvas 2400 3400] [--tol .02] [--margin 1.5] [--lat0 40.4]
Données conseillées : Natural Earth 1:50m (domaine public, https://www.naturalearthdata.com) — états/provinces + lacs.
Les polygones sont découpés sur la zone (+ marge), simplifiés (Douglas-Peucker, tolérance en degrés) et arrondis.
noms.json : [[lon, lat, "TEXTE"], …] (étiquettes discrètes du fond de carte).
--canvas : taille de la texture en pixels (100 px = 1 unité 3D) ; en 9:16, prendre une zone et une texture verticales
pour que la carte remplisse l'écran même inclinée."""
import argparse, json, math

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("--bounds", nargs=4, type=float, required=True)
ap.add_argument("--admin", required=True); ap.add_argument("--lakes"); ap.add_argument("--names")
ap.add_argument("--canvas", nargs=2, type=int, default=[2400, 3400]); ap.add_argument("--tol", type=float, default=.02)
ap.add_argument("--margin", type=float, default=1.5); ap.add_argument("--lat0", type=float); ap.add_argument("--minlake", type=float, default=.12)
A = ap.parse_args()
l0, a0, l1, a1 = A.bounds; m = A.margin; BOX = (l0 - m, a0 - m, l1 + m, a1 + m)

def clip(ring):                                   # Sutherland-Hodgman sur la boîte BOX
    def side(p, k):
        x, y = p; return [x >= BOX[0], y >= BOX[1], x <= BOX[2], y <= BOX[3]][k]
    def cut(p, q, k):
        (x1, y1), (x2, y2) = p, q; v = BOX[k]
        if k in (0, 2): t = (v - x1) / (x2 - x1); return [v, y1 + t * (y2 - y1)]
        t = (v - y1) / (y2 - y1); return [x1 + t * (x2 - x1), v]
    pts = ring
    for k in range(4):
        if not pts: break
        out = []; prev = pts[-1]
        for cur in pts:
            if side(cur, k):
                if not side(prev, k): out.append(cut(prev, cur, k))
                out.append(cur)
            elif side(prev, k): out.append(cut(prev, cur, k))
            prev = cur
        pts = out
    return pts

def dp(pts, tol):                                  # Douglas-Peucker itératif
    if len(pts) < 4: return pts
    if math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 1e-9:   # anneau fermé : couper au point le plus éloigné
        m = max(range(len(pts)), key=lambda k: math.hypot(pts[k][0] - pts[0][0], pts[k][1] - pts[0][1]))
        if 0 < m < len(pts) - 1: return dp(pts[:m + 1], tol) + dp(pts[m:], tol)[1:]
        return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        i, j = st.pop(); (x1, y1), (x2, y2) = pts[i], pts[j]; dx, dy = x2 - x1, y2 - y1; n = math.hypot(dx, dy) or 1e-12; best, bi = -1, -1
        for k in range(i + 1, j):
            x, y = pts[k]; d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n
            if d > best: best, bi = d, k
        if best > tol: keep[bi] = True; st += [(i, bi), (bi, j)]
    return [p for p, k in zip(pts, keep) if k]

def rings(path, minsize=0.0):
    out = []
    for f in json.load(open(path, encoding="utf-8"))["features"]:
        g = f.get("geometry") or {}; polys = g.get("coordinates", []) if g.get("type") == "MultiPolygon" else [g.get("coordinates", [])] if g.get("type") == "Polygon" else []
        for poly in polys:
            if not poly: continue
            r = [p[:2] for p in poly[0]]; xs = [p[0] for p in r]; ys = [p[1] for p in r]
            if max(xs) < BOX[0] or min(xs) > BOX[2] or max(ys) < BOX[1] or min(ys) > BOX[3]: continue
            if max(max(xs) - min(xs), max(ys) - min(ys)) < minsize: continue
            c = dp(clip(r), A.tol)
            if len(c) >= 3: out.append([[round(x, 3), round(y, 3)] for x, y in c])
    return out

land = rings(A.admin); lakes = rings(A.lakes, A.minlake) if A.lakes else []
names = json.load(open(A.names, encoding="utf-8")) if A.names else []
res = {"source": "Natural Earth 1:50m (domaine public)", "bounds": [l0, a0, l1, a1], "lat0": A.lat0 if A.lat0 is not None else round((a0 + a1) / 2, 2),
       "canvas": A.canvas, "land": land, "lakes": lakes, "lines": land, "names": names}
json.dump(res, open(A.out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{A.out} : {len(land)} polygones, {len(lakes)} lacs, {sum(len(r) for r in land + lakes)} points")
