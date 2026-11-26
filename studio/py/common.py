import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
def vdir(vid=None):
    vid = vid or (sys.argv[1] if len(sys.argv) > 1 else "v01")
    d = os.path.join(ROOT, "videos", vid); os.makedirs(os.path.join(d, "build"), exist_ok=True); return d
def build(vid=None): return os.path.join(vdir(vid), "build")
