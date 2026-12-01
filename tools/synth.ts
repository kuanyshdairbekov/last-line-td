// Мини-синтезатор для офлайн-рендера звуков (повторяет WebAudio-граф оригинальной игры).
// tone(): осциллятор с экспоненциальным свипом частоты и огибающей; noise(): шум через биквад-фильтр.
import { writeFileSync } from 'node:fs';

export type Osc = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type Filt = 'lowpass' | 'highpass' | 'bandpass';

export class Buf {
  data: Float32Array;
  constructor(public sr: number, seconds: number, public loop = false) { this.data = new Float32Array(Math.ceil(sr * seconds)); }
  private put(i: number, v: number) {
    const n = this.data.length;
    if (i < n) this.data[i] += v;
    else if (this.loop) this.data[i % n] += v;     // хвост переносится в начало: цикл без щелчка
  }
  get seconds() { return this.data.length / this.sr; }

  tone(type: Osc, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const sr = this.sr, start = Math.round(delay * sr), len = Math.ceil((dur + 0.03) * sr);
    let ph = 0;
    const rf = f1 && f1 !== f0 ? Math.max(1, f1) / f0 : 1;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f = rf === 1 ? f0 : f0 * Math.pow(rf, Math.min(1, t / dur));
      ph += f / sr; ph -= Math.floor(ph);
      let s: number;
      switch (type) {
        case 'sine': s = Math.sin(ph * 2 * Math.PI); break;
        case 'triangle': s = 1 - 4 * Math.abs(ph - 0.5); break;
        case 'sawtooth': s = 2 * ph - 1; break;
        default: s = ph < 0.5 ? 1 : -1;
      }
      // огибающая: 0.0001 → vol за 8 мс → 0.0001 к концу
      const g = t < 0.008 ? 0.0001 * Math.pow(vol / 0.0001, t / 0.008)
        : t < dur ? vol * Math.pow(0.0001 / vol, (t - 0.008) / (dur - 0.008)) : 0.0001;
      this.put(start + i, s * g);
    }
  }

  noise(dur: number, vol: number, ftype: Filt, f0: number, f1: number | 0, delay = 0) {
    const sr = this.sr, start = Math.round(delay * sr), len = Math.ceil((dur + 0.03) * sr);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    const rf = f1 ? Math.max(20, f1) / f0 : 1;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (i % 16 === 0) {
        const f = Math.min(sr * 0.45, f0 * Math.pow(rf, Math.min(1, t / dur)));
        const w = 2 * Math.PI * f / sr, cs = Math.cos(w), Q = ftype === 'bandpass' ? 1 : 0.707, al = Math.sin(w) / (2 * Q);
        let c0: number, c1: number, c2: number;
        if (ftype === 'lowpass') { c0 = (1 - cs) / 2; c1 = 1 - cs; c2 = (1 - cs) / 2; }
        else if (ftype === 'highpass') { c0 = (1 + cs) / 2; c1 = -(1 + cs); c2 = (1 + cs) / 2; }
        else { c0 = al; c1 = 0; c2 = -al; }
        const a0 = 1 + al;
        b0 = c0 / a0; b1 = c1 / a0; b2 = c2 / a0; a1 = -2 * cs / a0; a2 = (1 - al) / a0;
      }
      const x = Math.random() * 2 - 1;
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      const g = t < dur ? vol * Math.pow(0.0001 / vol, t / dur) : 0.0001;
      this.put(start + i, y * g);
    }
  }

  /** Записывает 16-бит моно WAV с общим усилением и мягким ограничителем. */
  save(path: string, gain = 0.5) {
    const n = this.data.length, out = Buffer.alloc(44 + n * 2);
    out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVE', 8);
    out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
    out.writeUInt32LE(this.sr, 24); out.writeUInt32LE(this.sr * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
    out.write('data', 36); out.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) {
      const v = Math.tanh(this.data[i] * gain * 1.1) / 1.1;
      out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2);
    }
    writeFileSync(path, out);
  }

  /** Обрезает тишину в конце (для коротких эффектов). */
  trim(th = 0.0005) {
    let e = this.data.length - 1;
    while (e > 0 && Math.abs(this.data[e]) < th) e--;
    this.data = this.data.slice(0, Math.min(this.data.length, e + Math.round(this.sr * 0.01)));
    return this;
  }
}

// пентатоника: звон колокольчиков, кото, тайко
export const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
export function bell(b: Buf, f: number, dur: number, vol: number, delay = 0) { b.tone('sine', f, f, dur, vol, delay); b.tone('sine', f * 2.76, f * 2.76, dur * 0.5, vol * 0.25, delay); }
export function pluck(b: Buf, f: number, dur: number, vol: number, delay = 0) { b.tone('triangle', f, f * 0.99, dur, vol, delay); b.tone('sine', f * 2, f * 2, dur * 0.5, vol * 0.3, delay); }
export function taiko(b: Buf, vol: number, delay = 0) { b.tone('sine', 120, 45, 0.28, vol, delay); b.noise(0.12, vol * 0.35, 'lowpass', 700, 150, delay); }
