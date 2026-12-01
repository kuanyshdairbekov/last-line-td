// Фон карты, замок (по стадиям разрушения), портал и эффекты.
import { G, INK, TAU, circ, ell, rr, ol, fo, star4, burst, runeCircle, mkRnd } from './helpers';
import { W, H, CELL, ROWS, COLS, OBST, FORT } from '../../src/game/data';
import { segs, posAt, TOTAL } from '../../src/game/path';

/** Спрайты декора (ИИ-арт). Если не переданы — рисуется векторный декор. */
export interface Decor { sakura_big: CanvasImageSource; sakura_small: CanvasImageSource; lantern: CanvasImageSource; boulder: CanvasImageSource; rocks: CanvasImageSource; }

export function background(g: G, decor?: Decor) {
  const rnd = mkRnd(11);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    g.fillStyle = (r + c) % 2 ? '#98d98f' : '#a2e096';
    g.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  const lg = g.createRadialGradient(W * 0.4, H * 0.3, 40, W * 0.4, H * 0.3, W * 0.7);
  lg.addColorStop(0, 'rgba(255,250,200,.3)'); lg.addColorStop(1, 'rgba(255,250,200,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.lineWidth = 1; g.lineCap = 'round';
  for (let i = 0; i < 700; i++) {
    const px = rnd() * W, py = rnd() * H;
    g.strokeStyle = rnd() > 0.5 ? '#6fc27a' : '#c2f0a6';
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - 1.5 + rnd() * 3, py - 3 - rnd() * 3); g.stroke();
  }
  const fcol = ['#ffffff', '#ffd1e6', '#fff1a8', '#d3c4ff'];
  for (let i = 0; i < 60; i++) {
    const fx = rnd() * W, fy = rnd() * H; g.fillStyle = fcol[Math.floor(rnd() * 4)];
    for (let j = 0; j < 5; j++) circ(g, fx + Math.cos(j * 1.2566) * 1.6, fy + Math.sin(j * 1.2566) * 1.6, 1.15);
    g.fillStyle = '#ffcf4a'; circ(g, fx, fy, 0.9);
  }

  // дорога
  g.lineJoin = 'round'; g.lineCap = 'butt';
  function stroke(w: number, col: string) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (let k = 0; k < segs.length; k++) { if (!k) g.moveTo(segs[k].x0, segs[k].y0); g.lineTo(segs[k].x1, segs[k].y1); }
    g.stroke();
  }
  stroke(CELL + 5, '#8a6340'); stroke(CELL - 1, '#d9b883'); stroke(CELL - 9, '#ecd6a6');
  g.setLineDash([5, 11]); stroke(2, '#cfae78'); g.setLineDash([]);
  for (let i = 0; i < 240; i++) {
    const p = posAt(rnd() * TOTAL), off = (rnd() - 0.5) * 28;
    g.fillStyle = rnd() > 0.5 ? '#fff0cc' : '#c9a56c';
    ell(g, p.x - Math.sin(p.a) * off, p.y + Math.cos(p.a) * off, 1 + rnd() * 2, 0.8 + rnd() * 1.3);
  }

  function sakura(x: number, y: number) {
    g.fillStyle = 'rgba(60,30,90,.25)'; ell(g, x + 2, y + 10, 17, 7);
    g.beginPath(); g.moveTo(x - 3.5, y + 9); g.lineTo(x - 1.8, y - 2); g.lineTo(x + 1.8, y - 2); g.lineTo(x + 3.5, y + 9); g.closePath(); fo(g, '#7a5443', 1);
    const cc: [number, number, number, string][] = [[0, -9, 12, '#ff9ec7'], [-8, -3, 9.5, '#ff9ec7'], [8, -3, 9.5, '#ff9ec7'], [0, -9, 9.5, '#ffb7d5'], [-7, -4, 7, '#ffb7d5'], [7, -4, 7, '#ffb7d5'], [-3, -12, 5, '#ffd6e8'], [5, -9, 4, '#ffd6e8']];
    for (let q = 0; q < 6; q++) { g.fillStyle = INK; circ(g, x + cc[q][0], y + cc[q][1], cc[q][2] + 1.2); }
    for (let q = 0; q < cc.length; q++) { g.fillStyle = cc[q][3]; circ(g, x + cc[q][0], y + cc[q][1], cc[q][2]); }
    g.fillStyle = '#fff3f8'; for (let q = 0; q < 7; q++) circ(g, x - 9 + ((q * 7) % 18), y - 14 + ((q * 5) % 14), 1.1);
  }
  function rock(x: number, y: number) {
    g.fillStyle = 'rgba(60,30,90,.25)'; ell(g, x + 2, y + 7, 15, 7);
    g.beginPath(); g.moveTo(x - 13, y + 5); g.lineTo(x - 10, y - 7); g.lineTo(x + 1, y - 12); g.lineTo(x + 11, y - 6); g.lineTo(x + 13, y + 5); g.lineTo(x, y + 9); g.closePath(); fo(g, '#b7b0d3', 1.2);
    g.beginPath(); g.moveTo(x - 10, y - 7); g.lineTo(x + 1, y - 12); g.lineTo(x + 6, y - 4); g.lineTo(x - 4, y - 2); g.closePath(); g.fillStyle = '#d6d1ea'; g.fill();
    g.fillStyle = '#7bc47a'; ell(g, x - 6, y + 1, 4, 1.8); ell(g, x + 7, y + 4, 3, 1.4);
    g.fillStyle = '#fff'; circ(g, x - 7, y - 0.8, 1); g.fillStyle = '#ff9ec7'; circ(g, x + 8, y + 2.6, 1);
  }
  function lantern(x: number, y: number) {
    g.fillStyle = 'rgba(60,30,90,.25)'; ell(g, x + 2, y + 11, 11, 4.5);
    g.beginPath(); g.rect(x - 7, y + 6, 14, 5); fo(g, '#b7b0d3', 1);
    g.beginPath(); g.rect(x - 2.4, y - 2, 4.8, 9); fo(g, '#c9c3e0', 1);
    g.beginPath(); g.rect(x - 6, y - 9, 12, 8); fo(g, '#8d85b5', 1);
    const wg = g.createRadialGradient(x, y - 5, 0.5, x, y - 5, 5); wg.addColorStop(0, '#fffbd0'); wg.addColorStop(1, '#ffc65a');
    g.fillStyle = wg; g.fillRect(x - 3.2, y - 7.4, 6.4, 5);
    g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x, y - 16); g.lineTo(x + 9, y - 9); g.closePath(); fo(g, '#a49cd0', 1);
    g.fillStyle = '#ffd36a'; circ(g, x, y - 16.5, 1.4);
  }
  // ИИ-декор: тень + спрайт, нижний край — у нижней части клетки
  function sprite(img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number) {
    const h = w * img.height / img.width;
    g.fillStyle = 'rgba(60,30,90,.28)'; ell(g, x + 2, y + 12, w * 0.42, w * 0.16);
    g.drawImage(img, x - w / 2, y + 15 - h, w, h);
  }
  let ri = 0, ti = 0;
  if (decor) {
    OBST.forEach(function (o) {
      const x = o[1] * CELL + CELL / 2, y = o[2] * CELL + CELL / 2;
      if (o[0] === 't') { const big = ti++ % 3 !== 1; sprite((big ? decor.sakura_big : decor.sakura_small) as never, x, y, big ? 46 : 40); }
      else if (ri++ % 2) sprite(decor.lantern as never, x, y, 20);
      else sprite((ri % 4 === 1 ? decor.boulder : decor.rocks) as never, x, y, 36);
    });
  } else OBST.forEach(function (o) {
    const x = o[1] * CELL + CELL / 2, y = o[2] * CELL + CELL / 2;
    if (o[0] === 't') sakura(x, y); else { if (ri++ % 2) lantern(x, y); else rock(x, y); }
  });

  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, W * 0.64);
  vg.addColorStop(0, 'rgba(60,20,90,0)'); vg.addColorStop(1, 'rgba(60,20,90,.3)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

// трещины замка (фиксированный рисунок)
const CRACKS = (function () {
  const rnd = mkRnd(5), out: number[][][] = [];
  for (let i = 0; i < 16; i++) {
    let x = FORT.x0 + 6 + rnd() * (FORT.x1 - FORT.x0 - 12), y = FORT.y0 + 6 + rnd() * (FORT.y1 - FORT.y0 - 12);
    const pts = [[x, y]];
    for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 12; y += rnd() * 9 - 3; pts.push([x, y]); }
    out.push(pts);
  }
  return out;
})();

