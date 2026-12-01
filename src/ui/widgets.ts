// Виджеты интерфейса поверх Phaser. Координаты и размеры — в CSS-пикселях (камера UI увеличена на DPR).
import Phaser from 'phaser';
import { ATLAS } from '../assets';
import { C, FONT } from './theme';
import { platform } from '../platform';
import { audio } from '../audio';
import { diag } from '../diag';

export type Scene = Phaser.Scene;
const LONG_MS = 420;
const ARM_MS = 220;   // «взвод» новой кнопки

export function text(scene: Scene, x: number, y: number, str: string, size: number, opts: Partial<Phaser.Types.GameObjects.Text.TextStyle> & { bold?: boolean; display?: boolean } = {}) {
  const { bold, display, ...rest } = opts;
  return scene.add.text(x, y, str, {
    fontFamily: display ? FONT.display : FONT.body, fontSize: `${Math.round(size)}px`, fontStyle: bold === false ? '700' : '800',
    color: C.fg, ...rest
  }).setResolution(platform.dpr * 1.25);
}

/** Вписывает картинку в рамку w×h с сохранением пропорций. */
export function fitImage(im: Phaser.GameObjects.Image, w: number, h: number) { const k = Math.min(w / im.width, h / im.height); return im.setScale(k); }

/** Иконка из атласа заданного размера (CSS px). */
export function iconImg(scene: Scene, x: number, y: number, name: string, size: number, tint?: number) {
  const im = scene.add.image(x, y, ATLAS, `ui_${name}`);
  im.setDisplaySize(size * 52 / 48, size * 52 / 48);   // рамка иконки 52 ед., сама иконка 48
  if (tint !== undefined) im.setTint(tint);
  return im;
}

export function panel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, r: number, opts: { fill?: number; alpha?: number; border?: number; borderAlpha?: number; hi?: boolean } = {}) {
  g.fillStyle(opts.fill ?? C.panel, opts.alpha ?? 0.92); g.fillRoundedRect(x, y, w, h, r);
  if (opts.hi !== false) { g.fillStyle(0xffffff, 0.07); g.fillRoundedRect(x + 2, y + 2, w - 4, Math.min(h / 2, 18), { tl: r - 2, tr: r - 2, bl: 4, br: 4 }); }
  g.lineStyle(1.2, opts.border ?? C.line2, opts.borderAlpha ?? 1); g.strokeRoundedRect(x, y, w, h, r);
}

export interface ButtonOpts {
  w: number; h: number;
  icon?: string; iconTint?: number; iconSize?: number;
  image?: string;              // ключ отдельной картинки (иконки героинь)
  label?: string; labelSize?: number;
  sub?: string; subColor?: string; subCoin?: boolean;
  kbd?: string;
  style?: 'normal' | 'primary' | 'ghost' | 'round';
  layout?: 'row' | 'column' | 'center';
  onTap?: () => void; onLong?: () => void; onHover?: (over: boolean) => void;
  sound?: boolean;
}

