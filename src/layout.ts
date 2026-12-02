import type Phaser from 'phaser';
// Адаптивная раскладка экрана. Все размеры — в CSS-пикселях.
// Выбирает между двумя схемами ту, где карта получается крупнее:
//   side  — карта во всю высоту, панели слева и справа (телефон в альбомной ориентации, ПК)
//   stack — панель сверху, карта, лоток кнопок снизу (портрет, планшеты, почти квадратные окна)
import { W as MAP_W, H as MAP_H } from './game/data';
import { platform } from './platform';

export interface Rect { x: number; y: number; w: number; h: number; }
export interface Layout {
  mode: 'side' | 'stack';
  cssW: number; cssH: number; dpr: number;
  /** масштаб интерфейса: 1 — телефон, до 1.5 — большие экраны */
  u: number;
  portrait: boolean;
  safe: Rect;
  /** карта: прямоугольник и масштаб (CSS-пикселей на единицу мира) */
  map: Rect & { s: number };
  left: Rect; right: Rect;           // для side
  top: Rect; tray: Rect; trayRows: 1 | 2;   // для stack
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function computeLayout(): Layout {
  const { w: cssW, h: cssH } = platform.viewport();
  const ins = platform.insets();
  const safe: Rect = { x: ins.left, y: ins.top, w: cssW - ins.left - ins.right, h: cssH - ins.top - ins.bottom };
  const W = safe.w, H = safe.h;
  const u = clamp(Math.min(cssW, cssH) / 380, 0.9, 1.5);
  const pad = Math.round(6 * u);
  const portrait = cssH > cssW;

  // вариант side
  const colMin = 86 * u;
  const sSide = Math.min((H - 2 * pad) / MAP_H, (W - 2 * colMin - 4 * pad) / MAP_W);
  // вариант stack
  const trayRows: 1 | 2 = W < 600 * u ? 2 : 1;
  const topH = 46 * u, trayH = trayRows === 1 ? 78 * u : 2 * 66 * u + 8 * u;
  const sStack = Math.min((W - 2 * pad) / MAP_W, (H - topH - trayH - 4 * pad) / MAP_H);

  const mode: Layout['mode'] = !portrait && sSide >= sStack * 0.97 ? 'side' : 'stack';
  const empty: Rect = { x: 0, y: 0, w: 0, h: 0 };
  const L: Layout = { mode, cssW, cssH, dpr: platform.dpr, u, portrait, safe, map: { ...empty, s: 1 }, left: empty, right: empty, top: empty, tray: empty, trayRows };

  if (mode === 'side') {
    const s = Math.max(0.3, sSide), mw = MAP_W * s, mh = MAP_H * s;
    const col = Math.min(210 * u, (W - mw - 4 * pad) / 2);
    const groupW = mw + 2 * col + 2 * pad;
    const x0 = safe.x + (W - groupW) / 2, y0 = safe.y + pad, ch = H - 2 * pad;
    L.left = { x: x0, y: y0, w: col, h: ch };
    L.map = { x: x0 + col + pad, y: safe.y + (H - mh) / 2, w: mw, h: mh, s };
    L.right = { x: x0 + col + pad + mw + pad, y: y0, w: col, h: ch };
  } else {
    const s = Math.max(0.3, sStack), mw = MAP_W * s, mh = MAP_H * s;
    const bw = Math.max(mw, Math.min(W - 2 * pad, 360 * u));
    const total = topH + pad + mh + pad + trayH;
    const y0 = safe.y + Math.max(pad, (H - total) / 2), x0 = safe.x + (W - bw) / 2;
    L.top = { x: x0, y: y0, w: bw, h: topH };
    L.map = { x: safe.x + (W - mw) / 2, y: y0 + topH + pad, w: mw, h: mh, s };
    L.tray = { x: x0, y: L.map.y + mh + pad, w: bw, h: trayH };
  }
  return L;
}

/** Точка мира → экран (CSS px). */
export function worldToScreen(L: Layout, x: number, y: number) { return { x: L.map.x + x * L.map.s, y: L.map.y + y * L.map.s }; }

/** Текущая раскладка; пересчитывается при любом изменении экрана (main.ts). */
let current: Layout | null = null;
export function layout(): Layout { return current || (current = computeLayout()); }
export function refreshLayout() { current = computeLayout(); return current; }
export const LAYOUT_EVENT = 'layout-changed';

/** Уничтожает все объекты сцены перед перестройкой интерфейса.
 *  Важно: scene.children.removeAll(true) НЕ уничтожает объекты (true = skipCallback) — невидимые старые кнопки
 *  продолжали ловить касания на прежних местах после поворота экрана. */
export function clearScene(scene: Phaser.Scene) {
  for (const o of scene.children.list.slice()) o.destroy();
  // Phaser: объект, созданный и уничтоженный в одном кадре, навсегда остаётся в списке ввода — вычищаем
  const ip = scene.input as unknown as { _list: Phaser.GameObjects.GameObject[]; _pendingInsertion: Phaser.GameObjects.GameObject[] };
  ip._list = ip._list.filter(o => o.input);
  ip._pendingInsertion = ip._pendingInsertion.filter(o => o.input);
}
/** Камера в «CSS-пикселях»: начало координат — левый верхний угол экрана. */
export function cssCamera(cam: Phaser.Cameras.Scene2D.Camera) {
  const L = layout();
  cam.setViewport(0, 0, Math.round(L.cssW * L.dpr), Math.round(L.cssH * L.dpr));
  cam.setOrigin(0, 0).setZoom(L.dpr).setScroll(0, 0);
}