function hipRoof(g: G, cx: number, cy: number, h: number, cols: string[]) {
  const q = [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]];
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + q[i][0], cy + q[i][1]); g.lineTo(cx + q[i][2], cy + q[i][3]); g.closePath(); g.fillStyle = cols[i]; g.fill(); }
  g.strokeStyle = 'rgba(42,26,61,.3)'; g.lineWidth = 0.8;
  for (let j = 1; j <= 3; j++) { const d = h * j / 4; g.beginPath(); g.rect(cx - h + d, cy - h + d, 2 * (h - d), 2 * (h - d)); g.stroke(); }
  g.beginPath(); g.rect(cx - h, cy - h, 2 * h, 2 * h); ol(g, 1.3);
  g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(cx, cy); g.lineTo(cx + q[i][0], cy + q[i][1]); } ol(g, 1);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx + q[i][0], cy + q[i][1], 2, 0, TAU); fo(g, '#ffd36a', 0.7); }
}
function rubble(g: G, cx: number, cy: number, s: number) {
  g.fillStyle = 'rgba(40,20,70,.3)'; ell(g, cx + 1, cy + 3, s * 1.1, s * 0.6);
  g.beginPath(); g.moveTo(cx - s, cy + s * 0.5); g.lineTo(cx - s * 0.5, cy - s * 0.6); g.lineTo(cx + s * 0.1, cy - s * 0.1); g.lineTo(cx + s * 0.7, cy - s * 0.7); g.lineTo(cx + s, cy + s * 0.5); g.lineTo(cx, cy + s * 0.8); g.closePath(); fo(g, '#8d85b5', 1);
  g.fillStyle = '#b7b0d3'; g.fillRect(cx - s * 0.5, cy - s * 0.1, s * 0.4, s * 0.3); g.fillRect(cx + s * 0.15, cy + s * 0.15, s * 0.5, s * 0.3);
}

