import Phaser from 'phaser';
import { ATLAS, hex } from '../assets';
import { RUNE_FRAMES, MAPS, TOWERS, MAXW, type MapId } from '../game/data';
import { audio } from '../audio';
import { platform } from '../platform';
import { layout, cssCamera, LAYOUT_EVENT, clearScene } from '../layout';
import { Button, text } from '../ui/widgets';
import { C, FONT } from '../ui/theme';
import { settings, VERSION, STUDIO, AUTHOR } from '../settings';
import { flushPending } from '../net/leaderboard';
import { openSettings, openAbout, openLeaderboard, openInstallHint, openMapPick, confirm, bestWave } from '../ui/screens';
import { readSave, clearSave } from '../game/save';

interface Heroine { img: Phaser.GameObjects.Image; baseY: number; ph: number; }

/** Главное меню: название, героини, кнопки разделов. При первом входе — анимированное вступление. */
export class MenuScene extends Phaser.Scene {
  private petals: Phaser.GameObjects.Image[] = [];
  private runeA?: Phaser.GameObjects.Image;
  private runeB?: Phaser.GameObjects.Image;
  private heroines: Heroine[] = [];
  private intro = false;
  private modalOpen = false;

  constructor() { super('menu'); }

  init(data: { intro?: boolean }) { this.intro = !!data?.intro; }

