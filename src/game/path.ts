import { CELL, COLS, ROWS, OBST, PATH_PTS, FLY, MAPS, ENEMY, type MapId, type MapDef, type EnemyType } from './data.js';

export interface Seg { x0: number; y0: number; x1: number; y1: number; len: number; start: number; ang: number; }

export const segs: Seg[] = [];
export let TOTAL = 0;
export const blocked: boolean[][] = [];
for (let r = 0; r < ROWS; r++) { blocked.push([]); for (let c = 0; c < COLS; c++) blocked[r].push(false); }

/** Текущая карта. */
export let MAP: MapDef = MAPS.sakura;

/** Имя врага с учётом облика текущей карты (на пустыне гоблин — «Боевик» и т. д.). */
export const enemyName = (t: EnemyType) => MAP.names?.[t] ?? ENEMY[t].name;

/** Переключает карту: путь, препятствия, линия полёта. Массивы меняются на месте — импортированные ссылки остаются живыми. */
export function setMap(id: MapId) {
  MAP = MAPS[id] || MAPS.sakura;
  PATH_PTS.length = 0; PATH_PTS.push(...MAP.path);
  OBST.length = 0; OBST.push(...MAP.obst);
  FLY.y0 = MAP.flyY; FLY.len = Math.hypot(FLY.x1 - FLY.x0, FLY.y1 - FLY.y0);
  segs.length = 0; TOTAL = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) blocked[r][c] = false;
  for (let i = 0; i < PATH_PTS.length - 1; i++) {
    const a = PATH_PTS[i], b = PATH_PTS[i + 1];
    const x0 = a[0] * CELL + CELL / 2, y0 = a[1] * CELL + CELL / 2, x1 = b[0] * CELL + CELL / 2, y1 = b[1] * CELL + CELL / 2;
    const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    segs.push({ x0, y0, x1, y1, len, start: TOTAL, ang: Math.atan2(y1 - y0, x1 - x0) });
    TOTAL += len;
    let cx = a[0], cy = a[1];
    const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
    for (;;) {
      if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) blocked[cy][cx] = true;
      if (cx === b[0] && cy === b[1]) break;
      cx += dx; cy += dy;
    }
  }
  OBST.forEach(o => { blocked[o[2]][o[1]] = true; });
  for (let r = 6; r <= 9; r++) { blocked[r][14] = true; blocked[r][15] = true; }   // замок
}
setMap('sakura');

export interface PathPos { x: number; y: number; a: number; }

/** Позиция на дороге по пройденной дистанции. Пишет в out, чтобы не создавать мусор каждый кадр. */
export function posAt(d: number, out: PathPos = { x: 0, y: 0, a: 0 }): PathPos {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.start + s.len) {
      const t = (d - s.start) / s.len;
      out.x = s.x0 + (s.x1 - s.x0) * t; out.y = s.y0 + (s.y1 - s.y0) * t; out.a = s.ang;
      return out;
    }
  }
  const l = segs[segs.length - 1];
  out.x = l.x1; out.y = l.y1; out.a = l.ang;
  return out;
}
