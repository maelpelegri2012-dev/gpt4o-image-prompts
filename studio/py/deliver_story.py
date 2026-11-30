"""Livraison d'une histoire : python3 py/deliver_story.py <video> <slug> [--out <dossier>] [--cover <png>] [--cover-name <nom.png>] [--dir <nom du dossier>]
Crée <out>/tiktok/<date>_histoire-<video>/ (ou --dir) avec : video_histoire_<slug>.mp4, apercu_leger.mp4, couverture_histoire.png (ou --cover-name), legende_histoire.md, description_a_coller_histoire.txt"""
import datetime, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir, ROOT
args = sys.argv[1:]; vid = args[0]; slug = args[1]; out = os.path.dirname(ROOT)
if "--out" in args: out = args[args.index("--out") + 1]
cover = args[args.index("--cover") + 1] if "--cover" in args else None
cover_name = args[args.index("--cover-name") + 1] if "--cover-name" in args else "couverture_histoire.png"
VD = vdir(vid); date = datetime.date.today().isoformat()
dest = os.path.join(out, "tiktok", args[args.index("--dir") + 1] if "--dir" in args else f"{date}_histoire-{vid}"); os.makedirs(dest, exist_ok=True)
shutil.copy(os.path.join(VD, f"video_{vid}.mp4"), os.path.join(dest, f"video_histoire_{slug}.mp4"))
if os.path.exists(os.path.join(VD, f"video_{vid}_leger.mp4")): shutil.copy(os.path.join(VD, f"video_{vid}_leger.mp4"), os.path.join(dest, "apercu_leger.mp4"))
if cover: shutil.copy(cover, os.path.join(dest, cover_name))
leg = open(os.path.join(VD, "legende.md"), encoding="utf-8").read(); shutil.copy(os.path.join(VD, "legende.md"), os.path.join(dest, "legende_histoire.md"))
m = re.search(r"## ✅ Description à copier-coller dans TikTok\s*\n(.*?)(?=\n## )", leg, re.S)
open(os.path.join(dest, "description_a_coller_histoire.txt"), "w", encoding="utf-8").write((m.group(1).strip() if m else leg.strip()) + "\n")
print(dest); print("\n".join(sorted(os.listdir(dest))))
