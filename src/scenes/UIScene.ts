// Интерфейс боя поверх карты: показатели, героини, магия, кнопка волны, кольцевое меню героини,
// подтверждение постройки (касание), подсказки, пауза и итоги. Всё в CSS-пикселях, раскладка из layout.ts.
import Phaser from 'phaser';
import { TOWERS, ABIL, ABKEYS, ENEMY, EORDER, MAXW, MAXHP, MAXL, MODENAME, CELL, type AbilityType, type TowerType } from '../game/data';
import { stat, waveComp, type Enemy, type State } from '../game/sim';
import { layout, cssCamera, worldToScreen, LAYOUT_EVENT, type Rect, clearScene } from '../layout';
import { platform } from '../platform';
import { audio } from '../audio';
import { Button, Stat, text, panel, iconImg, fitImage } from '../ui/widgets';
import { C } from '../ui/theme';
import { openSettings, openHowTo, confirm, openInstallHint, openLeaderboard, openNameEntry, openReport, bestKey } from '../ui/screens';
import { MAP, enemyName } from '../game/path';
import { Modal } from '../ui/panels';
import { submitScore, hasName, errorText } from '../net/leaderboard';
import { diag } from '../diag';
import type { GameScene } from './GameScene';

const ROTATE_KEY = 'last-line-rotate-hint';

export class UIScene extends Phaser.Scene {
  private gs!: GameScene;
  private hud!: Phaser.GameObjects.Container;
  private heroes = {} as Record<TowerType, Button>;
  private magic = {} as Record<AbilityType, Button>;
  private waveBtn!: Button;
  private speedBtn!: Button;
  private fsBtn?: Button;
  private hp!: Stat; private gold!: Stat; private waveStat!: Stat;
  private chips?: Phaser.GameObjects.Container; private chipsWave = -1;
  private radial?: Phaser.GameObjects.Container; private radialKey = '';
  private confirm?: Phaser.GameObjects.Container; private confirmKey = '';
  private tip?: Phaser.GameObjects.Container; private tipUntil = 0;
  private toastBox?: Phaser.GameObjects.Container; private toastUntil = 0;
  private overlay?: Phaser.GameObjects.Container; private overlayKind: '' | 'pause' | 'end' = '';
  private rotateHint?: Phaser.GameObjects.Container;
  private keyHandler = (e: KeyboardEvent) => this.onKey(e);
  private visHandler = () => { if (document.hidden) this.autoPause(); };

  constructor() { super('ui'); }
  get S(): State { return this.gs.sim.S; }

  create() {
    this.gs = this.scene.get('game') as GameScene;
    this.radialKey = ''; this.confirmKey = ''; this.chipsWave = -1; this.overlayKind = '';
    this.submitted = false; this.endShown = false; this.endStatus = '';
    this.build();
    const relayout = () => { this.radialKey = ''; this.confirmKey = ''; this.chipsWave = -1; const k = this.overlayKind; this.overlayKind = ''; this.build(); if (k === 'pause') this.showPause(); else if (k === 'end') this.showEnd(this.S.won); };
    this.game.events.on(LAYOUT_EVENT, relayout);
    document.addEventListener('keydown', this.keyHandler);
    document.addEventListener('visibilitychange', this.visHandler);
    platform.setBack(() => { if (this.overlayKind === 'pause') this.resume(); else if (!this.overlayKind) this.pause('telegram-back'); });
    this.events.once('shutdown', () => {
      this.game.events.off(LAYOUT_EVENT, relayout);
      document.removeEventListener('keydown', this.keyHandler);
      document.removeEventListener('visibilitychange', this.visHandler);
      platform.setBack(null);
    });
  }

  // ---------------------------------------------------------------- сборка интерфейса
  private build() {
    clearScene(this);
    this.radial = this.confirm = this.tip = this.toastBox = this.overlay = this.chips = this.rotateHint = undefined;
    cssCamera(this.cameras.main);
    const L = layout(), u = L.u, gap = Math.round(6 * u);
    const TK = MAP.towers, n = TK.length;   // героини этой карты
    this.heroes = {} as Record<TowerType, Button>;
    this.hud = this.add.container(0, 0);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.hud.add(o); return o; };

