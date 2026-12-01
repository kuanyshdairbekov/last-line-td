// Настройки игрока (сохраняются в localStorage).
export type Quality = 'high' | 'low';

const KEY = 'last-line-settings';

interface Data { musicVolume: number; sfxVolume: number; quality: Quality; }

function load(): Data {
  const def: Data = { musicVolume: 0.8, sfxVolume: 1, quality: 'high' };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...def, ...JSON.parse(raw) };
    // перенос старых переключателей
    if (localStorage.getItem('last-line-mute') === '1') { def.musicVolume = 0; def.sfxVolume = 0; }
    if (localStorage.getItem('last-line-music') === '0') def.musicVolume = 0;
    if (localStorage.getItem('last-line-sfx') === '0') def.sfxVolume = 0;
  } catch { /* приватный режим */ }
  return def;
}

class Settings {
  private d = load();
  private subs: (() => void)[] = [];
  get musicVolume() { return this.d.musicVolume; }
  get sfxVolume() { return this.d.sfxVolume; }
  get quality() { return this.d.quality; }
  set(patch: Partial<Data>) {
    this.d = { ...this.d, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* ignore */ }
    for (const s of this.subs) s();
  }
  onChange(cb: () => void) { this.subs.push(cb); return () => { this.subs = this.subs.filter(s => s !== cb); }; }
}
export const settings = new Settings();

// версия из package.json (подставляется Vite)
declare const __APP_VERSION__: string;
export const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
export const STUDIO = 'Medina Dayan Gaming';
export const AUTHOR = 'Куаныш Даирбеков';
