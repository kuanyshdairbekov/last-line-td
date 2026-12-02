// Новогодняя карта: праздничные аксессуары героинь и врагов, Фея гирлянды, снеговик и снежок,
// зимний фон, снег на замке, снежинки и ёлочный шар-снаряд.
import { G, INK, TAU, circ, ell, rr, fo, star4, face, eye, mkRnd } from './helpers';
import type { TowerType, EnemyType } from '../../src/game/data';
import { W, H, CELL, ROWS, COLS, OBST, FORT, ENEMY, ENEMY_LIFT } from '../../src/game/data';
import { segs, posAt, TOTAL } from '../../src/game/path';
import { KEEP } from './world';

const RED = '#e8344a', RED_D = '#b81f37', GREEN = '#2f9e5a', GREEN_D = '#1f6e3f';

/** Колпак Санты: (x, y) — середина опушки, w — ширина опушки, tilt — наклон. */
export function santaHat(g: G, x: number, y: number, w: number, tilt = -0.25) {
  const h = w * 0.95;
  g.save(); g.translate(x, y); g.rotate(tilt);
  g.beginPath(); g.moveTo(-w / 2 + 1, 0);
  g.quadraticCurveTo(-w * 0.25, -h * 0.85, w * 0.08, -h);
  g.quadraticCurveTo(w * 0.55, -h * 0.98, w * 0.8, -h * 0.52);
  g.quadraticCurveTo(w * 0.32, -h * 0.62, w / 2 - 1, 0); g.closePath(); fo(g, RED, 0.9);
  g.fillStyle = 'rgba(255,255,255,.25)'; ell(g, -w * 0.12, -h * 0.55, w * 0.1, h * 0.22);
  g.beginPath(); g.arc(w * 0.8, -h * 0.52, w * 0.14, 0, TAU); fo(g, '#ffffff', 0.8);
  rr(g, -w / 2, -w * 0.13, w, w * 0.28, w * 0.14); fo(g, '#ffffff', 0.9);
  g.restore();
}
/** Полосатый шарф на шее: (x, y) — центр, w — ширина. Хвост свисает влево (назад). */
export function scarf(g: G, x: number, y: number, w: number) {
  g.save(); g.translate(x, y);
  g.save(); g.translate(-w * 0.3, 0.6); g.rotate(0.35);
  rr(g, -1.6, 0, 3.4, w * 0.55, 1.2); fo(g, RED, 0.8);
  g.fillStyle = '#ffffff'; g.fillRect(-1.6, w * 0.18, 3.4, 1); g.fillRect(-1.6, w * 0.36, 3.4, 1);
  g.restore();
  rr(g, -w / 2, -1.7, w, 3.4, 1.6); fo(g, RED, 0.8);
  g.fillStyle = '#ffffff'; for (let i = -1; i <= 1; i++) g.fillRect(i * w * 0.28 - 0.5, -1.6, 1, 3.2);
  g.restore();
}
/** Веточка остролиста с ягодами. */
export function holly(g: G, x: number, y: number, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const a of [-0.6, 0.6]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -3.2, 1.6, 3.4, 0, 0, TAU); fo(g, GREEN, 0.6); g.restore(); }
  g.fillStyle = RED; circ(g, -0.9, 0.2, 1.2); circ(g, 1, 0.4, 1.2); g.fillStyle = '#ffd0d6'; circ(g, -1.2, -0.2, 0.4);
  g.restore();
}

// ---------- праздничные аксессуары героинь (голова у всех неподвижна — одна картинка на героиню) ----------
export function towerFestive(g: G, type: TowerType) {
  if (type === 'arrow') { scarf(g, 0, -2.6, 9); santaHat(g, 0.4, -15.2, 15, -0.28); }
  else if (type === 'cannon') {
    // ведьма: шляпа становится новогодней — красный конус с опушкой и помпоном
    g.beginPath(); g.moveTo(-7.4, -14); g.quadraticCurveTo(-3, -22, -4, -28.5); g.quadraticCurveTo(3, -22, 7.4, -14); g.closePath(); fo(g, RED, 1);
    g.beginPath(); g.ellipse(0, -14, 11.4, 3.4, 0, 0, TAU); fo(g, '#ffffff', 1);
    g.beginPath(); g.arc(-4, -28.8, 2.4, 0, TAU); fo(g, '#ffffff', 0.8);
    holly(g, 4.5, -16.5, 0.9);
  } else if (type === 'frost') { scarf(g, 0, -2.6, 9); holly(g, -5.6, -15.2, 1); }
  else if (type === 'sniper') { scarf(g, 0, -2.4, 10); santaHat(g, 0.2, -15.6, 11, 0.2); }
  else { holly(g, 5.6, -15.4, 0.9); }
}