/** Кнопка: касание, долгое нажатие (подсказка), наведение, состояния disabled/active/poor и полоса перезарядки. */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private cdG: Phaser.GameObjects.Graphics;
  private zone: Phaser.GameObjects.Zone;
  icon?: Phaser.GameObjects.Image;
  label?: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
  private cdText?: Phaser.GameObjects.Text;
  private st = { disabled: false, active: false, poor: false, pressed: false, cd: 0 };
  private longTimer?: Phaser.Time.TimerEvent;
  private longFired = false;
  private born = performance.now();
  private downId = -1;
  private downAt = 0;

  constructor(scene: Scene, x: number, y: number, public o: ButtonOpts) {
    super(scene, x, y);
    scene.add.existing(this);
    const { w, h } = o;
    this.bg = scene.add.graphics(); this.add(this.bg);
    const lay = o.layout || (o.label && (o.icon || o.image) ? 'row' : 'center');
    const isz = o.iconSize ?? Math.min(h * 0.56, w * 0.56);
    let ix = w / 2, iy = h / 2;
    if (lay === 'row') ix = 8 + isz / 2;
    if (lay === 'column') iy = h * 0.42;
    if (o.image) { this.icon = fitImage(scene.add.image(ix, iy, o.image), isz * 1.15, isz * 1.15); this.add(this.icon); }
    else if (o.icon) { this.icon = iconImg(scene, ix, iy, o.icon, isz, o.iconTint); this.add(this.icon); }
    const ls = o.labelSize ?? Math.max(11, Math.min(16, h * 0.3));
    if (o.label) {
      const lx = lay === 'row' ? ix + isz / 2 + 8 : w / 2, ly = lay === 'row' ? (o.sub ? h / 2 - ls * 0.62 : h / 2) : lay === 'column' ? h - ls * 0.9 : h / 2;
      this.label = text(scene, lx, ly, o.label, ls, { display: true, color: o.style === 'primary' ? '#3a0f2e' : C.fg }).setOrigin(lay === 'row' ? 0 : 0.5, 0.5);
      this.add(this.label);
    }
    if (o.sub !== undefined) {
      const ss = Math.max(10, ls * 0.86);
      const sx = lay === 'row' ? ix + isz / 2 + 8 : w / 2, sy = lay === 'row' ? h / 2 + ls * 0.55 : h - ss * 0.85;
      this.sub = text(scene, sx, sy, o.sub, ss, { display: true, color: o.subColor || C.gold }).setOrigin(lay === 'row' ? 0 : 0.5, 0.5);
      this.add(this.sub);
    }
    if (o.kbd && !platform.touch) {
      const k = text(scene, w - 5, 4, o.kbd, 10, { bold: false, color: C.muted }).setOrigin(1, 0); this.add(k);
    }
    this.cdG = scene.add.graphics(); this.add(this.cdG);
    this.cdText = text(scene, w / 2, h / 2, '', Math.max(13, h * 0.34), { display: true, stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5); this.add(this.cdText);

    this.zone = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    this.add(this.zone);
    this.zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.st.disabled && !o.onLong) return;
      // кнопка, появившаяся только что (например, после касания по карте), не ловит то же самое касание
      if (performance.now() - this.born < ARM_MS) return;
      this.st.pressed = true; this.longFired = false; this.downId = p.id; this.downAt = performance.now(); this.draw();
      if (o.onLong) this.longTimer = scene.time.delayedCall(LONG_MS, () => { this.longFired = true; platform.haptic('select'); o.onLong!(); });
    });
    this.zone.on('pointerup', (p: Phaser.Input.Pointer) => {
      // нажатие засчитывается только тем же пальцем и не позже чем через 1,5 с
      // отменённое системой касание (жест у края экрана) — не нажатие
      const was = this.st.pressed && p.id === this.downId && performance.now() - this.downAt < 1500 && !p.wasCanceled; this.cancel();
      if (was && !this.longFired && !this.st.disabled && o.onTap) {
        diag('tap', { btn: o.label || o.icon || o.image, x: Math.round(p.x), y: Math.round(p.y), id: p.id });
        if (o.sound !== false) audio.play('click');
        platform.haptic('select');
        o.onTap();
      }
    });
    this.zone.on('pointerout', () => { this.cancel(); o.onHover?.(false); });
    this.zone.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) o.onHover?.(true); });
    this.draw();
  }
  private cancel() { this.longTimer?.remove(); this.longTimer = undefined; if (this.st.pressed) { this.st.pressed = false; this.draw(); } }

  setUi(s: Partial<{ disabled: boolean; active: boolean; poor: boolean; cd: number; cdText: string }>) {
    let changed = false;
    for (const k of ['disabled', 'active', 'poor', 'cd'] as const) if (s[k] !== undefined && s[k] !== this.st[k]) { (this.st as Record<string, unknown>)[k] = s[k]; changed = true; }
    if (s.cdText !== undefined && this.cdText && this.cdText.text !== s.cdText) this.cdText.setText(s.cdText);
    if (s.poor !== undefined && this.sub && this.o.subColor === undefined) this.sub.setColor(s.poor ? C.danger : C.gold);
    if (changed) this.draw();
    return this;
  }
  setLabel(t: string) { if (this.label && this.label.text !== t) this.label.setText(t); return this; }
  setSub(t: string) { if (this.sub && this.sub.text !== t) this.sub.setText(t); return this; }

  private draw() {
    const { w, h } = this.o, g = this.bg, st = this.st, style = this.o.style || 'normal';
    g.clear();
    const r = style === 'round' ? Math.min(w, h) / 2 : Math.min(14, h * 0.28);
    if (style === 'primary') {
      g.fillStyle(C.primaryDeep, 1); g.fillRoundedRect(0, st.pressed ? 2 : 0, w, h - (st.pressed ? 2 : 0), r);
      g.fillStyle(C.primary, 1); g.fillRoundedRect(0, st.pressed ? 2 : 0, w, h - (st.pressed ? 3 : 5), r);
      g.fillStyle(C.primaryTop, 1); g.fillRoundedRect(3, st.pressed ? 4 : 2, w - 6, (h - 5) * 0.45, { tl: r - 2, tr: r - 2, bl: 6, br: 6 });
      g.lineStyle(1.2, 0xffe0ee, 1); g.strokeRoundedRect(0, st.pressed ? 2 : 0, w, h - (st.pressed ? 2 : 0), r);
    } else if (style === 'ghost') {
      g.fillStyle(0x130c28, st.pressed ? 0.85 : 0.65); g.fillRoundedRect(0, 0, w, h, r);
      g.lineStyle(1.2, st.active ? C.pinkN : C.line, 1); g.strokeRoundedRect(0, 0, w, h, r);
    } else {
      panel(g, 0, 0, w, h, r, { fill: st.pressed ? C.panelHi : st.active ? 0x4a2f7a : C.panel2, border: st.active ? C.pinkN : C.line2 });
    }
    if (st.active) { g.lineStyle(3, C.pinkN, 0.45); g.strokeRoundedRect(-2, -2, w + 4, h + 4, r + 2); }
    this.setAlpha(st.disabled ? 0.45 : 1);
    const cd = this.cdG; cd.clear();
    if (st.cd > 0) { cd.fillStyle(0x0e0820, 0.74); cd.fillRoundedRect(0, h * (1 - st.cd), w, h * st.cd, { tl: st.cd > 0.95 ? r : 0, tr: st.cd > 0.95 ? r : 0, bl: r, br: r }); }
    this.cdText?.setVisible(st.cd > 0);
  }
}

