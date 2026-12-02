// Игровая логика без отрисовки.
// Оптимизации: квадраты расстояний вместо hypot, удаление на месте вместо filter(), позиция на пути без аллокаций.
import {
  CELL, COLS, ROWS, MAXW, MAXHP, MAXL, FORT, FLY, FLAMES, W, H,
  TOWERS, ENEMY, EORDER, ABIL, MODES, DEATH_COLOR, SNOW_SPLIT,
  type TowerType, type EnemyType, type AbilityType, type TargetMode, type MapId
} from './data.js';
import { TOTAL, blocked, posAt, MAP, enemyName } from './path.js';

export interface Tower {
  id: number; type: TowerType; level: number; c: number; r: number; x: number; y: number;
  cd: number; angle: number; spent: number; recoil: number; tgt: Enemy | null; mode: TargetMode;
}
export interface Enemy {
  id: number; type: EnemyType; hp: number; max: number; sp: number; r: number; leak: number; fly: boolean; res: number;
  armor: number; rew: number; total: number; dist: number; x: number; y: number; ang: number;
  slowT: number; slowF: number; dead: boolean; hit: number; healT: number; ph: number; fc: number;
  /** номер волны, к которой относится враг */
  w: number;
}
export interface Projectile {
  x: number; y: number; target: Enemy | null; tx: number; ty: number; ang: number;
  dmg: number; splash: number; sp: number; type: TowerType; done?: boolean;
  /** гирлянда: сколько ещё прыжков и кого искра уже задела */
  hops?: number; hitIds?: number[];
}
/** Эффекты: p — искра, s — дым, r — кольцо, b — взрыв, f — вспышка выстрела, t — всплывающий текст */
export type Fx =
  | { k: 'p'; x: number; y: number; vx: number; vy: number; life: number; max: number; color: string }
  | { k: 's'; x: number; y: number; vx: number; vy: number; r: number; life: number; max: number }
  | { k: 'r'; x: number; y: number; r: number; max: number; life: number; mx: number; color: string }
  | { k: 'b'; x: number; y: number; max: number; life: number; mx: number }
  | { k: 'f'; x: number; y: number; r: number; life: number; max: number }
  | { k: 't'; x: number; y: number; txt: string; life: number; max: number };
export interface Meteor { x: number; y: number; t: number; max: number; done?: boolean; }
export interface Banner { t: number; max: number; title: string; sub: string; color: string; }

export type SfxName = 'arrow' | 'cannon' | 'boom' | 'frost' | 'snipe' | 'kill' | 'hit' | 'place' | 'up' | 'sell' | 'wave' | 'boss' |
  'clear' | 'heal' | 'meteor' | 'freeze' | 'repair' | 'lose' | 'win' | 'click' | 'error';

export interface State {
  gold: number; lives: number; wave: number; towers: Tower[]; enemies: Enemy[]; proj: Projectile[]; fx: Fx[]; meteors: Meteor[];
  queue: EnemyType[]; spawnT: number; interval: number; active: boolean; over: boolean; won: boolean; speed: number; paused: boolean;
  sel: Tower | null; build: TowerType | null; cast: AbilityType | null; time: number; occ: (Tower | null)[][];
  flash: number; shake: number; gate: number; dying: number; dyT: number; kills: number; score: number; banner: Banner | null; waveTotal: number;
  cd: Record<AbilityType, number>;
  /** сколько врагов каждой волны ещё не побеждено (в очереди и на поле); волна засчитывается, когда её счётчик дошёл до нуля */
  pend: Record<number, number>;
  /** отсчёт до автоматического старта следующей волны, сек (0 — не идёт) */
  next: number; nextMax: number;
}

/** Пауза перед первой волной и между волнами, после которой волна стартует сама. */
export const FIRST_WAVE_DELAY = 30, WAVE_GAP = 15;