    const heroBtn = (k: TowerType, x: number, y: number, w: number, h: number) => {
      const T = TOWERS[k], wide = w >= 150 * u;
      const b = new Button(this, x, y, {
        w, h, image: `icon_tower_${k}`, iconSize: Math.min(h * (wide ? 0.78 : 0.62), w * 0.7),
        label: wide ? T.name : undefined, sub: String(T.cost), kbd: T.key, layout: wide ? 'row' : 'column',
        onTap: () => this.toggleBuild(k), onLong: () => this.heroTip(k, b), onHover: o => o ? this.heroTip(k, b) : this.hideTip()
      });
      this.heroes[k] = add(b);
    };
    const magicBtn = (k: AbilityType, x: number, y: number, w: number, h: number) => {
      const A = ABIL[k], wide = w >= 150 * u;
      const b = new Button(this, x, y, {
        w, h, icon: k, iconSize: Math.min(h * 0.55, 30 * u), label: wide ? A.name : undefined, kbd: A.key, layout: wide ? 'row' : 'center',
        onTap: () => this.gs.sim.useAbility(k), onLong: () => this.tipAt(A.name, `${A.tip}\nПерезарядка ${A.cd} с`, b), onHover: o => o ? this.tipAt(A.name, `${A.tip}\nПерезарядка ${A.cd} с`, b) : this.hideTip()
      });
      this.magic[k] = add(b);
    };
    const waveBtn = (x: number, y: number, w: number, h: number) => {
      this.waveBtn = add(new Button(this, x, y, { w, h, style: 'primary', label: 'Волна', labelSize: Math.min(17, h * 0.34) * (w < 110 ? 0.85 : 1), kbd: 'Space',
        onTap: () => { this.gs.sim.startWave(); platform.haptic('medium'); }, onLong: () => this.waveTip(), sound: false }));
    };
    const iconBtn = (icon: string, x: number, y: number, s: number, onTap: () => void, label?: string, h = s) =>
      add(new Button(this, x, y, { w: s, h, icon, iconSize: Math.min(s, h) * 0.46, label, labelSize: Math.min(s, h) * 0.26, layout: label ? 'column' : 'center', onTap }));
    const fsTap = () => { if (platform.fullscreenAvailable) platform.toggleFullscreen(); else openInstallHint(this); };

