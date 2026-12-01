import Phaser from 'phaser';
import { ATLAS, BG } from '../assets';
import { W, H, RUNE_FRAMES } from '../game/data';
import { audio } from '../audio';
import { hud } from '../ui/hud';

const BEST_KEY = 'last-line-best';

/** Титульный экран: карта под вуалью, название, рекорд, лепестки. */
export class MenuScene extends Phaser.Scene {
  private petals: Phaser.GameObjects.Image[] = [];
  private runeA!: Phaser.GameObjects.Image;
  private runeB!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;

  constructor() { super('menu'); }

  create() {
    const cam = this.cameras.main; cam.setZoom(2); cam.centerOn(W / 2, H / 2);
    this.add.image(0, 0, BG).setOrigin(0).setScale(0.5);
    this.add.rectangle(0, 0, W, H, 0x140a2a, 0.62).setOrigin(0);
    this.runeA = this.add.image(W / 2, H / 2 - 24, ATLAS, 'rune_meteor_a_0').setScale(0.9).setTint(0xff9ad0).setAlpha(0.55);
    this.runeB = this.add.image(W / 2, H / 2 - 24, ATLAS, 'rune_meteor_b_0').setScale(0.9).setTint(0xffe9a8).setAlpha(0.5);

    const stroke = { stroke: '#2a1a3d', strokeThickness: 7 };
    this.add.text(W / 2, H / 2 - 56, '最後の砦', { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', fontStyle: '800', color: '#ff8fc0', ...stroke }).setOrigin(0.5).setResolution(2);
    this.add.text(W / 2, H / 2 - 26, 'ПОСЛЕДНИЙ РУБЕЖ', { fontFamily: 'Rubik, sans-serif', fontSize: '38px', fontStyle: '800', color: '#ffd36a', ...stroke }).setOrigin(0.5).setResolution(2);
    let best = 0; try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { /* ignore */ }
    this.add.text(W / 2, H / 2 + 8, best ? `Лучший результат: волна ${best} из 30` : 'Защитите замок от 30 волн осады', { fontFamily: 'Nunito, sans-serif', fontSize: '14px', fontStyle: '700', color: '#f6f0ff', stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5).setResolution(2);
    this.hint = this.add.text(W / 2, H / 2 + 52, 'Нажмите, чтобы начать', { fontFamily: 'Rubik, sans-serif', fontSize: '18px', fontStyle: '800', color: '#ffffff', stroke: '#2a1a3d', strokeThickness: 5 }).setOrigin(0.5).setResolution(2);

    for (let i = 0; i < 26; i++) this.petals.push(this.add.image(0, 0, ATLAS, 'petal').setScale(0.5));

    const start = () => { audio.play('click'); this.scene.start('game'); };
    this.input.once('pointerdown', start);
    hud.showMenu(start);
    // браузеры разрешают звук только после жеста пользователя; Phaser сам разблокирует контекст
    audio.playMusic('music_menu', 0.3);
  }

  update(time: number) {
    const tm = time / 1000, step = Math.PI / 3;
    const fr = (r: number) => Math.floor(((r % step) + step) % step / step * RUNE_FRAMES);
    this.runeA.setFrame(`rune_meteor_a_${fr(tm * 0.5)}`);
    this.runeB.setFrame(`rune_meteor_b_${fr(-tm * 0.8)}`);
    this.hint.setAlpha(0.65 + 0.35 * Math.sin(tm * 3));
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.setPosition(((i * 97 + tm * (14 + (i % 5) * 4)) % (W + 40)) - 20, ((i * 53.7 + tm * (10 + (i % 4) * 3)) % H) + Math.sin(tm * 1.3 + i) * 12);
      p.setRotation(tm * 2 + i);
    }
  }
}
