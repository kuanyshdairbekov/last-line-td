// Пустынная карта «Пустынный квартал»: городок из песчаника — деревянные ящики, бочки, пальмы,
// синие двойные двери, тоннель, мощёная дорога и нарисованные краской точки A и B. Плюс песчинка для позёмки.
import { G, INK, TAU, circ, ell, rr, fo, mkRnd } from './helpers';
import { W, H, CELL, ROWS, COLS, OBST } from '../../src/game/data';
import { segs, posAt, TOTAL } from '../../src/game/path';

const STONE = '#ecd3a0', STONE_TOP = '#f6e5bf', STONE_S = '#c99d63', STONE_D = '#a67a46';
const WOOD = '#c98a4a', WOOD_L = '#e0a868', WOOD_D = '#8a5629';
const BLUE = '#3f86d6', BLUE_L = '#6aa8ec', BLUE_D = '#285a9e';
const PAINT = '#e2552b';

// Привязано к пути карты desert (src/game/data.ts): двери стоят на клетках дороги, стены рядом — препятствия H/V.
const GATES: { c: number; r: number; horiz: boolean }[] = [
  { c: 10, r: 1, horiz: true },    // «длинные» двери в коридоре к точке A
  { c: 7, r: 3, horiz: false }     // двери в центре
];
const TUNNEL = { c: 3, r0: 3, r1: 6 };   // тоннель к точке B
const SITE_A = { x: 506, y: 284, x0: 404, y0: 244, x1: 548, y1: 316 };
const SITE_B = { x: 226, y: 232, x0: 170, y0: 170, x1: 276, y1: 276 };