  create() {
    this.build();
    const relayout = () => { this.intro = false; this.modalOpen = false; this.build(); };
    this.game.events.on(LAYOUT_EVENT, relayout);
    const unsub = settings.onChange(() => { if (!this.modalOpen) this.build(); });
    const onKey = (e: KeyboardEvent) => { if (!this.modalOpen && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); this.start(); } };
    document.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => { this.game.events.off(LAYOUT_EVENT, relayout); unsub(); document.removeEventListener('keydown', onKey); });
    platform.setBack(null);
    audio.playMusic('music_menu', 0.3);
    flushPending();   // результат, сыгранный без сети, уходит в рейтинг при следующем открытии меню
    this.cameras.main.fadeIn(this.intro ? 450 : 200, 19, 13, 36);
  }

  start(resume = false, map: MapId = 'sakura') { if (this.modalOpen) return; audio.play('click'); platform.haptic('medium'); this.scene.start('game', { resume, map }); }
  /** Новая партия: сначала выбор карты. */
  private pickMap() { this.modal((sc, close) => openMapPick(sc, id => { clearSave(); close(); this.start(false, id); }, close)); }

  private modal(open: (s: Phaser.Scene, onClose: () => void) => unknown) {
    this.modalOpen = true;
    open(this, () => { this.modalOpen = false; this.build(); });
  }

  private build() {
    clearScene(this);
    this.tweens.killAll();
    cssCamera(this.cameras.main);
    const L = layout(), u = L.u, S = L.safe;
    const wide = L.cssW > L.cssH * 1.15;
    const k = Math.min(S.w / 640, S.h / 400);

    // ключевой арт на весь экран + затемнение под текстом и кнопками
    const ka = this.add.image(L.cssW / 2, L.cssH / 2, 'keyart');
    ka.setScale(Math.max(L.cssW / ka.width, L.cssH / ka.height));
    const shade = this.add.graphics();
    if (wide) {
      shade.fillGradientStyle(0x130d24, 0x130d24, 0x130d24, 0x130d24, 0.55, 0, 0.75, 0.2); shade.fillRect(0, 0, L.cssW * 0.62, L.cssH);
      shade.fillGradientStyle(0x130d24, 0x130d24, 0x130d24, 0x130d24, 0, 0.7, 0, 0.7); shade.fillRect(L.cssW * 0.5, 0, L.cssW * 0.5, L.cssH);
    } else {
      shade.fillGradientStyle(0x130d24, 0x130d24, 0x130d24, 0x130d24, 0.5, 0.5, 0.85, 0.85); shade.fillRect(0, 0, L.cssW, L.cssH);
    }
    this.runeA = undefined; this.runeB = undefined;
    void k;

    // название и героини: слева в альбомной ориентации, сверху в портретной
    const artW = wide ? S.w * 0.6 : S.w, artX = S.x, artCx = artX + artW / 2;
    const big = Math.min(50 * u, artW / 10.5);
    const titleY = wide ? S.y + S.h * 0.2 : S.y + S.h * 0.11;
    const jp = text(this, artCx, titleY - big * 0.62, '最後の砦', big * 0.42, { color: C.pink, stroke: '#2a1a3d', strokeThickness: 5, fontFamily: FONT.jp }).setOrigin(0.5, 1);
    const title = text(this, artCx, titleY, 'ПОСЛЕДНИЙ РУБЕЖ', big, { display: true, color: C.gold, stroke: '#2a1a3d', strokeThickness: 8 }).setOrigin(0.5);
    if (title.width > artW - 24 * u) title.setFontSize(Math.floor(big * (artW - 24 * u) / title.width));
    const best = bestWave(), bestW = bestWave('winter'), bestD = bestWave('desert');
    const tag = text(this, artCx, titleY + big * 0.66, best || bestW || bestD ? `Рекорд: сакура — волна ${best}` + (bestW ? ` · зима — ${bestW}` : '') + (bestD ? ` · пустыня — ${bestD}` : '') + ` из ${MAXW}` : `Удержите замок 30 волн осады`, 14 * u, { bold: false, stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5, 0);

    // героини (ИИ-арт), слегка покачиваются
    this.heroines = [];
    const hh = Math.min(wide ? S.h * 0.38 : S.h * 0.24, 220 * u);
    const hy = wide ? S.y + S.h * 0.66 : S.y + S.h * 0.34;
    const spacing = Math.min(artW / 4.2, hh * 0.8);
    MAPS.sakura.towers.forEach((t, i) => {
      const x = artCx + (i - 1.5) * spacing, y = hy + Math.abs(i - 1.5) * -10 * u;
      const glow = this.add.ellipse(x, y + hh * 0.46, hh * 0.62, hh * 0.13, hex(TOWERS[t].color), 0.35);
      const img = this.add.image(x, y, `icon_tower_${t}`);
      img.setScale(hh / img.height);
      this.heroines.push({ img, baseY: y, ph: i * 1.3 });
      if (this.intro) {
        img.setAlpha(0).setY(y + 34 * u); glow.setAlpha(0);
        this.tweens.add({ targets: img, y, alpha: 1, delay: 500 + i * 110, duration: 520, ease: 'Back.Out' });
        this.tweens.add({ targets: glow, alpha: 0.35, delay: 500 + i * 110, duration: 520 });
      }
    });

    if (this.intro) {
      [jp, title, tag].forEach((o, i) => { const ty = o.y; o.setAlpha(0).setY(ty - 26 * u); this.tweens.add({ targets: o, y: ty, alpha: 1, delay: 80 + i * 140, duration: 520, ease: 'Back.Out' }); });
      title.setScale(1.15); this.tweens.add({ targets: title, scale: 1, delay: 80, duration: 650, ease: 'Back.Out' });
    }

    // кнопки разделов
    const bw = wide ? Math.min(280 * u, S.w * 0.34) : Math.min(300 * u, S.w - 40);
    const save = readSave();
    const nItems = save ? 6 : 5;
    const bh = Math.max(44, Math.min(52 * u, (S.h - 30 * u) / (nItems * 1.22))), gap = Math.min(10 * u, bh * 0.2);
    const bx = wide ? S.x + S.w * 0.6 + (S.w * 0.4 - bw) / 2 : S.x + (S.w - bw) / 2;
    const total = nItems * bh + (nItems - 1) * gap;
    const by = wide ? S.y + (S.h - total) / 2 - 10 * u : Math.min(S.y + S.h - total - 70 * u, hy + 70 * u);
    const items: { label: string; icon: string; primary?: boolean; on: () => void }[] = [
      ...(save ? [
        { label: `Продолжить · ${save.map === 'winter' ? 'зима, ' : save.map === 'desert' ? 'пустыня, ' : ''}волна ${save.wave}`, icon: 'play', primary: true, on: () => this.start(true) },
        { label: 'Новая игра', icon: 'restart', on: () => this.modal((sc, close) => confirm(sc, 'Начать новую игру?', `Сохранённая партия (волна ${save.wave}) будет удалена.`, 'Начать', () => { this.pickMap(); }, close)) }
      ] : [{ label: 'Играть', icon: 'play', primary: true, on: () => this.pickMap() }]),
      // выбор карты прямо из меню (при сохранённой партии — после подтверждения, что она будет удалена)
      { label: 'Выбор карты', icon: 'target', on: () => save
        ? this.modal((sc, close) => confirm(sc, 'Выбрать другую карту?', `Сохранённая партия (волна ${save.wave}) будет удалена.`, 'Выбрать', () => { this.pickMap(); }, close))
        : this.pickMap() },
      { label: 'Лидерборд', icon: 'flag', on: () => this.modal(openLeaderboard) },
      { label: 'Настройки', icon: 'menu', on: () => this.modal(openSettings) },
      { label: 'Об игре', icon: 'info', on: () => this.modal(openAbout) }
    ];
    items.forEach((it, i) => {
      const b = new Button(this, bx, by + i * (bh + gap), { w: bw, h: bh, label: it.label, icon: it.icon, iconSize: bh * 0.44, iconTint: it.primary ? 0x3a0f2e : undefined, style: it.primary ? 'primary' : 'normal', layout: 'row', labelSize: (it.primary ? 19 : 16) * u, onTap: it.on, sound: !it.primary });
      if (this.intro) { b.setAlpha(0); b.x += 30 * u; this.tweens.add({ targets: b, alpha: 1, x: bx, delay: 700 + i * 90, duration: 420, ease: 'Cubic.Out' }); }
    });

    // быстрые переключатели и подписи
    const small = Math.max(40, 42 * u), sgap = 8 * u;
    const quick: { icon: string; on: () => void }[] = [
      { icon: audio.musicOn ? 'music' : 'music_off', on: () => audio.setMusic(!audio.musicOn) },
      { icon: audio.sfxOn ? 'sound' : 'mute', on: () => audio.setSfx(!audio.sfxOn) }
    ];
    if (platform.fullscreenAvailable) quick.push({ icon: platform.isFullscreen ? 'fs_exit' : 'fs', on: () => { platform.toggleFullscreen(); this.time.delayedCall(300, () => this.build()); } });
    else if (platform.fullscreenOffered) quick.push({ icon: 'fs', on: () => this.modal(openInstallHint) });
    quick.forEach((q, i) => new Button(this, S.x + 10 * u + i * (small + sgap), S.y + S.h - small - 8 * u, { w: small, h: small, icon: q.icon, iconSize: small * 0.46, onTap: q.on }));
    const credit = text(this, S.x + S.w - 10 * u, S.y + S.h - 8 * u, `${STUDIO} · автор: ${AUTHOR} · v${VERSION}`, 10.5 * u, { bold: false, color: C.muted, wordWrap: { width: S.w - quick.length * (small + sgap) - 40 * u }, align: 'right' }).setOrigin(1, 1);
    if (credit.width > S.w * 0.55) credit.setFontSize(Math.round(9.5 * u));

    this.petals = [];
    for (let i = 0; i < 26; i++) this.petals.push(this.add.image(-50, -50, ATLAS, 'petal').setScale(0.5 * Math.max(1, k) * 1.4));
    this.intro = false;
  }

  update(time: number) {
    const tm = time / 1000, step = Math.PI / 3, L = layout();
    const fr = (r: number) => Math.floor(((r % step) + step) % step / step * RUNE_FRAMES);
    this.runeA?.setFrame(`rune_meteor_a_${fr(tm * 0.5)}`);
    this.runeB?.setFrame(`rune_meteor_b_${fr(-tm * 0.8)}`);
    for (const h of this.heroines) if (!this.tweens.isTweening(h.img)) h.img.setY(h.baseY + Math.sin(tm * 2.2 + h.ph) * 3);
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.setPosition(((i * 97 + tm * (24 + (i % 5) * 6)) % (L.cssW + 40)) - 20, ((i * 53.7 + tm * (16 + (i % 4) * 4)) % L.cssH) + Math.sin(tm * 1.3 + i) * 12);
      p.setRotation(tm * 2 + i);
    }
  }
}