export interface TowerStat { range: number; dmg: number; rate: number; splash: number; slow: number; }
export function stat(t: { type: TowerType; level: number }): TowerStat {
  const T = TOWERS[t.type], l = t.level;
  return { range: T.range[l], dmg: T.dmg[l], rate: T.rate[l], splash: T.splash ? T.splash[l] : 0, slow: T.slow ? T.slow[l] : 1 };
}
export function hpMul(n: number) { const b = 1 + 0.22 * (n - 1) + 0.017 * (n - 1) * (n - 1); return n > 17 ? b * (1 + 0.09 * (n - 17)) : b; }   // поздние волны (18+) заметно крепче
export function waveComp(n: number, map: MapId = MAP.id): Record<EnemyType, number> {
  const late = n > 17 ? 1 + 0.06 * (n - 17) : 1;   // и многочисленнее
  const L = (v: number) => Math.floor(v * late);
  return {
    grunt: L(Math.min(4 + n + Math.floor(n / 4), 36)),
    runner: n >= 3 ? L(Math.floor(n * 0.7) + 1) : 0,
    flyer: n >= 6 ? L(Math.floor((n - 4) * 0.6)) : 0,
    healer: n >= 5 ? L(1 + Math.floor((n - 5) / 2)) : 0,
    knight: n >= 10 ? L(Math.floor((n - 8) * 0.6)) : 0,
    tank: n >= 4 ? L(Math.floor((n - 2) * 0.7)) : 0,
    ram: n >= 14 ? L(Math.ceil((n - 13) / 3)) : 0,
    boss: n % 5 === 0 ? n / 5 : 0,
    // зимняя карта: снеговики с 3-й волны (снежки появляются только из погибших снеговиков)
    snowman: map === 'winter' && n >= 3 ? L(1 + Math.floor((n - 3) * 0.4)) : 0,
    snowball: 0
  };
}
function newTypes(n: number) {
  const c = waveComp(n), p: Partial<Record<EnemyType, number>> = n > 1 ? waveComp(n - 1) : {}, out: string[] = [];
  EORDER.forEach(k => { if (c[k] && !p[k] && !(k === 'boss' && n > 5)) out.push(enemyName(k)); });
  return out;
}
function compact<T extends { done?: boolean }>(a: T[]) { let j = 0; for (let i = 0; i < a.length; i++) if (!a[i].done) a[j++] = a[i]; a.length = j; }
const d2 = (ax: number, ay: number, bx: number, by: number) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export interface SimEvents {
  sfx(name: SfxName): void;
  ui(force?: boolean): void;
  message(text: string): void;
  end(won: boolean): void;
}

export class Sim {
  S!: State;
  private nextId = 1;
  private pos = { x: 0, y: 0, a: 0 };
  constructor(private ev: SimEvents) { this.reset(); }

  reset() {
    const occ: (Tower | null)[][] = [];
    for (let r = 0; r < ROWS; r++) { occ.push([]); for (let c = 0; c < COLS; c++) occ[r].push(null); }
    this.S = {
      gold: 150, lives: MAXHP, wave: 0, towers: [], enemies: [], proj: [], fx: [], meteors: [], queue: [], spawnT: 0, interval: 0.8,
      active: false, over: false, won: false, speed: 1, paused: false, sel: null, build: null, time: 0, occ,
      flash: 0, shake: 0, gate: 0, dying: 0, dyT: 0, kills: 0, score: 0, cast: null, banner: null, waveTotal: 0,
      cd: { meteor: 0, freeze: 0, repair: 0 }, pend: {}, next: FIRST_WAVE_DELAY, nextMax: FIRST_WAVE_DELAY
    };
  }

  inBounds(c: number, r: number) { return c >= 0 && c < COLS && r >= 0 && r < ROWS; }
  canBuild(c: number, r: number) { return this.inBounds(c, r) && !blocked[r][c] && !this.S.occ[r][c]; }

