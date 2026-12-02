// Генератор спрайтов: рендерит векторную графику игры в PNG-атласы (формат Phaser multiatlas).
// Запуск: npm run bake:sprites
import { createCanvas, loadImage, type Canvas } from '@napi-rs/canvas';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { G } from './art/helpers';
import { towerBase, towerGlow, towerRune, towerBody, towerWeapon, frostCrystal, frostCrystalGlow, towerFull, RECOIL_STEPS } from './art/towers';
import { enemyFrame, slowRing, healerAura, armorIcon } from './art/enemies';
import * as world from './art/world';
import * as xmas from './art/xmas';
import * as desert from './art/desert';
import { raiderFrame, DESERT_SKINS } from './art/raiders';
import { setMap } from '../src/game/path';
import { ICONS, drawIcon, appIcon } from './art/ui';
import {
  TKEYS, EORDER, ENEMY, ENEMY_LIFT, W, H,
  TOWER_FRAMES, ENEMY_FRAMES, RUNE_FRAMES, FLAME_FRAMES, BANNER_FRAMES
} from '../src/game/data';

const SCALE = 2;          // спрайты рисуются в 2× разрешении (камера в игре увеличивает мир в 2 раза)
const PAGE = 2048;        // размер страницы атласа
const PAD = 2;            // отступ между кадрами
const OUT = join(import.meta.dirname, '..', 'public', 'assets');

interface Spec {
  name: string;
  /** логический размер рамки и положение точки привязки внутри неё */
  w: number; h: number; ax: number; ay: number;
  draw: (g: G) => void;
}
const specs: Spec[] = [];
const add = (name: string, x0: number, y0: number, x1: number, y1: number, draw: (g: G) => void) =>
  specs.push({ name, w: x1 - x0, h: y1 - y0, ax: -x0, ay: -y0, draw });

// ---------- героини ----------
for (const t of TKEYS) {
  for (let l = 0; l < 4; l++) {
    add(`t_base_${t}_${l}`, -20, -2, 22, 25, g => towerBase(g, t, l));
    for (let i = 0; i < TOWER_FRAMES; i++) {
      const tm = i / TOWER_FRAMES * Math.PI * 2;
      add(`t_body_${t}_${l}_${i}`, -36, -42, 34, 24, g => towerBody(g, t, l, tm));
    }
    if (t !== 'frost') RECOIL_STEPS.forEach((rc, r) => add(`t_wpn_${t}_${l}_${r}`, -14, -18, 46, 18, g => towerWeapon(g, t, l, rc)));
  }
}
add('t_glow', -16, 2, 16, 16, towerGlow);
for (let i = 0; i < RUNE_FRAMES; i++) add(`t_rune_${i}`, -15, 2, 15, 17, g => towerRune(g, i / RUNE_FRAMES * Math.PI / 3));
add('t_crystal', -9, -9, 9, 9, frostCrystal);
// новогодние аксессуары героинь (голова неподвижна — один кадр на героиню)
for (const t of TKEYS) add(`t_xmas_${t}`, -36, -42, 34, 24, g => xmas.towerFestive(g, t));
add('t_crystal_glow', -12, -12, 12, 12, frostCrystalGlow);

