import Phaser from 'phaser';
import './style.css';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { hud } from './ui/hud';

async function start() {
  // шрифты нужны до создания текстов на canvas
  try {
    await Promise.race([
      Promise.all(['800 30px Rubik', '700 15px Nunito', '800 16px "M PLUS Rounded 1c"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch { /* офлайн — системные шрифты */ }

  hud.init();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: 1280,           // мир 640×400, камера увеличивает его в 2 раза — спрайты из атласа рисуются 1:1
    height: 800,
    backgroundColor: '#1a1236',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { keyboard: false },
    render: { antialias: true, powerPreference: 'high-performance' },
    scene: [BootScene, MenuScene, GameScene]
  });
  // для отладки и бенчмарков из консоли
  (window as unknown as { game: Phaser.Game }).game = game;
}
start();
