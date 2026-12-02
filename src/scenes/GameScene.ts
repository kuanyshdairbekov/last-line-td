import Phaser from 'phaser';
import { ATLAS, hex } from '../assets';
import {
  W, H, CELL, MAXHP, FORT, FLAMES, TOWERS, ENEMY_LIFT, ENEMY_TOP,
  TOWER_FRAMES, ENEMY_FRAMES, RUNE_FRAMES, FLAME_FRAMES, BANNER_FRAMES, FLY, type TowerType, type MapId, type EnemyType
} from '../game/data';
import { blocked, setMap, MAP } from '../game/path';
import { Sim, stat, type Tower, type Enemy } from '../game/sim';
import { ImagePool, TextPool } from '../render/pool';
import { audio } from '../audio';
import { platform } from '../platform';
import { diag } from '../diag';
import { snapshot, writeSave, readSave, clearSave, restore, type SaveData } from '../game/save';
import { settings } from '../settings';
import { layout, LAYOUT_EVENT } from '../layout';
import type { UIScene } from './UIScene';

const TAU = Math.PI * 2, RUNE_STEP = Math.PI / 3;
const INK = 0x2a1a3d;
/** номер кадра циклической анимации по фазе (радианы) */
const cyc = (phase: number, n: number) => { const f = phase / TAU % 1; return Math.floor((f < 0 ? f + 1 : f) * n) % n; };
const runeFrame = (rot: number) => { const f = rot / RUNE_STEP % 1; return Math.floor((f < 0 ? f + 1 : f) * RUNE_FRAMES) % RUNE_FRAMES; };
const CRYSTAL_Y = (tm: number) => -8 + Math.sin(tm * 3) * 1.5;

// слои отрисовки
const D = { portal: 1, fort: 2, fortFx: 3, under: 5, units: 10, fly: 500, bars: 600, proj: 700, fx: 710, text: 720, meteor: 730, cursor: 740, petals: 750, flash: 800, banner: 810 };

export interface Hover { c: number; r: number; px: number; py: number; }

const LONG_MS = 450, DRAG_PX = 12;

export class GameScene extends Phaser.Scene {
  sim!: Sim;
  hover: Hover | null = null;
  /** клетка, выбранная касанием и ждущая подтверждения постройки */
  pending: { c: number; r: number } | null = null;
  private bossMusic = false;
  private pool!: ImagePool;
  private texts!: TextPool<object>;
  private g!: Phaser.GameObjects.Graphics;      // кольца, полоски HP, прицелы
  private under!: Phaser.GameObjects.Graphics;  // радиусы под героинями
  private fort!: Phaser.GameObjects.Image;
  private flashRect!: Phaser.GameObjects.Rectangle;
  private bannerBg!: Phaser.GameObjects.Image;
  private bannerTitle!: Phaser.GameObjects.Text;
  private bannerSub!: Phaser.GameObjects.Text;
  private press: { id: number; x: number; y: number; t: number; timer?: Phaser.Time.TimerEvent; long: boolean; moved: boolean; aiming: boolean } | null = null;

  constructor() { super('game'); }
  private get ui() { return this.scene.get('ui') as UIScene; }

