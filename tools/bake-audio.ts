// Генератор звуков: рендерит эффекты оригинальной игры и две музыкальные петли в WAV.
// Запуск: npm run bake:audio
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Buf, PENTA, bell, pluck, taiko } from './synth';
import { mkRnd } from './art/helpers';

const SR = 44100;
// Синтезированные звуки — запасной вариант и исходник; в игре теперь звуки ElevenLabs (public/assets/audio/*.mp3)
const OUT = join(import.meta.dirname, '..', 'art-src', 'synth');
mkdirSync(OUT, { recursive: true });

type Recipe = (b: Buf) => void;
const SFX: Record<string, Recipe> = {
  cannon: b => { b.noise(0.3, 0.16, 'bandpass', 500, 2200); b.tone('sine', 160, 45, 0.3, 0.3); bell(b, PENTA[2], 0.25, 0.05, 0.02); },
  boom: b => { b.noise(0.5, 0.28, 'lowpass', 1400, 90); b.tone('sine', 100, 30, 0.45, 0.28); bell(b, PENTA[7], 0.3, 0.04, 0.05); bell(b, PENTA[4], 0.35, 0.04, 0.1); },
  frost: b => { bell(b, PENTA[7], 0.35, 0.05); bell(b, PENTA[8], 0.35, 0.05, 0.06); bell(b, PENTA[9], 0.4, 0.04, 0.12); },
  snipe: b => { b.tone('sawtooth', 2200, 140, 0.16, 0.1); b.noise(0.1, 0.18, 'highpass', 2500, 900); bell(b, PENTA[6], 0.3, 0.04, 0.03); },
  kill: b => { b.tone('sine', 600, 1500, 0.07, 0.06); },
  hit: b => { taiko(b, 0.5); b.noise(0.4, 0.3, 'lowpass', 500, 80); },
  up: b => { [0, 2, 4, 5].forEach((k, j) => bell(b, PENTA[k], 0.3, 0.08, j * 0.07)); },
  sell: b => { bell(b, PENTA[7], 0.15, 0.06); bell(b, PENTA[9], 0.25, 0.06, 0.07); },
  wave: b => { taiko(b, 0.45, 0); taiko(b, 0.45, 0.2); taiko(b, 0.6, 0.4); pluck(b, PENTA[0] / 2, 0.6, 0.1, 0.4); },
  boss: b => { b.tone('sine', 70, 60, 1.2, 0.3); b.tone('sine', 140, 120, 1, 0.12); b.tone('sawtooth', 55, 45, 0.9, 0.1); b.noise(0.8, 0.1, 'lowpass', 400, 70); taiko(b, 0.6, 0.3); },
  clear: b => { [0, 2, 3, 5].forEach((k, j) => bell(b, PENTA[k], 0.35, 0.07, j * 0.1)); },
  heal: b => { [3, 5, 7].forEach((k, j) => b.tone('sine', PENTA[k], PENTA[k], 0.18, 0.04, j * 0.05)); },
  meteor: b => { b.tone('sine', 2400, 200, 0.65, 0.09); b.noise(0.6, 0.4, 'lowpass', 1600, 60, 0.58); b.tone('sine', 90, 28, 0.6, 0.4, 0.58); bell(b, PENTA[9], 0.6, 0.05, 0.6); },
  freeze: b => { b.noise(0.7, 0.12, 'highpass', 3500, 8000); [7, 8, 9, 6].forEach((k, j) => bell(b, PENTA[k], 0.5, 0.05, j * 0.07)); },
  repair: b => { [0, 2, 4, 5, 7].forEach((k, j) => bell(b, PENTA[k], 0.4, 0.07, j * 0.08)); },
  lose: b => { b.tone('sawtooth', 280, 50, 1.5, 0.18); b.tone('sine', 70, 40, 1.5, 0.3); b.noise(1.3, 0.3, 'lowpass', 700, 60); },
  win: b => { [0, 2, 4, 5, 7, 9].forEach((k, j) => bell(b, PENTA[k], 0.5, 0.1, j * 0.12)); },
  click: b => { b.tone('sine', 900, 900, 0.035, 0.05); },
  error: b => { b.tone('square', 150, 120, 0.1, 0.06); }
};
// звуки со случайной нотой — по варианту на каждую ноту
for (let v = 0; v < 3; v++) SFX[`arrow_${v}`] = b => { b.tone('triangle', 1400, 600, 0.08, 0.1); bell(b, PENTA[5 + v], 0.18, 0.035); };
for (let v = 0; v < 5; v++) SFX[`place_${v}`] = b => { pluck(b, PENTA[v] / 2, 0.3, 0.12); b.noise(0.05, 0.1, 'lowpass', 1500, 500); };