// ---------- Фея гирлянды ----------
export function garlandBody(g: G, l: number, tm: number, col: string) {
  const SK = '#ffeede', H1 = '#ffe39a', sw = Math.sin(tm * 2.4) * 1.2;
  // крылышки феи
  for (const sd of [-1, 1]) {
    g.save(); g.scale(sd, 1); g.translate(3, -4); g.rotate(-0.5 + Math.sin(tm * 6) * 0.12);
    g.beginPath(); g.ellipse(7, -2, 8, 4.2, -0.4, 0, TAU); g.fillStyle = 'rgba(210,255,240,.75)'; g.fill(); g.strokeStyle = '#7fd6b4'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.ellipse(5, 3.4, 5, 2.6, 0.4, 0, TAU); g.fillStyle = 'rgba(210,255,240,.6)'; g.fill(); g.stroke();
    g.restore();
  }
  // косы
  g.beginPath(); g.moveTo(-6, -13); g.bezierCurveTo(-11, -6 + sw, -10, 2, -7, 5); g.lineTo(7, 5); g.bezierCurveTo(10, 2, 11, -6 - sw, 6, -13); g.closePath(); fo(g, '#f2c85a', 1);
  g.beginPath(); g.rect(-3.4, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(0.6, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(-4.2, 8.4, 3.8, 2.4); fo(g, RED, 0.8);
  g.beginPath(); g.rect(0.4, 8.4, 3.8, 2.4); fo(g, RED, 0.8);
  // платье-ёлочка
  g.beginPath(); g.moveTo(0, -4); g.lineTo(8.6, 7); g.lineTo(-8.6, 7); g.closePath(); fo(g, GREEN, 1);
  g.beginPath(); g.moveTo(-8.6, 7); g.lineTo(8.6, 7); g.lineTo(8, 5); g.lineTo(-8, 5); g.closePath(); fo(g, '#ffffff', 0.7);
  // гирлянда на платье: лампочки разных цветов
  g.strokeStyle = '#3a5a3a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(0, 3, 6, 1); g.moveTo(-7, 4); g.quadraticCurveTo(0, 6.5, 7.4, 4); g.stroke();
  const bulbs = ['#ff4a5f', '#ffd84a', '#5fd0ff', '#ff9ef0'];
  [[-4, 1], [0, 2.4], [4, 1.8], [-5.6, 4.6], [-1.6, 5.6], [2.4, 5.6], [6, 4.6]].forEach((p, i) => {
    const on = 0.6 + 0.4 * Math.sin(tm * 4 + i * 1.7);
    g.fillStyle = bulbs[i % 4]; g.globalAlpha = on; circ(g, p[0], p[1], 1.1); g.globalAlpha = 1;
  });
  face(g, 0, -9.5, 7, SK, '#3fb07a', 1, 1, function () {
    g.beginPath(); g.arc(0, -9.5, 7.6, 3.2, 6.2);
    g.lineTo(5.4, -8.8); g.lineTo(3.6, -10.8); g.lineTo(2, -7.8); g.lineTo(0, -10.6); g.lineTo(-2, -7.8); g.lineTo(-3.6, -10.8); g.lineTo(-5.4, -8.8);
    g.closePath(); fo(g, H1, 1);
  });
  // звезда на макушке (крупнее с уровнем)
  g.fillStyle = '#ffd84a'; star4(g, 0, -18.4, 3 + l * 0.4); g.strokeStyle = INK; g.lineWidth = 0.6; g.stroke();
  g.fillStyle = '#fffbe0'; circ(g, 0, -18.4, 0.9);
  if (l >= 1) { g.fillStyle = col; star4(g, -6, -14.6, 1.8); }
}
export function garlandWeapon(g: G, l: number, rc: number) {
  const SK = '#ffeede';
  g.translate(-rc * 2, 0);
  g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, 0); g.stroke();
  g.strokeStyle = SK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, 0); g.stroke();
  // палочка-леденец
  g.strokeStyle = INK; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-2, 0); g.lineTo(15, 0); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-2, 0); g.lineTo(15, 0); g.stroke();
  g.strokeStyle = RED; g.lineWidth = 1.8; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(-2, 0); g.lineTo(15, 0); g.stroke(); g.setLineDash([]);
  // ёлочный шар на конце
  const R = (3.6 + l * 0.5) * (1 - rc * 0.3);
  const og = g.createRadialGradient(18, 0, 0.5, 18, 0, R * 2.6); og.addColorStop(0, 'rgba(255,240,160,.9)'); og.addColorStop(1, 'rgba(255,220,80,0)');
  g.fillStyle = og; circ(g, 18, 0, R * 2.6);
  bauble(g, 18.5, 0, R, '#ffd84a');
}
function bauble(g: G, x: number, y: number, r: number, col: string) {
  g.beginPath(); g.rect(x - r * 0.35, y - r - 1.6, r * 0.7, 1.8); fo(g, '#c9b27a', 0.6);
  g.beginPath(); g.arc(x, y, r, 0, TAU);
  const gr = g.createRadialGradient(x - r * 0.4, y - r * 0.4, 0.3, x, y, r); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, col); gr.addColorStop(1, shade(col));
  fo(g, gr, 0.8);
}
function shade(c: string) { return c === '#ffd84a' ? '#c98f1a' : c === RED ? RED_D : c === '#5fd0ff' ? '#2a86b8' : '#8a4ab0'; }

