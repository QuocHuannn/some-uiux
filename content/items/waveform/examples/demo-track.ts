import { hash01 } from "@/components/ui/some-uiux/waveform/waveform";

/**
 * A short plucked melody made in the browser, so the demo has audio with real dynamics (notes that ring and fade, louder
 * and softer phrases, rests) without shipping a file. Returns the samples and a WAV blob of them.
 */
export function makeDemoTrack(seconds = 20, sampleRate = 22050): { samples: Float32Array; wav: Blob; duration: number } {
  const n = Math.round(seconds * sampleRate);
  const out = new Float32Array(n);
  const step = 0.25;
  const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
  const pattern = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0];
  const phraseVelocity = [0.4, 0.65, 1, 0.8, 0.5];
  const note = (start: number, freq: number, amp: number, tau: number) => {
    const from = Math.floor(start * sampleRate);
    const len = Math.min(n - from, Math.floor(tau * 6 * sampleRate));
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.004) * Math.exp(-t / tau);
      const w = 2 * Math.PI * freq * t;
      out[from + i] = (out[from + i] ?? 0) + amp * env * (Math.sin(w) + 0.3 * Math.sin(2 * w) + 0.1 * Math.sin(3 * w));
    }
  };
  const steps = Math.floor(seconds / step);
  for (let k = 0; k < steps; k++) {
    const phrase = Math.floor(k / pattern.length);
    const vel = phraseVelocity[phrase % phraseVelocity.length] ?? 0.6;
    if (k % pattern.length === 0) note(k * step, 110, 0.35 * vel, 1.1);
    if (!pattern[k % pattern.length]) continue;
    const pitch = scale[Math.floor(hash01(k, 7) * scale.length)] ?? 440;
    const accent = k % 4 === 0 ? 1 : 0.7 + 0.2 * hash01(k, 3);
    note(k * step, pitch, 0.5 * vel * accent, 0.28);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i] ?? 0));
  const gain = peak > 0 ? 0.85 / peak : 1;
  for (let i = 0; i < n; i++) out[i] = (out[i] ?? 0) * gain;
  return { samples: out, wav: toWav(out, sampleRate), duration: seconds };
}

/** 16-bit mono PCM WAV. */
function toWav(samples: Float32Array, sampleRate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] ?? 0)) * 0x7fff, true);
  return new Blob([buf], { type: "audio/wav" });
}
