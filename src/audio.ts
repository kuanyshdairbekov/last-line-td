// Звук: проигрывание заранее отрендеренных WAV вместо синтеза в реальном времени.
// Частые эффекты ограничиваются по интервалу, как в оригинале, чтобы в массовом бою не было каши.
import Phaser from 'phaser';
import type { SfxName } from './game/sim';

const GAP: Partial<Record<SfxName, number>> = { arrow: 0.05, cannon: 0.07, boom: 0.06, frost: 0.12, snipe: 0.08, kill: 0.035, heal: 0.25, hit: 0.1, place: 0.05 };
const VARIANTS: Partial<Record<SfxName, number>> = { arrow: 3, place: 5 };
const MUTE_KEY = 'last-line-mute';

class AudioBus {
  private sound: Phaser.Sound.BaseSoundManager | null = null;
  private last: Partial<Record<SfxName, number>> = {};
  private musicKey = '';
  private music: Phaser.Sound.BaseSound | null = null;
  muted = false;

  constructor() { try { this.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* приватный режим */ } }

  attach(sound: Phaser.Sound.BaseSoundManager) { this.sound = sound; sound.mute = this.muted; }

  play(n: SfxName) {
    const s = this.sound; if (!s || this.muted) return;
    const now = performance.now() / 1000, gap = GAP[n];
    if (gap) { const l = this.last[n]; if (l && now - l < gap) return; this.last[n] = now; }
    const v = VARIANTS[n];
    s.play(v ? `${n}_${Math.floor(Math.random() * v)}` : n);
  }

  playMusic(key: string, volume = 0.35) {
    const s = this.sound; if (!s || this.musicKey === key) return;
    this.music?.stop(); this.music?.destroy();
    this.musicKey = key;
    this.music = s.add(key, { loop: true, volume });
    this.music.play();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.sound) this.sound.mute = m;
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* ignore */ }
  }
}
export const audio = new AudioBus();