const manifest: Record<string, number> = {};
for (const [name, fn] of Object.entries(SFX)) {
  const b = new Buf(SR, 2.2); fn(b); b.trim();
  b.save(join(OUT, `${name}.wav`));
  manifest[name] = +b.seconds.toFixed(3);
}
console.log(`Эффектов: ${Object.keys(SFX).length}`);

// ---------- музыка ----------
// Пентатоника ре-минор (D F G A C), лёгкий японский колорит. Детерминированный генератор — каждый запуск даёт ту же мелодию.
const SCALE = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];

function music(name: string, bpm: number, bars: number, seed: number, battle: boolean) {
  const sr = 22050, beat = 60 / bpm, len = bars * 4 * beat;
  const b = new Buf(sr, len, true), rnd = mkRnd(seed);
  const prog = [0, 3, 4, 2]; // ступени баса по тактам
  let mel = 7;
  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * 4 * beat, root = SCALE[prog[bar % 4]] / 2;
    // бас-дрон и квинта
    b.tone('sine', root, root, 4 * beat * 0.98, battle ? 0.11 : 0.08, t0);
    b.tone('triangle', root * 1.5, root * 1.5, 4 * beat * 0.9, 0.025, t0);
    // кото: арпеджио восьмыми
    for (let s = 0; s < 8; s++) {
      const deg = prog[bar % 4] + [0, 2, 4, 2, 5, 4, 2, 4][s];
      const f = SCALE[Math.min(SCALE.length - 1, deg)];
      if (battle || s % 2 === 0) pluck(b, f, beat * 0.9, battle ? 0.045 : 0.05, t0 + s * beat / 2);
    }
    // колокольчики: мелодия
    for (let s = 0; s < 4; s++) {
      if (rnd() < (battle ? 0.55 : 0.4)) {
        mel = Math.max(4, Math.min(11, mel + Math.floor(rnd() * 5) - 2));
        bell(b, SCALE[mel] * 2, beat * 1.6, battle ? 0.035 : 0.04, t0 + s * beat + (rnd() < 0.3 ? beat / 2 : 0));
      }
    }
    // тайко
    if (battle) {
      taiko(b, 0.32, t0); taiko(b, 0.18, t0 + beat * 1.5); taiko(b, 0.26, t0 + beat * 2);
      if (bar % 2 === 1) { taiko(b, 0.2, t0 + beat * 3); taiko(b, 0.24, t0 + beat * 3.5); }
      for (let s = 0; s < 8; s++) b.noise(0.04, s % 2 ? 0.03 : 0.05, 'highpass', 6000, 0, t0 + s * beat / 2);
    }
  }
  b.save(join(OUT, `${name}.wav`), 0.7);
  manifest[name] = +b.seconds.toFixed(3);
  console.log(`${name}: ${b.seconds.toFixed(1)} с`);
}
music('music_menu', 76, 8, 7, false);
music('music_battle', 112, 8, 21, true);
writeFileSync(join(OUT, 'audio.json'), JSON.stringify(manifest, null, 1));