export function desertBackground(g: G) {
  const rnd = mkRnd(37);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    g.fillStyle = (r + c) % 2 ? '#e8cd94' : '#eed5a0';
    g.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  const lg = g.createRadialGradient(W * 0.55, H * 0.25, 30, W * 0.55, H * 0.25, W * 0.75);
  lg.addColorStop(0, 'rgba(255,245,210,.4)'); lg.addColorStop(1, 'rgba(210,150,80,.18)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // песчаная рябь, камешки, сухая трава
  g.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = rnd() * W, y = rnd() * H, w = 6 + rnd() * 10;
    g.strokeStyle = rnd() > 0.4 ? 'rgba(190,140,80,.35)' : 'rgba(255,248,225,.55)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 2.4, x + w, y); g.stroke();
  }
  for (let i = 0; i < 140; i++) { g.fillStyle = rnd() > 0.5 ? '#c49a62' : '#f7e6c2'; ell(g, rnd() * W, rnd() * H, 0.8 + rnd() * 1.6, 0.6 + rnd()); }
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * H; g.strokeStyle = '#a39553'; g.lineWidth = 0.9;
    g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(x, y); g.lineTo(x + k * 1.4, y - 3 - (2 - Math.abs(k)) * 1.2); } g.stroke();
  }
  // мощёные площадки точек A и B
  plaza(g, SITE_A, rnd); plaza(g, SITE_B, rnd);

  // дорога из плит
  g.lineJoin = 'round'; g.lineCap = 'butt';
  const stroke = (w: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (let k = 0; k < segs.length; k++) { if (!k) g.moveTo(segs[k].x0, segs[k].y0); g.lineTo(segs[k].x1, segs[k].y1); }
    g.stroke();
  };
  stroke(CELL + 5, '#8b6437'); stroke(CELL - 1, '#c9a26a'); stroke(CELL - 7, '#d8b67d');
  g.lineCap = 'round';
  for (const s of segs) {   // швы между плитами: поперёк через 20 и продольный шов со сдвигом
    const nx = -Math.sin(s.ang), ny = Math.cos(s.ang), dx = Math.cos(s.ang), dy = Math.sin(s.ang);
    g.strokeStyle = 'rgba(139,100,55,.45)'; g.lineWidth = 1;
    for (let d = 10; d < s.len; d += 20) {
      const x = s.x0 + dx * d, y = s.y0 + dy * d, half = (d / 20) % 2 < 1 ? 1 : -1;
      g.beginPath(); g.moveTo(x + nx * 16 * half, y + ny * 16 * half); g.lineTo(x, y); g.stroke();
      g.beginPath(); g.moveTo(x + dx * 10 - nx * 16 * half, y + dy * 10 - ny * 16 * half); g.lineTo(x + dx * 10, y + dy * 10); g.stroke();
    }
    g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
  }
  for (let i = 0; i < 260; i++) {   // песок на плитах
    const p = posAt(rnd() * TOTAL), off = (rnd() - 0.5) * 30;
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,240,205,.8)' : 'rgba(176,130,75,.55)';
    ell(g, p.x - Math.sin(p.a) * off, p.y + Math.cos(p.a) * off, 0.8 + rnd() * 2.2, 0.6 + rnd() * 1.2);
  }

  tunnel(g);
  sprayLetter(g, 'A', SITE_A.x, SITE_A.y, -0.06, rnd);
  sprayLetter(g, 'B', SITE_B.x, SITE_B.y, 0.07, rnd);

  // препятствия и двери — сверху вниз, чтобы нижние перекрывали верхние
  const items: { y: number; draw: () => void }[] = [];
  OBST.forEach(o => {
    const x = o[1] * CELL + CELL / 2, y = o[2] * CELL + CELL / 2, t = o[0];
    items.push({ y, draw: () => {
      if (t === 'c') crates(g, x, y, o[1] + o[2]);
      else if (t === 'b') barrels(g, x, y);
      else if (t === 'p') palm(g, x, y, (o[1] * 7 + o[2]) % 3);
      else if (t === 'h') house(g, x, y + 3, (o[1] * 5 + o[2] * 3) % 4 < 2);
      else if (t === 'V') wallV(g, x, y);
      else wallH(g, x, y);
    } });
  });
  for (const gt of GATES) items.push({ y: gt.r * CELL + CELL / 2 + 0.5, draw: () => gate(g, gt.c * CELL + CELL / 2, gt.r * CELL + CELL / 2, gt.horiz) });
  items.sort((a, b) => a.y - b.y).forEach(it => it.draw());

  // тёплая виньетка
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, W * 0.64);
  vg.addColorStop(0, 'rgba(120,60,20,0)'); vg.addColorStop(1, 'rgba(120,60,20,.26)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

function plaza(g: G, a: { x0: number; y0: number; x1: number; y1: number }, rnd: () => number) {
  const cols = ['#e0c189', '#d9b97e', '#e6ca95', '#dcbd84'];
  g.save(); rr(g, a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0, 6); g.clip();
  for (let y = a.y0; y < a.y1; y += 18) for (let x = a.x0 - ((y / 18) % 2) * 9; x < a.x1; x += 18) {
    g.fillStyle = cols[Math.floor(rnd() * 4)]; g.fillRect(x, y, 18, 18);
    g.strokeStyle = 'rgba(140,100,55,.4)'; g.lineWidth = 0.8; g.strokeRect(x, y, 18, 18);
  }
  g.restore();
  rr(g, a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0, 6); g.strokeStyle = 'rgba(140,100,55,.55)'; g.lineWidth = 1.2; g.stroke();
}

/** Буква точки, нанесённая баллончиком: полупрозрачная краска, брызги и подтёки. */
function sprayLetter(g: G, ch: string, x: number, y: number, rot: number, rnd: () => number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.font = '900 50px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.globalAlpha = 0.28; g.fillStyle = '#7a2a10'; g.fillText(ch, 1.5, 2);
  g.globalAlpha = 0.78; g.fillStyle = PAINT; g.fillText(ch, 0, 0);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = 18 + rnd() * 14; circ(g, Math.cos(a) * d, Math.sin(a) * d * 0.9, 0.4 + rnd() * 0.9); }
  for (let i = 0; i < 3; i++) { const dx = -10 + i * 9 + rnd() * 3; g.fillRect(dx, 14, 1.4, 4 + rnd() * 6); }
  g.restore();
}

function shadow(g: G, x: number, y: number, w: number) { g.fillStyle = 'rgba(110,65,25,.26)'; ell(g, x + 2, y + 12, w, w * 0.36); }

