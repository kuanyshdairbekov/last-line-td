// Очки и их верхняя граница. Общий код для игры и сервера лидерборда.
import { ENEMY, EORDER, MAXW, MAXHP, SNOW_SPLIT, type MapId } from './data.js';
import { waveComp } from './sim.js';

/** Максимум очков, которые теоретически можно набрать к концу волны `wave` (для проверки на сервере). */
export function maxScore(wave: number, won: boolean, map: MapId = 'sakura'): number {
  let total = 0;
  for (let w = 1; w <= Math.min(wave, MAXW); w++) {
    const c = waveComp(w, map);
    c.snowball += c.snowman * SNOW_SPLIT;   // снежки из погибших снеговиков
    // при волнах после 17-й врагов больше (множитель late), waveComp уже это учитывает
    for (const k of EORDER) total += c[k] * Math.round(ENEMY[k].rew * (1 + 0.035 * (w - 1))) * 10;
    total += 100 * w;                    // волна отбита
    total += (15 + 2 * w) * 5;           // досрочный вызов
  }
  if (won) total += MAXHP * 500;         // целый замок (с учётом лечения — не больше максимума)
  return Math.ceil(total * 1.05) + 500;  // небольшой запас на округления
}
