import Phaser from 'phaser';
import { ATLAS, BG, SFX_KEYS, MUSIC_KEYS, icon } from '../assets';
import { TKEYS, EORDER } from '../game/data';
import { audio } from '../audio';
import { layout, cssCamera } from '../layout';

/** Загрузка атласов, фона, иконок и звуков с полоской прогресса. */
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    cssCamera(this.cameras.main);
    const L = layout(), cx = L.cssW / 2, cy = L.cssH / 2, bw = Math.min(260, L.cssW * 0.6);
    const g = this.add.graphics();
    const txt = this.add.text(cx, cy - 22, 'Загрузка…', { fontFamily: 'Rubik, sans-serif', fontSize: '16px', fontStyle: '800', color: '#ffd36a' }).setOrigin(0.5).setResolution(L.dpr);
    this.load.on('progress', (p: number) => {
      g.clear();
      g.fillStyle(0x120a26).fillRoundedRect(cx - bw / 2, cy, bw, 10, 5);
      g.fillStyle(0xff8fc0).fillRoundedRect(cx - bw / 2 + 1, cy + 1, Math.max(8, (bw - 2) * p), 8, 4);
      txt.setText(`Загрузка… ${Math.round(p * 100)}%`);
    });
    this.load.setPath('assets/');
    this.load.multiatlas(ATLAS, 'sprites/atlas.json', 'assets/sprites/'); // путь картинок не наследует setPath
    this.load.image(BG, 'sprites/background.png');
    this.load.setPath('');
    for (const k of TKEYS) this.load.image(`icon_tower_${k}`, icon.tower(k));
    for (const k of EORDER) this.load.image(`icon_enemy_${k}`, icon.enemy(k));
    this.load.setPath('assets/');
    for (const k of SFX_KEYS) this.load.audio(k, `audio/${k}.wav`);
    for (const k of MUSIC_KEYS) this.load.audio(k, `audio/${k}.wav`);
  }

  create() {
    audio.attach(this.sound);
    this.scene.launch('backdrop');
    this.scene.start('menu');
  }
}
