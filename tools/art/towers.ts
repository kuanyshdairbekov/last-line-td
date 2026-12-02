// Героини, разобранные на слои для спрайтов:
//   base   — тень и платформа (+ индикатор уровня)
//   glow   — белое свечение платформы (тонируется цветом героини)
//   rune   — рунный круг под ногами (вращается кадрами)
//   body   — сама героиня без оружия (idle-анимация кадрами), смотрит вправо
//   weapon — оружие, нарисованное под углом 0; в игре вращается вокруг точки (0,-2)
//   crystal— кристалл Снежной девы
import { G, INK, TAU, circ, ell, fo, star4, runeCircle, face, ribbonBow } from './helpers';
import type { TowerType } from '../../src/game/data';
import { TOWERS } from '../../src/game/data';
import { garlandBody, garlandWeapon } from './xmas';

export const TOP_Y: Record<TowerType, number> = { cannon: -29, arrow: -18, frost: -23, sniper: -24, garland: -22 };

export function towerBase(g: G, type: TowerType, l: number) {
  const col = TOWERS[type].color;
  g.fillStyle = 'rgba(40,20,70,.3)'; ell(g, 2, 13.5, 17, 6.5);
  g.beginPath(); g.ellipse(0, 11, 15, 6.4, 0, 0, TAU); fo(g, '#9d93c6', 1);
  g.beginPath(); g.ellipse(0, 9.2, 15, 6.4, 0, 0, TAU); fo(g, '#efe9fb', 1);
  for (let i = 0; i < 4; i++) { g.fillStyle = i <= l ? col : '#3a2f5c'; g.beginPath(); g.arc(-9 + i * 6, 21.5, 1.8, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke(); }
}
export function towerGlow(g: G) {
  const gl = g.createRadialGradient(0, 9, 1, 0, 9, 15); gl.addColorStop(0, '#ffffff'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.beginPath(); g.ellipse(0, 9.2, 14, 6, 0, 0, TAU); g.fill();
}
export function towerRune(g: G, rot: number) {
  g.save(); g.translate(0, 9.2); g.scale(1, 0.45); runeCircle(g, 0, 0, 13, rot, '#ffffff', 1); g.restore();
}

function wingsBack(g: G, col: string, tm: number) {
  const fl = Math.sin(tm * 3) * 0.12;
  for (let sd = -1; sd <= 1; sd += 2) {
    g.save(); g.scale(sd, 1); g.translate(3, -5);
    for (let k = 0; k < 4; k++) {
      g.save(); g.rotate(-0.35 - k * 0.3 + fl);
      g.beginPath(); g.ellipse(9, 0, 10.5 - k * 1.4, 2.7, 0, 0, TAU);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.strokeStyle = col; g.lineWidth = 1.2; g.stroke();
      g.restore();
    }
    g.restore();
  }
}
function halo(g: G, topY: number) {
  g.strokeStyle = '#ffd36a'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, topY - 3, 7.5, 2.3, 0, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.6; g.stroke();
}

// ---------- Лучница ----------
function archerBody(g: G, l: number, tm: number, col: string) {
  const fc = 1, sw = Math.sin(tm * 3) * 1.6, SK = '#ffe4d2', H1 = '#ff9ec7';
  g.beginPath(); g.moveTo(-fc * 4, -14); g.bezierCurveTo(-fc * 15, -15 + sw, -fc * 16, -3 + sw, -fc * 10, 4);
  g.bezierCurveTo(-fc * 11, -4, -fc * 8, -8, -fc * 4, -8); g.closePath(); fo(g, H1, 1);
  g.beginPath(); g.rect(-3.6, 5, 2.8, 4.4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(0.8, 5, 2.8, 4.4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(-4.2, 8.2, 3.8, 2.4); fo(g, '#ff7fb2', 0.8);
  g.beginPath(); g.rect(0.4, 8.2, 3.8, 2.4); fo(g, '#ff7fb2', 0.8);
  g.beginPath(); g.moveTo(-4.4, -3); g.lineTo(4.4, -3); g.lineTo(7.8, 6.2); g.lineTo(-7.8, 6.2); g.closePath(); fo(g, '#fff6fb', 1);
  g.beginPath(); g.moveTo(-6.4, 2); g.lineTo(6.4, 2); g.lineTo(8.4, 6.6); g.lineTo(-8.4, 6.6); g.closePath(); fo(g, col, 0.9);
  ribbonBow(g, 0, -1.6, l >= 2 ? '#ffd36a' : '#ff5fa0', 0.9);
  face(g, 0, -9.5, 7, SK, '#ff5fa0', fc, 1, function () {
    g.beginPath(); g.arc(0, -9.5, 7.6, 3.2, 6.2);
    g.lineTo(5.2, -9.5); g.lineTo(3.4, -11); g.lineTo(2, -7.8); g.lineTo(0.2, -10.6); g.lineTo(-1.6, -7.8); g.lineTo(-3.4, -11); g.lineTo(-5.2, -9.5);
    g.closePath(); fo(g, H1, 1);
  });
  if (l >= 1) ribbonBow(g, -fc * 5.8, -15.8, col, 1);
  if (l >= 2) { g.beginPath(); g.moveTo(0, -18.2); g.lineTo(1.7, -16.4); g.lineTo(0, -14.6); g.lineTo(-1.7, -16.4); g.closePath(); fo(g, '#ffd36a', 0.7); }
}
function archerWeapon(g: G, l: number, rc: number, col: string) {
  const SK = '#ffe4d2';
  g.translate(-rc * 2, 0);
  g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(7, 0); g.stroke();
  g.strokeStyle = SK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(7, 0); g.stroke();
  const bow = () => { g.beginPath(); g.moveTo(5, -11); g.quadraticCurveTo(14, 0, 5, 11); };
  bow(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  bow(); g.strokeStyle = l >= 2 ? '#ffd36a' : '#ff7fb2'; g.lineWidth = 2.2; g.stroke();
  const sx = 7 - (1 - rc) * 5.5;
  g.strokeStyle = '#ffffff'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(5, -11); g.lineTo(sx, 0); g.lineTo(5, 11); g.stroke();
  if (rc < 0.6) {
    (l >= 2 ? [-2.6, 2.6] : [0]).forEach(function (oy) {
      g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(sx, oy); g.lineTo(sx + 16, oy); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx, oy); g.lineTo(sx + 16, oy); g.stroke();
      g.beginPath(); g.moveTo(sx + 15, oy - 2.8); g.lineTo(sx + 21, oy); g.lineTo(sx + 15, oy + 2.8); g.lineTo(sx + 16.6, oy); g.closePath(); fo(g, col, 0.8);
      g.fillStyle = col; g.beginPath(); g.moveTo(sx, oy); g.lineTo(sx - 2.4, oy - 2); g.lineTo(sx + 1.6, oy); g.lineTo(sx - 2.4, oy + 2); g.closePath(); g.fill();
    });
  }
}

// ---------- Ведьма огня ----------
function witchBody(g: G, l: number, tm: number) {
  const fc = 1, SK = '#ffe4d2', H1 = '#ff7a45', sw = Math.sin(tm * 2) * 1.2;
  g.beginPath(); g.moveTo(-6.5, -14); g.bezierCurveTo(-13, -8 + sw, -12, 2, -8, 6); g.lineTo(8, 6); g.bezierCurveTo(12, 2, 13, -8 - sw, 6.5, -14); g.closePath(); fo(g, '#e8632f', 1);
  g.beginPath(); g.rect(-3.6, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(0.8, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(-4.4, 8.4, 4, 2.4); fo(g, '#3a1840', 0.8);
  g.beginPath(); g.rect(0.4, 8.4, 4, 2.4); fo(g, '#3a1840', 0.8);
  g.beginPath(); g.moveTo(-4.4, -3); g.lineTo(4.4, -3); g.lineTo(8.4, 6.8); g.lineTo(-8.4, 6.8); g.closePath(); fo(g, '#5b2a5e', 1);
  g.beginPath(); g.moveTo(-7.4, 4.2); g.lineTo(7.4, 4.2); g.lineTo(8.4, 6.8); g.lineTo(-8.4, 6.8); g.closePath(); fo(g, '#ff4a4a', 0.8);
  g.beginPath(); g.rect(-4.4, 0.4, 8.8, 1.8); fo(g, '#ffd36a', 0.7);
  g.beginPath(); g.ellipse(0, -3, 4.8, 1.7, 0, 0, TAU); fo(g, '#ffffff', 0.8);
  face(g, 0, -9.5, 7, SK, '#ff7a30', fc, 1, function () {
    g.beginPath(); g.arc(0, -9.5, 7.6, 3.2, 6.2);
    g.lineTo(5.4, -9); g.lineTo(3.2, -11); g.lineTo(2.2, -7.6); g.lineTo(0, -10.4); g.lineTo(-2, -7.8); g.lineTo(-3.6, -11); g.lineTo(-5.4, -9);
    g.closePath(); fo(g, H1, 1);
  });
  g.beginPath(); g.moveTo(-7.4, -14); g.quadraticCurveTo(-3, -22, -fc * 4, -28.5); g.quadraticCurveTo(3, -22, 7.4, -14); g.closePath(); fo(g, '#5a2250', 1);
  g.beginPath(); g.ellipse(0, -14, 11.4, 3.4, 0, 0, TAU); fo(g, '#3a1840', 1);
  g.beginPath(); g.moveTo(-7, -15.4); g.lineTo(7, -15.4); g.lineTo(6.6, -18); g.lineTo(-6.6, -18); g.closePath(); fo(g, l >= 2 ? '#ffd36a' : '#ff4a4a', 0.8);
  g.fillStyle = '#ffd36a'; star4(g, fc * 2.8, -16.7, 2.2);
}
function witchWeapon(g: G, l: number, rc: number) {
  const SK = '#ffe4d2';
  g.translate(-rc * 3, 0);
  g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, 0); g.stroke();
  g.strokeStyle = SK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, 0); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-4, 0); g.lineTo(19, 0); g.stroke();
  g.strokeStyle = '#a0683a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, 0); g.lineTo(19, 0); g.stroke();
  g.beginPath(); g.rect(15.4, -2.2, 2.2, 4.4); fo(g, '#ffd36a', 0.7);
  g.translate(22.5, 0);
  const R = (4.2 + l * 0.8) * (1 - rc * 0.5);
  const og = g.createRadialGradient(0, 0, 0.5, 0, 0, R * 2.4);
  og.addColorStop(0, 'rgba(255,255,230,1)'); og.addColorStop(0.3, 'rgba(255,190,70,.95)'); og.addColorStop(0.55, 'rgba(255,100,50,.55)'); og.addColorStop(1, 'rgba(255,60,40,0)');
  g.fillStyle = og; circ(g, 0, 0, R * 2.4);
  g.fillStyle = '#fff3c0'; circ(g, 0, 0, R * 0.55);
  g.fillStyle = '#ffd36a';
  for (let q = 0; q < 3; q++) { const an = q * 2.094 + 0.5; star4(g, Math.cos(an) * R * 1.5, Math.sin(an) * R * 1.5, 1.6); }
}

// ---------- Снежная дева ----------
function frostBody(g: G, l: number, tm: number, col: string) {
  const fc = 1, SK = '#ffeee6', H1 = '#cfeeff', sw = Math.sin(tm * 2) * 2;
  g.beginPath(); g.moveTo(-6, -14); g.bezierCurveTo(-13, -8 + sw, -12, 4, -9, 9); g.lineTo(9, 9); g.bezierCurveTo(12, 4, 13, -8 - sw, 6, -14); g.closePath(); fo(g, '#a7dcff', 1);
  g.beginPath(); g.rect(-3.4, 6, 2.8, 3.6); fo(g, SK, 0.8);
  g.beginPath(); g.rect(0.6, 6, 2.8, 3.6); fo(g, SK, 0.8);
  g.beginPath(); g.moveTo(-4.4, -3); g.lineTo(4.4, -3); g.lineTo(8, 7); g.lineTo(-8, 7); g.closePath(); fo(g, '#f1fbff', 1);
  g.beginPath(); g.moveTo(-6.2, 3.4); g.lineTo(6.2, 3.4); g.lineTo(8, 7); g.lineTo(-8, 7); g.closePath(); fo(g, '#8fd6ff', 0.8);
  for (let q = -2; q <= 2; q++) { g.beginPath(); g.arc(q * 2, -3 + Math.abs(q) * 0.3, 1.8, 0, TAU); fo(g, '#ffffff', 0.6); }
  face(g, 0, -9.5, 7, SK, '#4fb6ff', fc, 1, function () {
    g.beginPath(); g.arc(0, -9.5, 7.6, 3.2, 6.2);
    g.lineTo(5.4, -8.6); g.lineTo(3.8, -11); g.lineTo(2.2, -7.8); g.lineTo(0, -10.8); g.lineTo(-2.2, -7.8); g.lineTo(-3.8, -11); g.lineTo(-5.4, -8.6);
    g.closePath(); fo(g, H1, 1);
  });
  [[-4.4, -16.2, 3.2], [0, -16.6, 5.4], [4.4, -16.2, 3.2]].forEach(function (c) {
    g.beginPath(); g.moveTo(c[0] - 1.7, -15.6); g.lineTo(c[0], -15.6 - c[2] - 1.4); g.lineTo(c[0] + 1.7, -15.6); g.closePath(); fo(g, '#eaffff', 0.7);
  });
  if (l >= 1) { g.fillStyle = col; star4(g, -fc * 6, -14.4, 2.2); }
  // рука, тянущаяся к кристаллу (сам кристалл — отдельный спрайт)
  const cx = fc * 13, cy = frostCrystalY(tm);
  g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(fc * 2.6, -2); g.lineTo(cx - fc * 4, cy + 3); g.stroke();
  g.strokeStyle = SK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(fc * 2.6, -2); g.lineTo(cx - fc * 4, cy + 3); g.stroke();
}
export function frostCrystalY(tm: number) { return -8 + Math.sin(tm * 3) * 1.5; }
export function frostCrystal(g: G) {
  g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) { g.rotate(1.0472); g.beginPath(); g.moveTo(-6.4, 0); g.lineTo(6.4, 0); g.stroke(); }
  g.strokeStyle = '#d9f6ff'; g.lineWidth = 1.5;
  for (let k = 0; k < 3; k++) { g.rotate(1.0472); g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(3.4, 0); g.lineTo(5.2, -2); g.moveTo(3.4, 0); g.lineTo(5.2, 2); g.moveTo(-3.4, 0); g.lineTo(-5.2, -2); g.moveTo(-3.4, 0); g.lineTo(-5.2, 2); g.stroke(); }
  g.beginPath(); for (let k = 0; k < 6; k++) { const ha = k * 1.0472; g.lineTo(Math.cos(ha) * 2.6, Math.sin(ha) * 2.6); } g.closePath(); fo(g, '#ffffff', 0.7);
}
export function frostCrystalGlow(g: G) {
  const gl = g.createRadialGradient(0, 0, 1, 0, 0, 11); gl.addColorStop(0, 'rgba(180,235,255,1)'); gl.addColorStop(1, 'rgba(127,216,255,0)');
  g.fillStyle = gl; circ(g, 0, 0, 11);
}

// ---------- Кицунэ ----------
function foxBody(g: G, l: number, tm: number) {
  const fc = 1, SK = '#ffe9dc', H1 = '#e5d8ff', n = Math.min(4, l + 1);
  for (let j = 0; j < n; j++) {
    const th = Math.PI + (j - (n - 1) / 2) * 0.5 * fc + Math.sin(tm * 2 + j) * 0.1;
    g.save(); g.translate(-fc * 2, 3); g.rotate(th);
    g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(8, -9, 17, -7, 21, 0); g.bezierCurveTo(17, 7, 8, 9, 0, 3); g.closePath(); fo(g, '#ffb347', 1);
    g.beginPath(); g.moveTo(14.4, -5.4); g.bezierCurveTo(17, -5, 19.6, -3, 21, 0); g.bezierCurveTo(19.6, 3, 17, 5, 14.4, 5.4); g.bezierCurveTo(16.4, 2, 16.4, -2, 14.4, -5.4); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    g.restore();
  }
  g.beginPath(); g.rect(-3.6, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(0.8, 5.5, 2.8, 4); fo(g, SK, 0.8);
  g.beginPath(); g.rect(-4.4, 8.4, 4, 2.4); fo(g, '#3a2a5a', 0.8);
  g.beginPath(); g.rect(0.4, 8.4, 4, 2.4); fo(g, '#3a2a5a', 0.8);
  g.beginPath(); g.moveTo(-4.4, -3); g.lineTo(4.4, -3); g.lineTo(5.4, 2.4); g.lineTo(-5.4, 2.4); g.closePath(); fo(g, '#ffffff', 1);
  g.beginPath(); g.moveTo(-5.4, 2); g.lineTo(5.4, 2); g.lineTo(8.2, 7); g.lineTo(-8.2, 7); g.closePath(); fo(g, '#8a5fe0', 1);
  g.beginPath(); g.rect(-5.4, 1.2, 10.8, 2.2); fo(g, '#ff4a6a', 0.7);
  g.beginPath(); g.moveTo(-6.6, -14); g.lineTo(-5.8, -23.4); g.lineTo(-1, -16.4); g.closePath(); fo(g, '#ffb347', 1);
  g.beginPath(); g.moveTo(6.6, -14); g.lineTo(5.8, -23.4); g.lineTo(1, -16.4); g.closePath(); fo(g, '#ffb347', 1);
  g.fillStyle = '#ff9ec7'; g.beginPath(); g.moveTo(-5.6, -15.4); g.lineTo(-5.2, -20.6); g.lineTo(-2.4, -16.6); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(5.6, -15.4); g.lineTo(5.2, -20.6); g.lineTo(2.4, -16.6); g.closePath(); g.fill();
  face(g, 0, -9.5, 7, SK, '#ffc928', fc, 1, function () {
    g.beginPath(); g.arc(0, -9.5, 7.6, 3.2, 6.2);
    g.lineTo(5.4, -8.8); g.lineTo(3.4, -10.6); g.lineTo(2, -7.6); g.lineTo(0, -10.4); g.lineTo(-2, -7.6); g.lineTo(-3.4, -10.6); g.lineTo(-5.4, -8.8);
    g.closePath(); fo(g, H1, 1);
  });
  g.save(); g.translate(fc * 6, -14.6); g.rotate(fc * 0.3);
  g.beginPath(); g.ellipse(0, 0, 3, 3.6, 0, 0, TAU); fo(g, '#ffffff', 0.8);
  g.strokeStyle = '#ff4a4a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1.6, -1); g.lineTo(-0.6, 0.6); g.moveTo(1.6, -1); g.lineTo(0.6, 0.6); g.stroke();
  g.restore();
}
function foxWeapon(g: G, l: number, rc: number, col: string) {
  const SK = '#ffe9dc';
  g.translate(-rc * 3, 0);
  g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(5, 0); g.stroke();
  g.strokeStyle = SK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(5, 0); g.stroke();
  const bl = 24 + l * 2;
  g.beginPath(); g.moveTo(-9, -2); g.lineTo(-2, -2.5); g.lineTo(-2, 2.5); g.lineTo(-9, 3.6); g.closePath(); fo(g, '#4b2f7a', 0.9);
  g.beginPath(); g.rect(-2, -2.3, 12, 4.6); fo(g, '#2d2146', 0.9);
  g.fillStyle = '#ffd36a'; g.fillRect(1, -2.3, 1.2, 4.6); g.fillRect(6, -2.3, 1.2, 4.6);
  g.beginPath(); g.rect(10, -1.3, bl - 10, 2.6); fo(g, '#8c82b0', 0.8);
  g.beginPath(); g.rect(bl - 2.6, -2.2, 2.6, 4.4); fo(g, col, 0.8);
  g.beginPath(); g.rect(1, -6, 9, 3.2); fo(g, '#2d2146', 0.8);
  g.beginPath(); g.arc(10.4, -4.4, 1.9, 0, TAU); fo(g, '#7fe0ff', 0.7);
  g.fillStyle = '#ffffff'; circ(g, 9.8, -5, 0.6);
  g.fillStyle = col; star4(g, bl + 3.4, 0, 2.4 + rc * 2.4);
}

/** Тело героини (смотрит вправо) с крыльями и нимбом уровня. */
export function towerBody(g: G, type: TowerType, l: number, tm: number) {
  const col = TOWERS[type].color;
  if (l >= 3) wingsBack(g, col, tm);
  if (type === 'arrow') archerBody(g, l, tm, col);
  else if (type === 'cannon') witchBody(g, l, tm);
  else if (type === 'frost') frostBody(g, l, tm, col);
  else if (type === 'garland') garlandBody(g, l, tm, col);
  else foxBody(g, l, tm);
  if (l >= 2) halo(g, TOP_Y[type]);
}
/** Оружие под углом 0; начало координат — точка вращения. */
export function towerWeapon(g: G, type: TowerType, l: number, rc: number) {
  const col = TOWERS[type].color;
  if (type === 'arrow') archerWeapon(g, l, rc, col);
  else if (type === 'cannon') witchWeapon(g, l, rc);
  else if (type === 'sniper') foxWeapon(g, l, rc, col);
  else if (type === 'garland') garlandWeapon(g, l, rc);
}
export const WEAPON_PIVOT_Y = -2;
export const RECOIL_STEPS = [0, 0.45, 0.9];

/** Полная героиня (для иконок интерфейса). */
export function towerFull(g: G, type: TowerType, l: number, a: number, tm: number) {
  const col = TOWERS[type].color;
  towerBase(g, type, l);
  g.save(); g.globalAlpha = 0.25;
  const gl = g.createRadialGradient(0, 9, 1, 0, 9, 15); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.beginPath(); g.ellipse(0, 9.2, 14, 6, 0, 0, TAU); g.fill(); g.restore();
  g.save(); g.globalAlpha = 0.7; towerRuneColored(g, tm * 0.7, col); g.restore();
  towerBody(g, type, l, tm);
  if (type === 'frost') {
    const cy = frostCrystalY(tm);
    g.save(); g.translate(13, cy); g.globalAlpha = 0.6; frostCrystalGlow(g); g.globalAlpha = 1; g.rotate(tm * 0.9); frostCrystal(g); g.restore();
  } else {
    g.save(); g.translate(0, WEAPON_PIVOT_Y); g.rotate(a); towerWeapon(g, type, l, 0); g.restore();
  }
}
function towerRuneColored(g: G, rot: number, col: string) {
  g.save(); g.translate(0, 9.2); g.scale(1, 0.45); runeCircle(g, 0, 0, 13, rot, col, 1); g.restore();
}
