import Phaser from 'phaser';
import { ATLAS, SFX_KEYS, icon } from '../assets';
import { TKEYS, EORDER, MAPS, MAP_IDS } from '../game/data';
import { audio } from '../audio';
import { layout, cssCamera, LAYOUT_EVENT, clearScene } from '../layout';
import { STUDIO, VERSION } from '../settings';
import { FONT } from '../ui/theme';

const MIN_SPLASH_MS = 2600;

/**
 * Заставка студии + загрузка. Эмблема рисуется кодом (атлас ещё не загружен),
 * после загрузки и минимального времени показа — переход в меню. Касание ускоряет переход.
 */
export class BootScene extends Phaser.Scene {
  private t0 = 0;
  private loaded = false;
  private leaving = false;
  constructor() { super('boot'); }

  preload() {
    this.t0 = performance.now();
    cssCamera(this.cameras.main);
    this.drawSplash();
    const relayout = () => { this.tweens.killAll(); clearScene(this); cssCamera(this.cameras.main); this.drawSplash(); };
    this.game.events.on(LAYOUT_EVENT, relayout);
    this.events.once('shutdown', () => this.game.events.off(LAYOUT_EVENT, relayout));
    this.load.setPath('assets/');
    // ?v=версия: после релиза кэш service worker не подсунет старый атлас к новому коду (иначе вместо
    // новых кадров Phaser рисует целые листы атласа). Картинки атласа помечены хэшем прямо в atlas.json.
    const v = `?v=${VERSION}`;
    this.load.multiatlas(ATLAS, `sprites/atlas.json${v}`, 'assets/sprites/'); // путь картинок не наследует setPath
    for (const id of MAP_IDS) this.load.image(MAPS[id].bg, `sprites/${MAPS[id].bg}.png${v}`);   // фоны всех карт (фон сакуры — ещё и фон меню)
    this.load.image('keyart', 'art/keyart.webp');
    this.load.setPath('');
    for (const k of TKEYS) this.load.image(`icon_tower_${k}`, icon.tower(k) + v);
    for (const k of EORDER) this.load.image(`icon_enemy_${k}`, icon.enemy(k) + v);
    for (const id of MAP_IDS) { const M = MAPS[id]; if (M.skin) for (const k of Object.keys(M.names || {})) this.load.image(`icon_enemy_${M.skin}_${k}`, `assets/icons/enemy_${M.skin}_${k}.png${v}`); }
    this.load.setPath('assets/');
    // звуки и музыка ElevenLabs (MP3); музыка грузится отдельно и не задерживает старт
    for (const k of SFX_KEYS) this.load.audio(k, `audio/${k}.mp3`);
    this.load.audio('music_menu', 'audio/music_menu.mp3');
  }

