// Пустынная карта: «отряд налётчиков» — свои облики врагов (характеристики те же, меняются вид и имя).
// Оригинальные персонажи в духе боевиков из шутеров: балаклавы, банданы, противогаз, разгрузки, дрон, багги.
// Система координат та же, что у enemies.ts: смотрит вправо, масштаб r/8 уже применён, ноги около y = 8.5.
import { G, INK, TAU, circ, ell, rr, fo, eye, face } from './helpers';
import type { EnemyType } from '../../src/game/data';
import { ENEMY, ENEMY_LIFT } from '../../src/game/data';

const OLIVE = '#7d8450', OLIVE_D = '#565b38', KHAKI = '#c8ad78', KHAKI_D = '#9a7f50', MASK = '#34343e', MASK_L = '#4a4a56';
const SKIN = '#f1d2b4', BOOT = '#2c2a2e', GUN = '#3a3d46', GUN_D = '#25272d', WOOD = '#a5683a', RED = '#c8423a';

function legs(g: G, st: number, pants: string, w = 2.8, h = 4.4) {
  g.beginPath(); g.rect(-3.4 + st * 1.6, 4, w, h); fo(g, pants, 0.8);
  g.beginPath(); g.rect(0.8 - st * 1.6, 4, w, h); fo(g, pants, 0.8);
  g.beginPath(); g.rect(-3.8 + st * 1.6, 7.2, w + 1, 1.8); fo(g, BOOT, 0.7);
  g.beginPath(); g.rect(0.4 - st * 1.6, 7.2, w + 1, 1.8); fo(g, BOOT, 0.7);
}
/** Автомат: начало координат — рукоять, ствол смотрит по +x. */
function rifle(g: G, s = 1) {
  g.save(); g.scale(s, s);
  g.beginPath(); g.moveTo(-6, -1.6); g.lineTo(0, -1.4); g.lineTo(0, 1.2); g.lineTo(-6, 2.2); g.closePath(); fo(g, WOOD, 0.8);   // приклад
  g.beginPath(); g.rect(0, -1.8, 9, 3.2); fo(g, GUN, 0.8);                                                                    // ствольная коробка
  g.beginPath(); g.rect(9, -1.4, 5, 2.6); fo(g, WOOD, 0.8);                                                                   // цевьё
  g.beginPath(); g.rect(14, -0.7, 5.5, 1.3); fo(g, GUN_D, 0.7);                                                               // ствол
  g.beginPath(); g.moveTo(5, 1.4); g.lineTo(7.6, 1.4); g.quadraticCurveTo(9.4, 4, 9, 6.8); g.lineTo(6.6, 6.6); g.quadraticCurveTo(6.8, 4, 5, 1.4); g.closePath(); fo(g, '#b5652e', 0.8);   // магазин-рожок
  g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0.6, -1.4, 8, 0.8);
  g.restore();
}
/** Голова в балаклаве: тёмный шар, прорезь для глаз, вязка. */
function balaclava(g: G, cx: number, cy: number, r: number, eyeCol: string, col = MASK) {
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); fo(g, col, 1);
  g.strokeStyle = MASK_L; g.lineWidth = 0.6; g.beginPath();
  for (let a = -2.6; a <= -0.5; a += 0.42) { g.moveTo(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35); g.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); }
  g.stroke();
  g.beginPath(); g.ellipse(cx + r * 0.14, cy + r * 0.02, r * 0.74, r * 0.38, 0, 0, TAU); fo(g, SKIN, 0.8);
  eye(g, cx - r * 0.2, cy, eyeCol, r * 0.12, 0.6); eye(g, cx + r * 0.5, cy, eyeCol, r * 0.12, 0.6);
  g.strokeStyle = INK; g.lineWidth = 1; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - r * 0.55, cy - r * 0.42); g.lineTo(cx - r * 0.02, cy - r * 0.3); g.moveTo(cx + r * 0.85, cy - r * 0.42); g.lineTo(cx + r * 0.3, cy - r * 0.3); g.stroke();
}
function vest(g: G, x: number, y: number, w: number, h: number, col: string) {
  rr(g, x, y, w, h, 1.6); fo(g, col, 0.9);
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let i = 0; i < 3; i++) g.fillRect(x + 1 + i * (w - 2) / 3, y + h * 0.45, (w - 2) / 3 - 0.8, h * 0.42);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 1, y + 0.8, w - 2, 0.9);
}