export const KEEP = { x: 598, y: 318 };

/** Замок в стадии разрушения dm (0 — целый, 1 — руины). Знамя, огонь, подсветка ворот и полоска HP анимируются в игре. */
export function fort(g: G, dm: number) {
  const x0 = FORT.x0, y0 = FORT.y0, x1 = FORT.x1, y1 = FORT.y1;
  const w = x1 - x0, h = y1 - y0, gy = FORT.gy;
  g.save();
  g.fillStyle = 'rgba(40,20,70,.32)'; rr(g, x0 - 2, y0 + 8, w + 8, h, 10); g.fill();
  const sg = g.createLinearGradient(x0, y0, x1, y1); sg.addColorStop(0, '#cfc8e6'); sg.addColorStop(1, '#9890bd');
  rr(g, x0 - 4, y0 - 4, w + 8, h + 8, 9); fo(g, sg, 1.6);
  g.strokeStyle = 'rgba(60,40,100,.22)'; g.lineWidth = 0.8;
  for (let y = y0 + 2; y < y1; y += 8) { g.beginPath(); g.moveTo(x0 - 3, y); g.lineTo(x1 + 3, y); g.stroke(); }
  rr(g, x0 + 3, y0 + 3, w - 6, h - 6, 6); fo(g, '#fbf6ee', 1.2);
  rr(g, x0 + 9, y0 + 9, w - 18, h - 18, 4); fo(g, '#eadfc8', 1);
  g.strokeStyle = 'rgba(160,140,110,.45)'; g.lineWidth = 0.8;
  for (let y = y0 + 14; y < y1 - 10; y += 5) { g.beginPath(); g.moveTo(x0 + 12, y); g.bezierCurveTo(x0 + 30, y - 2, x0 + 50, y + 2, x1 - 12, y); g.stroke(); }

  // угловые башни
  const TC = [[x0 + 13, y0 + 13, 0.78], [x0 + 13, y1 - 13, 0.62], [x1 - 13, y0 + 13, 0.95], [x1 - 13, y1 - 13, 0.9]];
  for (let i = 0; i < 4; i++) {
    g.fillStyle = 'rgba(40,20,70,.3)'; ell(g, TC[i][0] + 3, TC[i][1] + 5, 14, 10);
    if (dm > TC[i][2]) rubble(g, TC[i][0], TC[i][1], 10);
    else { g.beginPath(); g.rect(TC[i][0] - 11, TC[i][1] - 11, 22, 22); fo(g, '#fff6ec', 1); hipRoof(g, TC[i][0], TC[i][1], 12, ['#5ba3b5', '#2f6475', '#2a5868', '#4a8fa3']); }
  }
  // главная башня (тэнсю)
  const kx = KEEP.x, ky = KEEP.y;
  g.fillStyle = 'rgba(40,20,70,.3)'; ell(g, kx + 4, ky + 8, 32, 26);
  if (dm > 0.88) rubble(g, kx, ky, 22);
  else {
    hipRoof(g, kx, ky, 27, ['#ff9fc4', '#e56a9d', '#cf5589', '#f27bab']);
    g.beginPath(); g.rect(kx - 20, ky - 20, 40, 40); fo(g, '#fff6ec', 1.1);
    hipRoof(g, kx, ky, 19, ['#c7a8ff', '#9d7be0', '#8c68d0', '#b494f2']);
    if (dm > 0.8) { rubble(g, kx, ky, 9); }
    else {
      g.beginPath(); g.rect(kx - 13, ky - 13, 26, 26); fo(g, '#fff6ec', 1.1);
      hipRoof(g, kx, ky, 12, ['#ffe08a', '#e8b64a', '#d3a038', '#f5c862']);
      g.beginPath(); g.moveTo(kx - 3.2, ky + 2); g.quadraticCurveTo(kx - 4.6, ky - 6, kx, ky - 7.6); g.quadraticCurveTo(kx + 3.6, ky - 6.4, kx + 3, ky - 2.4); g.quadraticCurveTo(kx + 1, ky - 4, kx, ky - 1); g.closePath(); fo(g, '#ffd36a', 0.9);
      g.fillStyle = '#2a1a3d'; circ(g, kx - 0.4, ky - 5.2, 0.7);
    }
  }
  if (dm > 0.3) {
    g.fillStyle = 'rgba(42,26,61,' + Math.min(0.5, dm * 0.5) + ')';
    ell(g, 584, 304, 5, 3); ell(g, 612, 334, 6, 3.4); ell(g, 590, 340, 4, 2.4); if (dm > 0.55) { ell(g, 608, 300, 6, 3); ell(g, 580, 322, 4, 2.6); }
  }
  // ворота
  g.fillStyle = 'rgba(40,20,70,.3)'; rr(g, x0 - 9, gy - 20, 22, 46, 4); g.fill();
  g.beginPath(); g.rect(x0 - 8, gy - 22, 21, 44); fo(g, '#fff6ec', 1);
  const gr = g.createLinearGradient(0, gy - 22, 0, gy + 22); gr.addColorStop(0, '#4a97ab'); gr.addColorStop(0.5, '#2f6475'); gr.addColorStop(1, '#4a97ab');
  g.beginPath(); g.rect(x0 - 5, gy - 22, 18, 44); fo(g, gr, 1.1);
  g.strokeStyle = 'rgba(42,26,61,.35)'; g.lineWidth = 0.8; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x0 - 5 + i * 3.6, gy - 22); g.lineTo(x0 - 5 + i * 3.6, gy + 22); g.stroke(); }
  g.strokeStyle = '#ffd36a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 4, gy - 22); g.lineTo(x0 + 4, gy + 22); g.stroke();
  g.beginPath(); g.rect(x0 - 12, gy - 18, 6, 36); fo(g, '#7a4a2b', 1);
  g.strokeStyle = '#4a2a14'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0 - 9, gy - 18); g.lineTo(x0 - 9, gy + 18); g.stroke();
  g.fillStyle = '#ffd36a'; for (let i = -3; i <= 3; i++) { circ(g, x0 - 10.4, gy + i * 5, 0.9); circ(g, x0 - 7.6, gy + i * 5, 0.9); }
  g.beginPath(); g.rect(x0 - 13, gy - 22, 8, 5); fo(g, '#e24a5f', 0.9); g.beginPath(); g.rect(x0 - 13, gy + 17, 8, 5); fo(g, '#e24a5f', 0.9);
  if (dm > 0.5) {
    g.save(); g.translate(x0 - 11, gy - 17); g.rotate(-0.4); g.beginPath(); g.rect(0, 0, 5, 14); fo(g, '#7a4a2b', 0.9); g.restore();
    g.fillStyle = '#2a1a3d'; g.beginPath(); g.moveTo(x0 - 12, gy + 2); g.lineTo(x0 - 8, gy - 3); g.lineTo(x0 - 6, gy + 5); g.lineTo(x0 - 9, gy + 9); g.closePath(); g.fill();
  }
  if (dm > 0.1) {
    g.strokeStyle = 'rgba(42,26,61,.8)'; g.lineWidth = 1.3; g.lineJoin = 'round';
    const nc = Math.floor(dm * 16);
    for (let i = 0; i < nc; i++) { const pts = CRACKS[i]; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let q = 1; q < pts.length; q++) g.lineTo(pts[q][0], pts[q][1]); g.stroke(); }
  }
  g.restore();
}

