import { MAP_IDS, MAPS, MAXW, type MapId } from '../game/data';
// Экраны меню: настройки, об игре, как играть, лидерборд, подтверждение.
import Phaser from 'phaser';
import { Modal } from './panels';
import { settings, VERSION, STUDIO, AUTHOR, type Quality } from '../settings';
import { platform } from '../platform';

import { C } from './theme';
import { layout } from '../layout';
import { audio } from '../audio';
import { Button, text } from './widgets';
import { fetchBoard, playerName, hasName, setPlayerName, validName, errorText } from '../net/leaderboard';
import { sendReport } from '../diag';

type Scene = Phaser.Scene;
export const BEST_KEY = 'last-line-best';
/** Рекорд хранится отдельно для каждой карты (ключ сакуры прежний). */
export const bestKey = (map: MapId = 'sakura') => map === 'sakura' ? BEST_KEY : `${BEST_KEY}-${map}`;
export function bestWave(map: MapId = 'sakura') { try { return parseInt(localStorage.getItem(bestKey(map)) || '0', 10) || 0; } catch { return 0; } }

export function openSettings(scene: Scene, onClose?: () => void) {
  const m = new Modal(scene, { title: 'Настройки', onClose: onClose || (() => { /* закрыть */ }) });
  m.slider('Музыка', 'music', settings.musicVolume, v => settings.set({ musicVolume: v }));
  m.slider('Звуки', 'sound', settings.sfxVolume, v => settings.set({ sfxVolume: v }));
  if (platform.touch || platform.inTelegram) m.toggle('Вибрация', 'vibro', platform.vibration, v => { platform.setVibration(v); if (v) platform.haptic('medium'); });
  m.choice<Quality>('Графика', 'info', [{ value: 'high', label: 'Высокая' }, { value: 'low', label: 'Экономная' }], settings.quality, v => settings.set({ quality: v }));
  if (platform.fullscreenAvailable) m.toggle('Полный экран', 'fs', platform.isFullscreen, () => platform.toggleFullscreen());
  m.buttons([{ label: 'Сообщить об ошибке', icon: 'flag', onTap: () => openReport(scene, { from: 'settings' }) }]);
  m.buttons([{ label: 'Сбросить рекорд', icon: 'restart', onTap: () => confirm(scene, 'Сбросить рекорд?', `Лучший результат (волна ${bestWave()}) будет удалён.`, 'Сбросить', () => { try { MAP_IDS.forEach(id => localStorage.removeItem(bestKey(id))); } catch { /* ignore */ } }) }]);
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
    '• Волны стартуют сами по таймеру; Пробел — вызвать раньше (досрочный вызов даёт бонус золота). Q/W/E — магия, P — пауза, F — полный экран.',
    '• Наведите курсор на кнопку, чтобы увидеть подсказку.'
  ];
  m.paragraph(lines.join('\n'), { align: 'left', size: 13 });
  m.paragraph('Очки: враги, отбитые волны, досрочный вызов и уцелевший замок — подробно в «Лидерборд → ?».', { color: C.gold, size: 12 });
  m.paragraph('Пустынный квартал: на вас идёт отряд налётчиков — боевики, дроны, штурмовики со щитами, подрывники и багги-таран во главе с главарём банды.', { color: C.muted, size: 12 });
  m.paragraph('Новогодняя ночь: снеговик, погибая, рассыпается на два снежка; Фея гирлянды (клавиша 5) бьёт искрой, перескакивающей между врагами.', { color: C.muted, size: 12 });
  m.paragraph('Броня гасит слабые удары: против самураев, големов и демонов нужны Ведьма огня и Кицунэ. Шаманок выбивайте режимом цели «Слабый».', { color: C.muted, size: 12 });
  return m.open();
}

/** Как начисляются очки (те же правила, что в sim.ts и в проверке на сервере — game/score.ts). */
export function openScoring(scene: Scene, onClose?: () => void) {
  const m = new Modal(scene, { title: 'Как считаются очки', onClose: onClose || (() => { /* закрыть */ }), width: 420, depth: 230 });
  m.paragraph([
    '• Враг — его награда в золоте × 10. Гоблин ≈ 50, самурай ≈ 140, демон-лорд ≈ 700; с каждой волной награда растёт на 3,5%.',
    '• Отбитая волна — 100 × номер волны (10-я волна — 1 000). Засчитывается, когда побеждён её последний враг, даже если уже вызвана следующая.',
    '• Досрочный вызов волны — (15 + 2 × номер волны) × 5.',
    '• Победа на 30-й волне — ещё 500 за каждую уцелевшую жизнь замка.'
  ].join('\n'), { align: 'left', size: 13 });
  m.paragraph('В рейтинге — ваш лучший результат за неделю и за всё время. Он отправляется в конце партии, если указано имя.', { color: C.muted, size: 12 });
  return m.open();
}