  // ---------- действия игрока ----------
  startWave() {
    const S = this.S;
    if (S.over || S.dying > 0 || S.wave >= MAXW || (S.active && S.queue.length)) return;
    const early = S.active;
    S.wave++;
    const c = waveComp(S.wave), q: EnemyType[] = [];
    EORDER.forEach(k => { if (k !== 'boss') for (let i = 0; i < c[k]; i++) q.push(k); });
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = q[i]; q[i] = q[j]; q[j] = tmp; }
    for (let i = 0; i < c.boss; i++) q.push('boss');
    S.pend[S.wave] = q.length; S.next = 0;
    S.queue = q; S.spawnT = 0; S.interval = Math.max(0.22, 0.8 - S.wave * 0.02); S.active = true;
    S.waveTotal = (early ? S.waveTotal : 0) + q.length;
    if (early) { const bonus = 15 + 2 * S.wave; S.gold += bonus; S.score += bonus * 5; S.fx.push({ k: 't', x: 90, y: 360, txt: '+' + bonus + ' за скорость', life: 1.4, max: 1.4 }); }
    const nt = newTypes(S.wave);
    S.banner = { t: 2.6, max: 2.6, title: 'Волна ' + S.wave, sub: c.boss ? 'Приближается Демон-лорд' : nt.length ? 'Новый враг: ' + nt.join(', ') : '', color: c.boss ? '#ff6a8a' : '#ffd36a' };
    this.ev.sfx(c.boss ? 'boss' : 'wave');
    this.ev.ui(true);
  }

  build(c: number, r: number): boolean {
    const S = this.S;
    if (!S.build) return false;
    const T = TOWERS[S.build];
    if (!this.canBuild(c, r)) { this.ev.sfx('error'); return false; }
    if (S.gold < T.cost) { this.ev.message('Не хватает золота: нужно ' + T.cost); this.ev.sfx('error'); return false; }
    const nt: Tower = { id: this.nextId++, type: S.build, level: 0, c, r, x: c * CELL + CELL / 2, y: r * CELL + CELL / 2, cd: 0, angle: -0.6, spent: T.cost, recoil: 0, tgt: null, mode: T.mode || 'first' };
    S.gold -= T.cost; S.towers.push(nt); S.occ[r][c] = nt; this.ev.sfx('place');
    if (S.gold < T.cost) S.build = null;
    this.ev.ui(true);
    return true;
  }
  upgrade(t: Tower) {
    const S = this.S;
    if (t.level >= MAXL) return;
    const c = TOWERS[t.type].up[t.level];
    if (S.gold < c) return;
    S.gold -= c; t.spent += c; t.level++; this.ev.sfx('up');
    S.fx.push({ k: 'r', x: t.x, y: t.y, r: 6, max: 30, life: 0.4, mx: 0.4, color: '#f2c04b' });
    this.ev.ui(true);
  }
  sell(t: Tower) {
    const S = this.S;
    S.gold += Math.floor(t.spent * 0.7); this.ev.sfx('sell');
    S.occ[t.r][t.c] = null; S.towers.splice(S.towers.indexOf(t), 1); if (S.sel === t) S.sel = null;
    this.ev.ui(true);
  }
  cycleMode(t: Tower) { t.mode = MODES[(MODES.indexOf(t.mode) + 1) % MODES.length]; this.ev.sfx('click'); this.ev.ui(true); }

  useAbility(k: AbilityType) {
    const S = this.S;
    if (S.over || S.dying > 0) return;
    if (S.cd[k] > 0) { this.ev.sfx('error'); return; }
    if (k === 'meteor') { S.cast = S.cast === 'meteor' ? null : 'meteor'; S.build = null; this.ev.sfx('click'); this.ev.ui(true); return; }
    if (k === 'freeze') {
      if (!S.enemies.length) { this.ev.message('Ледяной мир: врагов на поле нет'); return; }
      S.cd.freeze = ABIL.freeze.cd; this.ev.sfx('freeze');
      S.enemies.forEach(e => this.applySlow(e, 0.35, 4));
      S.fx.push({ k: 'r', x: W / 2, y: H / 2, r: 10, max: 420, life: 0.7, mx: 0.7, color: '#bfeaff' });
    } else if (k === 'repair') {
      if (S.lives >= MAXHP) { this.ev.message('Замок цел'); return; }
      S.cd.repair = ABIL.repair.cd; S.lives = Math.min(MAXHP, S.lives + 3); this.ev.sfx('repair');
      S.fx.push({ k: 'r', x: (FORT.x0 + FORT.x1) / 2, y: (FORT.y0 + FORT.y1) / 2, r: 10, max: 80, life: 0.8, mx: 0.8, color: '#8be07a' });
      for (let i = 0; i < 10; i++) S.fx.push({ k: 'p', x: FORT.x0 + Math.random() * 88, y: FORT.y0 + 20 + Math.random() * 120, vx: 0, vy: -30, life: 0.8, max: 0.8, color: '#8be07a' });
    }
    this.ev.ui(true);
  }
  castMeteor(x: number, y: number) {
    const S = this.S;
    S.cd.meteor = ABIL.meteor.cd; S.cast = null;
    S.meteors.push({ x, y, t: 0.7, max: 0.7 }); this.ev.sfx('meteor'); this.ev.ui(true);
  }

  // ---------- симуляция ----------
  private spawn(type: EnemyType, from?: Enemy, off = 0) {
    const S = this.S, E = ENEMY[type], m = hpMul(from ? from.w : S.wave);
    const d0 = from ? Math.max(0, from.dist + off) : 0;
    const p = E.fly ? { x: FLY.x0, y: FLY.y0, a: Math.atan2(FLY.y1 - FLY.y0, FLY.x1 - FLY.x0) } : posAt(d0);
    const hp = Math.round(E.hp * m);
    const spm = Math.min(1.4, 1 + 0.012 * (S.wave - 1) + (S.wave > 17 ? 0.01 * (S.wave - 17) : 0));
    S.enemies.push({
      id: this.nextId++, type, hp, max: hp, sp: E.sp * spm, r: E.r, leak: E.leak, fly: !!E.fly, res: E.res || 1,
      armor: E.armor ? Math.round(E.armor + S.wave * E.ag) : 0,
      rew: Math.round(E.rew * (1 + 0.035 * (S.wave - 1))),
      total: E.fly ? FLY.len : TOTAL, dist: d0, x: p.x, y: p.y, ang: p.a, slowT: 0, slowF: 1, dead: false, hit: 0, healT: 1,
      ph: Math.random() * 6.283, fc: 1, w: from ? from.w : S.wave
    });
  }
  applySlow(e: Enemy, factor: number, time: number) {
    const f = 1 - (1 - factor) * e.res;
    if (e.slowT <= 0 || f < e.slowF) e.slowF = f;
    e.slowT = Math.max(e.slowT, time);
  }
  private damage(e: Enemy, d: number) {
    const S = this.S;
    if (e.dead) return;
    if (e.slowT > 0) d *= 1.25;
    e.hp -= e.armor ? Math.max(d - e.armor, d * 0.3) : d;
    e.hit = 0.08;
    if (e.hp <= 0) {
      e.dead = true; S.gold += e.rew; S.kills++; S.score += e.rew * 10; this.ev.sfx('kill'); this.gone(e);
      const col = DEATH_COLOR[e.type], n = e.type === 'boss' ? 24 : 8;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 70; S.fx.push({ k: 'p', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, max: 0.5, color: col }); }
      S.fx.push({ k: 't', x: e.x, y: e.y - 8, txt: '+' + e.rew, life: 0.8, max: 0.8 });
      // снеговик рассыпается на снежки — они считаются врагами той же волны
      if (e.type === 'snowman') {
        for (let i = 0; i < SNOW_SPLIT; i++) this.spawn('snowball', e, (i - (SNOW_SPLIT - 1) / 2) * 10);
        S.pend[e.w] = (S.pend[e.w] || 0) + SNOW_SPLIT; S.waveTotal += SNOW_SPLIT;
      }
    }
  }
  private hitFort(e: Enemy) {
    const S = this.S;
    S.lives -= e.leak;
    if (S.lives > 0) this.gone(e);
    S.shake = Math.min(1, 0.3 + e.leak * 0.08); S.gate = 0.5; S.flash = 0.2;
    const big = e.leak >= 5, gx = FORT.x0 - 4;
    S.fx.push({ k: 'b', x: gx, y: FORT.gy + (Math.random() - 0.5) * 18, max: big ? 46 : 26, life: 0.45, mx: 0.45 });
    for (let i = 0; i < (big ? 14 : 6); i++) { const a = Math.random() * 6.283; S.fx.push({ k: 'p', x: gx, y: FORT.gy, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 0.5, max: 0.5, color: '#9aa3af' }); }
    this.ev.sfx('hit');
    if (S.lives <= 0) { S.lives = 0; S.enemies.length = 0; S.proj.length = 0; S.queue = []; S.dying = 2.8; S.dyT = 0; this.ev.sfx('lose'); }
  }
  /** Враг побеждён или дошёл до замка. Последний враг волны — волна отбита: бонус золота и очков.
   *  Считается по каждой волне отдельно, поэтому досрочный вызов не съедает бонус предыдущей волны. */
  private gone(e: Enemy) {
    const S = this.S, n = S.pend[e.w];
    if (n === undefined) return;
    if (n > 1) { S.pend[e.w] = n - 1; return; }
    delete S.pend[e.w];
    S.gold += 12 + e.w; S.score += 100 * e.w;
    S.fx.push({ k: 't', x: 320, y: 40, txt: 'Волна ' + e.w + ' отбита  +' + (100 * e.w), life: 1.6, max: 1.6 });
    if (e.w < MAXW) this.ev.sfx('clear');
  }
  private pickTarget(t: Tower, range: number) {
    const S = this.S, r2 = range * range;
    let best: Enemy | null = null, bv = 0;
    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i]; if (e.dead) continue;
      if (d2(e.x, e.y, t.x, t.y) > r2) continue;
      const v = t.mode === 'last' ? -e.dist / e.total : t.mode === 'strong' ? e.hp : t.mode === 'weak' ? -e.hp : e.dist / e.total;
      if (!best || v > bv) { best = e; bv = v; }
    }
    return best;
  }
  private updateFx(dt: number) {
    const fx = this.S.fx;
    let j = 0;
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i]; f.life -= dt;
      if (f.k === 'p' || f.k === 's') { f.x += f.vx * dt; f.y += f.vy * dt; }
      else if (f.k === 't') f.y -= 18 * dt;
      if (f.life > 0) fx[j++] = f;
    }
    fx.length = j;
  }

  step(dt: number) {
    const S = this.S;
    S.time += dt;
    if (S.flash > 0) S.flash -= dt;
    if (S.gate > 0) S.gate -= dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.6);
    if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }

    if (S.dying > 0) {
      S.dying -= dt; S.shake = Math.max(S.shake, 0.45); S.dyT -= dt;
      if (S.dyT <= 0) {
        S.dyT = 0.11;
        const bx = FORT.x0 + Math.random() * (FORT.x1 - FORT.x0), by = FORT.y0 + Math.random() * (FORT.y1 - FORT.y0);
        S.fx.push({ k: 'b', x: bx, y: by, max: 22 + Math.random() * 22, life: 0.5, mx: 0.5 });
        for (let j = 0; j < 5; j++) { const aa = Math.random() * 6.283; S.fx.push({ k: 'p', x: bx, y: by, vx: Math.cos(aa) * 80, vy: Math.sin(aa) * 80 - 20, life: 0.7, max: 0.7, color: '#7d8590' }); }
        S.fx.push({ k: 's', x: bx, y: by, vx: 0, vy: -22, r: 5, life: 1.1, max: 1.1 });
        this.ev.sfx('boom');
      }
      this.updateFx(dt);
      if (S.dying <= 0) this.endGame(false);
      return;
    }

    for (const ak of Object.keys(S.cd) as AbilityType[]) if (S.cd[ak] > 0) S.cd[ak] = Math.max(0, S.cd[ak] - dt);

    // волны стартуют сами: отсчёт идёт перед первой волной и после каждой отбитой
    if (!S.active && S.next > 0 && S.wave < MAXW && !S.over) {
      const before = Math.ceil(S.next);
      S.next -= dt;
      if (S.next <= 0) this.startWave(); else if (Math.ceil(S.next) !== before) this.ev.ui();
    }

    if (S.queue.length) { S.spawnT -= dt; if (S.spawnT <= 0) { this.spawn(S.queue.shift()!); S.spawnT = S.interval; } }

    // лекари
    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i]; if (e.dead || e.type !== 'healer') continue;
      e.healT -= dt;
      if (e.healT <= 0) {
        e.healT = 1.2; let healed = false;
        for (let j = 0; j < S.enemies.length; j++) {
          const o = S.enemies[j];
          if (o === e || o.dead || o.hp >= o.max) continue;
          if (d2(o.x, o.y, e.x, e.y) <= 6400) { o.hp = Math.min(o.max, o.hp + o.max * 0.07); healed = true; S.fx.push({ k: 'p', x: o.x, y: o.y - 4, vx: 0, vy: -26, life: 0.5, max: 0.5, color: '#8be07a' }); }
        }
        if (healed) { S.fx.push({ k: 'r', x: e.x, y: e.y, r: 6, max: 80, life: 0.5, mx: 0.5, color: '#8be07a' }); this.ev.sfx('heal'); }
      }
    }

    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i]; if (e.dead) continue;
      if (e.slowT > 0) e.slowT -= dt;
      if (e.hit > 0) e.hit -= dt;
      e.dist += e.sp * (e.slowT > 0 ? e.slowF : 1) * dt;
      if (e.dist >= e.total) { e.dead = true; this.hitFort(e); if (S.dying > 0) break; }
      else if (e.fly) { const fr = e.dist / e.total; e.x = FLY.x0 + (FLY.x1 - FLY.x0) * fr; e.y = FLY.y0 + (FLY.y1 - FLY.y0) * fr; }
      else { const p = posAt(e.dist, this.pos); e.x = p.x; e.y = p.y; e.ang = p.a; }
      const cs = Math.cos(e.ang); if (Math.abs(cs) > 0.3) e.fc = cs > 0 ? 1 : -1;
    }
    if (S.dying > 0) return;

    for (let i = 0; i < S.towers.length; i++) {
      const t = S.towers[i], st = stat(t), T = TOWERS[t.type];
      t.cd = Math.max(0, t.cd - dt);
      t.recoil = Math.max(0, t.recoil - dt * 6);
      if (t.type === 'frost') {
        if (t.cd > 0) continue;
        let hit = false;
        const r2 = st.range * st.range;
        for (let j = 0; j < S.enemies.length; j++) {
          const e = S.enemies[j]; if (e.dead) continue;
          // Снежная дева только замедляет (урона не наносит); по замёрзшим остальные бьют на 25% сильнее
          if (d2(e.x, e.y, t.x, t.y) <= r2) { hit = true; this.applySlow(e, st.slow, 1.6); }
        }
        if (hit) {
          t.cd = 1 / st.rate; t.recoil = 1; this.ev.sfx('frost');
          S.fx.push({ k: 'r', x: t.x, y: t.y, r: 8, max: st.range, life: 0.45, mx: 0.45, color: T.color });
          S.fx.push({ k: 'r', x: t.x, y: t.y, r: 4, max: st.range * 0.7, life: 0.3, mx: 0.3, color: '#dff4ff' });
        }
        continue;
      }
      const best = this.pickTarget(t, st.range); t.tgt = best;
      if (best) {
        t.angle = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.cd <= 0) {
          t.cd = 1 / st.rate; t.recoil = 1;
          const ml = t.type === 'cannon' ? 22 : t.type === 'sniper' ? 28 : t.type === 'garland' ? 18 : 16;
          const mx = t.x + Math.cos(t.angle) * ml, my = t.y + Math.sin(t.angle) * ml;
          const chain = T.chain ? T.chain[t.level] : 0;
          S.proj.push({ x: mx, y: my, target: best, tx: best.x, ty: best.y, ang: t.angle, dmg: st.dmg, splash: st.splash, sp: t.type === 'sniper' ? 900 : t.type === 'cannon' ? 280 : t.type === 'garland' ? 380 : 500, type: t.type,
            ...(chain ? { hops: chain - 1, hitIds: [] } : {}) });
          this.ev.sfx(t.type === 'cannon' ? 'cannon' : t.type === 'sniper' ? 'snipe' : t.type === 'garland' ? 'frost' : 'arrow');
          if (t.type === 'cannon') {
            S.fx.push({ k: 'f', x: mx, y: my, life: 0.12, max: 0.12, r: 13 });
            for (let j = 0; j < 4; j++) S.fx.push({ k: 's', x: mx, y: my, vx: Math.cos(t.angle) * 25 + (Math.random() - 0.5) * 30, vy: Math.sin(t.angle) * 25 + (Math.random() - 0.5) * 30, r: 3, life: 0.5, max: 0.5 });
          } else if (t.type === 'sniper') S.fx.push({ k: 'f', x: mx, y: my, life: 0.1, max: 0.1, r: 8 });
        }
      }
    }

    for (let i = 0; i < S.proj.length; i++) {
      const p = S.proj[i];
      if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), mv = p.sp * dt;
      p.ang = Math.atan2(dy, dx);
      if (p.type === 'cannon' && Math.random() < 0.7) S.fx.push({ k: 's', x: p.x, y: p.y, vx: 0, vy: 0, r: 2, life: 0.35, max: 0.35 });
      if (d <= mv + 2) {
        p.done = true;
        if (p.splash) {
          S.fx.push({ k: 'b', x: p.tx, y: p.ty, max: p.splash, life: 0.4, mx: 0.4 });
          for (let j = 0; j < 5; j++) { const aa2 = Math.random() * 6.283; S.fx.push({ k: 'p', x: p.tx, y: p.ty, vx: Math.cos(aa2) * 60, vy: Math.sin(aa2) * 60, life: 0.4, max: 0.4, color: '#f29a4a' }); }
          this.ev.sfx('boom');
          const r2 = p.splash * p.splash;
          for (let j = 0; j < S.enemies.length; j++) { const e = S.enemies[j]; if (!e.dead && d2(e.x, e.y, p.tx, p.ty) <= r2) this.damage(e, p.dmg); }
        } else if (p.target && !p.target.dead) {
          const hitE = p.target;
          this.damage(hitE, p.dmg);
          // искра гирлянды перескакивает на ближайшего ещё не задетого врага
          if (p.hops && p.hitIds) {
            p.hitIds.push(hitE.id);
            let next: Enemy | null = null, nd = 75 * 75;
            for (let j = 0; j < S.enemies.length; j++) {
              const o = S.enemies[j]; if (o.dead || p.hitIds.includes(o.id)) continue;
              const dd = d2(o.x, o.y, hitE.x, hitE.y); if (dd < nd) { nd = dd; next = o; }
            }
            if (next) {
              p.done = false; p.hops--; p.dmg *= 0.8; p.target = next; p.tx = next.x; p.ty = next.y; p.x = hitE.x; p.y = hitE.y;
              S.fx.push({ k: 'p', x: hitE.x, y: hitE.y, vx: 0, vy: -20, life: 0.35, max: 0.35, color: '#ffe680' });
            }
          }
        }
      } else { p.x += dx / d * mv; p.y += dy / d * mv; }
    }
    compact(S.proj);

    for (let i = 0; i < S.meteors.length; i++) {
      const mt = S.meteors[i]; mt.t -= dt;
      if (mt.t <= 0) {
        mt.done = true;
        S.fx.push({ k: 'b', x: mt.x, y: mt.y, max: 74, life: 0.6, mx: 0.6 });
        S.fx.push({ k: 'r', x: mt.x, y: mt.y, r: 10, max: 110, life: 0.6, mx: 0.6, color: '#ff9ad0' });
        S.fx.push({ k: 'r', x: mt.x, y: mt.y, r: 6, max: 80, life: 0.45, mx: 0.45, color: '#ffe08a' });
        S.shake = Math.max(S.shake, 0.5);
        for (let j = 0; j < 14; j++) { const ma = Math.random() * 6.283, mv2 = 50 + Math.random() * 90; S.fx.push({ k: 'p', x: mt.x, y: mt.y, vx: Math.cos(ma) * mv2, vy: Math.sin(ma) * mv2, life: 0.6, max: 0.6, color: '#f29a4a' }); }
        const md = 250 + 45 * S.wave;
        for (let j = 0; j < S.enemies.length; j++) { const e = S.enemies[j]; if (!e.dead && d2(e.x, e.y, mt.x, mt.y) <= 4096) this.damage(e, md); }
      }
    }
    compact(S.meteors);

    this.updateFx(dt);
    { let j = 0; for (let i = 0; i < S.enemies.length; i++) if (!S.enemies[i].dead) S.enemies[j++] = S.enemies[i]; S.enemies.length = j; }

    // дым над горящей крепостью
    const dmg = 1 - S.lives / MAXHP;
    if (dmg > 0.5 && Math.random() < dt * 5) { const fp = FLAMES[Math.floor(Math.random() * FLAMES.length)]; S.fx.push({ k: 's', x: fp[0], y: fp[1] - 6, vx: 4, vy: -20, r: 3, life: 1.2, max: 1.2 }); }

    if (S.active && !S.queue.length && !S.enemies.length) {
      S.active = false; S.waveTotal = 0;   // бонусы за волны уже начислены в gone()
      if (S.wave >= MAXW) this.endGame(true); else { S.next = S.nextMax = WAVE_GAP; }
      this.ev.ui(true);
    }
  }

  private endGame(won: boolean) {
    const S = this.S;
    S.over = true; S.won = won; S.active = false;
    if (won) S.score += Math.max(0, S.lives) * 500;   // бонус за уцелевший замок
    this.ev.sfx(won ? 'win' : 'click');
    this.ev.end(won);
    this.ev.ui(true);
  }
}
