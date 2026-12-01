import Phaser from 'phaser';
import { ATLAS, hex } from '../assets';
import { RUNE_FRAMES, TOWER_FRAMES, TKEYS, TOWERS, MAXW } from '../game/data';
import { audio } from '../audio';
import { platform } from '../platform';
import { layout, cssCamera, LAYOUT_EVENT } from '../layout';
import { Button, text } from '../ui/widgets';
import { C, FONT } from '../ui/theme';
import { settings, VERSION, STUDIO, AUTHOR } from '../settings';
import { openSettings, openAbout, openLeaderboard, bestWave } from '../ui/screens';

interface Heroine { base: Phaser.GameObjects.Image; rune: Phaser.GameObjects.Image; body: Phaser.GameObjects.Image; wpn?: Phaser.GameObjects.Image; crystal?: Phaser.GameObjects.Image; type: string; }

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
    this.cameras.main.fadeIn(this.intro ? 450 : 200, 19, 13, 36);
  }

  start() { if (this.modalOpen) return; audio.play('click'); platform.haptic('medium'); this.scene.start('game'); }

  private modal(open: (s: Phaser.Scene, onClose: () => void) => unknown) {
    this.modalOpen = true;
    open(this, () => { this.modalOpen = false; this.build(); });
  }

  private build() {
    this.children.removeAll(true);
    this.tweens.killAll();
    cssCamera(this.cameras.main);
    const L = layout(), u = L.u, S = L.safe;
    const wide = L.cssW > L.cssH * 1.15;
    const k = Math.min(S.w / 640, S.h / 400);

    // фоновые руны
    const rc = { x: S.x + S.w * (wide ? 0.32 : 0.5), y: S.y + S.h * (wide ? 0.5 : 0.3) };
    this.runeA = this.add.image(rc.x, rc.y, ATLAS, 'rune_meteor_a_0').setScale(0.9 * k * 1.3).setTint(0xff9ad0).setAlpha(0.35);
    this.runeB = this.add.image(rc.x, rc.y, ATLAS, 'rune_meteor_b_0').setScale(0.9 * k * 1.3).setTint(0xffe9a8).setAlpha(0.3);

    // название и героини: слева в альбомной ориентации, сверху в портретной
    const artW = wide ? S.w * 0.6 : S.w, artX = S.x, artCx = artX + artW / 2;
    const big = Math.min(50 * u, artW / 10.5);
    const titleY = wide ? S.y + S.h * 0.25 : S.y + S.h * 0.13;
    const jp = text(this, artCx, titleY - big * 0.62, '最後の砦', big * 0.42, { color: C.pink, stroke: '#2a1a3d', strokeThickness: 5, fontFamily: FONT.jp }).setOrigin(0.5, 1);
    const title = text(this, artCx, titleY, 'ПОСЛЕДНИЙ РУБЕЖ', big, { display: true, color: C.gold, stroke: '#2a1a3d', strokeThickness: 8 }).setOrigin(0.5);
    if (title.width > artW - 24 * u) title.setFontSize(Math.floor(big * (artW - 24 * u) / title.width));
    const best = bestWave();
    const tag = text(this, artCx, titleY + big * 0.66, best ? `Лучший результат: волна ${best} из ${MAXW}` : `Удержите замок 30 волн осады`, 14 * u, { bold: false, stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5, 0);

    // героини на платформах
    this.heroines = [];
    const hy = wide ? S.y + S.h * 0.68 : S.y + S.h * 0.38;
    const hs = Math.min(wide ? S.h * 0.25 : S.w * 0.21, 140 * u) / 132;   // кадр героини ~132 px текстуры в высоту
    const spacing = Math.min(artW / 4.6, 120 * u);
    TKEYS.forEach((t, i) => {
      const x = artCx + (i - 1.5) * spacing, y = hy + Math.abs(i - 1.5) * -8 * u;
      const col = hex(TOWERS[t].color);
      const h: Heroine = {
        type: t,
        base: this.add.image(x, y, ATLAS, `t_base_${t}_3`).setScale(hs),
        rune: this.add.image(x, y, ATLAS, 't_rune_0').setScale(hs).setTint(col).setAlpha(0.8),
        body: this.add.image(x, y, ATLAS, `t_body_${t}_3_0`).setScale(hs).setFlipX(i >= 2)
      };
      if (t === 'frost') h.crystal = this.add.image(x + (i >= 2 ? -13 : 13) * hs * 2, y - 8 * hs * 2, ATLAS, 't_crystal').setScale(hs);
      else h.wpn = this.add.image(x, y - 2 * hs * 2, ATLAS, `t_wpn_${t}_3_0`).setScale(hs).setRotation(i >= 2 ? Math.PI + 0.35 : -0.35);
      this.heroines.push(h);
      if (this.intro) {
        const objs = [h.base, h.rune, h.body, h.wpn, h.crystal].filter(Boolean) as Phaser.GameObjects.Image[];
        objs.forEach(o => { const ty = o.y; o.setAlpha(0).setY(ty + 30 * u); this.tweens.add({ targets: o, y: ty, alpha: o === h.rune ? 0.8 : 1, delay: 500 + i * 110, duration: 500, ease: 'Back.Out' }); });
      }
    });

    if (this.intro) {
      [jp, title, tag].forEach((o, i) => { const ty = o.y; o.setAlpha(0).setY(ty - 26 * u); this.tweens.add({ targets: o, y: ty, alpha: 1, delay: 80 + i * 140, duration: 520, ease: 'Back.Out' }); });
      title.setScale(1.15); this.tweens.add({ targets: title, scale: 1, delay: 80, duration: 650, ease: 'Back.Out' });
    }

    // кнопки разделов
    const bw = wide ? Math.min(280 * u, S.w * 0.34) : Math.min(300 * u, S.w - 40);
    const bh = Math.max(46, (wide ? Math.min(52 * u, S.h / 7.4) : 52 * u)), gap = 10 * u;
    const bx = wide ? S.x + S.w * 0.6 + (S.w * 0.4 - bw) / 2 : S.x + (S.w - bw) / 2;
    const total = 4 * bh + 3 * gap;
    const by = wide ? S.y + (S.h - total) / 2 - 10 * u : Math.min(S.y + S.h - total - 70 * u, hy + 70 * u);
    const items: { label: string; icon: string; primary?: boolean; on: () => void }[] = [
      { label: 'Играть', icon: 'play', primary: true, on: () => this.start() },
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
    const bf = Math.floor((tm / (Math.PI * 2)) % 1 * TOWER_FRAMES);
    for (const h of this.heroines) {
      h.body.setFrame(`t_body_${h.type}_3_${bf}`);
      h.rune.setFrame(`t_rune_${fr(tm * 0.7)}`);
      h.crystal?.setRotation(tm * 0.9);
    }
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.setPosition(((i * 97 + tm * (24 + (i % 5) * 6)) % (L.cssW + 40)) - 20, ((i * 53.7 + tm * (16 + (i % 4) * 4)) % L.cssH) + Math.sin(tm * 1.3 + i) * 12);
      p.setRotation(tm * 2 + i);
    }
  }
}