/** Выбор карты перед новой партией. */
export function openMapPick(scene: Scene, onPick: (id: MapId) => void, onClose?: () => void) {
  const m = new Modal(scene, { title: 'Выберите карту', onClose: onClose || (() => { /* закрыть */ }), width: 420 });
  for (const id of MAP_IDS) {
    const M = MAPS[id], best = bestWave(id);
    m.buttons([{ label: M.name + (id === 'desert' ? '  ★ новая' : ''), icon: id === 'winter' ? 'freeze' : 'play', primary: id === 'desert', onTap: () => { m.close(); onPick(id); } }]);
    m.paragraph(M.sub + (best ? ` · рекорд: волна ${best} из ${MAXW}` : ''), { color: C.muted, size: 12 });
  }
  return m.open();
}

/** Мировой рейтинг: вкладки «Неделя» / «Всё время», топ и место игрока. */
export function openLeaderboard(scene: Scene, onClose?: () => void) {
  const L = layout(), u = L.u, rowH = Math.round(24 * u);
  // сколько строк влезает в одну колонку: высота экрана минус заголовок, вкладки, кнопка имени и отступы
  const rowsN = Math.max(3, Math.min(10, Math.floor((L.safe.h - 80 - 120 * u) / rowH) - 2));
  const m = new Modal(scene, { title: 'Лидерборд', onClose: onClose || (() => { /* закрыть */ }), width: 400 * u, depth: 150 });
  let box: { c: Phaser.GameObjects.Container; x: number; y: number; w: number } | null = null;
  let list: Phaser.GameObjects.Container | null = null;
  let period: 'week' | 'all' = 'week', map: MapId = 'sakura';
  const render = () => {
    if (!box || !box.c.scene) return;
    list?.destroy();
    const { c, x, y, w } = box;
    list = scene.add.container(0, 0); c.add(list);
    const msg = (t: string, col = C.muted) => list!.add(text(scene, x + w / 2, y + rowH * 2, t, 13 * u, { bold: false, color: col, align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0));
    msg('Загрузка…');
    const want = period, wantMap = map;
    fetchBoard(want, wantMap).then(b => {
      if (!list || !list.scene || want !== period || wantMap !== map) return;
      list.removeAll(true);
      if (!b.top.length) { msg(want === 'week' ? 'На этой неделе ещё никто не играл.\nСтаньте первым!' : 'Рейтинг пока пуст. Сыграйте первую партию!', C.fg); return; }
      const rows = b.top.slice(0, rowsN);
      const showMe = b.me && !rows.some(r => r.me);
      rows.forEach((r, i) => row(list!, x, y + i * rowH, w, r.rank, r.name, r.score, r.won ? 'победа' : `волна ${r.wave}`, r.me));
      if (showMe) {
        list.add(text(scene, x + w / 2, y + rows.length * rowH + 2, '…', 12 * u, { color: C.muted }).setOrigin(0.5, 0));
        row(list, x, y + (rows.length + 1) * rowH, w, b.me!.rank, playerName() || 'Вы', b.me!.score, '', true);
      }
    }).catch(e => { if (list?.scene) { list.removeAll(true); msg(errorText(e), C.danger); } });
  };
  const row = (c: Phaser.GameObjects.Container, x: number, y: number, w: number, rank: number, name: string, score: number, note: string, me: boolean) => {
    const g = scene.add.graphics();
    if (me) { g.fillStyle(C.pinkN, 0.22); g.fillRoundedRect(x, y + 1, w, rowH - 2, 8); }
    const rc = rank === 1 ? C.gold : rank === 2 ? '#d8e1f0' : rank === 3 ? '#ffb38a' : C.muted;
    c.add([g,
      text(scene, x + 8, y + rowH / 2, `#${rank}`, 13 * u, { display: true, color: rc }).setOrigin(0, 0.5),
      text(scene, x + 48 * u, y + rowH / 2, name, 13 * u, { color: me ? C.pink : C.fg }).setOrigin(0, 0.5),
      text(scene, x + w - 92 * u, y + rowH / 2, note, 11 * u, { bold: false, color: C.muted }).setOrigin(1, 0.5),
      text(scene, x + w - 8, y + rowH / 2, score.toLocaleString('ru-RU'), 13 * u, { display: true, color: C.gold }).setOrigin(1, 0.5)]);
  };
  m.choice<MapId>('Карта', 'play', MAP_IDS.map(id => ({ value: id, label: id === 'winter' ? 'Зима' : id === 'desert' ? 'Пустыня' : 'Сакура' })), 'sakura', v => { map = v; render(); });
  m.choice<'week' | 'all'>('Период', 'flag', [{ value: 'week', label: 'Неделя' }, { value: 'all', label: 'Всё время' }], 'week', v => { period = v; render(); });
  m.custom((rowsN + 2) * rowH, (c, x, y, w) => { box = { c, x, y, w }; render(); });
  let nameBtn: Button | null = null;
  m.custom(m.rowH, (c, x, y, w) => {
    const qw = m.rowH;
    c.add(new Button(scene, x + w - qw, y, { w: qw, h: m.rowH, icon: 'info', iconSize: m.rowH * 0.45, onTap: () => openScoring(scene) }));
    nameBtn = new Button(scene, x, y, { w: w - qw - 8, h: m.rowH, label: hasName() ? `Ваше имя: ${playerName()}` : 'Указать имя для рейтинга', icon: 'flag', iconSize: m.rowH * 0.45, layout: 'row', labelSize: 14 * u,
      onTap: () => openNameEntry(scene, () => { nameBtn?.setLabel(`Ваше имя: ${playerName()}`); render(); }) });
    c.add(nameBtn);
  });
  return m.open();
}

/** Ввод имени для рейтинга. */
export function openNameEntry(scene: Scene, onSaved?: () => void) {
  let value = playerName();
  const m = new Modal(scene, { title: 'Ваше имя', subtitle: 'Оно будет видно в мировом рейтинге. 2–16 символов.', depth: 220, onClose: () => { /* отмена */ } });
  const save = () => {
    if (!validName(value)) { scene.sound && audio.play('error'); platform.haptic('error'); return; }
    setPlayerName(value); m.close(); onSaved?.();
  };
  m.input(value, 'Например, Сакура', v => { value = v; }, save);
  m.buttons([{ label: 'Сохранить', icon: 'check', primary: true, onTap: save }]);
  return m.open();
}

/** iPhone: Safari не даёт сайтам полноэкранный режим — объясняем установку на экран «Домой» (там нет адресной строки). */
export function openInstallHint(scene: Scene, onClose?: () => void) {
  const m = new Modal(scene, { title: 'На весь экран', onClose: onClose || (() => { /* закрыть */ }) });
  m.paragraph('Safari на iPhone не разрешает сайтам скрывать адресную строку. Установите игру как приложение — тогда она откроется на весь экран:', { color: C.muted });
  m.paragraph('1. Нажмите «Поделиться» внизу Safari (квадрат со стрелкой вверх).\n2. Выберите «На экран «Домой»» и нажмите «Добавить».\n3. Запускайте игру с новой иконки на рабочем столе.', { align: 'left', size: 14 });
  m.paragraph('Прогресс и настройки сохранятся. Игра также работает без интернета.', { color: C.muted, size: 12 });
  return m.open();
}

/** Отправка журнала диагностики; игрок получает короткий код, который сообщает разработчику. */
export function openReport(scene: Scene, extra: Record<string, unknown> = {}, onClose?: () => void) {
  const u = layout().u;
  const m = new Modal(scene, { title: 'Сообщить об ошибке', onClose: onClose || (() => { /* закрыть */ }), depth: 220 });
  m.paragraph('Отправляем разработчику журнал последних касаний и размеры экрана. Личные данные не передаются.', { color: C.muted });
  let codeT: Phaser.GameObjects.Text | null = null;
  m.custom(Math.round(64 * u), (c, x, y, w) => {
    codeT = text(scene, x + w / 2, y + 4, 'Отправка…', 26 * u, { display: true, color: C.gold, stroke: '#2a1a3d', strokeThickness: 5 }).setOrigin(0.5, 0);
    c.add(codeT);
  });
  m.paragraph('Пришлите этот код вместе с описанием: что нажимали и что произошло.', { size: 12, color: C.muted });
  m.open();
  sendReport(extra)
    .then(code => { if (codeT?.scene) codeT.setText(`Код: ${code}`); })
    .catch(e => { if (codeT?.scene) codeT.setText(errorText(e)).setFontSize(Math.round(14 * u)).setColor(C.danger); });
  return m;
}

export function confirm(scene: Scene, title: string, body: string, okLabel: string, onOk: () => void, onClose?: () => void) {
  const m = new Modal(scene, { title, subtitle: body, titleColor: C.rose, depth: 200, onClose });
  m.buttons([
    { label: okLabel, primary: true, onTap: () => { m.close(); onOk(); } },
    { label: 'Отмена', onTap: () => m.close() }
  ], 2);
  return m.open();
}
