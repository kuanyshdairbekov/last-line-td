// Боковая панель и плашки на HTML/CSS (доступно, адаптивно, не нагружает canvas).
import { TOWERS, TKEYS, ABIL, ABKEYS, ENEMY, EORDER, MAXW, MAXHP, MAXL, MODENAME, type AbilityType, type TowerType } from '../game/data';
import { stat, waveComp } from '../game/sim';
import { audio } from '../audio';
import { icon } from '../assets';
import type { GameScene } from '../scenes/GameScene';

const $ = (id: string) => document.getElementById(id)!;
const BEST_KEY = 'last-line-best';

const ABSVG: Record<AbilityType, string> = {
  meteor: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="#2a1a3d" stroke-width="1.2" stroke-linejoin="round"><path d="M12 2l2.6 6.2 6.7.6-5.1 4.4 1.6 6.5L12 16.2 6.2 19.7l1.6-6.5L2.7 8.8l6.7-.6z"/></svg>',
  freeze: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
  repair: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="#2a1a3d" stroke-width="1.2" stroke-linejoin="round"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z"/></svg>'
};
const HINT = '<p class="hint">Выберите героиню и нажмите на свободную клетку. Нажмите на построенную героиню, чтобы улучшить её (до 4 уровня), сменить цель или отпустить.</p><p class="hint">Броня гасит слабые удары. Против големов, самураев, они-тарана и демон-лорда нужны Ведьма огня и Кицунэ. Шаманок лучше выбивать режимом «Слабый».</p>';

class Hud {
  private scene: GameScene | null = null;
  private onMenuStart: (() => void) | null = null;
  private palBtns = {} as Record<TowerType, HTMLButtonElement>;
  private abBtns = {} as Record<AbilityType, HTMLButtonElement>;
  private selKey = '';
  private msgKey = '';
  private msgHold = 0;
  private cache: Record<string, string> = {};

