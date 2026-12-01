// Экраны меню: настройки, об игре, как играть, лидерборд, подтверждение.
import Phaser from 'phaser';
import { Modal } from './panels';
import { settings, VERSION, STUDIO, AUTHOR, type Quality } from '../settings';
import { platform } from '../platform';
import { MAXW } from '../game/data';
import { C } from './theme';
import { layout } from '../layout';

type Scene = Phaser.Scene;
export const BEST_KEY = 'last-line-best';
export function bestWave() { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { return 0; } }

export function openSettings(scene: Scene, onClose?: () => void) {
  const m = new Modal(scene, { title: 'Настройки', onClose: onClose || (() => { /* закрыть */ }) });
  m.slider('Музыка', 'music', settings.musicVolume, v => settings.set({ musicVolume: v }));
  m.slider('Звуки', 'sound', settings.sfxVolume, v => settings.set({ sfxVolume: v }));
  if (platform.touch || platform.inTelegram) m.toggle('Вибрация', 'vibro', platform.vibration, v => { platform.setVibration(v); if (v) platform.haptic('medium'); });
  m.choice<Quality>('Графика', 'info', [{ value: 'high', label: 'Высокая' }, { value: 'low', label: 'Экономная' }], settings.quality, v => settings.set({ quality: v }));
  if (platform.fullscreenAvailable) m.toggle('Полный экран', 'fs', platform.isFullscreen, () => platform.toggleFullscreen());
  m.buttons([{ label: 'Сбросить рекорд', icon: 'restart', onTap: () => confirm(scene, 'Сбросить рекорд?', `Лучший результат (волна ${bestWave()}) будет удалён.`, 'Сбросить', () => { try { localStorage.removeItem(BEST_KEY); } catch { /* ignore */ } }) }]);
  return m.open();
}

export function openAbout(scene: Scene, onClose?: () => void) {
  const m = new Modal(scene, { title: 'Об игре', subtitle: 'Последний рубеж · 最後の砦', onClose: onClose || (() => { /* закрыть */ }) });
  if (scene.textures.exists('studio_logo')) {
    const lh = Math.round(92 * layout().u);
    m.custom(lh, (c, x, y, w) => { const im = scene.add.image(x + w / 2, y, 'studio_logo').setOrigin(0.5, 0); im.setScale(lh / im.height); c.add(im); });
  } else m.paragraph(`Студия\n${STUDIO}`, { display: true, color: C.gold });
  m.paragraph(`Автор проекта\n${AUTHOR}`, { display: true, color: C.pink });
  m.paragraph('Аниме tower defense: героини-защитницы, монстры из японского фольклора и замок, который нужно удержать 30 волн.', { color: C.muted });
  m.paragraph(`Версия ${VERSION} · Phaser 4\nШрифты: Rubik, Nunito, M PLUS Rounded 1c (SIL OFL)\n© 2026 ${STUDIO}`, { size: 11.5, color: C.muted });
  m.buttons([{ label: 'Как играть', icon: 'info', onTap: () => openHowTo(scene) }]);
  return m.open();
}

export function openHowTo(scene: Scene, onClose?: () => void) {
  const touch = platform.touch;
  const m = new Modal(scene, { title: 'Как играть', onClose: onClose || (() => { /* закрыть */ }), width: 420 * Math.min(1.3, 1) });
  const lines = touch ? [
    '• Выберите героиню и коснитесь свободной клетки — появится примерка с радиусом. Коснитесь ещё раз или нажмите ✓.',
    '• Коснитесь героини, чтобы улучшить её, продать или сменить цель.',
    '• Долгое нажатие на врага или кнопку — подсказка.',
    '• Звездопад: ведите пальцем прицел и отпустите.'
  ] : [
    '• 1–4 — выбрать героиню, клик по клетке — поставить. ПКМ или Esc — отмена.',
    '• Клик по героине — улучшить, продать, сменить цель.',
    '• Пробел — волна (досрочный вызов даёт бонус золота). Q/W/E — магия, P — пауза, F — полный экран.',
    '• Наведите курсор на кнопку, чтобы увидеть подсказку.'
  ];
  m.paragraph(lines.join('\n'), { align: 'left', size: 13 });
  m.paragraph('Броня гасит слабые удары: против самураев, големов и демонов нужны Ведьма огня и Кицунэ. Шаманок выбивайте режимом цели «Слабый».', { color: C.muted, size: 12 });
  return m.open();
}

export function openLeaderboard(scene: Scene, onClose?: () => void) {
  const best = bestWave();
  const m = new Modal(scene, { title: 'Лидерборд', onClose: onClose || (() => { /* закрыть */ }) });
  m.paragraph('Скоро', { display: true, size: 20, color: C.pink });
  m.paragraph('Мировой рейтинг игроков появится в ближайшем обновлении: очки за каждую партию, таблицы за неделю и за всё время.', { color: C.muted });
  m.paragraph(best ? `Ваш лучший результат на этом устройстве:\nволна ${best} из ${MAXW}` : 'Сыграйте партию — ваш результат появится здесь.', { display: true, color: C.gold });
  return m.open();
}

export function confirm(scene: Scene, title: string, body: string, okLabel: string, onOk: () => void) {
  const m = new Modal(scene, { title, subtitle: body, titleColor: C.rose, depth: 200 });
  m.buttons([
    { label: okLabel, primary: true, onTap: () => { m.close(); onOk(); } },
    { label: 'Отмена', onTap: () => m.close() }
  ], 2);
  return m.open();
}
