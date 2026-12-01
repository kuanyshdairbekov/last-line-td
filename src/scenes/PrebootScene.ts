import Phaser from 'phaser';

/** Мгновенная загрузка логотипа студии, чтобы заставка показала его сразу, пока грузится остальное. */
export class PrebootScene extends Phaser.Scene {
  constructor() { super('preboot'); }
  preload() { this.load.image('studio_logo', 'assets/art/studio_logo.webp'); }
  create() { this.scene.start('boot'); }
}