// ---------- снеговик и снежок ----------
export function snowmanBody(g: G, st: number, tm: number) {
  // ручки-веточки
  g.strokeStyle = '#6a4228'; g.lineWidth = 1.4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-5, -2); g.lineTo(-10, -6 + st); g.moveTo(-8.6, -4.6 + st * 0.7); g.lineTo(-10.6, -3.4 + st); g.stroke();
  g.beginPath(); g.moveTo(5, -2); g.lineTo(10.5, -5 - st); g.moveTo(9, -4.4 - st * 0.7); g.lineTo(11, -7 - st); g.stroke();
  g.beginPath(); g.ellipse(0, 3.4, 7.6, 6.4, 0, 0, TAU); fo(g, '#f6fbff', 1);
  g.fillStyle = 'rgba(140,175,220,.35)'; ell(g, 2.4, 6, 4.6, 2.6);
  g.beginPath(); g.ellipse(0, -4.6, 5.6, 5, 0, 0, TAU); fo(g, '#ffffff', 1);
  g.fillStyle = INK; circ(g, 0, 1.4, 0.8); circ(g, 0, 4.2, 0.8);
  // голова
  g.beginPath(); g.arc(0, -11.4, 4.6, 0, TAU); fo(g, '#ffffff', 1);
  g.fillStyle = INK; ell(g, -1.6, -12.2, 0.8, 1.1); ell(g, 1.8, -12.2, 0.8, 1.1);
  g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2.8, -14.2); g.lineTo(-0.8, -13.4); g.moveTo(2.8, -14.2); g.lineTo(0.8, -13.4); g.stroke();
  g.beginPath(); g.moveTo(0, -11.4); g.lineTo(6.4, -10.6); g.lineTo(0, -10); g.closePath(); fo(g, '#ff8a2a', 0.7);
  g.beginPath(); g.arc(0, -9.2, 1.6, 0.3, 2.8); g.stroke();
  scarf(g, 0, -7.2, 9.4);
  // ведро на голове
  g.beginPath(); g.moveTo(-4, -15); g.lineTo(4, -15); g.lineTo(3, -20.4); g.lineTo(-3, -20.4); g.closePath(); fo(g, '#5a7fb0', 0.9);
  g.beginPath(); g.rect(-4.6, -15.6, 9.2, 1.6); fo(g, '#46689a', 0.7);
  void tm;
}
export function snowballBody(g: G, st: number) {
  g.beginPath(); g.rect(-3 + st * 1.4, 3.4, 2.2, 2.4); fo(g, '#7a8fb0', 0.7);
  g.beginPath(); g.rect(0.8 - st * 1.4, 3.4, 2.2, 2.4); fo(g, '#7a8fb0', 0.7);
  g.beginPath(); g.arc(0, -0.6, 5.4, 0, TAU); fo(g, '#ffffff', 1);
  g.fillStyle = 'rgba(140,175,220,.4)'; ell(g, 1.6, 1.6, 3, 1.8);
  g.fillStyle = 'rgba(200,220,245,.9)'; circ(g, -2.6, -3, 0.9); circ(g, 2.8, -2.6, 0.7);
  eye(g, -1.8, -1.2, '#3a7fd0', 0.55, 0.6); eye(g, 1.9, -1.2, '#3a7fd0', 0.55, 0.6);
  g.strokeStyle = INK; g.lineWidth = 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3.2, -3.6); g.lineTo(-0.8, -2.8); g.moveTo(3.2, -3.6); g.lineTo(0.8, -2.8); g.stroke();
}