// ---------- враги ----------
for (const t of EORDER) {
  const r = ENEMY[t].r, k = r / 8, lift = ENEMY_LIFT[t];
  for (let i = 0; i < ENEMY_FRAMES; i++) {
    const ph = i / ENEMY_FRAMES * Math.PI * 2;
    // летающие анимируются по времени: крылья tm*15, покачивание tm*5 — оба бесшовны при tm = ph/5
    const tm = t === 'flyer' ? ph / 5 : ph;
    add(`e_${t}_${i}`, -36 * k, -(lift + 38 * k), 36 * k, Math.max(r * 1.6 + 4, 23 * k), g => enemyFrame(g, t, Math.sin(ph), tm));
  }
  add(`e_slow_${t}`, -(r + 10), -(r + 10), r + 10, r + 10, g => slowRing(g, r));
  // новогодние аксессуары врагов — по кадру на кадр ходьбы (повторяют покачивание тела)
  if (xmas.hasEnemyFestive(t)) for (let i = 0; i < ENEMY_FRAMES; i++) {
    const ph = i / ENEMY_FRAMES * Math.PI * 2, tm = t === 'flyer' ? ph / 5 : ph;
    add(`e_xmas_${t}_${i}`, -36 * k, -(lift + 50 * k), 36 * k, Math.max(r * 1.6 + 4, 23 * k), g => xmas.enemyFestive(g, t, Math.sin(ph), tm));
  }
}
// пустынная карта: «отряд налётчиков» — свои кадры врагов в тех же рамках
for (const t of DESERT_SKINS) {
  const r = ENEMY[t].r, k = r / 8, lift = ENEMY_LIFT[t];
  for (let i = 0; i < ENEMY_FRAMES; i++) {
    const ph = i / ENEMY_FRAMES * Math.PI * 2, tm = t === 'flyer' ? ph / 5 : ph;
    add(`e_desert_${t}_${i}`, -36 * k, -(lift + 38 * k), 36 * k, Math.max(r * 1.6 + 4, 23 * k), g => raiderFrame(g, t, Math.sin(ph), tm));
  }
}
add('e_aura', -82, -82, 82, 82, healerAura);
add('e_armor', -4, -2, 4, 6, armorIcon);

// ---------- замок, портал, мир ----------
const F0 = { x: 530, y: 208 }, F1 = { x: 654, y: 414 };
for (let n = 0; n <= 20; n++) {
  const dm = 1 - n / 20;
  add(`fort_${n}`, 0, 0, F1.x - F0.x, F1.y - F0.y, g => { g.translate(-F0.x, -F0.y); world.fort(g, dm); });
}
const B0 = { x: 592, y: 278 }, B1 = { x: 618, y: 316 };
for (let i = 0; i < BANNER_FRAMES; i++) {
  const wv = Math.sin(i / BANNER_FRAMES * Math.PI * 2) * 2;
  add(`banner_${i}`, 0, 0, B1.x - B0.x, B1.y - B0.y, g => { g.translate(-B0.x, -B0.y); world.banner(g, wv, 14); });
  add(`bannerS_${i}`, 0, 0, B1.x - B0.x, B1.y - B0.y, g => { g.translate(-B0.x, -B0.y); world.banner(g, wv, 7); });
}
add('fort_snow', 0, 0, F1.x - F0.x, F1.y - F0.y, g => { g.translate(-F0.x, -F0.y); xmas.fortSnow(g); });
for (let i = 0; i < FLAME_FRAMES; i++) add(`flame_${i}`, -19, -22, 19, 16, g => world.flame(g, 6.5, 0.5 + 0.5 * Math.sin(i / FLAME_FRAMES * Math.PI * 2)));
add('portal_glow', -6, -52, 46, 52, world.portalGlow);
for (let i = 0; i < RUNE_FRAMES; i++) {
  const rot = i / RUNE_FRAMES * Math.PI / 3;
  add(`rune_portal_a_${i}`, -16, -29, 16, 29, g => world.rune(g, 27, 0.5, 1, rot));
  add(`rune_portal_b_${i}`, -11, -19, 11, 19, g => world.rune(g, 17, 0.5, 1, rot));
  add(`rune_meteor_a_${i}`, -66, -42, 66, 42, g => world.rune(g, 64, 1, 0.62, rot));
  add(`rune_meteor_b_${i}`, -42, -27, 42, 27, g => world.rune(g, 40, 1, 0.62, rot));
}

// ---------- эффекты и снаряды ----------
add('fx_star', -9, -9, 9, 9, world.star);
add('fx_dot', -17, -17, 17, 17, world.dot);
add('fx_soft', -17, -17, 17, 17, world.softDot);
add('fx_ring', -35, -35, 35, 35, world.ring);
add('fx_ring_in', -33, -33, 33, 33, world.ringInner);
for (let i = 0; i < 6; i++) add(`fx_burst_${i}`, -47, -47, 47, 47, g => world.burstFx(g, i / 5));
add('fx_muzzle', -17, -17, 17, 17, world.muzzle);
add('p_arrow', -18, -6, 11, 6, world.projArrow);
add('p_fire', -15, -11, 11, 11, world.projFire);
add('p_snipe', -38, -6, 8, 6, world.projSnipe);
add('m_star', -14, -14, 14, 14, world.meteorStar);
add('m_trail', -7, -119, 49, 7, world.meteorTrail);
add('petal', -4, -3, 4, 3, world.petal);
add('snowflake', -5, -5, 5, 5, xmas.snowflake);
add('dust', -4, -3, 4, 3, desert.dust);
add('p_bauble', -10, -10, 10, 10, xmas.projBauble);
add('banner_bg', 0, 0, W, 92, world.bannerBg);

