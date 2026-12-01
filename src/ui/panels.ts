// Модальные панели из строк: кнопки, слайдеры, переключатели, выбор варианта, текст.
// Панель сама решает, уложиться в одну колонку или разложить строки в две (альбомный телефон).
import Phaser from 'phaser';
import { layout } from '../layout';
import { platform } from '../platform';
import { audio } from '../audio';
import { Button, text, panel, iconImg } from './widgets';
import { C } from './theme';

type Scene = Phaser.Scene;
interface Row { h: number; full?: boolean; build: (c: Phaser.GameObjects.Container, x: number, y: number, w: number) => void; }
export interface ModalItem { label: string; icon?: string; primary?: boolean; onTap: () => void; disabled?: boolean; }

export class Modal {
  readonly root: Phaser.GameObjects.Container;
  private rows: Row[] = [];
  private u = layout().u;
  constructor(private scene: Scene, private o: { title: string; titleColor?: string; subtitle?: string; onClose?: () => void; width?: number; depth?: number }) {
    this.root = scene.add.container(0, 0).setDepth(o.depth ?? 100);
  }
  get rowH() { return Math.round(Math.max(42, 44 * this.u)); }

  buttons(items: ModalItem[], cols = 1) {
    const h = this.rowH, gap = 8 * this.u;
    for (let i = 0; i < items.length; i += cols) {
      const chunk = items.slice(i, i + cols);
      this.rows.push({ h, build: (c, x, y, w) => {
        const bw = (w - (chunk.length - 1) * gap) / chunk.length;
        chunk.forEach((it, j) => {
          const b = new Button(this.scene, x + j * (bw + gap), y, { w: bw, h, label: it.label, icon: it.icon, iconSize: h * 0.45, iconTint: it.primary ? 0x3a0f2e : undefined, style: it.primary ? 'primary' : 'normal', layout: it.icon ? 'row' : 'center', labelSize: 15 * this.u, onTap: it.onTap });
          if (it.disabled) b.setUi({ disabled: true });
          c.add(b);
        });
      } });
    }
    return this;
  }

  slider(label: string, icon: string, value: number, onChange: (v: number) => void) {
    const h = this.rowH, u = this.u;
    this.rows.push({ h, build: (c, x, y, w) => {
      const g = this.scene.add.graphics(); panel(g, x, y, w, h, 12, { fill: C.panel2 }); c.add(g);
      const ic = iconImg(this.scene, x + h / 2, y + h / 2, icon, h * 0.42); c.add(ic);
      const lab = text(this.scene, x + h, y + h / 2, label, 14 * u).setOrigin(0, 0.5); c.add(lab);
      const valT = text(this.scene, x + w - 12, y + h / 2, '', 13 * u, { display: true, color: C.gold }).setOrigin(1, 0.5); c.add(valT);
      const tx = x + h + Math.max(lab.width + 14, 92 * u), tw = Math.max(60, x + w - 56 * u - tx), ty = y + h / 2;
      const tg = this.scene.add.graphics(); c.add(tg);
      let v = value;
      const draw = () => {
        tg.clear();
        tg.fillStyle(0x120a26, 1); tg.fillRoundedRect(tx, ty - 4, tw, 8, 4);
        tg.fillStyle(C.pinkN, 1); tg.fillRoundedRect(tx, ty - 4, Math.max(8, tw * v), 8, 4);
        tg.fillStyle(0xffffff, 1); tg.fillCircle(tx + tw * v, ty, 10 * Math.min(1.2, u));
        tg.lineStyle(2, C.ink, 1); tg.strokeCircle(tx + tw * v, ty, 10 * Math.min(1.2, u));
        valT.setText(v <= 0 ? 'выкл' : `${Math.round(v * 100)}%`);
        ic.setAlpha(v <= 0 ? 0.4 : 1);
      };
      draw();
      const zone = this.scene.add.zone(tx - 14, y, tw + 28, h).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(zone);
      const L = layout();
      const setFrom = (p: Phaser.Input.Pointer) => {
        const cx = p.x / L.dpr; let nv = Math.max(0, Math.min(1, (cx - tx) / tw));
        if (nv < 0.04) nv = 0;
        nv = Math.round(nv * 20) / 20;
        if (nv !== v) { v = nv; draw(); onChange(v); platform.haptic('select'); }
      };
      const move = (p: Phaser.Input.Pointer) => { if (p.isDown) setFrom(p); };
      const up = () => { this.scene.input.off('pointermove', move); this.scene.input.off('pointerup', up); audio.play('click'); };
      zone.on('pointerdown', (p: Phaser.Input.Pointer) => { setFrom(p); this.scene.input.on('pointermove', move); this.scene.input.on('pointerup', up); });
    } });
    return this;
  }

