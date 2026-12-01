// Обработка сгенерированной ИИ графики (art-src/ai/*.png → public/assets/art/*.webp):
// удаление белого фона, нарезка листов на отдельные спрайты, обрезка полей, сжатие.
// Запуск: npm run art
import { createCanvas, loadImage, type Image, type Canvas } from '@napi-rs/canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(import.meta.dirname, '..', 'art-src', 'ai');
const OUT = join(import.meta.dirname, '..', 'public', 'assets', 'art');
mkdirSync(OUT, { recursive: true });

type Px = Uint8ClampedArray;

function toCanvas(img: Image) {
  const c = createCanvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  return { c, g, data: g.getImageData(0, 0, img.width, img.height) };
}

/** Белый фон → прозрачность: заливка от краёв + крупные замкнутые «дыры» чистого белого + сглаживание кромки. */
function removeWhite(d: ImageData, w: number, h: number) {
  const p = d.data as unknown as Px;
  const isBg = (i: number, th: number) => { const r = p[i], gg = p[i + 1], b = p[i + 2]; return r >= th && gg >= th && b >= th && Math.max(r, gg, b) - Math.min(r, gg, b) < 18; };
  const mark = new Uint8Array(w * h);
  const flood = (seeds: number[], th: number) => {
    const st = [...seeds];
    while (st.length) {
      const k = st.pop()!; if (mark[k]) continue;
      if (!isBg(k * 4, th)) continue;
      mark[k] = 1;
      const x = k % w, y = (k / w) | 0;
      if (x > 0) st.push(k - 1); if (x < w - 1) st.push(k + 1); if (y > 0) st.push(k - w); if (y < h - 1) st.push(k + w);
    }
  };
  const border: number[] = [];
  for (let x = 0; x < w; x++) { border.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y++) { border.push(y * w, y * w + w - 1); }
  flood(border, 232);
  // замкнутые области почти чистого белого (между рукой и луком и т. п.)
  const seen = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) {
    if (mark[k] || seen[k] || !isBg(k * 4, 248)) continue;
    const comp: number[] = [], st = [k]; seen[k] = 1;
    while (st.length) {
      const q = st.pop()!; comp.push(q);
      const x = q % w, y = (q / w) | 0;
      for (const n of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, y > 0 ? q - w : -1, y < h - 1 ? q + w : -1]) if (n >= 0 && !seen[n] && !mark[n] && isBg(n * 4, 248)) { seen[n] = 1; st.push(n); }
    }
    if (comp.length >= 120) for (const q of comp) mark[q] = 1;
  }
  // прозрачность фона и мягкая кромка: светлые пиксели рядом с фоном частично прозрачны
  for (let k = 0; k < w * h; k++) {
    const i = k * 4;
    if (mark[k]) { p[i + 3] = 0; continue; }
    const x = k % w, y = (k / w) | 0;
    const nearBg = (x > 0 && mark[k - 1]) || (x < w - 1 && mark[k + 1]) || (y > 0 && mark[k - w]) || (y < h - 1 && mark[k + w]);
    if (nearBg) { const lum = (p[i] + p[i + 1] + p[i + 2]) / 3; if (lum > 200) p[i + 3] = Math.round(255 * Math.max(0, Math.min(1, (255 - lum) / 55))); }
  }
}

/** Вырезает прямоугольник, обрезает прозрачные поля, масштабирует до maxH и сохраняет в WebP. */
function cut(src: { c: Canvas; data: { data: ArrayLike<number> } }, x0: number, y0: number, x1: number, y1: number, name: string, maxH = 420) {
  const w = src.c.width, p = src.data.data;
  let minX = x1, minY = y1, maxX = x0, maxY = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (p[(y * w + x) * 4 + 3] > 20) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const pad = 4; minX = Math.max(x0, minX - pad); minY = Math.max(y0, minY - pad); maxX = Math.min(x1 - 1, maxX + pad); maxY = Math.min(y1 - 1, maxY + pad);
  const cw = maxX - minX + 1, ch = maxY - minY + 1, k = Math.min(1, maxH / ch);
  const out = createCanvas(Math.round(cw * k), Math.round(ch * k)), og = out.getContext('2d');
  og.imageSmoothingQuality = 'high';
  og.drawImage(src.c, minX, minY, cw, ch, 0, 0, out.width, out.height);
  writeFileSync(join(OUT, `${name}.webp`), out.toBuffer('image/webp', 90));
  console.log(`  ${name}.webp ${out.width}×${out.height}`);
  return out;
}

async function sheet(file: string, fix?: (g: CanvasRenderingContext2D) => void) {
  const img = await loadImage(join(SRC, file));
  const t = toCanvas(img);
  if (fix) { fix(t.g as unknown as CanvasRenderingContext2D); t.data = t.g.getImageData(0, 0, img.width, img.height); }
  removeWhite(t.data as unknown as ImageData, img.width, img.height);
  t.g.putImageData(t.data, 0, 0);
  return t;
}

async function main() {
  // героини: 4 персонажа в ряд
  const her = await sheet('heroines.png');
  const hx = [0, 370, 700, 1005, 1376], hn = ['arrow', 'cannon', 'frost', 'sniper'];
  hn.forEach((n, i) => cut(her, hx[i], 0, hx[i + 1], her.c.height, `heroine_${n}`, 400));

  // враги: два ряда по четыре. На повязке ниндзя закрашиваем эмблему (чужой узнаваемый символ).
  const en = await sheet('enemies.png', g => {
    g.fillStyle = 'rgb(196,200,210)';
    g.beginPath(); g.roundRect(512, 92, 54, 18, 4); g.fill();
    g.strokeStyle = 'rgb(140,145,160)'; g.lineWidth = 1.5; g.stroke();
  });
  const row1 = [0, 333, 640, 1050, 1376], row2 = [0, 320, 690, 1065, 1376];
  ['grunt', 'runner', 'flyer', 'healer'].forEach((n, i) => cut(en, row1[i], 0, row1[i + 1], 384, `enemy_${n}`, 320));
  ['knight', 'tank', 'ram', 'boss'].forEach((n, i) => cut(en, row2[i], 384, row2[i + 1], 768, `enemy_${n}`, 320));

  // декор карты: сетка 3×3
  const dec = await sheet('decor.png');
  const dn = ['sakura_big', 'sakura_small', 'lantern', 'boulder', 'rocks', 'torii', 'bamboo', 'bush', 'shrine'];
  dn.forEach((n, i) => { const cx = i % 3, cy = (i / 3) | 0; cut(dec, cx * 341, cy * 341, Math.min(1024, (cx + 1) * 341), Math.min(1024, (cy + 1) * 341), `decor_${n}`, 200); });

  // логотип студии
  const logo = await sheet('studio-logo.png');
  cut(logo, 0, 0, logo.c.width, logo.c.height, 'studio_logo', 720);

  // ключевой арт — без прозрачности, JPEG-подобное сжатие WebP
  const ka = await loadImage(join(SRC, 'keyart.png'));
  const kc = createCanvas(ka.width, ka.height); kc.getContext('2d').drawImage(ka, 0, 0);
  writeFileSync(join(OUT, 'keyart.webp'), kc.toBuffer('image/webp', 84));
  console.log(`  keyart.webp ${ka.width}×${ka.height}`);
}
main();
