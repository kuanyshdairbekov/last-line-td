// Звук: проигрывание заранее отрендеренных файлов. Громкость музыки и эффектов — из настроек.
// Частые эффекты ограничиваются по интервалу, как в оригинале, чтобы в массовом бою не было каши.
import Phaser from 'phaser';
import type { SfxName } from './game/sim';
import { settings } from './settings';

const GAP: Partial<Record<SfxName, number>> = { arrow: 0.05, cannon: 0.07, boom: 0.06, frost: 0.12, snipe: 0.08, kill: 0.035, heal: 0.25, hit: 0.1, place: 0.05 };
const VARIANTS: Partial<Record<SfxName, number>> = { arrow: 3, place: 5 };

class AudioBus {
  private sound: Phaser.Sound.BaseSoundManager | null = null;
  private last: Partial<Record<SfxName, number>> = {};
  private musicKey = '';
  private music: Phaser.Sound.WebAudioSound | null = null;
  private musicBase = 0.3;

  constructor() { settings.onChange(() => this.applyMusic()); }

  attach(sound: Phaser.Sound.BaseSoundManager) { this.sound = sound; sound.pauseOnBlur = true; }

  get sfxOn() { return settings.sfxVolume > 0; }
  get musicOn() { return settings.musicVolume > 0; }

  play(n: SfxName) {
    const s = this.sound, vol = settings.sfxVolume; if (!s || vol <= 0) return;
    const now = performance.now() / 1000, gap = GAP[n];
    if (gap) { const l = this.last[n]; if (l && now - l < gap) return; this.last[n] = now; }
    const v = VARIANTS[n];
    s.play(v ? `${n}_${Math.floor(Math.random() * v)}` : n, { volume: vol });
  }

  playMusic(key: string, base = 0.3) {
    const s = this.sound; if (!s) return;
    this.musicBase = base;
    if (this.musicKey === key && this.music) { this.applyMusic(); return; }
    this.music?.stop(); this.music?.destroy();
    this.musicKey = key;
    this.music = s.add(key, { loop: true, volume: base * settings.musicVolume }) as Phaser.Sound.WebAudioSound;
    this.music.play();
  }
  private applyMusic() { this.music?.setVolume(this.musicBase * settings.musicVolume); }

  setSfx(on: boolean) { settings.set({ sfxVolume: on ? 1 : 0 }); }
  setMusic(on: boolean) { settings.set({ musicVolume: on ? 0.8 : 0 }); }
}
export const audio = new AudioBus();