  toggle(label: string, icon: string, value: boolean, onChange: (v: boolean) => void) {
    const h = this.rowH, u = this.u;
    this.rows.push({ h, build: (c, x, y, w) => {
      let v = value;
      const g = this.scene.add.graphics(); c.add(g);
      const ic = iconImg(this.scene, x + h / 2, y + h / 2, icon, h * 0.42); c.add(ic);
      c.add(text(this.scene, x + h, y + h / 2, label, 14 * u).setOrigin(0, 0.5));
      const sw = 46 * Math.min(1.2, u), sh = 26 * Math.min(1.2, u), sx = x + w - sw - 12, sy = y + h / 2 - sh / 2;
      const draw = () => {
        g.clear(); panel(g, x, y, w, h, 12, { fill: C.panel2 });
        g.fillStyle(v ? C.pinkN : 0x120a26, 1); g.fillRoundedRect(sx, sy, sw, sh, sh / 2);
        g.lineStyle(1.2, C.line2, 1); g.strokeRoundedRect(sx, sy, sw, sh, sh / 2);
        g.fillStyle(0xffffff, 1); g.fillCircle(v ? sx + sw - sh / 2 : sx + sh / 2, sy + sh / 2, sh / 2 - 3);
        ic.setAlpha(v ? 1 : 0.45);
      };
      draw();
      const zone = this.scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(zone);
      zone.on('pointerup', () => { v = !v; draw(); audio.play('click'); platform.haptic('select'); onChange(v); });
    } });
    return this;
  }

  choice<T extends string>(label: string, icon: string, options: { value: T; label: string }[], value: T, onChange: (v: T) => void) {
    const h = this.rowH, u = this.u;
    this.rows.push({ h, build: (c, x, y, w) => {
      const g = this.scene.add.graphics(); panel(g, x, y, w, h, 12, { fill: C.panel2 }); c.add(g);
      c.add(iconImg(this.scene, x + h / 2, y + h / 2, icon, h * 0.42));
      const lab = text(this.scene, x + h, y + h / 2, label, 14 * u).setOrigin(0, 0.5); c.add(lab);
      const bw = Math.min(110 * u, (w - h - lab.width - 24) / options.length), bh = h - 10;
      let cur = value;
      const btns: Button[] = [];
      options.forEach((op, i) => {
        const b = new Button(this.scene, x + w - 6 - (options.length - i) * (bw + 4) + 4, y + 5, { w: bw, h: bh, label: op.label, labelSize: 13 * u, style: 'ghost', onTap: () => { cur = op.value; btns.forEach((bb, j) => bb.setUi({ active: options[j].value === cur })); onChange(cur); } });
        b.setUi({ active: op.value === cur }); btns.push(b); c.add(b);
      });
    } });
    return this;
  }

  paragraph(str: string, opts: { size?: number; color?: string; align?: 'left' | 'center'; display?: boolean } = {}) {
    const u = this.u, size = (opts.size ?? 13) * u;
    // высоту узнаём, отрисовав текст заранее под максимальную ширину
    // ширина — по самой узкой возможной колонке (панель может разложиться в две), чтобы текст не наезжал на соседей
    const L = layout(), narrowW = Math.min(this.contentW(), Math.min(300 * u, (L.safe.w - 60 - 8 * u) / 2));
    const probe = text(this.scene, 0, 0, str, size, { bold: !!opts.display, display: opts.display, wordWrap: { width: narrowW }, lineSpacing: 3, align: opts.align || 'center' });
    const h = probe.height; probe.destroy();
    this.rows.push({ h, full: true, build: (c, x, y, w) => {
      const t = text(this.scene, opts.align === 'left' ? x : x + w / 2, y, str, size, { bold: !!opts.display, display: opts.display, color: opts.color || C.fg, wordWrap: { width: w }, lineSpacing: 3, align: opts.align || 'center' }).setOrigin(opts.align === 'left' ? 0 : 0.5, 0);
      c.add(t);
    } });
    return this;
  }

  custom(h: number, build: Row['build'], full = true) { this.rows.push({ h, build, full }); return this; }