  create() {
    this.hover = null; this.pending = null; this.press = null; this.bossMusic = false;
    this.add.image(0, 0, MAP.bg).setOrigin(0).setScale(0.5);
    this.fort = this.add.image(530, 208, ATLAS, 'fort_20').setScale(0.5).setDepth(D.fort);
    // новогодняя карта: снег и гирлянды на замке, праздничные аксессуары у героинь и врагов
    if (MAP.winter) this.add.image(530, 208, ATLAS, 'fort_snow').setOrigin(0).setScale(0.5).setDepth(D.fort + 0.5);
    const atlas = this.textures.get(ATLAS);
    this.xmasEnemy = new Set<EnemyType>();
    if (MAP.winter) for (const k of Object.keys(ENEMY_LIFT) as EnemyType[]) if (atlas.has(`e_xmas_${k}_0`)) this.xmasEnemy.add(k);
    // свои облики врагов карты (пустыня — налётчики); если кадров нет в атласе — обычные враги
    this.skinFrame = {};
    if (MAP.skin) for (const k of Object.keys(ENEMY_LIFT) as EnemyType[]) if (atlas.has(`e_${MAP.skin}_${k}_0`)) this.skinFrame[k] = `e_${MAP.skin}_${k}_`;
    this.dust = MAP.id === 'desert' && atlas.has('dust');
    this.pool = new ImagePool(this);
    this.texts = new TextPool(this, { fontFamily: 'Rubik, "M PLUS Rounded 1c", sans-serif', fontSize: '13px', fontStyle: '800', color: '#ffd36a', stroke: '#2a1a3d', strokeThickness: 3.4 });
    this.under = this.add.graphics().setDepth(D.under);
    this.g = this.add.graphics().setDepth(D.bars);
    this.flashRect = this.add.rectangle(0, 0, W, H, 0xff3c6e, 0).setOrigin(0).setDepth(D.flash);
    this.bannerBg = this.add.image(0, H / 2 - 46, ATLAS, 'banner_bg').setOrigin(0).setScale(0.5).setDepth(D.banner).setVisible(false);
    const stroke = { stroke: '#2a1a3d' }, res = 3;
    this.bannerTitle = this.add.text(W / 2, H / 2, '', { fontFamily: 'Rubik, "M PLUS Rounded 1c", sans-serif', fontSize: '30px', fontStyle: '800', strokeThickness: 6, ...stroke }).setOrigin(0.5, 1).setResolution(res).setDepth(D.banner + 1).setVisible(false);
    this.bannerSub = this.add.text(W / 2, H / 2 + 28, '', { fontFamily: 'Nunito, sans-serif', fontSize: '15px', fontStyle: '700', color: '#ffffff', strokeThickness: 4, ...stroke }).setOrigin(0.5, 1).setResolution(res).setDepth(D.banner + 1).setVisible(false);

    this.sim = new Sim({
      sfx: n => { audio.play(n); this.hapticFor(n); },
      ui: () => { /* интерфейс обновляется каждый кадр */ },
      message: t => this.ui.toast(t),
      end: won => { clearSave(); this.ui.showEnd(won); }
    });
    // продолжение сохранённой партии
    if (this.resumeData) { restore(this.sim, this.resumeData); diag('resume-save', { wave: this.resumeData.wave, towers: this.resumeData.towers.length }); }
    this.resumeData = null; this.saveKey = '';

    this.fitCamera();
    const relayout = () => this.fitCamera();
    this.game.events.on(LAYOUT_EVENT, relayout);
    this.events.once('shutdown', () => this.game.events.off(LAYOUT_EVENT, relayout));

    // ---------- ввод: мышь и касания ----------
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('gameout', () => { if (!platform.touch) this.hover = null; });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));

    if (this.scene.isActive('ui')) this.scene.stop('ui');
    this.scene.launch('ui');
    audio.playMusic('music_battle', 0.28, this);
  }

  /** Камера карты занимает прямоугольник карты из раскладки. */
  private fitCamera() {
    const L = layout(), d = L.dpr, cam = this.cameras.main;
    cam.setViewport(Math.round(L.map.x * d), Math.round(L.map.y * d), Math.round(L.map.w * d), Math.round(L.map.h * d));
    cam.setZoom(L.map.s * d);
    cam.centerOn(W / 2, H / 2);
  }

  private toWorld(p: Phaser.Input.Pointer) {
    const L = layout(), cx = p.x / L.dpr, cy = p.y / L.dpr;
    const inside = cx >= L.map.x && cx <= L.map.x + L.map.w && cy >= L.map.y && cy <= L.map.y + L.map.h;
    const px = (cx - L.map.x) / L.map.s, py = (cy - L.map.y) / L.map.s;
    return { inside, h: { c: Math.floor(px / CELL), r: Math.floor(py / CELL), px, py } as Hover };
  }

  private hapticFor(n: string) {
    if (n === 'place' || n === 'wave') platform.haptic('medium');
    else if (n === 'hit') platform.haptic('heavy');
    else if (n === 'error') platform.haptic('error');
    else if (n === 'boss') platform.haptic('warning');
    else if (n === 'meteor') platform.haptic('heavy');
  }

  private onMove(p: Phaser.Input.Pointer) {
    const { inside, h } = this.toWorld(p);
    if (this.press && Math.hypot(p.x - this.press.x, p.y - this.press.y) > DRAG_PX * layout().dpr) { this.press.moved = true; this.press.timer?.remove(); }
    if (this.press?.aiming) { this.hover = h; return; }           // прицел метеора следует за пальцем
    if (!p.wasTouch) this.hover = inside ? h : null;               // мышь: «призрак» под курсором
  }

  private onDown(p: Phaser.Input.Pointer) {
    const S = this.sim.S;
    const { inside, h } = this.toWorld(p);
    diag('map-down', { x: Math.round(p.x), y: Math.round(p.y), c: h.c, r: h.r, inside, touch: p.wasTouch, id: p.id });
    if (!inside) return;
    this.ui.hideTip();
    if (p.rightButtonDown()) { S.build = null; S.cast = null; S.sel = null; this.pending = null; return; }
    if (S.over || S.dying > 0 || S.paused) return;
    this.press = { id: p.id, x: p.x, y: p.y, t: this.time.now, long: false, moved: false, aiming: S.cast === 'meteor' };
    if (S.cast === 'meteor') { this.hover = h; return; }
    // долгое нажатие: информация о враге
    this.press.timer = this.time.delayedCall(LONG_MS, () => {
      if (!this.press || this.press.moved) return;
      const e = this.enemyAt(h.px, h.py);
      if (e) { this.press.long = true; platform.haptic('select'); this.ui.showEnemyInfo(e); }
    });
  }

  private onUp(p: Phaser.Input.Pointer) {
    const pr = this.press;
    if (!pr || pr.id !== p.id) return;   // отпускание другого пальца — не наше касание
    this.press = null;
    pr.timer?.remove();
    const S = this.sim.S, { inside, h } = this.toWorld(p);
    diag('map-up', { x: Math.round(p.x), y: Math.round(p.y), c: h.c, r: h.r, inside, cancel: p.wasCanceled, id: p.id });
    if (p.wasCanceled) return;   // отменённое системой касание (жест у края экрана) — не нажатие
    if (pr.aiming) { if (inside && S.cast === 'meteor') this.sim.castMeteor(h.px, h.py); if (p.wasTouch) this.hover = null; return; }
    if (pr.long || !inside || S.over || S.dying > 0) return;
    if (pr.moved && p.wasTouch) return;
    this.tapCell(h, p.wasTouch);
  }

  private tapCell(h: Hover, touch: boolean) {
    const S = this.sim.S;
    if (!this.sim.inBounds(h.c, h.r)) return;
    const t = S.occ[h.r][h.c];
    if (t) { S.sel = S.sel === t ? null : t; S.build = null; this.pending = null; audio.play('click'); platform.haptic('select'); return; }
    if (S.build) {
      if (!touch) { this.sim.build(h.c, h.r); return; }
      // касание: первое — примерка, второе по той же клетке (или ✓) — постройка
      if (this.pending && this.pending.c === h.c && this.pending.r === h.r) { this.confirmBuild(); return; }
      if (!this.sim.canBuild(h.c, h.r)) { audio.play('error'); platform.haptic('error'); this.ui.toast('Здесь строить нельзя'); this.pending = null; return; }
      this.pending = { c: h.c, r: h.r }; platform.haptic('select');
      return;
    }
    if (S.sel) { S.sel = null; return; }
    S.sel = null; this.pending = null;
  }

  confirmBuild() {
    const pd = this.pending; if (!pd) return;
    const ok = this.sim.build(pd.c, pd.r);
    if (ok) { this.pending = null; if (!this.sim.S.build) this.hover = null; }
  }

  private enemyAt(x: number, y: number): Enemy | null {
    let best: Enemy | null = null, bd = 22 * 22;
    for (const e of this.sim.S.enemies) { const d = (e.x - x) ** 2 + (e.y - ENEMY_LIFT[e.type] - e.r * 0.5 - y) ** 2; if (d < bd) { bd = d; best = e; } }
    return best;
  }

  restartGame() { clearSave(); this.scene.restart({ map: MAP.id }); }
  toMenu() { this.scene.stop('ui'); this.scene.start('menu'); }

  private resumeData: SaveData | null = null;
  private saveKey = '';
  private xmasEnemy = new Set<EnemyType>();
  private skinFrame: Partial<Record<EnemyType, string>> = {};
  private dust = false;
  init(data: { resume?: boolean; map?: MapId }) {
    this.resumeData = data?.resume ? readSave() : null;
    // карта выбирается до создания симуляции: от неё зависят путь, препятствия и состав волн
    setMap(this.resumeData?.map || data?.map || 'sakura');
  }

  /** Между волнами состояние сохраняется при каждом изменении (постройка, улучшение, продажа). */
  private autosave() {
    const S = this.sim.S;
    if (S.active || S.over || S.dying > 0 || S.wave < 1) return;
    const key = `${S.wave}|${S.gold}|${S.lives}|${S.towers.map(t => `${t.c},${t.r},${t.level},${t.mode}`).join(';')}`;
    if (key === this.saveKey) return;
    this.saveKey = key;
    writeSave(snapshot(this.sim));
  }

  update(_time: number, delta: number) {
    const S = this.sim.S;
    this.autosave();
    // музыка босса на волнах с демон-лордом
    const bossWave = S.active && S.wave % 5 === 0 && !S.over;
    if (bossWave !== this.bossMusic) { this.bossMusic = bossWave; audio.playMusic(bossWave ? 'music_boss' : 'music_battle', 0.3, this); }
    const dt = Math.min(0.05, delta / 1000);
    if (!S.paused && !S.over) for (let i = 0; i < S.speed; i++) this.sim.step(dt);
    if (this.pending && !S.build) this.pending = null;
    this.draw();
  }

  // ---------------------------------------------------------------- отрисовка
  private draw() {
    const S = this.sim.S, tm = S.time, P = this.pool, g = this.g;
    P.begin(); this.texts.begin(); g.clear(); this.under.clear();

    // тряска камеры
    const cam = this.cameras.main;
    if (S.shake > 0) cam.centerOn(W / 2 + (Math.random() - 0.5) * S.shake * 8, H / 2 + (Math.random() - 0.5) * S.shake * 8);
    else cam.centerOn(W / 2, H / 2);

    this.drawPortal(tm);
    this.drawFort(tm);

    // выбранная героиня: радиус и уголки
    if (S.sel) {
      const s = stat(S.sel);
      this.rangeCircle(this.under, S.sel.x, S.sel.y, s.range, tm, true);
      this.under.lineStyle(2, 0xffd36a, 1);
      for (let i = 0; i < 4; i++) {
        const ca = i * 1.5708 + 0.7854, cx0 = S.sel.x + Math.cos(ca) * 22, cy0 = S.sel.y + Math.sin(ca) * 22;
        this.under.beginPath(); this.under.moveTo(cx0, cy0 - Math.sin(ca) * 5); this.under.lineTo(cx0, cy0); this.under.lineTo(cx0 - Math.sign(Math.cos(ca)) * 5, cy0); this.under.strokePath();
      }
    }

    // лазерные прицелы Кицунэ
    for (const tw of S.towers) {
      if (tw.type === 'sniper' && tw.tgt && !tw.tgt.dead) {
        g.lineStyle(1, 0xff64c8, 0.45); g.lineBetween(tw.x, tw.y, tw.tgt.x, tw.tgt.y);
        P.get('fx_star', tw.tgt.x, tw.tgt.y, D.proj).setTint(0xff64c8).setAlpha(0.9).setScale(0.5 * 3.2 / 8);
      }
    }

    for (const t of S.towers) this.drawTower(t, t.x, t.y, tm, 1);
    for (const e of S.enemies) this.drawEnemy(e, tm);

    // снаряды
    for (const p of S.proj) {
      if (p.type === 'garland') { P.get('p_bauble', p.x, p.y, D.proj).setRotation(tm * 6).setScale(0.5); continue; }
      const fr = p.type === 'arrow' ? 'p_arrow' : p.type === 'cannon' ? 'p_fire' : 'p_snipe';
      P.get(fr, p.x, p.y, D.proj).setRotation(p.ang);
      if (p.type === 'cannon') P.get('fx_star', p.x + Math.cos(tm * 20) * 6, p.y + Math.sin(tm * 20) * 6, D.proj + 1).setTint(0xffd36a).setScale(0.5 * 1.8 / 8);
    }

    // эффекты (в экономном режиме — меньше искр и без дыма)
    const low = settings.quality === 'low';
    let np = 0;
    for (const f of S.fx) {
      switch (f.k) {
        case 'p': { if (low && ++np > 90) break; const a = Math.max(0, f.life / f.max); P.get('fx_star', f.x, f.y, D.fx).setTint(hex(f.color)).setAlpha(a).setScale(0.5 * (1.6 + a * 2.2) / 8); break; }
        case 's': { if (low) break; const a = Math.max(0, f.life / f.max); P.get('fx_dot', f.x, f.y, D.fx - 1).setTint(0xe8daf5).setAlpha(a * 0.5).setScale(0.5 * (f.r + (1 - a) * 8) / 16); break; }
        case 'r': {
          const a = Math.max(0, f.life / f.mx), rr = f.r + (f.max - f.r) * (1 - f.life / f.mx);
          g.lineStyle(3, hex(f.color), a * 0.9); g.strokeCircle(f.x, f.y, rr);
          g.lineStyle(1, 0xffffff, a * 0.9); g.strokeCircle(f.x, f.y, rr * 0.92);
          break;
        }
        case 'b': {
          const a = Math.max(0, f.life / f.mx), pr = 1 - f.life / f.mx, br = f.max * (0.45 + 0.55 * pr);
          P.get(`fx_burst_${Math.min(5, Math.round(pr * 5))}`, f.x, f.y, D.fx + 1).setAlpha(a).setRotation(pr * 0.8).setScale(0.5 * br / 32);
          break;
        }
        case 'f': { const a = Math.max(0, f.life / f.max); P.get('fx_muzzle', f.x, f.y, D.fx + 2).setAlpha(a).setScale(0.5 * f.r / 16); break; }
        case 't': { const a = Math.max(0, f.life / f.max); this.texts.get(f, f.txt).setPosition(f.x, f.y + 4).setAlpha(a).setDepth(D.text); break; }
      }
    }

    // метеоры
    for (const m of S.meteors) {
      const pg = 1 - m.t / m.max;
      this.meteorCircle(m.x, m.y, 0.1 + pg * 0.2, tm, true);
      const mx2 = m.x + 120 * (1 - pg), my2 = m.y - 320 * (1 - pg);
      P.get('m_trail', mx2, my2, D.meteor);
      P.get('m_star', mx2, my2, D.meteor + 1).setRotation(tm * 4);
    }
    const h = this.hover;
    if (S.cast === 'meteor' && h && !S.over) {
      this.meteorCircle(h.px, h.py, 0.14, tm, false);
      P.get('fx_star', h.px, h.py, D.cursor).setTint(0xffe08a).setScale(0.5 * 6 / 8);
    }
    // призрак строящейся героини
    const gc = this.pending || h;
    if (S.build && gc && !S.over) {
      const T = TOWERS[S.build], ok = this.sim.canBuild(gc.c, gc.r) && S.gold >= T.cost;
      const cx = gc.c * CELL + CELL / 2, cy = gc.r * CELL + CELL / 2;
      this.rangeCircle(g, cx, cy, T.range[0], tm, ok);
      if (this.sim.inBounds(gc.c, gc.r) && !blocked[gc.r][gc.c]) this.drawTower({ type: S.build, level: 0, angle: -0.6, recoil: 0 }, cx, cy, tm, 0.62, D.cursor);
    }

    // снегопад на зимней карте
    if (!low && MAP.winter) for (let i = 0; i < 40; i++) {
      const sx = ((i * 83 + tm * (6 + (i % 4) * 3)) % (W + 40)) - 20 + Math.sin(tm * 0.9 + i) * 10;
      const sy = ((i * 41.3 + tm * (18 + (i % 5) * 5)) % (H + 20)) - 10;
      P.get('snowflake', sx, sy, D.petals).setRotation(tm + i).setScale(0.5 * (0.7 + (i % 3) * 0.25));
    }
    // песчаная позёмка на пустынной карте
    else if (!low && this.dust) for (let i = 0; i < 34; i++) {
      const sx = ((i * 89 + tm * (34 + (i % 5) * 9)) % (W + 40)) - 20;
      const sy = ((i * 47.9 + tm * (3 + (i % 3) * 2)) % H) + Math.sin(tm * 1.7 + i * 0.8) * 6;
      P.get('dust', sx, sy, D.petals).setRotation(Math.sin(tm + i) * 0.4).setScale(0.5 * (0.7 + (i % 4) * 0.2)).setAlpha(0.55 + (i % 3) * 0.15);
    }
    // лепестки сакуры (в экономном режиме — без них)
    else if (!low) for (let i = 0; i < 26; i++) {
      const ppx = ((i * 97 + tm * (14 + (i % 5) * 4)) % (W + 40)) - 20;
      const ppy = ((i * 53.7 + tm * (10 + (i % 4) * 3)) % H) + Math.sin(tm * 1.3 + i) * 12;
      P.get('petal', ppx, ppy, D.petals).setRotation(tm * 2 + i);
    }

    // вспышка урона, баннер волны
    this.flashRect.setFillStyle(0xff3c6e, S.flash > 0 ? S.flash * 0.7 : 0);
    const b = S.banner;
    this.bannerBg.setVisible(!!b); this.bannerTitle.setVisible(!!b); this.bannerSub.setVisible(!!b && !!b.sub);
    if (b) {
      const ba = b.t > b.max - 0.4 ? (b.max - b.t) / 0.4 : b.t < 0.6 ? b.t / 0.6 : 1;
      this.bannerBg.setAlpha(ba); this.bannerTitle.setAlpha(ba); this.bannerSub.setAlpha(ba);
      const title = b.title.toUpperCase();
      if (this.bannerTitle.text !== title) this.bannerTitle.setText(title);
      this.bannerTitle.setColor(b.color).setY(H / 2 + (b.sub ? 2 : 11) + 8);
      if (this.bannerSub.text !== b.sub) this.bannerSub.setText(b.sub);
    }

    P.end(); this.texts.end();
  }

  private rangeCircle(gr: Phaser.GameObjects.Graphics, x: number, y: number, r: number, tm: number, ok: boolean) {
    gr.fillStyle(ok ? 0xffaad2 : 0xff5c7a, ok ? 0.12 : 0.16); gr.fillCircle(x, y, r);
    gr.lineStyle(1.6, ok ? 0xffffff : 0xff5c7a, ok ? 0.7 : 0.85);
    // пунктир 6/5 с бегущим смещением, как в оригинале
    const per = 11, n = Math.floor(TAU * r / per), off = (tm * 14 % per) / r;
    for (let i = 0; i < n; i++) {
      const a0 = i * per / r + off, a1 = a0 + 6 / r;
      gr.beginPath(); gr.arc(x, y, r, a0, a1); gr.strokePath();
    }
  }

  private meteorCircle(x: number, y: number, alpha: number, tm: number, inner: boolean) {
    const P = this.pool;
    P.get('fx_dot', x, y, D.meteor - 2).setTint(0xff78be).setAlpha(alpha).setScale(0.5 * 64 / 16, 0.5 * 64 / 16);
    P.get(`rune_meteor_a_${runeFrame(tm * 1.6)}`, x, y, D.meteor - 1).setTint(0xff9ad0);
    if (inner) P.get(`rune_meteor_b_${runeFrame(-tm * 2.2)}`, x, y, D.meteor - 1).setTint(0xffe9a8).setAlpha(0.9);
  }

  private drawPortal(tm: number) {
    const P = this.pool;
    const py = FLY.y0, desert = MAP.id === 'desert', tint = MAP.winter ? 0xc6ecff : desert ? 0xffd7a0 : 0xe6c6ff;
    P.get('portal_glow', 6, py, D.portal).setTint(MAP.winter ? 0x9fdcff : desert ? 0xffc27a : 0xffffff);
    P.get(`rune_portal_a_${runeFrame(tm * 0.9)}`, 6, py, D.portal).setTint(tint);
    P.get(`rune_portal_b_${runeFrame(-tm * 1.4)}`, 6, py, D.portal).setAlpha(0.8);
    for (let i = 0; i < 4; i++) {
      const a = tm * 1.5 + i * 1.57;
      P.get('fx_star', 8 + Math.cos(a) * 8, py + Math.sin(a) * 22, D.portal).setTint(MAP.winter ? 0xe8f8ff : desert ? 0xfff0cc : 0xf3dcff).setScale(0.5 * Math.max(0.2, 2 + Math.sin(tm * 5 + i)) / 8);
    }
  }

  private drawFort(tm: number) {
    const S = this.sim.S, P = this.pool, g = this.g;
    const lost = S.dying > 0 || (S.over && !S.won);
    const lives = lost ? 0 : Math.max(0, Math.min(MAXHP, S.lives)), dm = 1 - lives / MAXHP;
    const fname = `fort_${lives}`;
    if (this.fort.frame.name !== fname) this.fort.setFrame(fname);
    if (dm <= 0.88) P.get(`${dm > 0.75 ? 'bannerS' : 'banner'}_${cyc(tm * 5, BANNER_FRAMES)}`, 592, 278, D.fortFx);
    const x0 = FORT.x0, gy = FORT.gy;
    if (S.gate > 0 || dm > 0.4) {
      const ga = S.gate > 0 ? Math.min(1, S.gate * 2) : 0.2 + 0.12 * Math.sin(tm * 6);
      g.fillStyle(0xff5a64, ga); g.fillRect(x0 - 12, gy - 18, 6, 36);
    }
    if (dm > 0.5) {
      const nf = Math.min(FLAMES.length, Math.floor((dm - 0.45) * 9));
      for (let i = 0; i < nf; i++) P.get(`flame_${cyc(tm * 12 + i * 2, FLAME_FRAMES)}`, FLAMES[i][0], FLAMES[i][1], D.fortFx).setScale(0.5 * (4.5 + (i % 3)) / 6.5);
    }
    // полоска прочности над замком
    const w = FORT.x1 - FORT.x0;
    g.fillStyle(INK, 1); g.fillRoundedRect(x0 + 2, FORT.y0 - 19, w - 2, 12, 6);
    const f = Math.max(0, S.lives) / MAXHP;
    g.fillStyle(f > 0.5 ? 0x7be07a : f > 0.25 ? 0xffd36a : 0xff5c7a, 1);
    g.fillRoundedRect(x0 + 4, FORT.y0 - 17, Math.max(8, (w - 6) * f), 8, 4);
  }

  /** Героиня из слоёв атласа. Используется и для построенных, и для «призрака» при строительстве. */
  private drawTower(t: Pick<Tower, 'type' | 'level' | 'angle' | 'recoil'>, x: number, y: number, tm: number, alpha: number, depth = D.units + y) {
    const P = this.pool, type: TowerType = t.type, l = t.level, rc = t.recoil, col = hex(TOWERS[type].color);
    const a = t.angle, flip = Math.cos(a) < 0;
    const base = P.get(`t_base_${type}_${l}`, x, y, depth); base.setAlpha(alpha);
    P.get('t_glow', x, y, depth + 0.01).setTint(col).setAlpha(alpha * (0.25 + rc * 0.5));
    P.get(`t_rune_${runeFrame(tm * 0.7)}`, x, y, depth + 0.02).setTint(col).setAlpha(alpha * (0.7 + rc * 0.3));
    P.get(`t_body_${type}_${l}_${cyc(tm, TOWER_FRAMES)}`, x, y, depth + 0.03).setFlipX(flip).setAlpha(alpha);
    if (MAP.winter) P.get(`t_xmas_${type}`, x, y, depth + 0.035).setFlipX(flip).setAlpha(alpha);
    if (type === 'frost') {
      const cx = x + (flip ? -13 : 13), cy = y + CRYSTAL_Y(tm), Pk = 1 + rc * 0.45;
      P.get('t_crystal_glow', cx, cy, depth + 0.04).setAlpha(alpha * (0.6 + rc * 0.3)).setScale(0.5 * Pk);
      P.get('t_crystal', cx, cy, depth + 0.05).setRotation(tm * 0.9).setScale(0.5 * Pk).setAlpha(alpha);
    } else {
      const r = rc >= 0.6 ? 2 : rc >= 0.2 ? 1 : 0;
      P.get(`t_wpn_${type}_${l}_${r}`, x, y - 2, depth + 0.04).setRotation(a).setAlpha(alpha);
    }
    for (let i = 0; i < l; i++) {
      const an = tm * 1.7 + i * TAU / Math.max(1, l), sz = 2.4 + (Math.sin(tm * 6 + i) + 1) * 0.5;
      P.get('fx_star', x + Math.cos(an) * 15, y - 7 + Math.sin(an) * 5, depth + 0.06).setTint(col).setScale(0.5 * sz / 8).setAlpha(alpha);
    }
  }

  private drawEnemy(e: Enemy, tm: number) {
    const P = this.pool, g = this.g, ty = e.type, r = e.r, k = r / 8, lift = ENEMY_LIFT[ty];
    const depth = (e.fly ? D.fly : D.units) + e.y;
    if (ty === 'healer') P.get('e_aura', e.x, e.y, D.under).setAlpha(0.16 + 0.08 * Math.sin(tm * 4));
    const ph = e.fly ? tm * 5 + e.ph : e.dist * 0.2 + e.ph;
    const fr = cyc(ph, ENEMY_FRAMES);
    P.get(`${this.skinFrame[ty] ?? `e_${ty}_`}${fr}`, e.x, e.y, depth).setFlipX(e.fc < 0);
    if (this.xmasEnemy.has(ty)) P.get(`e_xmas_${ty}_${fr}`, e.x, e.y, depth + 0.005).setFlipX(e.fc < 0);
    if (e.hit > 0) P.get('fx_dot', e.x, e.y - lift - 3 * k, depth + 0.01).setAlpha(0.55).setScale(0.5 * 9 * k / 16);
    if (e.slowT > 0) P.get(`e_slow_${ty}`, e.x, e.y - lift - 3 * k, depth + 0.02).setRotation(tm * 2);
    if (e.hp < e.max) {
      const topH = ENEMY_TOP[ty] * k, bw = ty === 'boss' ? 40 : Math.max(20, r * 2 + 8), bx = e.x - bw / 2, by = e.y - lift - topH - 4;
      g.fillStyle(INK, 1); g.fillRect(bx - 1.2, by - 1.2, bw + 2.4, 5.4);
      g.fillStyle(e.hp / e.max > 0.4 ? 0x7be07a : 0xff6a8a, 1); g.fillRect(bx, by, Math.max(2, bw * e.hp / e.max), 3);
      if (e.armor) P.get('e_armor', bx - 5.3, by - 1, D.bars + 1);
    }
  }
}
