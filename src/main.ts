import Phaser from 'phaser';
import './style.css';
import { PrebootScene } from './scenes/PrebootScene';
import { BootScene } from './scenes/BootScene';
import { BackdropScene } from './scenes/BackdropScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { platform, typing } from './platform';
import { refreshLayout, layout, LAYOUT_EVENT } from './layout';
import { installDiag, diag, envSnapshot } from './diag';

async function start() {
  installDiag();
  await platform.init();
  // шрифты нужны до создания текстов на canvas
  try {
    await Promise.race([
      Promise.all(['800 30px Rubik', '700 15px Nunito', '800 15px Nunito', '800 16px "M PLUS Rounded 1c"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch { /* офлайн — системные шрифты */ }

  const L = refreshLayout();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    // холст = экран × DPR, отображается с zoom 1/DPR: чётко на любом экране
    width: Math.round(L.cssW * L.dpr),
    height: Math.round(L.cssH * L.dpr),
    backgroundColor: '#130d24',
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / L.dpr },
    input: { keyboard: false, activePointers: 4, touch: { capture: true } },
    render: { antialias: true, powerPreference: 'high-performance' },
    scene: [PrebootScene, BootScene, BackdropScene, MenuScene, GameScene, UIScene]
  });

  // любое изменение экрана: поворот, панель браузера, полный экран, безопасные зоны Telegram
  let raf = 0;
  let layoutKey = JSON.stringify([L.cssW, L.cssH, L.dpr, L.mode, L.safe]);
  platform.onResize(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      // клавиатура на iPhone/в Telegram сжимает видимую область — перестройка закрыла бы окно ввода имени
      if (typing()) return;
      const L = refreshLayout(); platform.fitGame(game); game.scale.updateBounds();
      // интерфейс перестраивается, только если раскладка действительно изменилась
      const key = JSON.stringify([L.cssW, L.cssH, L.dpr, L.mode, L.safe]);
      if (key === layoutKey) return;
      layoutKey = key; game.events.emit(LAYOUT_EVENT);
    });
  });
  // координаты касаний считаются от границ холста — держим их свежими (прокрутка, масштаб, перед каждым касанием)
  platform.onBounds(() => game.scale.updateBounds());

  // «Зависшие» касания: если iOS не прислал окончание касания (системный жест у края, сворачивание),
  // Phaser считает палец прижатым навсегда; когда заняты все указатели, касания перестают работать.
  // Перед каждым новым касанием освобождаем указатели, которых уже нет среди пальцев на экране.
  window.addEventListener('touchstart', e => {
    const live = new Set(Array.from(e.touches).map(t => t.identifier));
    for (const p of game.input.pointers) {
      if (p.id > 0 && p.active && !live.has(p.identifier)) {
        diag('stale-pointer', { id: p.id, ident: p.identifier, down: p.isDown });
        p.active = false; p.isDown = false; p.primaryDown = false; p.buttons = 0;
      }
    }
  }, { capture: true, passive: true });
  game.events.on(LAYOUT_EVENT, () => diag('layout', envSnapshot({ mode: layout().mode, map: layout().map, safe: layout().safe })));

  // офлайн-режим и быстрый повторный запуск (только в сборке, не в dev-сервере)
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* без офлайна */ });
  }

  // для отладки и бенчмарков из консоли
  (window as unknown as { game: Phaser.Game }).game = game;
}
start();