  /** Текстовое поле: настоящий HTML-input поверх холста (нормальная клавиатура на телефоне, вставка, IME). */
  input(value: string, placeholder: string, onChange: (v: string) => void, onEnter?: () => void) {
    const h = this.rowH, u = this.u;
    this.rows.push({ h, full: true, build: (c, x, y, w) => {
      const g = this.scene.add.graphics(); panel(g, x, y, w, h, 12, { fill: 0x120a26, border: C.pinkN }); c.add(g);
      const el = document.createElement('input');
      el.type = 'text'; el.value = value; el.placeholder = placeholder; el.maxLength = 16; el.enterKeyHint = 'done';
      el.style.cssText = `position:fixed;left:${x + 10}px;top:${y + 4}px;width:${w - 20}px;height:${h - 8}px;z-index:10;background:transparent;border:0;outline:0;` +
        `color:#f6f0ff;font:800 ${Math.round(17 * u)}px Rubik, system-ui, sans-serif;text-align:center;-webkit-user-select:text;user-select:text;`;
      el.addEventListener('input', () => onChange(el.value));
      el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { el.blur(); onEnter?.(); } });
      document.body.appendChild(el);
      // фокус — не на iOS (там клавиатура откроется только по касанию пользователя)
      if (!platform.isIOS) setTimeout(() => el.focus(), 50);
      this.root.once('destroy', () => el.remove());
    } });
    return this;
  }

  private contentW() { const L = layout(); return Math.min(this.o.width ?? 360 * this.u, L.safe.w - 60); }

  /** Раскладывает строки и показывает панель. */
  open() {
    const L = layout(), u = this.u, s = this.scene;
    const dim = s.add.rectangle(0, 0, L.cssW, L.cssH, 0x0e0820, 0.74).setOrigin(0).setInteractive();
    this.root.add(dim);
    if (this.o.onClose) dim.on('pointerup', () => this.close());
    const titleT = text(s, 0, 0, this.o.title, 26 * u, { display: true, color: this.o.titleColor || C.gold, stroke: '#2a1a3d', strokeThickness: 6 }).setOrigin(0.5, 0);
    const subT = this.o.subtitle ? text(s, 0, 0, this.o.subtitle, 13 * u, { bold: false, color: C.muted, align: 'center', wordWrap: { width: this.contentW() } }).setOrigin(0.5, 0) : null;
    const head = titleT.height + (subT ? subT.height + 6 : 0) + 12;
    const gap = 8 * u, padX = 18, padY = 16;
    const sum = (rs: Row[]) => rs.reduce((a, r) => a + r.h, 0) + Math.max(0, rs.length - 1) * gap;
    const avail = L.safe.h - 24 - head - 2 * padY;
    let cols = 1, colW = this.contentW();
    // не влезает по высоте — две колонки (строки кнопок, слайдеры и переключатели можно разнести)
    if (sum(this.rows) > avail && L.safe.w > 2 * 260 * u) { cols = 2; colW = Math.min(300 * u, (L.safe.w - 60 - gap) / 2); }
    const columns: Row[][] = [[]];
    if (cols === 2) {
      const half = sum(this.rows) / 2; let acc = 0;
      for (const r of this.rows) { if (acc > half - r.h / 2 && columns.length < 2) columns.push([]); columns[columns.length - 1].push(r); acc += r.h + gap; }
    } else columns[0] = this.rows;
    const bodyH = Math.max(...columns.map(sum));
    const pw = cols * colW + (cols - 1) * gap + 2 * padX, ph = head + bodyH + 2 * padY;
    const px = L.cssW / 2 - pw / 2, py = Math.max(L.safe.y + 8, L.safe.y + (L.safe.h - ph) / 2);
    const g = s.add.graphics(); panel(g, px, py, pw, ph, 18, { alpha: 0.97, border: C.pinkN });
    g.setInteractive(new Phaser.Geom.Rectangle(px, py, pw, ph), Phaser.Geom.Rectangle.Contains);   // клик по панели не закрывает её
    this.root.add(g);
    titleT.setPosition(L.cssW / 2, py + padY - 4); this.root.add(titleT);
    if (subT) { subT.setPosition(L.cssW / 2, py + padY - 4 + titleT.height + 2); this.root.add(subT); }
    columns.forEach((col, ci) => {
      let y = py + padY + head;
      const x = px + padX + ci * (colW + gap);
      for (const r of col) { r.build(this.root, x, y, colW); y += r.h + gap; }
    });
    if (this.o.onClose) {
      const cs = 34 * Math.min(1.3, u);
      this.root.add(new Button(s, px + pw - cs - 8, py + 8, { w: cs, h: cs, style: 'ghost', icon: 'close', iconSize: cs * 0.42, onTap: () => this.close() }));
    }
    return this;
  }

  close() { this.root.destroy(); this.o.onClose?.(); }
}