function body(g: G, ty: EnemyType, st: number, tm: number) {
  if (ty === 'grunt') {
    // Боевик: балаклава, оливковая куртка, разгрузка, автомат
    legs(g, st, '#4f5340');
    rr(g, -5, -3.2, 10, 8.2, 2.6); fo(g, OLIVE, 1);
    vest(g, -4.2, -2.2, 8.4, 5.6, OLIVE_D);
    g.save(); g.translate(2.4, 1.4); g.rotate(-0.2 + st * 0.08); rifle(g, 0.85); g.restore();
    g.fillStyle = SKIN; circ(g, 3, 1.6, 1.4); circ(g, 9.6, 0.6, 1.3);
    balaclava(g, 0.4, -7.6, 6.4, '#5fae4a');
  } else if (ty === 'runner') {
    // Налётчица: кепка козырьком назад, бандана на лице, жёлтая толстовка, нож
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-9, -2 + i * 3.6); g.lineTo(-17 - Math.abs(st) * 4, -2 + i * 3.6); g.stroke(); }
    g.save(); g.translate(-1, 3.5); g.rotate(st * 0.9); g.beginPath(); g.rect(-1.5, 0, 3, 5); fo(g, '#33415e', 0.8); g.beginPath(); g.rect(-1.9, 4, 3.8, 1.8); fo(g, '#f4f4f4', 0.6); g.restore();
    g.save(); g.translate(1, 3.5); g.rotate(-st * 0.9); g.beginPath(); g.rect(-1.5, 0, 3, 5); fo(g, '#33415e', 0.8); g.beginPath(); g.rect(-1.9, 4, 3.8, 1.8); fo(g, '#f4f4f4', 0.6); g.restore();
    g.save(); g.rotate(0.25); g.beginPath(); g.ellipse(0, 0.5, 4.2, 5, 0, 0, TAU); fo(g, '#e8b43a', 1);
    g.strokeStyle = '#b8862a'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-1, -4); g.lineTo(-1, 5); g.stroke(); g.restore();
    // хвост волос
    g.beginPath(); g.moveTo(-4, -9); g.quadraticCurveTo(-10, -8 + st * 2, -12, -3 + st * 2); g.quadraticCurveTo(-8, -6, -4, -5.4); g.closePath(); fo(g, '#6a3c24', 0.8);
    // рука с ножом
    g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, -1); g.lineTo(7, 2 + st); g.stroke();
    g.strokeStyle = '#e8b43a'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, -1); g.lineTo(7, 2 + st); g.stroke();
    g.beginPath(); g.moveTo(7, 1.2 + st); g.lineTo(13, 0.2 + st); g.lineTo(8, 3 + st); g.closePath(); fo(g, '#dfe6f5', 0.7);
    // голова: волосы, глаза, бандана
    face(g, 0.8, -6.8, 5.8, SKIN, '#3a9fe0', 1, 0.8, function () {
      g.beginPath(); g.arc(0.8, -6.8, 6.2, 3.2, 6.2); g.lineTo(5.6, -6.6); g.lineTo(3.4, -8.4); g.lineTo(1.4, -6.8); g.lineTo(-0.6, -8.6); g.lineTo(-3, -6.4); g.lineTo(-5, -6.2); g.closePath(); fo(g, '#6a3c24', 1);
    });
    g.beginPath(); g.moveTo(-5, -5); g.lineTo(6.6, -5); g.lineTo(6, -2.2); g.quadraticCurveTo(1, 0, -4.6, -2.4); g.closePath(); fo(g, RED, 0.8);
    g.fillStyle = '#ffffff'; circ(g, -2, -3.6, 0.5); circ(g, 1, -2.9, 0.5); circ(g, 3.8, -3.8, 0.5); circ(g, 0, -4.3, 0.4);
    // кепка козырьком назад
    g.beginPath(); g.arc(0.8, -9.6, 5.6, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); fo(g, '#2f5fa8', 0.9);
    g.beginPath(); g.moveTo(-4.4, -10); g.lineTo(-9.6, -9); g.lineTo(-9.2, -7.8); g.lineTo(-4.2, -8.4); g.closePath(); fo(g, '#244a85', 0.8);
  } else if (ty === 'flyer') {
    // Дрон-разведчик: квадрокоптер с глазом-камерой
    for (const [rx, ry] of [[-9, -7], [9, -7], [-6, -9.4], [6, -9.4]]) {
      g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -3); g.lineTo(rx, ry); g.stroke();
      g.strokeStyle = '#5b6272'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -3); g.lineTo(rx, ry); g.stroke();
      g.beginPath(); g.rect(rx - 1.2, ry - 1.6, 2.4, 1.8); fo(g, GUN_D, 0.6);
      const sp = Math.abs(Math.cos(tm * 30 + rx));
      g.fillStyle = 'rgba(220,235,255,.55)'; ell(g, rx, ry - 1.8, 2 + sp * 4.2, 0.9);
      g.strokeStyle = 'rgba(42,26,61,.5)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(rx, ry - 1.8, 2 + sp * 4.2, 0.9, 0, 0, TAU); g.stroke();
    }
    g.strokeStyle = '#3a3d46'; g.lineWidth = 1; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-4, 2.4); g.lineTo(-5, 6.4); g.lineTo(-1.6, 6.4); g.moveTo(4, 2.4); g.lineTo(5, 6.4); g.lineTo(1.6, 6.4); g.stroke();
    rr(g, -6.4, -5, 12.8, 8, 3); fo(g, '#c9a86a', 1);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-5.4, 0.6, 10.8, 1.6);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-4.6, -4.2, 7, 1);
    // глаз-камера
    g.beginPath(); g.arc(2.6, -0.8, 3.2, 0, TAU); fo(g, GUN_D, 0.9);
    g.fillStyle = '#ff4a4a'; circ(g, 3, -0.8, 1.9); g.fillStyle = '#ffd0d0'; circ(g, 2.3, -1.6, 0.7); g.fillStyle = '#ffffff'; circ(g, 3.6, 0, 0.35);
    // антенна с мигающим огоньком
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-3, -5); g.lineTo(-4.4, -10.4); g.stroke();
    const on = 0.5 + 0.5 * Math.sin(tm * 6);
    g.fillStyle = `rgba(255,80,80,${0.4 + on * 0.6})`; circ(g, -4.4, -10.8, 1.2);
  } else if (ty === 'healer') {
    // Медик: кепка, медицинская маска, рюкзак с крестом, зелёная колба
    legs(g, st, '#5a5466');
    rr(g, -9, -4.6, 5.4, 8.6, 1.6); fo(g, '#e8e2d4', 0.9);   // рюкзак
    g.fillStyle = RED; g.fillRect(-7.2, -1.8, 1.8, 4.6); g.fillRect(-8.6, -0.4, 4.6, 1.8);
    rr(g, -4.8, -3.4, 9.6, 8.4, 2.6); fo(g, '#8a7fa0', 1);
    g.beginPath(); g.rect(-4.6, -1.8, 9.2, 2.2); fo(g, '#ffffff', 0.7);   // повязка медика
    g.fillStyle = RED; g.fillRect(-0.7, -1.6, 1.4, 1.8); g.fillRect(-1.5, -1.2, 3, 1);
    // шприц-посох
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, 0); g.lineTo(9, -9); g.stroke();
    g.strokeStyle = '#dfe6f5'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(3, 0); g.lineTo(9, -9); g.stroke();
    g.strokeStyle = '#7ee07a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, -3); g.lineTo(7.6, -7); g.stroke();
    const ob = Math.sin(tm * 4);
    const og = g.createRadialGradient(-9.5, -11 + ob * 1.5, 0.5, -9.5, -11 + ob * 1.5, 6); og.addColorStop(0, 'rgba(200,255,190,1)'); og.addColorStop(1, 'rgba(120,230,110,0)');
    g.fillStyle = og; circ(g, -9.5, -11 + ob * 1.5, 6); g.fillStyle = '#e6ffd8'; circ(g, -9.5, -11 + ob * 1.5, 1.8);
    face(g, 0, -8.4, 6.4, SKIN, '#46d17a', 1, 0.95, function () {
      g.beginPath(); g.arc(0, -8.4, 7, 3.2, 6.2); g.lineTo(5.4, -7.6); g.lineTo(3, -9.6); g.lineTo(1.4, -7.4); g.lineTo(-1, -9.6); g.lineTo(-3.4, -7.4); g.lineTo(-5.6, -7.6); g.closePath(); fo(g, '#2a2236', 1);
    });
    g.beginPath(); g.moveTo(-4.6, -5.6); g.lineTo(4.8, -5.6); g.quadraticCurveTo(4.4, -2, 0, -1.8); g.quadraticCurveTo(-4.2, -2, -4.6, -5.6); g.closePath(); fo(g, '#bfe6f0', 0.8);   // маска
    g.strokeStyle = '#8fb8c6'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-3.6, -4.4); g.lineTo(3.8, -4.4); g.moveTo(-3, -3.2); g.lineTo(3.2, -3.2); g.stroke();
    g.beginPath(); g.arc(0, -11.2, 6.2, Math.PI * 1.04, Math.PI * 1.96); g.closePath(); fo(g, '#5d6d3e', 0.9);   // кепка
    g.beginPath(); g.moveTo(4, -11.6); g.lineTo(9.4, -10.8); g.lineTo(9, -9.6); g.lineTo(4, -10); g.closePath(); fo(g, '#4a5732', 0.8);
  } else if (ty === 'knight') {
    // Штурмовик: шлем с оранжевыми очками, бронежилет, ростовой щит
    legs(g, st, '#3e4234', 3.2, 4.6);
    rr(g, -6, -4, 12, 9.4, 2.4); fo(g, '#4c5240', 1.1);
    vest(g, -5.2, -3, 10.4, 7, '#3a3f30');
    g.beginPath(); g.rect(-8.6, -4.4, 3.6, 5); fo(g, '#3a3f30', 0.9);   // наплечник
    face(g, 0, -8.8, 6.4, SKIN, '#7a4a2a', 1, 0.9, null);
    g.beginPath(); g.moveTo(-4.8, -5.6); g.lineTo(5.6, -5.6); g.lineTo(5, -2.6); g.lineTo(-4.4, -2.6); g.closePath(); fo(g, MASK, 0.8);   // нижняя маска
    g.beginPath(); g.arc(0, -10, 7.4, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(7.6, -8.4); g.lineTo(-7.6, -8.4); g.closePath(); fo(g, '#6a6f58', 1.1);   // шлем
    g.fillStyle = 'rgba(255,255,255,.25)'; ell(g, -2.6, -14.2, 2.4, 1);
    rr(g, -5.6, -11.4, 12, 3.6, 1.6); fo(g, GUN_D, 0.8);   // очки
    g.fillStyle = '#ff9a3a'; rr(g, -4.6, -10.8, 4.6, 2.4, 1); g.fill(); rr(g, 0.8, -10.8, 4.6, 2.4, 1); g.fill();
    g.fillStyle = '#ffe0b0'; g.fillRect(-3.8, -10.4, 1.4, 0.8); g.fillRect(1.6, -10.4, 1.4, 0.8);
    // щит
    g.save(); g.translate(7.8, 0); g.rotate(-0.08 + st * 0.05);
    rr(g, -2.6, -11, 6.2, 19, 2); fo(g, '#7a8296', 1.1);
    g.fillStyle = 'rgba(160,220,255,.55)'; g.fillRect(-1.4, -8.6, 3.8, 2.4);
    g.strokeStyle = 'rgba(42,26,61,.45)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-2, -2); g.lineTo(3, -2); g.moveTo(-2, 3); g.lineTo(3, 3); g.stroke();
    g.fillStyle = '#ffd36a'; circ(g, 0.5, 0.4, 0.9);
    g.restore();
  } else if (ty === 'tank') {
    // Подрывник: противогаз, комбинезон, рюкзак-заряд с мигающим огоньком
    const gp = 0.5 + 0.5 * Math.sin(tm * 4);
    g.beginPath(); g.rect(-4.8, 4, 4, 4.6); fo(g, KHAKI_D, 0.9); g.beginPath(); g.rect(0.8, 4, 4, 4.6); fo(g, KHAKI_D, 0.9);
    g.beginPath(); g.rect(-5.2, 7.4, 4.8, 1.8); fo(g, BOOT, 0.7); g.beginPath(); g.rect(0.4, 7.4, 4.8, 1.8); fo(g, BOOT, 0.7);
    rr(g, -12.4, -4.6, 6.6, 10, 1.6); fo(g, '#d6c08e', 1);   // заряд за спиной
    g.strokeStyle = RED; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-11.6, -2); g.quadraticCurveTo(-9, -4, -6.6, -1.6); g.stroke();
    g.strokeStyle = '#3a7fd0'; g.beginPath(); g.moveTo(-11.6, 1); g.quadraticCurveTo(-9, -1, -6.6, 1.4); g.stroke();
    rr(g, -11.4, 2.4, 4.4, 2.4, 0.6); fo(g, GUN_D, 0.6);
    g.fillStyle = `rgba(255,60,60,${0.35 + gp * 0.65})`; circ(g, -9.2, 3.6, 0.9);
    g.beginPath(); g.arc(-8.6, 1.4 - st * 1.6, 3.2, 0, TAU); fo(g, KHAKI_D, 1);
    rr(g, -7, -3, 14, 10.4, 3.4); fo(g, KHAKI, 1.1);
    g.strokeStyle = KHAKI_D; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -2.4); g.lineTo(0, 6.4); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-6, 3.4, 12, 1.6);
    // голова в противогазе
    rr(g, -5, -11.8, 10, 8.8, 3); fo(g, '#4b4f55', 1.1);
    g.beginPath(); g.arc(-1.8, -8.2, 2.3, 0, TAU); fo(g, '#6fd6c8', 0.8); g.beginPath(); g.arc(2.8, -8.2, 2.3, 0, TAU); fo(g, '#6fd6c8', 0.8);
    g.fillStyle = '#ffffff'; circ(g, -2.4, -9, 0.7); circ(g, 2.2, -9, 0.7);
    g.beginPath(); g.ellipse(1, -3.4, 2.8, 2.4, 0, 0, TAU); fo(g, '#6b6f76', 0.9);   // фильтр
    g.strokeStyle = '#3a3d44'; g.lineWidth = 0.6; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(1 + i * 1.1, -5.2); g.lineTo(1 + i * 1.1, -1.6); g.stroke(); }
    g.beginPath(); g.arc(8.8, 1.2 + st * 1.6, 3.6, 0, TAU); fo(g, KHAKI, 1.1);
  } else if (ty === 'ram') {
    // Багги-таран: рама, большие колёса, отвал-таран, водитель в балаклаве
    const spin = tm * 4;
    // водитель и дуги каркаса
    balaclava(g, -1.4, -9.4, 5.2, '#ffb03a', '#3d2f2a');
    g.strokeStyle = INK; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-7, -14); g.lineTo(5, -14); g.lineTo(8, 0); g.stroke();
    g.strokeStyle = '#d8d2c4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-7, -14); g.lineTo(5, -14); g.lineTo(8, 0); g.stroke();
    // корпус
    g.beginPath(); g.moveTo(-14, -1); g.lineTo(10, -1); g.lineTo(15, 3); g.lineTo(14, 6); g.lineTo(-14, 6); g.closePath(); fo(g, '#d0733a', 1.1);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-13, -0.2, 22, 1.2);
    g.fillStyle = '#2a2a30'; g.fillRect(-6, 1.4, 10, 2.2);
    g.fillStyle = '#ffffff'; g.font = '900 3.6px Arial'; g.fillText('13', -12.4, 4.6);
    // отвал-таран
    g.beginPath(); g.moveTo(14, -2); g.lineTo(19, -1); g.lineTo(20, 7); g.lineTo(14.5, 7.4); g.closePath(); fo(g, '#8a929e', 1);
    g.fillStyle = '#c7ced6'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(19.6, i * 2.6 - 0.6); g.lineTo(23, i * 2.6 + 0.6); g.lineTo(19.8, i * 2.6 + 1.8); g.closePath(); g.fill(); }
    // колёса
    for (const wx of [-9, 8]) {
      g.beginPath(); g.arc(wx, 7, 4.4, 0, TAU); fo(g, '#2a2a30', 1);
      g.beginPath(); g.arc(wx, 7, 2, 0, TAU); fo(g, '#9aa0aa', 0.7);
      g.strokeStyle = '#5a5f68'; g.lineWidth = 0.8; g.beginPath();
      for (let k = 0; k < 4; k++) { const a = spin + k * Math.PI / 2; g.moveTo(wx + Math.cos(a) * 2.2, 7 + Math.sin(a) * 2.2); g.lineTo(wx + Math.cos(a) * 4, 7 + Math.sin(a) * 4); }
      g.stroke();
    }
    // пыль из-под колёс
    g.fillStyle = 'rgba(230,200,150,.6)'; circ(g, -15, 8 - Math.abs(st), 2.2); circ(g, -18, 6.6 + st, 1.5);
    void st;
  } else {
    // Главарь банды: берет, тёмные очки, кожаный плащ, красный шарф, золотые цепь и пистолет
    const pu = 0.5 + 0.5 * Math.sin(tm * 4), cw = Math.sin(tm * 4) * 2;
    const au = g.createRadialGradient(0, -3, 3, 0, -3, 24); au.addColorStop(0, `rgba(255,150,60,${0.4 + pu * 0.2})`); au.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = au; circ(g, 0, -3, 24);
    for (let i = 0; i < 3; i++) {   // золотые монеты на орбите
      const oa = tm * 2 + i * 2.094, ox = Math.cos(oa) * 13, oy = -3 + Math.sin(oa) * 5;
      g.beginPath(); g.ellipse(ox, oy, 2.2, 2.4, 0, 0, TAU); fo(g, '#ffc23a', 0.7);
      g.fillStyle = '#fff3b0'; g.fillRect(ox - 0.4, oy - 1.2, 0.8, 2.4);
    }
    // развевающийся шарф
    g.beginPath(); g.moveTo(-3, -4.6); g.bezierCurveTo(-10, -6 + cw, -14, -1 + cw, -15, 3 + cw); g.lineTo(-11, 2 + cw); g.bezierCurveTo(-9, -1, -6, -2, -2, -2.6); g.closePath(); fo(g, RED, 1);
    g.beginPath(); g.rect(-4 + st * 1.2, 5, 3.4, 4); fo(g, '#241f24', 0.8); g.beginPath(); g.rect(0.6 - st * 1.2, 5, 3.4, 4); fo(g, '#241f24', 0.8);
    g.beginPath(); g.moveTo(-5.6, -3.6); g.lineTo(5.6, -3.6); g.lineTo(7.4, 7); g.lineTo(-7.4, 7); g.closePath(); fo(g, '#3a2a24', 1);   // плащ
    g.strokeStyle = '#5a4236'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(0.6, 6.8); g.stroke();
    g.strokeStyle = '#ffc23a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3.4, -3.4); g.quadraticCurveTo(0, 1.6, 3.4, -3.4); g.stroke();   // цепь
    g.fillStyle = '#ffc23a'; circ(g, 0, -1, 1.1);
    rr(g, -6.6, -4.6, 3.8, 3.6, 1); fo(g, '#2e211c', 0.8); rr(g, 2.8, -4.6, 3.8, 3.6, 1); fo(g, '#2e211c', 0.8);
    // золотой пистолет
    g.save(); g.translate(5.4, 0); g.rotate(-0.5 + st * 0.12);
    g.beginPath(); g.rect(0, -1.4, 9, 2.8); fo(g, '#ffc23a', 0.8);
    g.beginPath(); g.moveTo(0.6, 1.2); g.lineTo(3, 1.2); g.lineTo(2.4, 5); g.lineTo(0, 4.6); g.closePath(); fo(g, '#c98a14', 0.8);
    g.fillStyle = '#fff3b0'; g.fillRect(1, -1, 7, 0.7);
    g.fillStyle = SKIN; circ(g, 1.4, 1.6, 1.5);
    g.restore();
    face(g, 0, -10, 7.4, '#f0d0b0', '#3a2a2a', 1, 1.1, function () {
      g.beginPath(); g.arc(0, -10, 7.9, 3.2, 6.2); g.lineTo(6.4, -9.4); g.lineTo(4, -11.4); g.lineTo(2, -9.2); g.lineTo(-1, -11.2); g.lineTo(-3.6, -9); g.lineTo(-6.4, -9.4); g.closePath(); fo(g, '#2a1f1c', 1);
    });
    // тёмные очки поверх глаз
    rr(g, -5.6, -10.6, 5, 3.4, 1.4); fo(g, '#151319', 0.8); rr(g, 0.8, -10.6, 5, 3.4, 1.4); fo(g, '#151319', 0.8);
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-0.6, -9.6); g.lineTo(0.8, -9.6); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-4.6, -10, 1.6, 0.7); g.fillRect(1.8, -10, 1.6, 0.7);
    g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1.6, -5.6); g.quadraticCurveTo(0.6, -6.4, 2.6, -5.2); g.stroke();   // ухмылка
    // берет со звездой
    g.beginPath(); g.ellipse(-1.4, -16.4, 8.6, 3.4, -0.18, 0, TAU); fo(g, '#b8323a', 1);
    g.beginPath(); g.ellipse(-0.4, -15, 7.6, 1.6, -0.1, 0, Math.PI); g.strokeStyle = '#7a1f26'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#ffc23a'; g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.8 : 1.9, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(3.4 + Math.cos(a) * r, -16.6 + Math.sin(a) * r); }
    g.closePath(); g.fill();
  }
}

export const DESERT_SKINS: EnemyType[] = ['grunt', 'runner', 'flyer', 'healer', 'knight', 'tank', 'ram', 'boss'];

/** Кадр налётчика: тень + тело, те же координаты и покачивание, что у enemyFrame. */
export function raiderFrame(g: G, ty: EnemyType, st: number, tm: number) {
  const r = ENEMY[ty].r, k = r / 8, lift = ENEMY_LIFT[ty];
  const bob = lift ? Math.sin(tm * 5) * 1.6 : Math.abs(st) * 1.4;
  g.save();
  g.fillStyle = 'rgba(40,20,70,' + (lift ? 0.2 : 0.3) + ')'; ell(g, 0, r + 1.5, r * (lift ? 0.8 : 1.15), r * 0.42);
  g.translate(0, -lift - bob * k); g.scale(k, k);
  body(g, ty, st, tm);
  g.restore();
}
