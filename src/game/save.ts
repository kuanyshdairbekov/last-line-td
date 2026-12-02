// Автосохранение партии между волнами: после перезагрузки можно продолжить с той же волны.
import { CELL, TOWERS, type TowerType, type TargetMode, type AbilityType, type MapId } from './data';
import { MAP } from './path';
import { WAVE_GAP, type Sim } from './sim';

const KEY = 'last-line-save';

export interface SaveData {
  v: 1; at: number; map?: MapId;
  gold: number; lives: number; wave: number; score: number; kills: number; time: number;
  cd: Record<AbilityType, number>;
  towers: { type: TowerType; level: number; c: number; r: number; mode: TargetMode; spent: number }[];
}

export function snapshot(sim: Sim): SaveData {
  const S = sim.S;
  return {
    v: 1, at: Date.now(), map: MAP.id, gold: S.gold, lives: S.lives, wave: S.wave, score: S.score, kills: S.kills, time: Math.round(S.time),
    cd: { ...S.cd },
    towers: S.towers.map(t => ({ type: t.type, level: t.level, c: t.c, r: t.r, mode: t.mode, spent: t.spent }))
  };
}

export function writeSave(d: SaveData) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* приватный режим */ } }
export function clearSave() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
export function readSave(): SaveData | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null') as SaveData | null;
    return d && d.v === 1 && d.wave > 0 && Array.isArray(d.towers) ? d : null;
  } catch { return null; }
}

/** Восстанавливает партию в только что созданной симуляции (между волнами, без врагов). */
export function restore(sim: Sim, d: SaveData) {
  const S = sim.S;
  S.gold = d.gold; S.lives = d.lives; S.wave = d.wave; S.score = d.score; S.kills = d.kills; S.time = d.time;
  S.cd = { ...S.cd, ...d.cd };
  S.next = S.nextMax = WAVE_GAP;
  for (const t of d.towers) {
    if (!TOWERS[t.type] || !sim.canBuild(t.c, t.r)) continue;
    const tower = { id: 100000 + S.towers.length, type: t.type, level: Math.max(0, Math.min(3, t.level)), c: t.c, r: t.r, x: t.c * CELL + CELL / 2, y: t.r * CELL + CELL / 2, cd: 0, angle: -0.6, spent: t.spent, recoil: 0, tgt: null, mode: t.mode };
    S.towers.push(tower); S.occ[t.r][t.c] = tower;
  }
}
