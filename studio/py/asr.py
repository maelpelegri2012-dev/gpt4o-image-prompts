import subprocess, numpy as np, sys
from faster_whisper import WhisperModel
_m = None
def model():
    global _m
    if _m is None: _m = WhisperModel("small", device="cpu", compute_type="int8")
    return _m
def load16(p):
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,dtype=np.float32)
def transcribe(p, words=False, lang="fr"):
    seg,info = model().transcribe(load16(p), language=lang, beam_size=5, word_timestamps=words)
    seg = list(seg)
    return seg
def norm(s):
    import re, unicodedata
    s = s.lower().replace("-", " ").replace("’","'")
    s = re.sub(r"[^\w' ]", " ", s)
    return s.split()
def wer(ref, hyp):
    r, h = norm(ref), norm(hyp); d = [[0]*(len(h)+1) for _ in range(len(r)+1)]
    for i in range(len(r)+1): d[i][0]=i
    for j in range(len(h)+1): d[0][j]=j
    for i in range(1,len(r)+1):
        for j in range(1,len(h)+1):
            d[i][j]=min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(r[i-1]!=h[j-1]))
    return d[len(r)][len(h)]/max(1,len(r))
if __name__=="__main__":
    ref=sys.argv[2]; seg=transcribe(sys.argv[1]); hyp=" ".join(s.text.strip() for s in seg); print(hyp, "| WER", round(wer(ref,hyp),2))
