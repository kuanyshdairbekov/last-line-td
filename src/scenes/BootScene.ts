import Phaser from 'phaser';
import { ATLAS, BG, SFX_KEYS, MUSIC_KEYS } from '../assets';
import { W, H } from '../game/data';
import { audio } from '../audio';

/** Загрузка атласов, фона и звуков с полоской прогресса. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const cam = this.cameras.main; cam.setZoom(2); cam.centerOn(W / 2, H / 2);
    const g = this.add.graphics();
    const txt = this.add.text(W / 2, H / 2 - 22, 'Загрузка…', { fontFamily: 'Rubik, sans-serif', fontSize: '16px', color: '#ffd36a' }).setOrigin(0.5).setResolution(2);
    this.load.on('progress', (p: number) => {
      g.clear();
      g.fillStyle(0x120a26).fillRoundedRect(W / 2 - 120, H / 2, 240, 10, 5);
      g.fillStyle(0xff8fc0).fillRoundedRect(W / 2 - 119, H / 2 + 1, Math.max(8, 238 * p), 8, 4);
      txt.setText(`Загрузка… ${Math.round(p * 100)}%`);
    });
    this.load.setPath('assets/');
    this.load.multiatlas(ATLAS, 'sprites/atlas.json', 'assets/sprites/'); // путь картинок не наследует setPath
    this.load.image(BG, 'sprites/background.png');
    for (const k of SFX_KEYS) this.load.audio(k, `audio/${k}.wav`);
    for (const k of MUSIC_KEYS) this.load.audio(k, `audio/${k}.wav`);
  }

  create() {
    audio.attach(this.sound);
    this.scene.start('menu');
  }
}
