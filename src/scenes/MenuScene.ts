import Phaser from 'phaser';
import { ATLAS } from '../assets';
import { RUNE_FRAMES, MAXW } from '../game/data';
import { audio } from '../audio';
import { platform } from '../platform';
import { layout, cssCamera, LAYOUT_EVENT } from '../layout';
import { Button, text } from '../ui/widgets';
import { C } from '../ui/theme';

const BEST_KEY = 'last-line-best';

/** Титульный экран: название, рекорд, кнопки. Полноценное меню (лидерборд, настройки, авторы) — этап 2. */
export class MenuScene extends Phaser.Scene {
  private petals: Phaser.GameObjects.Image[] = [];
  private runeA?: Phaser.GameObjects.Image;
  private runeB?: Phaser.GameObjects.Image;

  constructor() { super('menu'); }

  create() {
    this.build();
    const relayout = () => this.build();
    this.game.events.on(LAYOUT_EVENT, relayout);
    this.events.once('shutdown', () => this.game.events.off(LAYOUT_EVENT, relayout));
    platform.setBack(null);
    audio.playMusic('music_menu', 0.3);
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); this.start(); } };
    document.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => document.removeEventListener('keydown', onKey));
  }

  private start() { audio.play('click'); platform.haptic('medium'); this.scene.start('game'); }

  private build() {
    this.children.removeAll(true);
    cssCamera(this.cameras.main);
    const L = layout(), u = L.u, cx = L.safe.x + L.safe.w / 2, cy = L.safe.y + L.safe.h / 2;
    const k = Math.min(L.safe.w / 640, L.safe.h / 400) * 1.15;
    this.runeA = this.add.image(cx, cy - 30 * u, ATLAS, 'rune_meteor_a_0').setScale(0.9 * k).setTint(0xff9ad0).setAlpha(0.5);
    this.runeB = this.add.image(cx, cy - 30 * u, ATLAS, 'rune_meteor_b_0').setScale(0.9 * k).setTint(0xffe9a8).setAlpha(0.45);

    const big = Math.min(46 * u, L.safe.w / 12);
    const title = text(this, cx, cy - big * 0.9, 'ПОСЛЕДНИЙ РУБЕЖ', big, { display: true, color: C.gold, stroke: '#2a1a3d', strokeThickness: 8 }).setOrigin(0.5);
    text(this, cx, title.y - title.height / 2 - 4, '最後の砦', big * 0.42, { color: C.pink, stroke: '#2a1a3d', strokeThickness: 5, fontFamily: '"M PLUS Rounded 1c", sans-serif' }).setOrigin(0.5, 1);
    let best = 0; try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { /* ignore */ }
    text(this, cx, title.y + title.height / 2 + 4, best ? `Лучший результат: волна ${best} из ${MAXW}` : `Защитите замок от ${MAXW} волн осады`, 14 * u, { bold: false, stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5, 0);

    const bw = Math.min(260 * u, L.safe.w - 40), bh = Math.max(48, 52 * u);
    const by = Math.min(L.safe.y + L.safe.h - bh * 2 - 30 * u, title.y + title.height / 2 + 44 * u);
    new Button(this, cx - bw / 2, by, { w: bw, h: bh, style: 'primary', label: 'Играть', labelSize: 20 * u, onTap: () => this.start(), sound: false });
    const small = bh * 0.86, gap = 10 * u;
    const opts: { icon: string; on: () => void }[] = [
      { icon: audio.musicOn ? 'music' : 'music_off', on: () => { audio.setMusic(!audio.musicOn); this.build(); } },
      { icon: audio.sfxOn ? 'sound' : 'mute', on: () => { audio.setSfx(!audio.sfxOn); this.build(); } }
    ];
    if (platform.fullscreenAvailable) opts.push({ icon: platform.isFullscreen ? 'fs_exit' : 'fs', on: () => platform.toggleFullscreen() });
    const rw = opts.length * small + (opts.length - 1) * gap;
    opts.forEach((o, i) => new Button(this, cx - rw / 2 + i * (small + gap), by + bh + 14 * u, { w: small, h: small, icon: o.icon, iconSize: small * 0.46, onTap: o.on }));

    text(this, L.safe.x + L.safe.w - 8, L.safe.y + L.safe.h - 6, 'Автор проекта — Куаныш Даирбеков', 11 * u, { bold: false, color: C.muted }).setOrigin(1, 1);
    this.petals = [];
    for (let i = 0; i < 26; i++) this.petals.push(this.add.image(0, 0, ATLAS, 'petal').setScale(0.5 * k * 1.4));
  }

  update(time: number) {
    const tm = time / 1000, step = Math.PI / 3, L = layout();
    const fr = (r: number) => Math.floor(((r % step) + step) % step / step * RUNE_FRAMES);
    this.runeA?.setFrame(`rune_meteor_a_${fr(tm * 0.5)}`);
    this.runeB?.setFrame(`rune_meteor_b_${fr(-tm * 0.8)}`);
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.setPosition(((i * 97 + tm * (24 + (i % 5) * 6)) % (L.cssW + 40)) - 20, ((i * 53.7 + tm * (16 + (i % 4) * 4)) % L.cssH) + Math.sin(tm * 1.3 + i) * 12);
      p.setRotation(tm * 2 + i);
    }
  }
}