/** Деревянный ящик: (bx, by) — середина нижнего края передней грани, s — размер. */
function crate(g: G, bx: number, by: number, s: number) {
  const x = bx - s / 2, y = by - s, d = s * 0.25;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - d); g.lineTo(x + s + d, y - d); g.lineTo(x + s, y); g.closePath(); fo(g, WOOD_L, 0.9);
  g.beginPath(); g.moveTo(x + s, y); g.lineTo(x + s + d, y - d); g.lineTo(x + s + d, by - d); g.lineTo(x + s, by); g.closePath(); fo(g, WOOD_D, 0.9);
  g.beginPath(); g.rect(x, y, s, s); fo(g, WOOD, 1);
  g.strokeStyle = WOOD_D; g.lineWidth = 1.3; g.lineCap = 'round';
  g.strokeRect(x + 1.8, y + 1.8, s - 3.6, s - 3.6);
  g.beginPath(); g.moveTo(x + 2.2, y + 2.2); g.lineTo(x + s - 2.2, y + s - 2.2); g.moveTo(x + s - 2.2, y + 2.2); g.lineTo(x + 2.2, y + s - 2.2); g.stroke();
  g.fillStyle = 'rgba(255,235,200,.35)'; g.fillRect(x + 1, y + 1, s - 2, 1.2);
}
function crates(g: G, x: number, y: number, v: number) {
  shadow(g, x, y, 16);
  if (v % 2) { crate(g, x - 6, y + 12, 15); crate(g, x + 8, y + 12, 12); crate(g, x - 4, y - 3, 12); }
  else { crate(g, x + 5, y + 12, 16); crate(g, x - 9, y + 12, 11); crate(g, x - 9, y + 1, 9); }
}
function barrel(g: G, bx: number, by: number, col: string, dark: string) {
  rr(g, bx - 5.5, by - 14, 11, 14, 2.5); fo(g, col, 1);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(bx - 3.5, by - 12.5, 2, 11);
  g.strokeStyle = dark; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx - 5.2, by - 10); g.lineTo(bx + 5.2, by - 10); g.moveTo(bx - 5.2, by - 4); g.lineTo(bx + 5.2, by - 4); g.stroke();
  g.beginPath(); g.ellipse(bx, by - 14, 5.5, 2, 0, 0, TAU); fo(g, dark, 0.8);
}
function barrels(g: G, x: number, y: number) {
  shadow(g, x, y, 13);
  barrel(g, x - 5, y + 9, '#4f8f5a', '#2f6238');
  barrel(g, x + 6, y + 12, '#d9773a', '#9c4b1d');
}
function palm(g: G, x: number, y: number, v: number) {
  shadow(g, x, y, 15);
  const lean = v === 0 ? 4 : v === 1 ? -3 : 1.5, tx = x + lean, ty = y - 16;
  // ствол из колец
  for (let i = 0; i <= 7; i++) {
    const t = i / 7, cx = x + lean * t * t, cy = y + 11 - 27 * t;
    g.beginPath(); g.ellipse(cx, cy, 3.1 - t * 0.6, 2.4, 0, 0, TAU); fo(g, i % 2 ? '#a5733f' : '#8f6034', 0.8);
  }
  g.fillStyle = '#6e4220'; circ(g, tx - 2, ty + 2.5, 1.9); circ(g, tx + 1.8, ty + 2.8, 1.9); circ(g, tx, ty + 4.2, 1.8);
  const leaves = [[-2.75, 17], [-2.1, 15], [-0.9, 14], [-0.3, 13], [-1.55, 12], [0.35, 16], [-3.4, 15]];
  for (const [a, len] of leaves) leaf(g, tx, ty, a + (v - 1) * 0.12, len);
}
function leaf(g: G, x: number, y: number, a: number, len: number) {
  g.save(); g.translate(x, y); g.rotate(a);
  const droop = Math.cos(a) > 0.2 || Math.cos(a) < -0.2 ? 5 : 2;
  g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -5, len, droop);
  g.quadraticCurveTo(len * 0.55, 2.5, 0, 0); g.closePath(); fo(g, '#53b05c', 0.9);
  g.strokeStyle = '#2f7d3f'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(1, -0.3); g.quadraticCurveTo(len * 0.5, -2.6, len - 1, droop - 0.5); g.stroke();
  g.strokeStyle = 'rgba(200,255,170,.5)'; g.beginPath();
  for (let i = 3; i < len - 2; i += 2.6) { g.moveTo(i, -1.2 - Math.sin(i / len * 3) * 1.6); g.lineTo(i + 1.4, -3.4 - Math.sin(i / len * 3) * 1.6); }
  g.stroke();
  g.restore();
}
/** Дом из песчаника с плоской крышей; dome — с куполом. */
function house(g: G, x: number, y: number, dome: boolean) {
  g.fillStyle = 'rgba(110,65,25,.26)'; ell(g, x + 3, y + 13, 18, 5);
  g.beginPath(); g.rect(x - 16, y - 16, 32, 9); fo(g, STONE_TOP, 1);   // крыша
  g.beginPath(); g.rect(x - 16, y - 7, 32, 19); fo(g, STONE, 1);       // фасад
  g.strokeStyle = 'rgba(166,122,70,.55)'; g.lineWidth = 0.8;
  g.beginPath(); for (const yy of [y - 2, y + 3, y + 8]) { g.moveTo(x - 15, yy); g.lineTo(x + 15, yy); } g.stroke();
  g.fillStyle = STONE_S; g.fillRect(x - 16, y - 8.5, 32, 1.6);
  if (dome) {
    g.beginPath(); g.arc(x + 6, y - 15, 6.5, Math.PI, 0); g.closePath(); fo(g, '#f1dcae', 1);
    g.fillStyle = 'rgba(255,255,255,.4)'; ell(g, x + 4, y - 18, 1.6, 2.2);
  } else {
    g.beginPath(); g.rect(x - 12, y - 14, 7, 4); fo(g, '#7b5a3a', 0.8);    // люк
  }
  // арочная синяя дверь и окно
  g.beginPath(); g.moveTo(x - 9, y + 12); g.lineTo(x - 9, y + 1); g.arc(x - 5, y + 1, 4, Math.PI, 0); g.lineTo(x - 1, y + 12); g.closePath(); fo(g, BLUE, 0.9);
  g.strokeStyle = BLUE_D; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 5, y - 2.5); g.lineTo(x - 5, y + 12); g.stroke();
  g.beginPath(); g.rect(x + 4, y - 3, 7, 6); fo(g, '#5b3d2a', 0.9);
  g.strokeStyle = WOOD_L; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 7.5, y - 3); g.lineTo(x + 7.5, y + 3); g.stroke();
  // полосатый навес
  g.beginPath(); g.moveTo(x + 2.5, y - 5); g.lineTo(x + 12.5, y - 5); g.lineTo(x + 13.5, y - 1.5); g.lineTo(x + 1.5, y - 1.5); g.closePath(); fo(g, '#f4f0e6', 0.8);
  g.fillStyle = '#d64545'; for (let i = 0; i < 3; i++) g.fillRect(x + 3.4 + i * 3.6, y - 4.6, 1.8, 2.9);
}
/** Стена вдоль оси Y (сверху вниз через всю клетку). */
function wallV(g: G, x: number, y: number) {
  g.fillStyle = 'rgba(110,65,25,.22)'; g.fillRect(x + 7, y - 18, 4, 38);
  g.beginPath(); g.rect(x - 7, y - 20, 14, 33); fo(g, STONE_TOP, 1);
  g.beginPath(); g.rect(x - 7, y + 13, 14, 7); fo(g, STONE_S, 1);
  g.strokeStyle = 'rgba(166,122,70,.6)'; g.lineWidth = 0.8;
  g.beginPath(); for (let yy = y - 14; yy < y + 12; yy += 7) { g.moveTo(x - 6, yy); g.lineTo(x + 6, yy); } g.stroke();
  g.strokeStyle = STONE_D; g.beginPath(); g.moveTo(x, y + 13); g.lineTo(x, y + 20); g.stroke();
}
/** Стена вдоль оси X (на всю ширину клетки). */
function wallH(g: G, x: number, y: number) {
  g.fillStyle = 'rgba(110,65,25,.24)'; ell(g, x + 2, y + 12, 22, 4);
  g.beginPath(); g.rect(x - 20, y - 12, 40, 7); fo(g, STONE_TOP, 1);
  g.beginPath(); g.rect(x - 20, y - 5, 40, 16); fo(g, STONE, 1);
  g.strokeStyle = 'rgba(166,122,70,.6)'; g.lineWidth = 0.8; g.beginPath();
  for (let i = 0; i < 2; i++) {
    const yy = y - 5 + 5.3 * (i + 1); g.moveTo(x - 19, yy); g.lineTo(x + 19, yy);
  }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    const xx = x - 20 + 10 * k + (r % 2 ? 5 : 10), y0 = y - 5 + 5.3 * r;
    if (xx < x + 19) { g.moveTo(xx, y0); g.lineTo(xx, y0 + 5.3); }
  }
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 19, y - 11, 38, 1.4);
}
/** Синие двойные двери, распахнутые по ходу движения. horiz — дорога идёт по оси X. */
function gate(g: G, x: number, y: number, horiz: boolean) {
  const leaf = (pts: number[][]) => {
    g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); fo(g, BLUE, 1);
    g.strokeStyle = BLUE_D; g.lineWidth = 0.7; g.beginPath();
    for (const t of [0.33, 0.66]) { g.moveTo(pts[0][0] + (pts[3][0] - pts[0][0]) * t, pts[0][1] + (pts[3][1] - pts[0][1]) * t); g.lineTo(pts[1][0] + (pts[2][0] - pts[1][0]) * t, pts[1][1] + (pts[2][1] - pts[1][1]) * t); }
    g.stroke();
    g.fillStyle = BLUE_L; g.fillRect(Math.min(pts[1][0], pts[2][0]) + 1, Math.min(pts[1][1], pts[2][1]) + 1, 2, 1.2);
    g.fillStyle = '#ffd36a'; circ(g, (pts[2][0] + pts[3][0]) / 2 - (horiz ? 2 : 0), (pts[2][1] + pts[3][1]) / 2, 0.9);
  };
  if (horiz) {
    // петли у стен над и под дорогой, створки распахнуты на восток вдоль краёв дороги
    const top = y - CELL / 2 + 1, bot = y + CELL / 2 - 1, hx = x - 6;
    leaf([[hx, top + 1], [hx, top - 13], [hx + 17, top - 9], [hx + 17, top + 5]]);
    leaf([[hx, bot], [hx, bot - 14], [hx + 17, bot - 10], [hx + 17, bot + 4]]);
    g.beginPath(); g.rect(hx - 4, top - 14, 5, 16); fo(g, STONE_S, 0.9);
    g.beginPath(); g.rect(hx - 4, bot - 15, 5, 17); fo(g, STONE_S, 0.9);
  } else {
    // петли у стен слева и справа, створки распахнуты на север (враги идут вверх)
    const l = x - CELL / 2 + 1, r = x + CELL / 2 - 1, hy = y + 3;
    leaf([[l, hy + 2], [l, hy - 12], [l + 10, hy - 28], [l + 10, hy - 14]]);
    leaf([[r, hy + 2], [r, hy - 12], [r - 10, hy - 28], [r - 10, hy - 14]]);
    g.beginPath(); g.rect(l - 4, hy - 16, 5, 19); fo(g, STONE_S, 0.9);
    g.beginPath(); g.rect(r - 1, hy - 16, 5, 19); fo(g, STONE_S, 0.9);
  }
}
/** Тоннель: тёмный пол, стены по краям, балки перекрытия, арки на входах и фонари. */
function tunnel(g: G) {
  const x0 = TUNNEL.c * CELL, x1 = x0 + CELL, y0 = TUNNEL.r0 * CELL - 4, y1 = (TUNNEL.r1 + 1) * CELL + 4, cx = (x0 + x1) / 2;
  g.fillStyle = 'rgba(60,32,14,.38)'; g.fillRect(x0 + 2, y0, CELL - 4, y1 - y0);
  for (let yy = y0 + 10; yy < y1 - 6; yy += 24) {
    g.beginPath(); g.rect(x0 - 3, yy, CELL + 6, 4); fo(g, WOOD_D, 0.8);
    g.fillStyle = 'rgba(255,220,160,.25)'; g.fillRect(x0 - 2, yy + 0.6, CELL + 4, 1);
  }
  for (const wx of [x0 - 7, x1 - 1]) {
    g.beginPath(); g.rect(wx, y0, 8, y1 - y0); fo(g, STONE_S, 1);
    g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(wx + 1, y0 + 1, 2, y1 - y0 - 2);
    g.strokeStyle = 'rgba(120,80,40,.5)'; g.lineWidth = 0.7; g.beginPath();
    for (let yy = y0 + 8; yy < y1; yy += 9) { g.moveTo(wx + 1, yy); g.lineTo(wx + 7, yy); } g.stroke();
  }
  for (const [lx, ly] of [[x0 - 3, y0 + 52], [x1 + 3, y0 + 116]]) {   // фонари
    const gl = g.createRadialGradient(lx, ly, 0.5, lx, ly, 12); gl.addColorStop(0, 'rgba(255,220,120,.75)'); gl.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gl; circ(g, lx, ly, 12); g.fillStyle = '#fff1b8'; circ(g, lx, ly, 1.8);
  }
  for (const ay of [y0, y1]) {   // арки входов
    g.lineCap = 'butt';
    g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(cx, ay + 4, CELL / 2 + 3, Math.PI, 0); g.stroke();
    g.strokeStyle = STONE; g.lineWidth = 7; g.beginPath(); g.arc(cx, ay + 4, CELL / 2 + 3, Math.PI, 0); g.stroke();
    g.strokeStyle = 'rgba(166,122,70,.7)'; g.lineWidth = 0.8;
    for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * (CELL / 2 - 0.5), ay + 4 + Math.sin(a) * (CELL / 2 - 0.5)); g.lineTo(cx + Math.cos(a) * (CELL / 2 + 6.5), ay + 4 + Math.sin(a) * (CELL / 2 + 6.5)); g.stroke(); }
  }
}

/** Песчинка позёмки. */
export function dust(g: G) {
  g.fillStyle = 'rgba(150,95,45,.55)'; ell(g, 0.3, 0.4, 3, 1.7);
  g.fillStyle = 'rgba(255,248,228,.95)'; ell(g, 0, 0, 2.6, 1.3);
  g.fillStyle = '#ffffff'; circ(g, -0.8, -0.3, 0.7);
}
