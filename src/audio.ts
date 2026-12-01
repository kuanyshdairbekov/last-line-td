// Звук: проигрывание заранее отрендеренных файлов. Музыка и эффекты включаются раздельно.
// Частые эффекты ограничиваются по интервалу, как в оригинале, чтобы в массовом бою не было каши.
import Phaser from 'phaser';
import type { SfxName } from './game/sim';

const GAP: Partial<Record<SfxName, number>> = { arrow: 0.05, cannon: 0.07, boom: 0.06, frost: 0.12, snipe: 0.08, kill: 0.035, heal: 0.25, hit: 0.1, place: 0.05 };
const VARIANTS: Partial<Record<SfxName, number>> = { arrow: 3, place: 5 };
const KEY = { sfx: 'last-line-sfx', music: 'last-line-music', legacyMute: 'last-line-mute' };

function load(key: string, def: boolean) { try { const v = localStorage.getItem(key); return v === null ? def : v === '1'; } catch { return def; } }
function save(key: string, v: boolean) { try { localStorage.setItem(key, v ? '1' : '0'); } catch { /* ignore */ } }

class AudioBus {
  private sound: Phaser.Sound.BaseSoundManager | null = null;
  private last: Partial<Record<SfxName, number>> = {};
  private musicKey = '';
  private music: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound | null = null;
  private musicVol = 0.3;
  sfxOn: boolean;
  musicOn: boolean;

  constructor() {
    const legacyMuted = load(KEY.legacyMute, false);
    this.sfxOn = load(KEY.sfx, !legacyMuted);
    this.musicOn = load(KEY.music, !legacyMuted);
  }

  attach(sound: Phaser.Sound.BaseSoundManager) { this.sound = sound; sound.pauseOnBlur = true; }

  play(n: SfxName) {
    const s = this.sound; if (!s || !this.sfxOn) return;
    const now = performance.now() / 1000, gap = GAP[n];
    if (gap) { const l = this.last[n]; if (l && now - l < gap) return; this.last[n] = now; }
    const v = VARIANTS[n];
    s.play(v ? `${n}_${Math.floor(Math.random() * v)}` : n);
  }

  playMusic(key: string, volume = 0.3) {
    const s = this.sound; if (!s) return;
    this.musicVol = volume;
    if (this.musicKey === key && this.music) { this.music.setVolume(this.musicOn ? volume : 0); return; }
    this.music?.stop(); this.music?.destroy();
    this.musicKey = key;
    this.music = s.add(key, { loop: true, volume: this.musicOn ? volume : 0 }) as Phaser.Sound.WebAudioSound;
    this.music.play();
  }

  setSfx(on: boolean) { this.sfxOn = on; save(KEY.sfx, on); }
  setMusic(on: boolean) { this.musicOn = on; save(KEY.music, on); this.music?.setVolume(on ? this.musicVol : 0); }
}
export const audio = new AudioBus();