  init() {
    const pal = $('pal');
    TKEYS.forEach(k => {
      const T = TOWERS[k], b = document.createElement('button');
      b.className = 'tw'; b.type = 'button';
      b.innerHTML = `<img class="ti" width="50" height="50" alt="" src="${icon.tower(k)}"><span class="nm">${T.name}<kbd>${T.key}</kbd></span><span class="cost"><i class="coin"></i>${T.cost}</span><span class="ds">${T.desc}</span>`;
      b.addEventListener('click', () => this.toggleBuild(k));
      pal.appendChild(b); this.palBtns[k] = b;
    });
    ABKEYS.forEach(k => {
      const A = ABIL[k], b = document.createElement('button');
      b.className = 'ab ' + k; b.type = 'button'; b.title = A.tip;
      b.innerHTML = `${ABSVG[k]}<span>${A.name}</span><kbd>${A.key}</kbd><span class="sec"></span>`;
      b.addEventListener('click', () => this.scene?.sim.useAbility(k));
      $('abs').appendChild(b); this.abBtns[k] = b;
    });
    $('sel').innerHTML = HINT;

    $('sel').addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); const sim = this.scene?.sim;
      if (!b || !sim || !sim.S.sel) return;
      const t = sim.S.sel;
      if (b.dataset.act === 'up') sim.upgrade(t);
      else if (b.dataset.act === 'sell') sim.sell(t);
      else if (b.dataset.act === 'mode') sim.cycleMode(t);
    });
    $('go').addEventListener('click', () => { if (this.scene) this.scene.sim.startWave(); else this.onMenuStart?.(); });
    $('pause').addEventListener('click', () => this.togglePause());
    $('spd').addEventListener('click', () => this.cycleSpeed());
    $('again').addEventListener('click', () => { audio.play('click'); this.scene?.scene.restart(); });
    $('menu').addEventListener('click', () => { audio.play('click'); this.scene?.scene.start('menu'); });
    $('snd').addEventListener('click', () => { audio.setMuted(!audio.muted); this.syncMute(); if (!audio.muted) audio.play('click'); });
    this.syncMute();

    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (!this.scene) { if (e.code === 'Space' || k === 'Enter') { e.preventDefault(); this.onMenuStart?.(); } return; }
      const sim = this.scene.sim, S = sim.S;
      if (k >= '1' && k <= '4') this.toggleBuild(TKEYS[+k - 1]);
      else if (e.code === 'Space') { e.preventDefault(); sim.startWave(); }
      else if (e.code === 'KeyP') this.togglePause();
      else if (e.code === 'KeyQ') sim.useAbility('meteor');
      else if (e.code === 'KeyW') sim.useAbility('freeze');
      else if (e.code === 'KeyE') sim.useAbility('repair');
      else if (k === 'Escape') { S.build = null; S.sel = null; S.cast = null; this.update(true); }
    });
  }

  private syncMute() { $('snd').className = 'icbtn' + (audio.muted ? ' off' : ''); }
  private toggleBuild(k: TowerType) {
    const S = this.scene?.sim.S; if (!S) return;
    S.build = S.build === k ? null : k; if (S.build) { S.sel = null; S.cast = null; }
    audio.play('click'); this.update(true);
  }
  private togglePause() { const S = this.scene?.sim.S; if (!S || S.over) return; S.paused = !S.paused; audio.play('click'); this.update(true); }
  private cycleSpeed() { const S = this.scene?.sim.S; if (!S) return; S.speed = S.speed % 3 + 1; audio.play('click'); this.update(true); }

  /** Титульный экран: кнопка запускает игру. */
  showMenu(start: () => void) {
    this.scene = null; this.onMenuStart = start;
    $('ov').hidden = true;
    const go = $('go') as HTMLButtonElement; go.disabled = false; go.textContent = 'Начать игру';
    $('msg').innerHTML = '<b>Следующая волна:</b> ' + this.chips(1);
    this.msgKey = '';
  }
  attach(scene: GameScene) {
    this.scene = scene; this.onMenuStart = null; this.selKey = ''; this.msgKey = ''; this.cache = {};
    $('ov').hidden = true;
    this.update(true);
  }
  detach() { this.scene = null; }

  flashMsg(s: string) { $('msg').innerHTML = s; this.msgHold = performance.now() + 2200; this.msgKey = ''; }

  showEnd(won: boolean) {
    const S = this.scene!.sim.S;
    let best = 0;
    try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; if (S.wave > best) { best = S.wave; localStorage.setItem(BEST_KEY, String(best)); } } catch { best = Math.max(best, S.wave); }
    $('ovT').textContent = won ? 'Рубеж удержан' : 'Замок пал';
    $('ov').className = 'ov' + (won ? '' : ' lose');
    $('ovP').textContent = (won ? `Вы отбили все ${MAXW} волн. ` : `Вы продержались до волны ${S.wave} из ${MAXW}. `) + `Побеждено врагов: ${S.kills}. Лучший результат: волна ${best}.`;
    $('ov').hidden = false;
  }

  private chips(n: number) {
    const c = waveComp(n); let out = '';
    EORDER.forEach(k => { if (c[k]) out += `<span class="chip" title="${ENEMY[k].name}${ENEMY[k].armor ? ' (броня)' : ''}"><img src="${icon.enemy(k)}" alt="${ENEMY[k].name}">×${c[k]}</span>`; });
    return '<span class="chips">' + out + '</span>';
  }

  /** Обновляет DOM только там, где значение изменилось. */
  private set(id: string, prop: 'text' | 'class' | 'width', v: string) {
    const key = id + prop; if (this.cache[key] === v) return; this.cache[key] = v;
    const el = $(id);
    if (prop === 'text') el.textContent = v; else if (prop === 'class') el.className = v; else el.style.width = v;
  }

  update(_force?: boolean) {
    if (!this.scene) return;
    const S = this.scene.sim.S, hpF = S.lives / MAXHP;
    this.set('lives', 'text', S.lives + '/' + MAXHP);
    this.set('hpFill', 'width', Math.max(0, hpF * 100) + '%');
    this.set('hpFill', 'class', hpF > 0.5 ? '' : hpF > 0.25 ? 'warn' : 'crit');
    this.set('gold', 'text', String(S.gold));
    this.set('wave', 'text', S.wave + '/' + MAXW);
    TKEYS.forEach(k => { const c = 'tw' + (S.build === k ? ' on' : '') + (S.gold < TOWERS[k].cost ? ' poor' : ''); if (this.palBtns[k].className !== c) this.palBtns[k].className = c; });
    ABKEYS.forEach(k => {
      const cd = S.cd[k], b = this.abBtns[k];
      const c = 'ab ' + k + (cd > 0 ? ' cool' : '') + (S.cast === k ? ' on' : '');
      if (b.className !== c) b.className = c;
      b.style.setProperty('--cd', String(cd > 0 ? cd / ABIL[k].cd : 0));
      const sec = cd > 0 ? String(Math.ceil(cd)) : '', se = b.querySelector('.sec')!;
      if (se.textContent !== sec) se.textContent = sec;
    });
    const go = $('go') as HTMLButtonElement, early = S.active && !S.queue.length && S.wave < MAXW;
    go.disabled = S.over || S.dying > 0 || (S.wave >= MAXW && !S.active) || (S.active && !early);
    this.set('go', 'text', early ? 'Вызвать досрочно +' + (15 + 2 * (S.wave + 1)) : S.active ? 'Волна идёт…' : S.wave === 0 ? 'Запустить первую волну' : 'Запустить волну ' + (S.wave + 1));
    this.set('pause', 'text', S.paused ? 'Продолжить' : 'Пауза');
    this.set('spd', 'text', 'Скорость ×' + S.speed);
    const rem = S.queue.length + S.enemies.length;
    this.set('progFill', 'width', (S.active && S.waveTotal ? Math.max(0, Math.min(100, (1 - rem / S.waveTotal) * 100)) : 0) + '%');

    const sel = $('sel');
    let key: string;
    if (S.sel) { const t = S.sel, can = t.level < MAXL && S.gold >= TOWERS[t.type].up[t.level]; key = t.id + '-' + t.level + '-' + can + '-' + t.mode; }
    else key = 'none';
    if (key !== this.selKey) {
      this.selKey = key;
      if (!S.sel) sel.innerHTML = HINT;
      else {
        const T = TOWERS[S.sel.type], st = stat(S.sel), lvl = S.sel.level;
        const third = T.slow ? `<div><dt>Замедл.</dt><dd>${Math.round((1 - st.slow) * 100)}%</dd></div>` : `<div><dt>Скорость</dt><dd>${st.rate}/с</dd></div>`;
        const upCost = lvl < MAXL ? T.up[lvl] : 0;
        sel.innerHTML = `<div class="sp-head"><img src="${icon.tower(S.sel.type)}" alt=""><b>${T.name}</b><span class="lv">Ур. ${lvl + 1}/${MAXL + 1}</span></div>` +
          `<dl><div><dt>Урон</dt><dd>${st.dmg}</dd></div><div><dt>Дальность</dt><dd>${st.range}</dd></div>${third}</dl>` +
          '<div class="stack">' + (T.slow ? '' : `<button type="button" data-act="mode">Цель: ${MODENAME[S.sel.mode]}</button>`) +
          `<div class="row"><button type="button" data-act="up"${lvl >= MAXL || S.gold < upCost ? ' disabled' : ''}>${lvl >= MAXL ? 'Макс. уровень' : 'Улучшить · ' + upCost}</button>` +
          `<button type="button" data-act="sell">Продать · ${Math.floor(S.sel.spent * 0.7)}</button></div></div>`;
      }
    }
    if (performance.now() > this.msgHold) {
      let mk: string;
      if (S.over) mk = S.won ? 'Победа.' : 'Поражение.';
      else if (S.active) mk = `<b>Волна ${S.wave}</b> · врагов осталось: ${rem}`;
      else if (S.wave >= MAXW) mk = '';
      else mk = `<b>Дальше, волна ${S.wave + 1}:</b> ` + this.chips(S.wave + 1);
      if (mk !== this.msgKey) { this.msgKey = mk; $('msg').innerHTML = mk; }
    }
  }
}
export const hud = new Hud();