// ---------- праздничные аксессуары врагов (тот же сдвиг и масштаб, что и у кадра тела) ----------
const EFEST: Partial<Record<EnemyType, (g: G) => void>> = {
  grunt: g => santaHat(g, 0, -9.8, 12, -0.3),
  runner: g => santaHat(g, 0.8, -11.6, 11, -0.2),
  flyer: g => santaHat(g, 0, -10.8, 11, 0.25),
  healer: g => { santaHat(g, 0.4, -13.8, 12.5, 0.2); },
  knight: g => { scarf(g, 0, -3.4, 11); holly(g, 4.8, -13.6, 0.8); },
  tank: g => { santaHat(g, 0, -11.8, 10.5, -0.2); scarf(g, 0, -3, 12); },
  ram: g => santaHat(g, 0, -12.4, 9.6, 0.15),
  boss: g => { santaHat(g, 0, -16.6, 10.5, -0.25); scarf(g, 0, -3.4, 12); }
};
export const hasEnemyFestive = (ty: EnemyType) => !!EFEST[ty];
/** Только аксессуары, в тех же координатах, что enemyFrame (без тени). */
export function enemyFestive(g: G, ty: EnemyType, st: number, tm: number) {
  const r = ENEMY[ty].r, k = r / 8, lift = ENEMY_LIFT[ty];
  const bob = lift ? Math.sin(tm * 5) * 1.6 : Math.abs(st) * 1.4;
  g.save(); g.translate(0, -lift - bob * k); g.scale(k, k);
  EFEST[ty]?.(g);
  g.restore();
}