/** Знамя над главной башней. wv — фаза ветра, fw — ширина полотнища (14 или 7). */
export function banner(g: G, wv: number, fw: number) {
  const kx = KEEP.x, ky = KEEP.y;
  g.strokeStyle = INK; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(kx, ky - 4); g.lineTo(kx, ky - 34); g.stroke();
  g.strokeStyle = '#ffd36a'; g.lineWidth = 1.2; g.stroke();
  g.beginPath(); g.moveTo(kx, ky - 34); g.quadraticCurveTo(kx + fw / 2, ky - 36 + wv, kx + fw, ky - 33 + wv * 0.6); g.lineTo(kx + fw - 1, ky - 24 + wv * 0.4); g.quadraticCurveTo(kx + fw / 2, ky - 22 + wv, kx, ky - 24); g.closePath(); fo(g, '#ff5c9a', 0.9);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) circ(g, kx + fw * 0.45 + Math.cos(i * 1.2566) * 1.7, ky - 29 + wv * 0.4 + Math.sin(i * 1.2566) * 1.7, 1);
}
/** Язык пламени размера sz, f — фаза мерцания 0..1. Начало координат — основание. */
export function flame(g: G, sz: number, f: number) {
  g.fillStyle = 'rgba(255,140,50,.2)'; circ(g, 0, -3, sz * 2.6);
  g.fillStyle = 'rgba(255,100,60,.95)'; ell(g, 0, -2, sz * (0.7 + 0.2 * f), sz * (1.2 + 0.5 * f));
  g.fillStyle = 'rgba(255,196,90,.97)'; ell(g, 0, 0, sz * 0.5, sz * 0.8);
  g.fillStyle = 'rgba(255,250,210,.95)'; ell(g, 0, 1, sz * 0.22, sz * 0.4);
}

