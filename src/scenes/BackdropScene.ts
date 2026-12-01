import Phaser from 'phaser';
import { BG } from '../assets';
import { layout, LAYOUT_EVENT } from '../layout';

/** Фон под всеми сценами: карта, растянутая на весь экран и притемнённая, — поля по краям не пустые. */
export class BackdropScene extends Phaser.Scene {
  constructor() { super('backdrop'); }

  create() {
    const img = this.add.image(0, 0, BG).setOrigin(0.5);
    const veil = this.add.rectangle(0, 0, 10, 10, 0x130d24, 0.82).setOrigin(0);
    const fit = () => {
      const L = layout(), cam = this.cameras.main;
      cam.setViewport(0, 0, Math.round(L.cssW * L.dpr), Math.round(L.cssH * L.dpr)).setOrigin(0).setZoom(L.dpr).setScroll(0, 0);
      const k = Math.max(L.cssW / img.width, L.cssH / img.height) * 1.05;
      img.setScale(k).setPosition(L.cssW / 2, L.cssH / 2);
      veil.setSize(L.cssW, L.cssH);
    };
    fit();
    this.game.events.on(LAYOUT_EVENT, fit);
  }
}
