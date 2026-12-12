import { useEffect, useRef, useState } from "react";

/** Niveaux audio du micro (0..1) pour la visualisation pendant l'écoute. */
export function useAudioLevels(active: boolean, bands = 48) {
  const [levels, setLevels] = useState<number[]>(() => Array(bands).fill(0));
  const raf = useRef(0);

  useEffect(() => {
    if (!active || !navigator.mediaDevices?.getUserMedia) { setLevels(Array(bands).fill(0)); return; }
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let cancelled = false;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        an.smoothingTimeConstant = 0.75;
        src.connect(an);
        const data = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          an.getByteFrequencyData(data);
          const step = Math.floor(data.length / bands) || 1;
          const out: number[] = [];
          for (let i = 0; i < bands; i++) out.push(Math.min(1, (data[i * step] / 255) * 1.4));
          setLevels(out);
          raf.current = requestAnimationFrame(tick);
        };
        tick();
      } catch { /* l'autorisation micro est gérée par la reconnaissance vocale */ }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [active, bands]);

  return levels;
}