/** Плашка-показатель: иконка + значение (+ полоса). */
export class Stat extends Phaser.GameObjects.Container {
  private g: Phaser.GameObjects.Graphics;
  value: Phaser.GameObjects.Text;
  private frac = -1;
  constructor(scene: Scene, x: number, y: number, private sw: number, private sh: number, icon: string, label: string, private bar = false) {
    super(scene, x, y); scene.add.existing(this);
    this.g = scene.add.graphics(); this.add(this.g);
    const w = sw, h = sh, narrowBar = bar && w <= 150, isz = h * (narrowBar ? 0.5 : 0.6), cyy = narrowBar ? h * 0.42 : h / 2;
    this.add(iconImg(scene, 6 + isz / 2, cyy, icon, isz));
    const fs = Math.max(12, Math.min(19, h * 0.48));
    if (w > 110 && !bar) this.add(text(scene, 12 + isz, h / 2 - fs * 0.5, label.toUpperCase(), Math.max(9, fs * 0.5), { color: C.muted }).setOrigin(0, 0.5));
    this.value = text(scene, w - 8, cyy, '', narrowBar ? fs * 0.92 : fs, { display: true }).setOrigin(1, 0.5);
    if (w > 110 && !bar) this.value.setPosition(12 + isz, h / 2 + fs * 0.28).setOrigin(0, 0.5);
    this.add(this.value);
    this.setFrac(1);
  }
  setValue(v: string, color?: string) {
    if (this.value.text !== v) {
      this.value.setText(v).setScale(1);
      // число не должно наезжать на иконку в узкой плашке
      const avail = this.sw - (14 + this.sh * 0.6) - 6;
      if (this.value.width > avail) this.value.setScale(avail / this.value.width);
    }
    if (color) this.value.setColor(color);
    return this;
  }
  setFrac(f: number) {
    if (Math.abs(f - this.frac) < 0.001) return this;
    this.frac = f;
    const g = this.g, w = this.sw, h = this.sh; g.clear();
    panel(g, 0, 0, w, h, Math.min(12, h * 0.35));
    if (this.bar) {
      // широкая плашка — полоса между иконкой и числом, узкая — полоса по нижнему краю
      const wide = w > 150;
      const bx = wide ? 12 + h * 0.6 : 8, bw = wide ? w - bx - 12 - Math.max(30, h * 1.1) : w - 16, bh = wide ? 8 : 5, by = wide ? h / 2 - 4 : h - bh - 5;
      g.fillStyle(0x120a26, 1); g.fillRoundedRect(bx, by, bw, bh, bh / 2);
      g.fillStyle(f > 0.5 ? 0x7be07a : f > 0.25 ? 0xffd36a : 0xff5c7a, 1); g.fillRoundedRect(bx, by, Math.max(bh, bw * Math.max(0, f)), bh, bh / 2);
    }
    return this;
  }
}
