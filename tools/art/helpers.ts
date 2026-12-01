// Общие примитивы векторной графики (перенесены из оригинального index.html).
// Используются только генератором ассетов (tools/bake-sprites.ts), в игру не попадают.
export type G = CanvasRenderingContext2D;

export const INK = '#2a1a3d';
export const TAU = 6.283;

export function circ(g: G, x: number, y: number, r: number) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
export function ell(g: G, x: number, y: number, rx: number, ry: number) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function mkRnd(s: number) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
export function ol(g: G, w?: number) { g.strokeStyle = INK; g.lineWidth = w || 1; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
export function fo(g: G, col: string | CanvasGradient, w?: number) { g.fillStyle = col; g.fill(); ol(g, w); }
export function star4(g: G, x: number, y: number, r: number) {
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.closePath(); g.fill();
}
export function burst(g: G, x: number, y: number, ro: number, ri: number, n: number, rot: number) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath();
}
export function runeCircle(g: G, x: number, y: number, r: number, rot: number, col: string, a: number, lw = 1.3) {
  let i;
  g.save(); g.translate(x, y); g.globalAlpha = g.globalAlpha * a; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.84, 0, TAU); g.stroke();
  g.rotate(rot);
  g.beginPath(); for (i = 0; i < 3; i++) { const a1 = i * 2.0944; g.lineTo(Math.cos(a1) * r * 0.84, Math.sin(a1) * r * 0.84); } g.closePath(); g.stroke();
  g.beginPath(); for (i = 0; i < 3; i++) { const a2 = i * 2.0944 + 1.0472; g.lineTo(Math.cos(a2) * r * 0.84, Math.sin(a2) * r * 0.84); } g.closePath(); g.stroke();
  for (i = 0; i < 12; i++) { const a3 = i * 0.5236; g.beginPath(); g.moveTo(Math.cos(a3) * r * 0.9, Math.sin(a3) * r * 0.9); g.lineTo(Math.cos(a3) * r * 0.99, Math.sin(a3) * r * 0.99); g.stroke(); }
  g.restore();
}
export function eye(g: G, x: number, y: number, col: string, s: number, lx: number) {
  g.fillStyle = '#ffffff'; ell(g, x, y, 2.3 * s, 3 * s);
  g.fillStyle = col; ell(g, x + lx * 0.5, y + 0.2 * s, 1.75 * s, 2.5 * s);
  g.fillStyle = INK; ell(g, x + lx * 0.6, y + 0.3 * s, 0.95 * s, 1.5 * s);
  g.fillStyle = '#ffffff'; circ(g, x + lx * 0.4 - 0.7 * s, y - 1 * s, 0.85 * s); circ(g, x + lx * 0.4 + 0.6 * s, y + 1.2 * s, 0.4 * s);
  g.strokeStyle = INK; g.lineWidth = 0.9 * Math.max(0.8, s); g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + 0.2 * s, 2.5 * s, 3.5, 5.9); g.stroke();
}
// голова в стиле аниме: кожа, затем волосы (hairFn), затем глаза поверх чёлки
export function face(g: G, cx: number, cy: number, r: number, skin: string, eyeCol: string, fc: number, s: number, hairFn: (() => void) | null) {
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); fo(g, skin, 1);
  g.fillStyle = 'rgba(255,110,150,.4)'; ell(g, cx - r * 0.56, cy + r * 0.4, r * 0.2, r * 0.11); ell(g, cx + r * 0.56, cy + r * 0.4, r * 0.2, r * 0.11);
  if (hairFn) hairFn();
  eye(g, cx - r * 0.38, cy + r * 0.1, eyeCol, s, fc * 0.5); eye(g, cx + r * 0.38, cy + r * 0.1, eyeCol, s, fc * 0.5);
  g.strokeStyle = INK; g.lineWidth = 0.7; g.lineCap = 'round'; g.beginPath(); g.arc(cx + fc * 0.4, cy + r * 0.52, r * 0.13, 0.3, 2.85); g.stroke();
}
export function ribbonBow(g: G, x: number, y: number, col: string, s: number) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3.4 * s, y - 2.3 * s); g.lineTo(x - 3.4 * s, y + 2.3 * s); g.closePath(); fo(g, col, 0.8);
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3.4 * s, y - 2.3 * s); g.lineTo(x + 3.4 * s, y + 2.3 * s); g.closePath(); fo(g, col, 0.8);
  g.beginPath(); g.arc(x, y, 1.1 * s, 0, TAU); fo(g, '#ffffff', 0.7);
}
