// Игровые таблицы и константы. Общие для игры и генератора ассетов.

export const CELL = 40, COLS = 16, ROWS = 10;
export const W = COLS * CELL, H = ROWS * CELL;
export const MAXW = 30, MAXHP = 20, MAXL = 3;

export const PATH_PTS: [number, number][] = [[-1, 1], [3, 1], [3, 4], [7, 4], [7, 1], [11, 1], [11, 6], [4, 6], [4, 8], [13, 8]];
export const FORT = { x0: 552, y0: 240, x1: 640, y1: 400, gy: 340 };
export const FLY = { x0: -12, y0: 60, x1: 546, y1: 340, len: 0 };
FLY.len = Math.hypot(FLY.x1 - FLY.x0, FLY.y1 - FLY.y0);
// препятствия: [тип, колонка, строка]. Строить на них нельзя.
export const OBST: [string, number, number][] = [['t', 0, 5], ['t', 1, 6], ['t', 14, 0], ['t', 15, 2], ['t', 13, 5], ['t', 9, 3], ['t', 1, 9], ['t', 7, 9], ['t', 12, 3], ['r', 5, 2], ['r', 2, 7], ['r', 12, 7], ['r', 10, 3], ['r', 0, 3],
  // у портала: башни здесь убивали врагов прямо в момент появления
  ['t', 0, 0], ['r', 1, 0], ['t', 2, 0], ['t', 0, 2], ['r', 1, 2], ['t', 2, 2], ['t', 1, 3], ['r', 2, 3]];
export const FLAMES: [number, number][] = [[566, 262], [618, 372], [604, 298], [570, 318], [630, 258], [590, 384]];

export type TowerType = 'arrow' | 'cannon' | 'frost' | 'sniper';
export type TargetMode = 'first' | 'last' | 'strong' | 'weak';

export interface TowerDef {
  name: string; key: string; cost: number; color: string;
  range: number[]; dmg: number[]; rate: number[]; up: number[];
  desc: string; splash?: number[]; slow?: number[]; mode?: TargetMode;
}

export const TOWERS: Record<TowerType, TowerDef> = {
  arrow: { name: 'Лучница', key: '1', cost: 50, color: '#ff8fc0', range: [110, 120, 130, 140], dmg: [8, 14, 24, 42], rate: [2.5, 3, 3.6, 4.4], up: [45, 85, 170], desc: 'Быстрые стрелы света по одной цели', mode: 'first' },
  cannon: { name: 'Ведьма огня', key: '2', cost: 100, color: '#ff6a4a', range: [100, 105, 110, 118], dmg: [30, 55, 95, 165], rate: [0.8, 0.9, 1, 1.15], up: [70, 130, 250], desc: 'Огненный шар: взрыв по области, пробивает броню', splash: [42, 48, 56, 66], mode: 'first' },
  frost: { name: 'Снежная дева', key: '3', cost: 75, color: '#7fd8ff', range: [90, 100, 110, 120], dmg: [0, 0, 0, 0], rate: [1.2, 1.4, 1.6, 1.9], up: [60, 110, 200], desc: 'Замедляет всех рядом (сама не ранит), замёрзшие получают +25% урона', slow: [0.55, 0.42, 0.3, 0.22] },
  sniper: { name: 'Кицунэ', key: '4', cost: 150, color: '#c59bff', range: [230, 250, 270, 300], dmg: [75, 140, 250, 450], rate: [0.45, 0.5, 0.55, 0.65], up: [100, 180, 320], desc: 'Дальний мощный выстрел', mode: 'strong' }
};
export const TKEYS: TowerType[] = ['arrow', 'cannon', 'frost', 'sniper'];
export const MODES: TargetMode[] = ['first', 'last', 'strong', 'weak'];
export const MODENAME: Record<TargetMode, string> = { first: 'Первый', last: 'Последний', strong: 'Сильный', weak: 'Слабый' };

export type EnemyType = 'grunt' | 'runner' | 'flyer' | 'healer' | 'knight' | 'tank' | 'ram' | 'boss';
export interface EnemyDef { name: string; hp: number; sp: number; rew: number; r: number; leak: number; armor: number; ag: number; fly?: boolean; res?: number; }

// armor / ag: броня = armor + волна * ag. Слабые удары режутся бронёй (не меньше 30% урона). res: стойкость к замедлению.
export const ENEMY: Record<EnemyType, EnemyDef> = {
  grunt: { name: 'Гоблин', hp: 42, sp: 48, rew: 5, r: 8, leak: 1, armor: 0, ag: 0 },
  runner: { name: 'Ниндзя', hp: 26, sp: 92, rew: 4, r: 7, leak: 1, armor: 0, ag: 0 },
  flyer: { name: 'Тэнгу', hp: 30, sp: 70, rew: 6, r: 8, leak: 1, armor: 0, ag: 0, fly: true },
  healer: { name: 'Шаманка', hp: 90, sp: 44, rew: 9, r: 8, leak: 1, armor: 0, ag: 0 },
  knight: { name: 'Самурай', hp: 300, sp: 38, rew: 14, r: 10, leak: 2, armor: 10, ag: 0.5 },
  tank: { name: 'Голем', hp: 170, sp: 34, rew: 11, r: 11, leak: 2, armor: 3, ag: 0.35 },
  ram: { name: 'Они-таран', hp: 650, sp: 30, rew: 30, r: 13, leak: 8, armor: 8, ag: 0.5, res: 0.5 },
  boss: { name: 'Демон-лорд', hp: 1100, sp: 26, rew: 70, r: 14, leak: 5, armor: 8, ag: 0.6, res: 0.5 }
};
export const EORDER: EnemyType[] = ['grunt', 'runner', 'flyer', 'healer', 'knight', 'tank', 'ram', 'boss'];
export const DEATH_COLOR: Record<EnemyType, string> = { grunt: '#8fb37a', runner: '#e3e8ee', flyer: '#6d4f8f', healer: '#cfe8c4', knight: '#9aa6b4', tank: '#7d8ea3', ram: '#8a5a2b', boss: '#e5534b' };
// высота от центра врага до верха головы (для полоски HP), в единицах r/8
export const ENEMY_TOP: Record<EnemyType, number> = { grunt: 16, runner: 14, flyer: 16, healer: 16, knight: 22, tank: 13, ram: 21, boss: 26 };
export const ENEMY_LIFT: Record<EnemyType, number> = { grunt: 0, runner: 0, flyer: 9, healer: 0, knight: 0, tank: 0, ram: 0, boss: 4 };

export type AbilityType = 'meteor' | 'freeze' | 'repair';
export const ABIL: Record<AbilityType, { name: string; key: string; cd: number; tip: string }> = {
  meteor: { name: 'Звездопад', key: 'Q', cd: 45, tip: 'Удар по области: выберите точку на карте' },
  freeze: { name: 'Ледяной мир', key: 'W', cd: 60, tip: 'Ледяной ветер замедляет всех врагов на 4 секунды' },
  repair: { name: 'Лепестки', key: 'E', cd: 80, tip: 'Дух сакуры чинит замок на 3 единицы' }
};
export const ABKEYS: AbilityType[] = ['meteor', 'freeze', 'repair'];

// Кадры анимации, общие для генератора и рендера
export const TOWER_FRAMES = 24;   // кадров idle-анимации героини (период 2π секунд игрового времени)
export const ENEMY_FRAMES = 16;   // кадров цикла ходьбы
export const RUNE_FRAMES = 8;     // кадров вращения рунного круга (симметрия 60°)
export const FLAME_FRAMES = 8;
export const BANNER_FRAMES = 12;