// ---------- зимняя карта ----------
export function winterBackground(g: G) {
  const rnd = mkRnd(23);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    g.fillStyle = (r + c) % 2 ? '#e6eff9' : '#eef5fc';
    g.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  const lg = g.createRadialGradient(W * 0.5, H * 0.35, 40, W * 0.5, H * 0.35, W * 0.75);
  lg.addColorStop(0, 'rgba(255,255,255,.35)'); lg.addColorStop(1, 'rgba(150,180,230,.25)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // сугробы и искры на снегу
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(170,195,230,.35)'; ell(g, rnd() * W, rnd() * H, 6 + rnd() * 10, 1.6 + rnd() * 1.6); }
  for (let i = 0; i < 160; i++) { g.fillStyle = rnd() > 0.5 ? '#ffffff' : '#cfe3ff'; star4(g, rnd() * W, rnd() * H, 0.8 + rnd() * 1.2); }
  for (let i = 0; i < 70; i++) {   // травинки из-под снега
    const px = rnd() * W, py = rnd() * H; g.strokeStyle = '#7fa08a'; g.lineWidth = 0.9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - 1, py - 3); g.moveTo(px + 1.5, py); g.lineTo(px + 2.4, py - 2.6); g.stroke();
  }
  // утоптанная снежная дорога
  g.lineJoin = 'round'; g.lineCap = 'butt';
  const stroke = (w: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (let k = 0; k < segs.length; k++) { if (!k) g.moveTo(segs[k].x0, segs[k].y0); g.lineTo(segs[k].x1, segs[k].y1); }
    g.stroke();
  };
  stroke(CELL + 5, '#7d93b8'); stroke(CELL - 1, '#c3d5ec'); stroke(CELL - 9, '#d9e6f6');
  g.setLineDash([5, 11]); stroke(2, '#aebfd8'); g.setLineDash([]);
  for (let i = 0; i < 160; i++) {   // следы
    const p = posAt(rnd() * TOTAL), off = (rnd() - 0.5) * 22;
    g.fillStyle = 'rgba(120,145,190,.35)';
    ell(g, p.x - Math.sin(p.a) * off, p.y + Math.cos(p.a) * off, 1.4, 2.2);
  }
  // гирлянда-огоньки вдоль кромки дороги (по краю каждого отрезка)
  const bulbs = ['#ff4a5f', '#ffd84a', '#5fd0ff', '#7ee07a'];
  let bi = 0;
  for (const s of segs) {
    const n = Math.floor(s.len / 26);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t, nx = -Math.sin(s.ang), ny = Math.cos(s.ang);
      const side = (bi % 2 ? 1 : -1) * (CELL / 2 + 1);
      const col = bulbs[bi++ % 4], bx = x + nx * side, by = y + ny * side;
      const gl = g.createRadialGradient(bx, by, 0.3, bx, by, 5); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gl; circ(g, bx, by, 5); g.fillStyle = col; circ(g, bx, by, 1.5);
    }
  }
  OBST.forEach(o => {
    const x = o[1] * CELL + CELL / 2, y = o[2] * CELL + CELL / 2;
    if (o[0] === 'f' || o[0] === 'x') { g.save(); g.translate(x, y + 1); g.scale(1.25, 1.25); fir(g, 0, 0, o[0] === 'x'); g.restore(); }
    else if (o[0] === 's') decoSnowman(g, x, y);
    else if (o[0] === 'g') gifts(g, x, y);
    else iceRock(g, x, y);
  });
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, W * 0.64);
  vg.addColorStop(0, 'rgba(40,60,120,0)'); vg.addColorStop(1, 'rgba(40,60,120,.28)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
function shadow(g: G, x: number, y: number, w: number) { g.fillStyle = 'rgba(40,60,110,.22)'; ell(g, x + 2, y + 12, w, w * 0.38); }
function fir(g: G, x: number, y: number, dressed: boolean) {
  shadow(g, x, y, 15);
  g.beginPath(); g.rect(x - 2.6, y + 7, 5.2, 6); fo(g, '#7a5443', 1);
  const tiers = [[14, 8, 12], [11.5, 0, 10], [8.5, -8, 9]];
  for (const [hw, by, hh] of tiers) {
    g.beginPath(); g.moveTo(x - hw, y + by + 1); g.lineTo(x, y + by - hh); g.lineTo(x + hw, y + by + 1); g.closePath(); fo(g, GREEN_D, 1.1);
    // снег на ветках
    g.beginPath(); g.moveTo(x - hw * 0.8, y + by - hh * 0.25); g.quadraticCurveTo(x, y + by - hh * 0.75, x + hw * 0.8, y + by - hh * 0.25);
    g.quadraticCurveTo(x + hw * 0.4, y + by - hh * 0.05, x, y + by - hh * 0.35); g.quadraticCurveTo(x - hw * 0.4, y + by - hh * 0.05, x - hw * 0.8, y + by - hh * 0.25); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
  }
  g.fillStyle = '#ffffff'; ell(g, x, y - 16.6, 2.6, 1.6);
  if (dressed) {
    const cols = [RED, '#ffd84a', '#5fd0ff', '#b46cff'];
    [[-7, 6], [5, 5], [-3, 0], [6, -2], [-5, -6], [2, -8], [-1, 4]].forEach((p, i) => bauble(g, x + p[0], y + p[1], 1.9, cols[i % 4]));
    g.fillStyle = '#ffd84a'; star4(g, x, y - 19, 4); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke();
  }
}
function decoSnowman(g: G, x: number, y: number) {
  shadow(g, x, y, 12);
  g.save(); g.translate(x, y + 2); g.scale(1.25, 1.25); snowmanBody(g, 0, 0); g.restore();
}
function gifts(g: G, x: number, y: number) {
  shadow(g, x, y, 15);
  const box = (bx: number, by: number, w: number, h: number, col: string, rib: string) => {
    g.beginPath(); g.rect(bx - w / 2, by - h, w, h); fo(g, col, 1);
    g.fillStyle = rib; g.fillRect(bx - 1.2, by - h, 2.4, h); g.fillRect(bx - w / 2, by - h * 0.55, w, 2.2);
    g.beginPath(); g.ellipse(bx - 2.4, by - h - 1.4, 2.4, 1.4, -0.4, 0, TAU); g.ellipse(bx + 2.4, by - h - 1.4, 2.4, 1.4, 0.4, 0, TAU); fo(g, rib, 0.7);
  };
  box(x - 5, y + 11, 13, 12, RED, '#ffd84a');
  box(x + 7, y + 11, 10, 9, '#3fa0e0', '#ffffff');
  box(x + 1, y + 1, 9, 8, GREEN, RED);
}
function iceRock(g: G, x: number, y: number) {
  shadow(g, x, y, 14);
  g.beginPath(); g.moveTo(x - 13, y + 7); g.lineTo(x - 9, y - 6); g.lineTo(x - 2, y - 13); g.lineTo(x + 6, y - 9); g.lineTo(x + 12, y - 2); g.lineTo(x + 13, y + 7); g.closePath(); fo(g, '#9fc6ec', 1.2);
  g.beginPath(); g.moveTo(x - 9, y - 6); g.lineTo(x - 2, y - 13); g.lineTo(x + 1, y - 3); g.closePath(); g.fillStyle = '#d6ecff'; g.fill();
  g.beginPath(); g.moveTo(x - 10, y - 4); g.quadraticCurveTo(x - 2, y - 15, x + 9, y - 5); g.quadraticCurveTo(x, y - 9, x - 10, y - 4); g.fillStyle = '#ffffff'; g.fill();
  g.fillStyle = '#ffffff'; star4(g, x + 6, y + 1, 2);
}

/** Снежные шапки и гирлянда поверх замка (замок рисуется кадрами fort_N). */
export function fortSnow(g: G) {
  const x0 = FORT.x0, y0 = FORT.y0, x1 = FORT.x1, y1 = FORT.y1;
  const TC = [[x0 + 13, y0 + 13], [x0 + 13, y1 - 13], [x1 - 13, y0 + 13], [x1 - 13, y1 - 13]];
  g.fillStyle = 'rgba(255,255,255,.95)';
  for (const [cx, cy] of TC) { g.beginPath(); g.moveTo(cx - 9, cy - 3); g.quadraticCurveTo(cx, cy - 15, cx + 9, cy - 3); g.quadraticCurveTo(cx, cy - 7, cx - 9, cy - 3); g.fill(); }
  const kx = KEEP.x, ky = KEEP.y;
  g.beginPath(); g.moveTo(kx - 20, ky - 4); g.quadraticCurveTo(kx, ky - 30, kx + 20, ky - 4); g.quadraticCurveTo(kx, ky - 13, kx - 20, ky - 4); g.fill();
  // снег по верху стены
  rr(g, x0 - 4, y0 - 6, x1 - x0 + 8, 4, 2); g.fill();
  // гирлянда по стенам
  const bulbs = ['#ff4a5f', '#ffd84a', '#5fd0ff', '#7ee07a'];
  g.strokeStyle = 'rgba(42,26,61,.6)'; g.lineWidth = 0.6;
  const n = 9;
  g.beginPath(); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; g.lineTo(x, y0 + 1 + (i % 2) * 3); } g.stroke();
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + 2 + (i % 2) * 3; g.fillStyle = bulbs[i % 4]; circ(g, x, y, 1.4); }
  // венок на воротах
  const gy = FORT.gy;
  g.strokeStyle = GREEN_D; g.lineWidth = 3; g.beginPath(); g.arc(x0 + 4, gy - 10, 4.2, 0, TAU); g.stroke();
  g.strokeStyle = GREEN; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = RED; circ(g, x0 + 1.6, gy - 13, 0.9); circ(g, x0 + 7, gy - 8, 0.9); circ(g, x0 + 4, gy - 5.6, 1.2);
}
export function snowflake(g: G) {
  g.fillStyle = 'rgba(255,255,255,.95)'; circ(g, 0, 0, 1.6);
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.7; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = i * 1.047; g.beginPath(); g.moveTo(Math.cos(a) * -3.4, Math.sin(a) * -3.4); g.lineTo(Math.cos(a) * 3.4, Math.sin(a) * 3.4); g.stroke(); }
}
export function projBauble(g: G) {
  const gl = g.createRadialGradient(0, 0, 0.5, 0, 0, 9); gl.addColorStop(0, 'rgba(255,240,150,.95)'); gl.addColorStop(1, 'rgba(255,220,80,0)');
  g.fillStyle = gl; circ(g, 0, 0, 9);
  g.fillStyle = '#fffbe0'; star4(g, 0, 0, 5);
  bauble(g, 0, 0.6, 3, '#ffd84a');
}