  private drawSplash() {
    const L = layout(), cx = L.cssW / 2, cy = L.cssH / 2 - 20 * L.u, s = Math.min(1.4, Math.min(L.cssW, L.cssH) / 360);
    const res = L.dpr * 1.25;
    if (this.textures.exists('studio_logo')) { this.drawLogoSplash(); return; }
    // эмблема: ромб с монограммой и кружащимися лепестками
    const emblem = this.add.container(cx, cy - 36 * s);
    const g = this.add.graphics();
    const R = 46 * s;
    g.fillStyle(0xff8fc0, 0.18); g.fillCircle(0, 0, R * 1.55);
    g.fillStyle(0x231a46, 1); g.lineStyle(3 * s, 0xffd36a, 1);
    g.beginPath(); g.moveTo(0, -R); g.lineTo(R, 0); g.lineTo(0, R); g.lineTo(-R, 0); g.closePath(); g.fillPath(); g.strokePath();
    g.lineStyle(1.2 * s, 0xff8fc0, 0.8);
    g.beginPath(); g.moveTo(0, -R * 0.82); g.lineTo(R * 0.82, 0); g.lineTo(0, R * 0.82); g.lineTo(-R * 0.82, 0); g.closePath(); g.strokePath();
    emblem.add(g);
    emblem.add(this.add.text(0, 2 * s, 'MD', { fontFamily: FONT.display, fontSize: `${Math.round(34 * s)}px`, fontStyle: '800', color: '#ff8fc0', stroke: '#2a1a3d', strokeThickness: 5 * s }).setOrigin(0.5).setResolution(res));
    const petals: Phaser.GameObjects.Ellipse[] = [];
    for (let i = 0; i < 5; i++) { const p = this.add.ellipse(0, 0, 9 * s, 5 * s, 0xffc4de); petals.push(p); emblem.add(p); }
    this.tweens.addCounter({ from: 0, to: Math.PI * 2, duration: 4000, repeat: -1, onUpdate: tw => {
      const a = tw.getValue() as number;
      petals.forEach((p, i) => { const an = a + i * Math.PI * 2 / 5; p.setPosition(Math.cos(an) * R * 1.3, Math.sin(an) * R * 1.3).setRotation(an + Math.PI / 2); });
    } });
    emblem.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: emblem, scale: 1, alpha: 1, duration: 550, ease: 'Back.Out' });

    const name = STUDIO.split(' ');
    const top = this.add.text(cx, cy + 26 * s, name.slice(0, -1).join(' ').toUpperCase().split('').join(' '), { fontFamily: FONT.display, fontSize: `${Math.round(20 * s)}px`, fontStyle: '800', color: '#ffd36a', stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5, 0).setResolution(res).setAlpha(0);
    const bottom = this.add.text(cx, top.y + top.height + 2, name[name.length - 1].toUpperCase().split('').join(' '), { fontFamily: FONT.display, fontSize: `${Math.round(13 * s)}px`, fontStyle: '800', color: '#ff8fc0' }).setOrigin(0.5, 0).setResolution(res).setAlpha(0);
    const lw = 40 * s, ly = bottom.y + bottom.height / 2;
    const lines = this.add.graphics().setAlpha(0);
    lines.lineStyle(1.5, 0xff8fc0, 0.7);
    lines.lineBetween(cx - bottom.width / 2 - 10 - lw, ly, cx - bottom.width / 2 - 10, ly);
    lines.lineBetween(cx + bottom.width / 2 + 10, ly, cx + bottom.width / 2 + 10 + lw, ly);
    const presents = this.add.text(cx, bottom.y + bottom.height + 14 * s, 'представляет', { fontFamily: FONT.body, fontSize: `${Math.round(12 * s)}px`, fontStyle: '700', color: '#b6a9da' }).setOrigin(0.5, 0).setResolution(res).setAlpha(0);
    [top, bottom, lines].forEach((o, i) => { o.y += 8; this.tweens.add({ targets: o, alpha: 1, y: o.y - 8, delay: 300 + i * 120, duration: 450, ease: 'Cubic.Out' }); });
    this.tweens.add({ targets: presents, alpha: 1, delay: 900, duration: 500 });

    // тонкая полоса загрузки внизу
    const bw = Math.min(220, L.cssW * 0.5), by = L.safe.y + L.safe.h - 26 * L.u;
    const bar = this.add.graphics().setName('bar');
    this.load.off('progress');
    this.load.on('progress', (p: number) => {
      bar.clear();
      bar.fillStyle(0x2f2360, 1).fillRoundedRect(cx - bw / 2, by, bw, 4, 2);
      bar.fillStyle(0xff8fc0, 1).fillRoundedRect(cx - bw / 2, by, Math.max(4, bw * p), 4, 2);
    });
  }

  /** Заставка с логотипом студии (загружен в PrebootScene). */
  private drawLogoSplash() {
    const L = layout(), cx = L.cssW / 2, S = L.safe;
    const glow = this.add.circle(cx, S.y + S.h * 0.44, Math.min(S.w, S.h) * 0.42, 0xff8fc0, 0.1);
    const logo = this.add.image(cx, S.y + S.h * 0.44, 'studio_logo');
    const k = Math.min(S.w * 0.7 / logo.width, S.h * 0.68 / logo.height);
    logo.setScale(k * 0.8).setAlpha(0);
    this.tweens.add({ targets: logo, scale: k, alpha: 1, duration: 650, ease: 'Back.Out' });
    this.tweens.add({ targets: glow, scale: { from: 0.9, to: 1.08 }, alpha: { from: 0.06, to: 0.14 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const presents = this.add.text(cx, logo.y + logo.height * k / 2 + 10 * L.u, 'представляет', { fontFamily: FONT.body, fontSize: `${Math.round(13 * L.u)}px`, fontStyle: '700', color: '#b6a9da' }).setOrigin(0.5, 0).setResolution(L.dpr * 1.25).setAlpha(0);
    this.tweens.add({ targets: presents, alpha: 1, delay: 700, duration: 500 });
    const bw = Math.min(220, L.cssW * 0.5), by = S.y + S.h - 22 * L.u;
    const bar = this.add.graphics().setName('bar');
    this.load.off('progress');
    this.load.on('progress', (p: number) => {
      bar.clear();
      bar.fillStyle(0x2f2360, 1).fillRoundedRect(cx - bw / 2, by, bw, 4, 2);
      bar.fillStyle(0xff8fc0, 1).fillRoundedRect(cx - bw / 2, by, Math.max(4, bw * p), 4, 2);
    });
  }

  create() {
    audio.attach(this.sound);
    this.loaded = true;
    this.tweens.add({ targets: this.children.getByName('bar'), alpha: 0, duration: 300 });
    this.input.once('pointerdown', () => this.leave());
    const wait = Math.max(0, MIN_SPLASH_MS - (performance.now() - this.t0));
    this.time.delayedCall(wait, () => this.leave());
  }

  private leave() {
    if (!this.loaded || this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(350, 19, 13, 36);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.launch('backdrop'); this.scene.sendToBack('backdrop');
      this.scene.start('menu', { intro: true });
    });
  }
}