// ---------- иконки интерфейса (сетка 24 → 104 px) ----------
for (const name of Object.keys(ICONS)) add(`ui_${name}`, -26, -26, 26, 26, g => { g.scale(2, 2); drawIcon(g, name); });

// ---------- рендер и упаковка ----------
interface Rendered { spec: Spec; canvas: Canvas; tx: number; ty: number; tw: number; th: number; sw: number; sh: number; }

function render(spec: Spec): Rendered {
  const sw = Math.ceil(spec.w * SCALE), sh = Math.ceil(spec.h * SCALE);
  const c = createCanvas(sw, sh), g = c.getContext('2d') as unknown as G;
  g.scale(SCALE, SCALE); g.translate(spec.ax, spec.ay);
  spec.draw(g);
  // обрезаем прозрачные края
  const d = (g as unknown as CanvasRenderingContext2D).getImageData(0, 0, sw, sh).data;
  let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    if (d[(y * sw + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
  // предупреждение, если рисунок упёрся в край рамки (значит, рамка мала)
  if (x0 === 0 || y0 === 0 || x1 === sw - 1 || y1 === sh - 1) if (!/^(portal_glow|banner_bg)$/.test(spec.name)) console.warn(`  ! ${spec.name}: рисунок касается края рамки`);
  return { spec, canvas: c, tx: x0, ty: y0, tw: x1 - x0 + 1, th: y1 - y0 + 1, sw, sh };
}

function pack(items: Rendered[]) {
  const pages: { items: { r: Rendered; x: number; y: number }[]; h: number }[] = [];
  const sorted = [...items].sort((a, b) => b.th - a.th || b.tw - a.tw);
  let page = { items: [] as { r: Rendered; x: number; y: number }[], h: 0 };
  let x = 0, y = 0, rowH = 0;
  for (const r of sorted) {
    if (x + r.tw > PAGE) { x = 0; y += rowH + PAD; rowH = 0; }
    if (y + r.th > PAGE) { page.h = y; pages.push(page); page = { items: [], h: 0 }; x = 0; y = 0; rowH = 0; }
    page.items.push({ r, x, y });
    x += r.tw + PAD; rowH = Math.max(rowH, r.th);
  }
  page.h = y + rowH; pages.push(page);
  return pages;
}

async function main() {
  mkdirSync(join(OUT, 'sprites'), { recursive: true });
  mkdirSync(join(OUT, 'icons'), { recursive: true });
  console.log(`Рендер ${specs.length} кадров…`);
  const rendered = specs.map(render);
  const pages = pack(rendered);
  const textures = pages.map((p, pi) => {
    const pw = PAGE, ph = Math.pow(2, Math.ceil(Math.log2(Math.max(64, p.h))));
    const c = createCanvas(pw, ph), g = c.getContext('2d');
    const frames = p.items.map(({ r, x, y }) => {
      g.drawImage(r.canvas, r.tx, r.ty, r.tw, r.th, x, y, r.tw, r.th);
      return {
        filename: r.spec.name, rotated: false, trimmed: true,
        sourceSize: { w: r.sw, h: r.sh },
        spriteSourceSize: { x: r.tx, y: r.ty, w: r.tw, h: r.th },
        frame: { x, y, w: r.tw, h: r.th },
        pivot: { x: r.spec.ax * SCALE / r.sw, y: r.spec.ay * SCALE / r.sh }
      };
    });
    const file = `atlas-${pi}.png`, png = c.toBuffer('image/png');
    writeFileSync(join(OUT, 'sprites', file), png);
    console.log(`  ${file}: ${pw}×${ph}, кадров ${frames.length}`);
    // хэш содержимого в адресе: service worker и браузер не отдадут старую картинку к новому atlas.json
    const image = `${file}?h=${createHash('md5').update(png).digest('hex').slice(0, 10)}`;
    return { image, format: 'RGBA8888', size: { w: pw, h: ph }, scale: 1, frames };
  });
  writeFileSync(join(OUT, 'sprites', 'atlas.json'), JSON.stringify({ textures, meta: { app: 'last-line-td bake-sprites', scale: SCALE } }));

  // фон карты — отдельной картинкой
  const bg = createCanvas(W * SCALE, H * SCALE), bgg = bg.getContext('2d') as unknown as G;
  bgg.scale(SCALE, SCALE);
  // декор карты из ИИ-арта (npm run art), если он есть
  const artDir = join(OUT, 'art');
  let decor: world.Decor | undefined;
  if (existsSync(join(artDir, 'decor_sakura_big.webp'))) {
    const L = async (n: string) => loadImage(join(artDir, `decor_${n}.webp`)) as unknown as CanvasImageSource;
    decor = { sakura_big: await L('sakura_big'), sakura_small: await L('sakura_small'), lantern: await L('lantern'), boulder: await L('boulder'), rocks: await L('rocks') };
  }
  setMap('sakura'); world.background(bgg, decor);
  writeFileSync(join(OUT, 'sprites', 'background.png'), bg.toBuffer('image/png'));
  // зимняя карта
  const bgw = createCanvas(W * SCALE, H * SCALE), bgwg = bgw.getContext('2d') as unknown as G;
  bgwg.scale(SCALE, SCALE); setMap('winter'); xmas.winterBackground(bgwg); setMap('sakura');
  writeFileSync(join(OUT, 'sprites', 'background_winter.png'), bgw.toBuffer('image/png'));
  // пустынная карта
  const bgd = createCanvas(W * SCALE, H * SCALE), bgdg = bgd.getContext('2d') as unknown as G;
  bgdg.scale(SCALE, SCALE); setMap('desert'); desert.desertBackground(bgdg); setMap('sakura');
  writeFileSync(join(OUT, 'sprites', 'background_desert.png'), bgd.toBuffer('image/png'));

  // иконки для интерфейса
  for (const t of TKEYS) {
    const c = createCanvas(112, 112), g = c.getContext('2d') as unknown as G;
    g.translate(56, 68); g.scale(1.8, 1.8); towerFull(g, t, 0, -0.3, 0);
    writeFileSync(join(OUT, 'icons', `tower_${t}.png`), c.toBuffer('image/png'));
  }
  for (const t of EORDER) {
    const E = ENEMY[t], c = createCanvas(64, 64), g = c.getContext('2d') as unknown as G, sc = 44 / (3 * E.r);
    g.translate(32, 34 + 0.375 * E.r * sc); g.scale(sc, sc); enemyFrame(g, t, Math.sin(1), 0);
    writeFileSync(join(OUT, 'icons', `enemy_${t}.png`), c.toBuffer('image/png'));
  }
  for (const t of DESERT_SKINS) {
    const E = ENEMY[t], c = createCanvas(64, 64), g = c.getContext('2d') as unknown as G, sc = 44 / (3 * E.r);
    g.translate(32, 34 + 0.375 * E.r * sc); g.scale(sc, sc); raiderFrame(g, t, Math.sin(1), 0);
    writeFileSync(join(OUT, 'icons', `enemy_desert_${t}.png`), c.toBuffer('image/png'));
  }
  // иконки приложения (PWA, Telegram)
  mkdirSync(join(OUT, '..', 'icons'), { recursive: true });
  for (const [file, size, mask] of [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['maskable-512.png', 512, true], ['apple-touch-icon.png', 180, true]] as const) {
    const c = createCanvas(size, size); appIcon(c.getContext('2d') as unknown as G, size, mask);
    writeFileSync(join(OUT, '..', 'icons', file), c.toBuffer('image/png'));
  }
  console.log('Готово.');
}
main();
