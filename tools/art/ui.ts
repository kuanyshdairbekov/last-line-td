// Иконки интерфейса (сетка 24×24, как у SVG-иконок). Белые иконки тонируются в игре, цветные — готовые.
import { Path2D } from '@napi-rs/canvas';
import type { G } from './helpers';
import { INK } from './helpers';

type Op = { d: string; fill?: string; stroke?: string; lw?: number };
const W = '#ffffff';
const s = (d: string, lw = 2.2): Op => ({ d, stroke: W, lw });
const f = (d: string, fill = W): Op => ({ d, fill });

const SAKURA = 'M12 12C7.2 9 7.8 2.4 12 1.5 16.2 2.4 16.8 9 12 12z';

export const ICONS: Record<string, Op[]> = {
  pause: [s('M8 5v14M16 5v14', 3.2)],
  play: [f('M7.5 4.5v15l12-7.5z')],
  speed: [f('M3 5.5v13l8.5-6.5zM12 5.5v13l8.5-6.5z')],
  sound: [f('M3.5 9v6h4l5 4V5l-5 4z'), s('M16 9a4 4 0 0 1 0 6M18.6 6.4a7.6 7.6 0 0 1 0 11.2')],
  mute: [f('M3.5 9v6h4l5 4V5l-5 4z'), s('M16 9l5 6M21 9l-5 6')],
  music: [s('M9 18V5.5l11-2v12.5'), f('M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z')],
  music_off: [s('M9 18V5.5l11-2v12.5'), f('M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'), s('M3 3l18 18', 2.6)],
  fs: [s('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', 2.6)],
  fs_exit: [s('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', 2.6)],
  home: [s('M3 11.5 12 4l9 7.5M5.5 10v10h4.5v-6h4v6h4.5V10')],
  restart: [s('M4 4v6h6'), s('M5.2 15a7.5 7.5 0 1 0 1.8-7.8L4 10')],
  up: [s('M12 20V5M5 12l7-7 7 7', 2.8)],
  sell: [s('M12 3v18M16.5 7.5c0-1.8-2-3-4.5-3s-4.5 1.2-4.5 3 2 2.6 4.5 3.3 4.5 1.6 4.5 3.5-2 3-4.5 3-4.5-1.2-4.5-3')],
  target: [s('M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z'), s('M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5'), f('M13.6 12a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0z')],
  check: [s('M5 12.5l4.5 4.5L19 7', 3)],
  close: [s('M6 6l12 12M18 6 6 18', 3)],
  info: [s('M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z'), s('M12 11v6M12 7.6v.2', 2.6)],
  menu: [s('M4 7h16M4 12h16M4 17h16', 2.6)],
  vibro: [s('M8.5 4h7v16h-7z'), s('M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3')],
  rotate: [s('M8.5 3.5h7v17h-7z'), s('M3 9a9 9 0 0 1 4-5.5M21 15a9 9 0 0 1-4 5.5'), f('M7.5 1.5 8 5.4 4.4 4.6zM16.5 22.5 16 18.6l3.6.8z')],
  // цветные
  heart: [{ d: 'M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z', fill: '#ff5c9a', stroke: INK, lw: 1.4 }],
  coin: [{ d: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19z', fill: '#ffc23a', stroke: INK, lw: 1.4 }, { d: 'M12 6.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8z', stroke: '#c98a14', lw: 1.6 }],
  flag: [{ d: 'M6 4h12l-3 4.5L18 13H6', fill: 'rgba(127,224,255,.35)' }, { d: 'M6 21V3M6 4h12l-3 4.5L18 13H6', stroke: '#7fe0ff', lw: 2.2 }],
  skull: [{ d: 'M12 3c-4.7 0-8 3.2-8 7.5 0 2.6 1.3 4.4 3 5.4V19h10v-3.1c1.7-1 3-2.8 3-5.4C20 6.2 16.7 3 12 3z', fill: '#f6f0ff', stroke: INK, lw: 1.4 }, { d: 'M9 10a1.8 1.8 0 1 1 0 3.6A1.8 1.8 0 0 1 9 10zM15 10a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z', fill: INK }],
  meteor: [{ d: 'M12 2l2.6 6.2 6.7.6-5.1 4.4 1.6 6.5L12 16.2 6.2 19.7l1.6-6.5L2.7 8.8l6.7-.6z', fill: '#ffb347', stroke: INK, lw: 1.2 }],
  freeze: [{ d: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2', stroke: '#7fe0ff', lw: 2 }],
  repair: [{ d: 'M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z', fill: '#ff8fc0', stroke: INK, lw: 1.2 }],
  sakura: [0, 72, 144, 216, 288].map(() => ({ d: SAKURA, fill: '#ff8fc0', stroke: INK, lw: 1.2 })).concat([{ d: 'M14.4 12a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0z', fill: '#ffd36a', stroke: INK, lw: 1.2 }])
};

/** Рисует иконку в сетке 24×24 с центром в (0,0). */
export function drawIcon(g: G, name: string) {
  const ops = ICONS[name];
  g.save(); g.translate(-12, -12);
  ops.forEach((op, i) => {
    g.save();
    if (name === 'sakura' && i < 5) { g.translate(12, 12); g.rotate(i * 72 * Math.PI / 180); g.translate(-12, -12); }
    const p = new Path2D(op.d) as unknown as Path2D;
    if (op.fill) { g.fillStyle = op.fill; g.fill(p); }
    if (op.stroke) { g.strokeStyle = op.stroke; g.lineWidth = op.lw || 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p); }
    g.restore();
  });
  g.restore();
}

/** Иконка приложения: сакура на ночном фоне. */
export function appIcon(g: G, size: number, maskable: boolean) {
  const gr = g.createRadialGradient(size * 0.5, size * 0.38, size * 0.05, size * 0.5, size * 0.5, size * 0.75);
  gr.addColorStop(0, '#5a3a9e'); gr.addColorStop(0.6, '#2a1a56'); gr.addColorStop(1, '#130d24');
  g.fillStyle = gr;
  if (maskable) g.fillRect(0, 0, size, size);
  else { const r = size * 0.22; g.beginPath(); g.moveTo(r, 0); g.arcTo(size, 0, size, size, r); g.arcTo(size, size, 0, size, r); g.arcTo(0, size, 0, 0, r); g.arcTo(0, 0, size, 0, r); g.closePath(); g.fill(); }
  // мерцающие звёзды
  g.fillStyle = 'rgba(255,240,255,.8)';
  [[0.2, 0.2, 0.012], [0.8, 0.16, 0.01], [0.85, 0.7, 0.012], [0.15, 0.78, 0.009], [0.7, 0.88, 0.008]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x * size, y * size, r * size, 0, 6.283); g.fill(); });
  const k = (maskable ? 0.52 : 0.68) * size / 24;
  g.save(); g.translate(size / 2, size / 2); g.scale(k, k);
  g.shadowColor = 'rgba(255,111,168,.7)'; g.shadowBlur = 10;
  drawIcon(g, 'sakura');
  g.restore();
}
