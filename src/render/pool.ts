import Phaser from 'phaser';
import { ATLAS } from '../assets';

/**
 * Пул картинок из атласа. Каждый кадр рендер берёт объекты по порядку через get(),
 * в конце кадра end() прячет неиспользованные. Объекты не создаются и не уничтожаются
 * во время боя — нет нагрузки на сборщик мусора.
 */
export class ImagePool {
  private items: Phaser.GameObjects.Image[] = [];
  private used = 0;
  constructor(private scene: Phaser.Scene) {}

  begin() { this.used = 0; }

  get(frame: string, x: number, y: number, depth: number): Phaser.GameObjects.Image {
    let im = this.items[this.used];
    if (!im) { im = this.scene.add.image(0, 0, ATLAS, frame); this.items.push(im); }
    this.used++;
    if (im.frame.name !== frame) im.setFrame(frame);
    im.setPosition(x, y);
    if (im.depth !== depth) im.setDepth(depth);
    im.setVisible(true).setAlpha(1).setRotation(0).setScale(0.5).setFlipX(false);
    if (im.isTinted) im.clearTint();
    return im;
  }

  end() { for (let i = this.used; i < this.items.length; i++) if (this.items[i].visible) this.items[i].setVisible(false); }
  get count() { return this.used; }
}

/** Пул текстов, закреплённых за конкретным объектом (текст перерисовывается только при смене строки). */
export class TextPool<K extends object> {
  private map = new Map<K, Phaser.GameObjects.Text>();
  private free: Phaser.GameObjects.Text[] = [];
  private seen = new Set<K>();
  constructor(private scene: Phaser.Scene, private style: Phaser.Types.GameObjects.Text.TextStyle) {}

  begin() { this.seen.clear(); }
  get(key: K, txt: string): Phaser.GameObjects.Text {
    this.seen.add(key);
    let t = this.map.get(key);
    if (!t) {
      t = this.free.pop() || this.scene.add.text(0, 0, '', this.style).setOrigin(0.5, 1).setResolution(2);
      this.map.set(key, t);
      t.setVisible(true);
    }
    if (t.text !== txt) t.setText(txt);
    return t;
  }
  end() {
    for (const [k, t] of this.map) if (!this.seen.has(k)) { t.setVisible(false); this.free.push(t); this.map.delete(k); }
  }
}