    if (L.mode === 'side') {
      const Lc = L.left, Rc = L.right;
      // левая колонка: показатели, магия, управление
      const ph = Math.min(40 * u, Lc.h * 0.11);
      this.hp = add(new Stat(this, Lc.x, Lc.y, Lc.w, ph, 'heart', 'Замок', true));
      this.gold = add(new Stat(this, Lc.x, Lc.y + ph + gap, Lc.w, ph, 'coin', 'Золото'));
      this.waveStat = add(new Stat(this, Lc.x, Lc.y + 2 * (ph + gap), Lc.w, ph, 'flag', 'Волна'));
      // управление: на узкой колонке (телефон) — только «Скорость» и «Пауза», крупные и разнесённые;
      // «Полный экран» там доступен из меню паузы. Пауза — справа, подальше от края экрана.
      const wideCol = Lc.w >= 150 * u, showFs = wideCol && platform.fullscreenOffered;
      const nCtrl = showFs ? 3 : 2, cgap = Math.max(gap, 10);
      const cw = (Lc.w - (nCtrl - 1) * cgap) / nCtrl, ctrlH = Math.max(40, Math.min(50 * u, Lc.h * 0.14));
      const cy = Lc.y + Lc.h - ctrlH;
      this.speedBtn = iconBtn('speed', Lc.x, cy, cw, () => this.cycleSpeed(), '×1', ctrlH);
      if (showFs) this.fsBtn = iconBtn(platform.isFullscreen ? 'fs_exit' : 'fs', Lc.x + cw + cgap, cy, cw, fsTap, undefined, ctrlH);
      iconBtn('pause', Lc.x + (nCtrl - 1) * (cw + cgap), cy, cw, () => this.pause('button'), undefined, ctrlH);
      const top = Lc.y + 3 * (ph + gap) + gap, area = cy - gap - top;
      const mh = Math.min(72 * u, (area - 2 * gap) / 3), my = top + (area - (3 * mh + 2 * gap)) / 2;
      ABKEYS.forEach((k, i) => magicBtn(k, Lc.x, my + i * (mh + gap), Lc.w, mh));
      // правая колонка: героини и волна
      const wh = Math.min(58 * u, Rc.h * 0.16);
      const hb = Math.min(84 * u, (Rc.h - wh - n * gap - gap) / n);
      TK.forEach((k, i) => heroBtn(k, Rc.x, Rc.y + i * (hb + gap), Rc.w, hb));
      waveBtn(Rc.x, Rc.y + Rc.h - wh, Rc.w, wh);
    } else {
      const T = L.top, Tr = L.tray, s = T.h;
      const nCtrl = platform.fullscreenOffered ? 3 : 2;
      const statsW = T.w - nCtrl * (s + gap);
      const hpW = statsW * 0.44, gw = (statsW - hpW - 2 * gap) / 2;
      this.hp = add(new Stat(this, T.x, T.y, hpW, s, 'heart', 'Замок', true));
      this.gold = add(new Stat(this, T.x + hpW + gap, T.y, gw, s, 'coin', 'Золото'));
      this.waveStat = add(new Stat(this, T.x + hpW + gw + 2 * gap, T.y, gw, s, 'flag', 'Волна'));
      let bx = T.x + statsW + gap;
      this.speedBtn = iconBtn('speed', bx, T.y, s, () => this.cycleSpeed(), '×1'); bx += s + gap;
      if (nCtrl === 3) { this.fsBtn = iconBtn(platform.isFullscreen ? 'fs_exit' : 'fs', bx, T.y, s, fsTap); bx += s + gap; }
      iconBtn('pause', bx, T.y, s, () => this.pause('button'));
      if (L.trayRows === 1) {
        const unit = (Tr.w - (n + 3) * gap) / (n + 3 + 1.7);
        let x = Tr.x;
        TK.forEach(k => { heroBtn(k, x, Tr.y, unit, Tr.h); x += unit + gap; });
        ABKEYS.forEach(k => { magicBtn(k, x, Tr.y, unit, Tr.h); x += unit + gap; });
        waveBtn(x, Tr.y, unit * 1.7, Tr.h);
      } else {
        const rh = (Tr.h - gap) / 2, hw = (Tr.w - (n - 1) * gap) / n, unit = (Tr.w - 3 * gap) / (3 + 1.7);
        TK.forEach((k, i) => heroBtn(k, Tr.x + i * (hw + gap), Tr.y, hw, rh));
        ABKEYS.forEach((k, i) => magicBtn(k, Tr.x + i * (unit + gap), Tr.y + rh + gap, unit, rh));
        waveBtn(Tr.x + 3 * (unit + gap), Tr.y + rh + gap, unit * 1.7, rh);
      }
    }
    if (L.portrait && platform.touch) this.showRotateHint();
    this.refresh();
  }

  // ---------------------------------------------------------------- действия
  private toggleBuild(k: TowerType) {
    const S = this.S; if (S.over) return;
    S.build = S.build === k ? null : k; if (S.build) { S.sel = null; S.cast = null; }
    this.gs.pending = null;
    if (S.build && platform.touch) this.toast(`Коснитесь свободной клетки, чтобы поставить: ${TOWERS[k].name}`);
  }
  private cycleSpeed() { const S = this.S; S.speed = S.speed % 3 + 1; }
  pause(source = 'unknown') { const S = this.S; diag('pause', { source, over: S.over, wave: S.wave }); if (S.over || S.dying > 0) return; S.paused = true; this.showPause(); }
  resume() { diag('resume'); this.S.paused = false; this.closeOverlay(); }
  private autoPause() { const S = this.S; if (S && !S.over && !S.paused && (S.active || S.wave > 0)) this.pause('hidden'); }

  private onKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const S = this.S, k = e.key;
    if (k === 'Escape') { if (this.overlayKind === 'pause') this.resume(); else if (!this.overlayKind) { if (S.build || S.sel || S.cast || this.gs.pending) { S.build = null; S.sel = null; S.cast = null; this.gs.pending = null; } else this.pause('key-esc'); } return; }
    if (this.overlayKind) return;
    if (k >= '1' && k <= String(MAP.towers.length)) { audio.play('click'); this.toggleBuild(MAP.towers[+k - 1]); }
    else if (e.code === 'Space') { e.preventDefault(); this.gs.sim.startWave(); }
    else if (e.code === 'KeyP') this.pause('key-p');
    else if (e.code === 'KeyQ') this.gs.sim.useAbility('meteor');
    else if (e.code === 'KeyW') this.gs.sim.useAbility('freeze');
    else if (e.code === 'KeyE') this.gs.sim.useAbility('repair');
    else if (e.code === 'KeyF') platform.toggleFullscreen();
  }

  // ---------------------------------------------------------------- обновление каждый кадр
  update() { this.refresh(); }

  refresh() {
    if (!this.gs?.sim || !this.hp) return;
    const S = this.S, L = layout();
    const hpF = Math.max(0, S.lives) / MAXHP;
    this.hp.setValue(`${Math.max(0, S.lives)}`, hpF > 0.5 ? C.fg : hpF > 0.25 ? C.gold : C.danger).setFrac(hpF);
    this.gold.setValue(String(S.gold), C.gold);
    this.waveStat.setValue(`${S.wave}/${MAXW}`);
    MAP.towers.forEach(k => this.heroes[k]?.setUi({ active: S.build === k, poor: S.gold < TOWERS[k].cost }));
    ABKEYS.forEach(k => { const cd = S.cd[k]; this.magic[k].setUi({ cd: cd > 0 ? cd / ABIL[k].cd : 0, cdText: cd > 0 ? String(Math.ceil(cd)) : '', active: S.cast === k }); });
    const early = S.active && !S.queue.length && S.wave < MAXW;
    this.waveBtn.setUi({ disabled: S.over || S.dying > 0 || (S.wave >= MAXW && !S.active) || (S.active && !early) });
    const short = this.waveBtn.o.w < 120 * L.u;
    const left = !S.active && S.next > 0 ? Math.ceil(S.next) : 0;   // волна стартует сама через left секунд
    this.waveBtn.setLabel(early ? (short ? `+${15 + 2 * (S.wave + 1)} ▶` : `Досрочно +${15 + 2 * (S.wave + 1)}`) : S.active ? 'Идёт…'
      : left ? (short ? `${S.wave + 1} ▶ ${left}` : `Волна ${S.wave + 1} ▶ ${left}с`) : short ? `Волна ${S.wave + 1}` : `Волна ${S.wave + 1}  ▶`);
    this.speedBtn.setLabel(`×${S.speed}`).setUi({ active: S.speed > 1 });
    if (this.fsBtn) this.fsBtn.icon?.setFrame(platform.isFullscreen ? 'ui_fs_exit' : 'ui_fs');

    this.syncChips(S);
    this.syncRadial(S);
    this.syncConfirm();
    const now = this.time.now;
    if (this.tip && this.tipUntil && now > this.tipUntil) this.hideTip();
    if (this.toastBox) { const left = this.toastUntil - now; this.toastBox.setAlpha(Math.max(0, Math.min(1, left / 300))); if (left <= 0) { this.toastBox.destroy(); this.toastBox = undefined; } }
    if (S.paused && !S.over && this.overlayKind !== 'pause') this.showPause();
    if (!S.paused && this.overlayKind === 'pause') this.closeOverlay();
  }

  // следующая волна: значки врагов в углу карты (не перехватывают касания)
  private syncChips(S: State) {
    const show = !S.active && !S.over && S.wave < MAXW;
    if (!show) { if (this.chips) { this.chips.destroy(); this.chips = undefined; this.chipsWave = -1; } return; }
    if (this.chipsWave === S.wave && this.chips) return;
    this.chips?.destroy(); this.chipsWave = S.wave;
    const L = layout(), u = L.u, c = waveComp(S.wave + 1), h = 24 * u;
    const cont = this.add.container(0, 0);
    const items = EORDER.filter(k => c[k]);
    let x = 0;
    const g = this.add.graphics(); cont.add(g);
    const lbl = text(this, 8, h / 2, 'След.:', 11 * u, { color: C.muted }).setOrigin(0, 0.5); cont.add(lbl);
    x = 14 + lbl.width;
    for (const k of items) {
      cont.add(fitImage(this.add.image(x + h / 2, h / 2, MAP.skin && this.textures.exists(`icon_enemy_${MAP.skin}_${k}`) ? `icon_enemy_${MAP.skin}_${k}` : `icon_enemy_${k}`), h * 1.1, h * 1.1));
      const t = text(this, x + h + 1, h / 2, `×${c[k]}`, 11.5 * u, { display: true }).setOrigin(0, 0.5); cont.add(t);
      x += h + t.width + 7;
    }
    const w = x + 4;
    panel(g, 0, 0, w, h, h / 2, { fill: 0x1a1236, alpha: 0.78, hi: false, border: C.line2, borderAlpha: 0.7 });
    cont.setPosition(L.map.x + L.map.w - w - 6 * u, L.map.y + 6 * u);
    this.chips = cont;
  }

  // ---------------------------------------------------------------- кольцевое меню героини
  private radialUp: { lab: Phaser.GameObjects.Text; cost: number } | null = null;
  private updateRadialCost(S: State) {
    const r = this.radialUp; if (!r || !r.lab.scene) return;
    const col = S.gold >= r.cost ? C.gold : C.danger;
    if (r.lab.style.color !== col) r.lab.setColor(col);
  }

  private syncRadial(S: State) {
    const t = S.sel;
    // меню не пересоздаётся при изменении золота (иначе новые кнопки постоянно «перевзводятся») — обновляем только цвет цены
    const key = t && !this.overlayKind ? `${t.id}-${t.level}-${t.mode}-${layout().cssW}x${layout().cssH}` : '';
    if (key === this.radialKey) { this.updateRadialCost(S); return; }
    this.radialKey = key; this.radial?.destroy(); this.radial = undefined;
    if (!t) return;
    const L = layout(), u = L.u, T = TOWERS[t.type], st = stat(t), p = worldToScreen(L, t.x, t.y);
    const bs = Math.round(Math.max(44, 46 * u)), R = Math.max(bs * 0.95, CELL * L.map.s * 0.95) + bs * 0.15;
    const cont = this.add.container(0, 0); this.radial = cont;
    const m = L.map, flip = p.y - R - bs / 2 < m.y + 4;
    const pos = (deg: number) => { const a = (flip ? -deg : deg) * Math.PI / 180; return { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R }; };
    const clampIn = (x: number, y: number) => ({ x: Math.max(m.x + bs / 2 + 2, Math.min(m.x + m.w - bs / 2 - 2, x)), y: Math.max(m.y + bs / 2 + 2, Math.min(m.y + m.h - bs / 2 - 2, y)) });
    const rbtn = (deg: number, icon: string, sub: string, onTap: () => void, opts: { disabled?: boolean; poor?: boolean; color?: string } = {}) => {
      let q = clampIn(pos(deg).x, pos(deg).y);
      // у края карты кнопку прижимает к героине — тогда ставим её с противоположной стороны, чтобы не нажать случайно
      if (Math.hypot(q.x - p.x, q.y - p.y) < bs * 0.9) { const o = pos(deg + 180); q = clampIn(o.x, o.y); }
      const b = new Button(this, q.x - bs / 2, q.y - bs / 2, { w: bs, h: bs, style: 'round', icon, iconSize: bs * 0.42, onTap });
      b.icon?.setY(bs * 0.42);
      b.setUi({ disabled: !!opts.disabled });
      // подпись — снаружи кольца, чтобы не закрывать героиню
      const dx = q.x - p.x, dy = q.y - p.y, vert = Math.abs(dy) > Math.abs(dx) * 1.2;
      const lx = vert ? q.x : q.x + Math.sign(dx) * (bs / 2 + 4), ly = vert ? q.y + Math.sign(dy) * (bs / 2 + 2) : q.y + bs * 0.32;
      const lab = text(this, lx, ly, sub, Math.max(11, 12 * u), { display: true, color: opts.color || C.gold, stroke: '#2a1a3d', strokeThickness: 4 })
        .setOrigin(vert ? 0.5 : dx < 0 ? 1 : 0, vert ? (dy < 0 ? 1 : 0) : 0.5);
      cont.add(b); cont.add(lab);
      return lab;
    };
    const maxed = t.level >= MAXL, upCost = maxed ? 0 : T.up[t.level];
    const upLab = rbtn(-90, 'up', maxed ? 'МАКС' : String(upCost), () => { if (!maxed && this.S.gold < upCost) { this.toast(`Нужно ${upCost} золота`); audio.play('error'); platform.haptic('error'); return; } this.gs.sim.upgrade(t); platform.haptic('success'); }, { disabled: maxed });
    this.radialUp = maxed ? null : { lab: upLab, cost: upCost };
    this.updateRadialCost(S);
    // продажа — в два касания: первое «взводит», второе в течение 2 с продаёт
    let sellArmed = 0;
    const refund = `+${Math.floor(t.spent * 0.7)}`;
    const sellLab = rbtn(150, 'sell', refund, () => {
      const now = performance.now();
      if (now - sellArmed > 2000) {
        sellArmed = now; sellLab.setText('Ещё раз?').setColor(C.danger); platform.haptic('warning');
        this.time.delayedCall(2000, () => { if (sellLab.scene && performance.now() - sellArmed >= 1990) sellLab.setText(refund).setColor(C.gold); });
        return;
      }
      this.gs.sim.sell(t); platform.haptic('light');
    });
    if (!T.slow) rbtn(30, 'target', MODENAME[t.mode], () => this.gs.sim.cycleMode(t), { color: C.fg });
    // карточка характеристик
    const third = T.slow ? `Замедл. ${Math.round((1 - st.slow) * 100)}%` : `Скор. ${st.rate}/с`;
    const lines = `${T.name} · Ур. ${t.level + 1}/${MAXL + 1}`, line2 = `${st.dmg ? `Урон ${st.dmg}` : 'Без урона'} · Дальн. ${st.range} · ${third}`;
    const t1 = text(this, 0, 0, lines, 13 * u, { display: true, color: C.gold }), t2 = text(this, 0, 0, line2, 11.5 * u, { bold: false, color: C.fg });
    const cw = Math.max(t1.width, t2.width) + 20, ch = t1.height + t2.height + 12;
    const below = !flip;
    let cx = p.x - cw / 2, cy = below ? p.y + R + bs / 2 + 18 * u : p.y - R - bs / 2 - ch - 18 * u;
    if (cy + ch > m.y + m.h) cy = p.y - R - bs / 2 - ch - 16 * u;
    if (cy < m.y) cy = m.y + 4;
    cx = Math.max(m.x + 4, Math.min(m.x + m.w - cw - 4, cx));
    const g = this.add.graphics(); panel(g, cx, cy, cw, ch, 10, { alpha: 0.94 });
    t1.setPosition(cx + 10, cy + 6); t2.setPosition(cx + 10, cy + 6 + t1.height);
    cont.add(g); cont.add(t1); cont.add(t2);
    cont.sendToBack(g);
  }

  // ---------------------------------------------------------------- подтверждение постройки (касание)
  private confirmOk: Button | null = null;
  private syncConfirm() {
    const pd = this.gs.pending, S = this.S;
    const key = pd && S.build && !this.overlayKind ? `${pd.c},${pd.r},${S.build},${layout().cssW}x${layout().cssH}` : '';
    if (key === this.confirmKey) { if (this.confirmOk?.scene && S.build) this.confirmOk.setUi({ disabled: S.gold < TOWERS[S.build].cost }); return; }
    this.confirmKey = key; this.confirm?.destroy(); this.confirm = undefined;
    if (!pd || !S.build) return;
    const L = layout(), u = L.u, p = worldToScreen(L, pd.c * CELL + CELL / 2, pd.r * CELL + CELL / 2), m = L.map;
    const bs = Math.round(Math.max(44, 44 * u)), off = CELL * L.map.s * 0.5 + bs * 0.6;
    let y = p.y - off - bs / 2; if (y < m.y + 2) y = p.y + off - bs / 2;
    const cont = this.add.container(0, 0); this.confirm = cont;
    const T = TOWERS[S.build], can = S.gold >= T.cost;
    const ok = new Button(this, Math.min(m.x + m.w - bs - 2, p.x + 4), y, { w: bs, h: bs, style: 'primary', icon: 'check', iconSize: bs * 0.5, iconTint: 0x3a0f2e, onTap: () => this.gs.confirmBuild(), sound: false });
    ok.setUi({ disabled: !can }); this.confirmOk = ok;
    const no = new Button(this, Math.max(m.x + 2, p.x - bs - 4), y, { w: bs, h: bs, style: 'round', icon: 'close', iconSize: bs * 0.4, onTap: () => { this.gs.pending = null; } });
    const cost = text(this, p.x, y + (y < p.y ? -2 : bs + 2), `${T.name} · ${T.cost}`, 12 * u, { display: true, color: can ? C.gold : C.danger, stroke: '#2a1a3d', strokeThickness: 4 }).setOrigin(0.5, y < p.y ? 1 : 0);
    cont.add([ok, no, cost]);
  }

  // ---------------------------------------------------------------- подсказки и сообщения
  private tipAt(title: string, body: string, anchor: Rect | Phaser.GameObjects.Container & { o?: { w: number; h: number } }) {
    this.hideTip();
    const L = layout(), u = L.u;
    const a: Rect = 'o' in anchor && anchor.o ? { x: anchor.x, y: anchor.y, w: anchor.o.w, h: anchor.o.h } : anchor as Rect;
    const maxW = Math.min(260 * u, L.cssW - 20);
    const t1 = text(this, 0, 0, title, 14 * u, { display: true, color: C.gold });
    const t2 = text(this, 0, 0, body, 12 * u, { bold: false, color: C.fg, wordWrap: { width: maxW - 20 }, lineSpacing: 2 });
    const w = Math.max(t1.width, t2.width) + 20, h = t1.height + t2.height + 16;
    let x = a.x + a.w / 2 - w / 2, y = a.y - h - 8;
    if (L.mode === 'side') { x = a.x < L.cssW / 2 ? a.x + a.w + 8 : a.x - w - 8; y = a.y + a.h / 2 - h / 2; }
    if (y < 4) y = a.y + a.h + 8;
    x = Math.max(4, Math.min(L.cssW - w - 4, x)); y = Math.max(4, Math.min(L.cssH - h - 4, y));
    const g = this.add.graphics(); panel(g, 0, 0, w, h, 10, { alpha: 0.96, border: C.pinkN });
    t1.setPosition(10, 7); t2.setPosition(10, 9 + t1.height);
    this.tip = this.add.container(x, y, [g, t1, t2]).setDepth(50);
    this.tipUntil = platform.touch ? this.time.now + 3500 : 0;
  }
  hideTip() { this.tip?.destroy(); this.tip = undefined; }
  private heroTip(k: TowerType, b: Button) {
    const T = TOWERS[k], extra = T.chain ? ` · цепь до ${T.chain[0]} врагов` : T.splash ? ` · взрыв ${T.splash[0]}` : T.slow ? ` · замедл. ${Math.round((1 - T.slow[0]) * 100)}%` : '';
    this.tipAt(`${T.name} · ${T.cost}`, `${T.desc}\n${T.dmg[0] ? `Урон ${T.dmg[0]}` : 'Без урона'} · дальн. ${T.range[0]} · ${T.rate[0]}/с${extra}`, b);
  }
  private waveTip() {
    const S = this.S, n = Math.min(MAXW, S.wave + 1), c = waveComp(n);
    const list = EORDER.filter(k => c[k]).map(k => `${enemyName(k)} ×${c[k]}${ENEMY[k].armor ? ' (броня)' : ''}`).join('\n');
    this.tipAt(`Волна ${n}`, list + (S.active && !S.queue.length ? `\nДосрочный вызов: +${15 + 2 * (S.wave + 1)} золота` : !S.active && S.next > 0 ? `\nНачнётся сама через ${Math.ceil(S.next)} с` : ''), this.waveBtn);
  }
  showEnemyInfo(e: Enemy) {
    const L = layout(), p = worldToScreen(L, e.x, e.y);
    const body = `Здоровье ${Math.ceil(e.hp)} / ${e.max}${e.armor ? `\nБроня ${e.armor}` : ''}\nСкорость ${Math.round(e.sp)} · награда ${e.rew}${e.slowT > 0 ? '\nЗамедлен' : ''}${e.type === 'healer' ? '\nЛечит соседей' : ''}`;
    this.tipAt(enemyName(e.type), body, { x: p.x - 10, y: p.y - 16, w: 20, h: 20 });
  }
  toast(msg: string) {
    this.toastBox?.destroy();
    const L = layout(), u = L.u;
    const t = text(this, 0, 0, msg, 13 * u, { color: C.fg, wordWrap: { width: Math.min(L.map.w - 30, 420 * u) }, align: 'center' }).setOrigin(0.5);
    const w = t.width + 24, h = t.height + 14;
    const g = this.add.graphics(); panel(g, -w / 2, -h / 2, w, h, h / 2, { fill: 0x1a1236, alpha: 0.92 });
    this.toastBox = this.add.container(L.map.x + L.map.w / 2, L.map.y + L.map.h - h / 2 - 10 * u, [g, t]).setDepth(40);
    this.toastUntil = this.time.now + 2400;
  }

  private showRotateHint() {
    try { if (sessionStorage.getItem(ROTATE_KEY)) return; } catch { /* ignore */ }
    const L = layout(), u = L.u, m = L.map;
    const w = Math.min(m.w - 16, 330 * u), h = 40 * u;
    const g = this.add.graphics(); panel(g, 0, 0, w, h, 12, { fill: 0x1a1236, alpha: 0.95, border: C.pinkN });
    const ic = iconImg(this, h / 2, h / 2, 'rotate', h * 0.55, C.pinkN);
    const t = text(this, h, h / 2, 'Поверните телефон — карта станет крупнее', 12 * u, { bold: false, wordWrap: { width: w - h - 40 } }).setOrigin(0, 0.5);
    const close = new Button(this, w - h + 4, 4, { w: h - 8, h: h - 8, style: 'ghost', icon: 'close', iconSize: h * 0.3, onTap: () => { this.rotateHint?.destroy(); try { sessionStorage.setItem(ROTATE_KEY, '1'); } catch { /* ignore */ } } });
    // в портрете над верхней панелью обычно пусто — подсказка встаёт туда и не закрывает карту
    const above = L.top.y - L.safe.y >= h + 12;
    this.rotateHint = this.add.container(m.x + (m.w - w) / 2, above ? L.top.y - h - 10 : m.y + 8, [g, ic, t, close]).setDepth(30);
  }

  // ---------------------------------------------------------------- пауза и итоги
  private closeOverlay() { this.overlay?.destroy(); this.overlay = undefined; this.overlayKind = ''; this.radialKey = ''; this.confirmKey = ''; }

  private modal(title: string, titleColor: string, body: string, items: { label: string; icon?: string; primary?: boolean; onTap: () => void }[]) {
    this.closeOverlay(); this.hideTip();
    const L = layout(), u = L.u;
    const cont = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(0, 0, L.cssW, L.cssH, 0x0e0820, 0.72).setOrigin(0).setInteractive();
    cont.add(dim);
    const bh = Math.round(Math.max(42, 44 * u)), gap = 8 * u;
    const titleT = text(this, 0, 0, title, 28 * u, { display: true, color: titleColor, stroke: '#2a1a3d', strokeThickness: 6 }).setOrigin(0.5, 0);
    const bodyT = body ? text(this, 0, 0, body, 13 * u, { bold: false, color: C.muted, align: 'center', wordWrap: { width: Math.min(360 * u, L.cssW - 60) } }).setOrigin(0.5, 0) : null;
    const head = titleT.height + (bodyT ? bodyT.height + 8 : 0) + 14;
    const availH = L.safe.h - 40;
    const cols = head + items.length * (bh + gap) > availH && items.length > 3 ? 2 : 1;
    const bw = Math.min(cols === 2 ? 210 * u : 280 * u, (L.safe.w - 60 - (cols - 1) * gap) / cols);
    const rows = Math.ceil(items.length / cols);
    const pw = cols * bw + (cols - 1) * gap + 36, ph = head + rows * (bh + gap) - gap + 36;
    const px = L.cssW / 2 - pw / 2, py = Math.max(L.safe.y + 6, L.cssH / 2 - ph / 2);
    const g = this.add.graphics(); panel(g, px, py, pw, ph, 18, { alpha: 0.97, border: C.pinkN }); cont.add(g);
    titleT.setPosition(L.cssW / 2, py + 16); cont.add(titleT);
    if (bodyT) { bodyT.setPosition(L.cssW / 2, py + 16 + titleT.height + 4); cont.add(bodyT); }
    items.forEach((it, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const b = new Button(this, px + 18 + col * (bw + gap), py + 18 + head + row * (bh + gap), { w: bw, h: bh, label: it.label, icon: it.icon, iconSize: bh * 0.45, iconTint: it.primary ? 0x3a0f2e : undefined, style: it.primary ? 'primary' : 'normal', layout: it.icon ? 'row' : 'center', labelSize: 15 * u, onTap: it.onTap });
      cont.add(b);
    });
    this.overlay = cont;
  }

  showPause() {
    const items: { label: string; icon?: string; primary?: boolean; onTap: () => void }[] = [
      { label: 'Продолжить', icon: 'play', primary: true, onTap: () => this.resume() },
      { label: 'Заново', icon: 'restart', onTap: () => confirm(this, 'Начать заново?', 'Текущая партия будет потеряна.', 'Заново', () => this.gs.restartGame()) },
      { label: 'Настройки', icon: 'menu', onTap: () => this.sub(openSettings) },
      { label: 'Как играть', icon: 'info', onTap: () => this.sub(openHowTo) },
      { label: 'Сообщить об ошибке', icon: 'flag', onTap: () => this.sub((s, close) => openReport(s, { wave: this.S.wave, towers: this.S.towers.length, layout: layout().mode, overlay: this.overlayKind }, close)) }
    ];
    if (platform.fullscreenAvailable) items.push({ label: platform.isFullscreen ? 'Окно' : 'Полный экран', icon: platform.isFullscreen ? 'fs_exit' : 'fs', onTap: () => { platform.toggleFullscreen(); } });
    else if (platform.fullscreenOffered) items.push({ label: 'Полный экран', icon: 'fs', onTap: () => this.sub(openInstallHint) });
    items.push({ label: 'В меню', icon: 'home', onTap: () => confirm(this, 'Выйти в меню?', 'Текущая партия будет потеряна.', 'Выйти', () => this.gs.toMenu()) });
    this.modal('Пауза', C.gold, `Волна ${this.S.wave} из ${MAXW} · очки ${this.S.score.toLocaleString('ru-RU')}`, items);
    this.overlayKind = 'pause';
  }

  /** Вложенный экран поверх паузы; по закрытию — снова пауза. */
  private sub(open: (s: Phaser.Scene, onClose: () => void) => unknown) {
    this.overlay?.destroy(); this.overlay = undefined;    // overlayKind остаётся 'pause', чтобы refresh() не открыл паузу заново
    open(this, () => { if (this.S.paused && !this.S.over) this.showPause(); });
  }

  showEnd(won: boolean) {
    const S = this.S;
    let best = 0;
    const BK = bestKey(MAP.id);
    try { best = parseInt(localStorage.getItem(BK) || '0', 10) || 0; if (S.wave > best) { best = S.wave; localStorage.setItem(BK, String(best)); } } catch { best = Math.max(best, S.wave); }
    const body = (won ? `Вы отбили все ${MAXW} волн.` : `Вы продержались до волны ${S.wave} из ${MAXW}.`) + `\nПобеждено врагов: ${S.kills} · лучшая волна: ${best}`;
    const first = this.overlayKind !== 'end' && !this.endShown;   // при перестройке экрана — без повторной вибрации и отправки
    this.closeOverlay(); this.hideTip();
    const u = layout().u;
    const m = new Modal(this, { title: won ? 'Рубеж удержан' : 'Замок пал', titleColor: won ? C.gold : C.rose, subtitle: body });
    m.custom(Math.round(58 * u), (c, x, y, w) => {
      c.add(text(this, x + w / 2, y, `Очки: ${S.score.toLocaleString('ru-RU')}`, 22 * u, { display: true, color: C.gold, stroke: '#2a1a3d', strokeThickness: 5 }).setOrigin(0.5, 0));
      const status = this.endStatusText = text(this, x + w / 2, y + 30 * u, this.endStatus, 12.5 * u, { bold: false, color: C.muted, align: 'center', wordWrap: { width: w } }).setOrigin(0.5, 0);
      c.add(status);
    });
    // статус пишется в текущий текст экрана итогов (экран может перестроиться, пока идёт отправка)
    const setStatus = (t: string) => { this.endStatus = t; if (this.endStatusText?.scene) this.endStatusText.setText(t); };
    const submit = () => {
      if (this.submitted) return;
      this.submitted = true;
      setStatus('Отправка результата…');
      submitScore({ score: S.score, wave: S.wave, kills: S.kills, won, duration: Math.round(S.time), map: MAP.id })
        .then(r => setStatus(`Место: #${r.rankWeek} за неделю · #${r.rankAll} за всё время`))
        .catch(e => { this.submitted = false; setStatus(errorText(e)); });
    };
    const needName = !hasName() && S.score > 0 && !this.submitted;
    m.buttons([
      { label: 'Играть снова', icon: 'restart', primary: true, onTap: () => this.gs.restartGame() },
      { label: 'В меню', icon: 'home', onTap: () => this.gs.toMenu() }
    ], 2);
    m.buttons([needName
      ? { label: 'Попасть в рейтинг', icon: 'flag', onTap: () => openNameEntry(this, () => { submit(); this.showEnd(won); }) }
      : { label: 'Лидерборд', icon: 'flag', onTap: () => openLeaderboard(this) }]);
    m.open();
    this.overlay = m.root;
    this.overlayKind = 'end';
    if (first) {
      this.endShown = true;
      platform.haptic(won ? 'success' : 'error');
      if (S.score <= 0) setStatus('Наберите очки, чтобы попасть в рейтинг.');
      else if (hasName()) submit();
      else setStatus('Укажите имя, чтобы попасть в мировой рейтинг.');
    }
  }
  private submitted = false;
  private endShown = false;
  private endStatus = '';
  private endStatusText: Phaser.GameObjects.Text | null = null;
}