export function portalGlow(g: G) {
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 42); gr.addColorStop(0, 'rgba(200,130,255,.8)'); gr.addColorStop(1, 'rgba(200,130,255,0)');
  g.fillStyle = gr; g.fillRect(-6, -52, 52, 104);
}
/** Белый рунный круг, сжатый по осям (sx, sy) и повернутый на rot. Тонируется в игре. */
export function rune(g: G, r: number, sx: number, sy: number, rot: number, lw = 1.3) {
  g.save(); g.scale(sx, sy); runeCircle(g, 0, 0, r, rot, '#ffffff', 1, lw); g.restore();
}

// ---------- эффекты и снаряды ----------
export function star(g: G) { g.fillStyle = '#ffffff'; star4(g, 0, 0, 8); }
export function dot(g: G) { g.fillStyle = '#ffffff'; circ(g, 0, 0, 16); }
export function softDot(g: G) {
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; circ(g, 0, 0, 16);
}
/** Кольцо радиуса 32: тонкий белый внутренний контур поверх толстого (тонируется целиком). */
export function ring(g: G) {
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.stroke();
}
export function ringInner(g: G) {
  g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 32 * 0.92, 0, TAU); g.stroke();
}
/** Взрыв радиуса 32 в фазе pr (0..1). */
export function burstFx(g: G, pr: number) {
  const br = 32;
  burst(g, 0, 0, br, br * 0.55, 9, 0); g.fillStyle = '#ff8a4a'; g.fill();
  burst(g, 0, 0, br * 0.78, br * 0.42, 9, 0.2); g.fillStyle = '#ffd36a'; g.fill();
  burst(g, 0, 0, br * 0.5, br * 0.28, 9, 0.4); g.fillStyle = '#fffbe0'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4;
  for (let q = 0; q < 8; q++) { const qa = q * 0.7854; g.beginPath(); g.moveTo(Math.cos(qa) * br * 1.05, Math.sin(qa) * br * 1.05); g.lineTo(Math.cos(qa) * br * (1.05 + 0.4 * pr), Math.sin(qa) * br * (1.05 + 0.4 * pr)); g.stroke(); }
}
export function muzzle(g: G) {
  const fg2 = g.createRadialGradient(0, 0, 0, 0, 0, 16); fg2.addColorStop(0, 'rgba(255,248,210,1)'); fg2.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = fg2; circ(g, 0, 0, 16); g.fillStyle = '#ffffff'; star4(g, 0, 0, 14.4);
}
export function projArrow(g: G) {
  g.strokeStyle = 'rgba(255,143,192,.35)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(3, 0); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-12, 0); g.lineTo(4, 0); g.stroke();
  g.beginPath(); g.moveTo(3, -3); g.lineTo(9, 0); g.lineTo(3, 3); g.lineTo(5, 0); g.closePath(); fo(g, '#ff8fc0', 0.8);
  g.fillStyle = '#fff'; star4(g, -14, 0, 2.6);
}
export function projFire(g: G) {
  const fg = g.createRadialGradient(0, 0, 0.5, 0, 0, 10); fg.addColorStop(0, 'rgba(255,255,230,1)'); fg.addColorStop(0.35, 'rgba(255,190,70,.95)'); fg.addColorStop(0.7, 'rgba(255,90,50,.6)'); fg.addColorStop(1, 'rgba(255,60,40,0)');
  g.fillStyle = fg; circ(g, 0, 0, 10);
  g.fillStyle = 'rgba(255,120,60,.55)'; g.beginPath(); g.moveTo(-4, -4); g.quadraticCurveTo(-14, 0, -4, 4); g.closePath(); g.fill();
}
export function projSnipe(g: G) {
  const tg = g.createLinearGradient(-36, 0, 0, 0); tg.addColorStop(0, 'rgba(197,155,255,0)'); tg.addColorStop(1, 'rgba(230,200,255,.95)');
  g.strokeStyle = tg; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-36, 0); g.lineTo(0, 0); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-22, 0); g.lineTo(2, 0); g.stroke();
  g.fillStyle = '#ffffff'; star4(g, 2, 0, 4.4);
}
export function meteorStar(g: G) {
  g.beginPath(); for (let sp = 0; sp < 10; sp++) { const sr = sp % 2 ? 5 : 12, sa2 = sp * 0.6283 - 1.5708; g.lineTo(Math.cos(sa2) * sr, Math.sin(sa2) * sr); } g.closePath(); fo(g, '#ffe08a', 1.2);
}
/** Хвост метеора: от головы (0,0) вверх-вправо. */
export function meteorTrail(g: G) {
  const mg = g.createLinearGradient(0, 0, 80, -214); mg.addColorStop(0, 'rgba(255,210,120,.95)'); mg.addColorStop(0.5, 'rgba(255,130,200,.55)'); mg.addColorStop(1, 'rgba(160,140,255,0)');
  g.strokeStyle = mg; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(42, -112); g.stroke();
}
export function petal(g: G) { g.fillStyle = 'rgba(255,196,222,.85)'; ell(g, 0, 0, 3, 1.7); }
export function bannerBg(g: G) {
  const bgl = g.createLinearGradient(0, 0, W, 0); bgl.addColorStop(0, 'rgba(40,16,70,0)'); bgl.addColorStop(0.18, 'rgba(60,24,100,.85)'); bgl.addColorStop(0.82, 'rgba(60,24,100,.85)'); bgl.addColorStop(1, 'rgba(40,16,70,0)');
  g.fillStyle = bgl; g.fillRect(0, 0, W, 92);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W * 0.14, 0.75); g.lineTo(W * 0.86, 0.75); g.moveTo(W * 0.14, 91.25); g.lineTo(W * 0.86, 91.25); g.stroke();
}
