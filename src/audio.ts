// Звук: эффекты и музыка ElevenLabs (MP3). Громкость — из настроек.
// Частые эффекты ограничиваются по интервалу, чтобы в массовом бою не было каши.
// Музыка боя и босса подгружается по требованию, чтобы не задерживать первый запуск.
import Phaser from 'phaser';
import type { SfxName } from './game/sim';
import { settings } from './settings';

const GAP: Partial<Record<SfxName, number>> = { arrow: 0.06, cannon: 0.08, boom: 0.07, frost: 0.14, snipe: 0.09, kill: 0.05, heal: 0.3, hit: 0.12, place: 0.05 };
const VARIANTS: Partial<Record<SfxName, number>> = { arrow: 3, place: 3 };
// баланс громкости отдельных эффектов (генерации получились разной громкости)
const GAIN: Partial<Record<SfxName, number>> = { arrow: 0.5, kill: 0.55, snipe: 0.6, cannon: 0.6, boom: 0.6, frost: 0.55, heal: 0.5, click: 0.6, hit: 0.8, wave: 0.8, boss: 0.85 };
const FADE_MS = 700;

type Music = Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;

class AudioBus {
  private sound: Phaser.Sound.BaseSoundManager | null = null;
  private last: Partial<Record<SfxName, number>> = {};
  private musicKey = '';
  private music: Music | null = null;
  private musicBase = 0.3;
  private wanted = '';

  constructor() { settings.onChange(() => this.applyMusic()); }

  attach(sound: Phaser.Sound.BaseSoundManager) { this.sound = sound; sound.pauseOnBlur = true; }

  get sfxOn() { return settings.sfxVolume > 0; }
  get musicOn() { return settings.musicVolume > 0; }

  play(n: SfxName) {
    const s = this.sound, vol = settings.sfxVolume; if (!s || vol <= 0) return;
    const now = performance.now() / 1000, gap = GAP[n];
    if (gap) { const l = this.last[n]; if (l && now - l < gap) return; this.last[n] = now; }
    const v = VARIANTS[n];
    const key = v ? `${n}_${Math.floor(Math.random() * v)}` : n;
    if (!s.game.cache.audio.exists(key)) return;
    s.play(key, { volume: vol * (GAIN[n] ?? 0.75) });
  }

  /** Включает трек; если он ещё не загружен — догружает через загрузчик сцены. Смена треков — с плавным переходом. */
  playMusic(key: string, base = 0.3, scene?: Phaser.Scene) {
    const s = this.sound; if (!s) return;
    this.wanted = key;
    if (!s.game.cache.audio.exists(key)) {
      if (!scene) return;
      scene.load.audio(key, `assets/audio/${key}.mp3`);
      scene.load.once(`filecomplete-audio-${key}`, () => { if (this.wanted === key) this.playMusic(key, base); });
      scene.load.start();
      return;
    }
    this.musicBase = base;
    if (this.musicKey === key && this.music) { this.applyMusic(); return; }
    const old = this.music;
    if (old) this.fade(old, old.volume, 0, () => { old.stop(); old.destroy(); });
    this.musicKey = key;
    const m = s.add(key, { loop: true, volume: 0 }) as Music;
    this.music = m;
    m.play();
    this.fade(m, 0, base * settings.musicVolume);
  }

  private fade(m: Music, from: number, to: number, done?: () => void) {
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / FADE_MS);
      if (m.isPlaying || m.isPaused) m.setVolume(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(tick); else done?.();
    };
    tick();
  }
  private applyMusic() { this.music?.setVolume(this.musicBase * settings.musicVolume); }

  setSfx(on: boolean) { settings.set({ sfxVolume: on ? 1 : 0 }); }
  setMusic(on: boolean) { settings.set({ musicVolume: on ? 0.8 : 0 }); }
}
export const audio = new AudioBus();
