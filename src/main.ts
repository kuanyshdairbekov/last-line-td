import Phaser from 'phaser';
import './style.css';
import { PrebootScene } from './scenes/PrebootScene';
import { BootScene } from './scenes/BootScene';
import { BackdropScene } from './scenes/BackdropScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { platform } from './platform';
import { refreshLayout, LAYOUT_EVENT } from './layout';

async function start() {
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
    input: { keyboard: false, activePointers: 3, touch: { capture: true } },
    render: { antialias: true, powerPreference: 'high-performance' },
    scene: [PrebootScene, BootScene, BackdropScene, MenuScene, GameScene, UIScene]
  });

  // любое изменение экрана: поворот, панель браузера, полный экран, безопасные зоны Telegram
  let raf = 0;
  platform.onResize(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { refreshLayout(); platform.fitGame(game); game.scale.updateBounds(); game.events.emit(LAYOUT_EVENT); });
  });
  // координаты касаний считаются от границ холста — держим их свежими (прокрутка, масштаб, перед каждым касанием)
  platform.onBounds(() => game.scale.updateBounds());

  // офлайн-режим и быстрый повторный запуск (только в сборке, не в dev-сервере)
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* без офлайна */ });
  }

  // для отладки и бенчмарков из консоли
  (window as unknown as { game: Phaser.Game }).game = game;
}
start();
