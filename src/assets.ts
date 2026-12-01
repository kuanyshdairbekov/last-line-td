// Пути и ключи ассетов. Сами файлы создаются командой `npm run bake`.
export const ATLAS = 'atlas';
export const BG = 'background';

export const SFX_KEYS = [
  'cannon', 'boom', 'frost', 'snipe', 'kill', 'hit', 'up', 'sell', 'wave', 'boss', 'clear', 'heal',
  'meteor', 'freeze', 'repair', 'lose', 'win', 'click', 'error',
  'arrow_0', 'arrow_1', 'arrow_2', 'place_0', 'place_1', 'place_2', 'place_3', 'place_4'
];
export const MUSIC_KEYS = ['music_menu', 'music_battle'];

export const icon = {
  tower: (k: string) => `assets/art/heroine_${k}.webp`,
  enemy: (k: string) => `assets/art/enemy_${k}.webp`
};

/** Перевод '#rrggbb' в число для setTint. */
export function hex(c: string) { return parseInt(c.slice(1, 7), 16); }
