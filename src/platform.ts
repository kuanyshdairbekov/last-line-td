// Платформенный слой: плотность пикселей, безопасные зоны, полный экран, вибрация, Telegram Mini App.
import Phaser from 'phaser';

/* ---------- Telegram WebApp (минимальные типы того, что используем) ---------- */
interface Insets { top: number; bottom: number; left: number; right: number; }
interface TgWebApp {
  ready(): void; expand(): void; version: string; platform: string;
  isVersionAtLeast(v: string): boolean;
  requestFullscreen?(): void; exitFullscreen?(): void; isFullscreen?: boolean;
  lockOrientation?(): void; disableVerticalSwipes?(): void;
  safeAreaInset?: Insets; contentSafeAreaInset?: Insets;
  viewportHeight: number; viewportStableHeight: number;
  setHeaderColor?(c: string): void; setBackgroundColor?(c: string): void; setBottomBarColor?(c: string): void;
  onEvent(e: string, cb: () => void): void;
  HapticFeedback?: { impactOccurred(s: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void; notificationOccurred(t: 'error' | 'success' | 'warning'): void; selectionChanged(): void };
  BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  initDataUnsafe?: { user?: { id: number; first_name?: string; username?: string; language_code?: string } };
}
declare global { interface Window { Telegram?: { WebApp: TgWebApp } } }

const BG = '#130d24';
export const MAX_DPR = 2;   // выше 2 — заметная нагрузка на GPU слабых телефонов при почти незаметной разнице

export type Haptic = 'select' | 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning';

class Platform {
  tg: TgWebApp | null = null;
  readonly touch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  vibration = true;
  private probe: HTMLDivElement | null = null;
  private listeners: (() => void)[] = [];
  private backHandler: (() => void) | null = null;

  /** iPhone/iPad (включая iPadOS, который представляется как Mac). */
  readonly isIOS = typeof navigator !== 'undefined' && (/iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  /** Показывать ли кнопку «Полный экран»: настоящий API или подсказка «На экран Домой» для iPhone. */
  get fullscreenOffered() { return this.fullscreenAvailable || (this.isIOS && !this.standalone && !this.tg); }

  get dpr() { return Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1)); }
  get inTelegram() { return !!this.tg; }

  /** Загружает SDK Telegram только если страница открыта как Mini App. */
  async init() {
    try { this.vibration = localStorage.getItem('last-line-vibro') !== '0'; } catch { /* ignore */ }
    const h = location.hash + location.search;
    if (/tgWebApp(Data|Platform|Version)/.test(h) || (window as unknown as { TelegramWebviewProxy?: unknown }).TelegramWebviewProxy) {
      await new Promise<void>(res => {
        const s = document.createElement('script');
        s.src = 'https://telegram.org/js/telegram-web-app.js';
        s.onload = () => res(); s.onerror = () => res();
        document.head.appendChild(s);
        setTimeout(res, 3000);
      });
      const tg = window.Telegram?.WebApp;
      if (tg) {
        this.tg = tg;
        tg.ready(); tg.expand();
        tg.setHeaderColor?.(BG); tg.setBackgroundColor?.(BG); tg.setBottomBarColor?.(BG);
        if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes?.();
        if (tg.isVersionAtLeast('8.0') && /android|ios/.test(tg.platform)) { tg.requestFullscreen?.(); tg.lockOrientation?.(); }
        for (const e of ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged']) tg.onEvent(e, () => this.emit());
        document.documentElement.classList.add('tg');
      }
    }
    window.addEventListener('resize', () => this.emit());
    window.visualViewport?.addEventListener('resize', () => this.emit());
    window.addEventListener('orientationchange', () => setTimeout(() => this.emit(), 250));
    document.addEventListener('fullscreenchange', () => this.emit());

    // iPhone: документ не должен прокручиваться (иначе касания смещаются относительно холста)
    // (кроме ввода текста: iOS сдвигает страницу, чтобы поле было видно над клавиатурой)
    const unscroll = () => { if (!typing() && (window.scrollX || window.scrollY)) window.scrollTo(0, 0); this.bounds(); };
    // клавиатура закрылась — вернуть страницу на место и пересчитать экран
    document.addEventListener('focusout', () => setTimeout(() => { if (!typing()) { window.scrollTo(0, 0); this.emit(); } }, 120));
    window.addEventListener('scroll', unscroll, { passive: true });
    window.visualViewport?.addEventListener('scroll', () => this.bounds(), { passive: true });
    // запрет масштабирования жестами и двойным касанием (Safari игнорирует user-scalable=no)
    for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
    // границы холста пересчитываются в фазе перехвата — до того, как Phaser переведёт координаты касания
    for (const ev of ['touchstart', 'pointerdown', 'mousedown']) window.addEventListener(ev, () => this.bounds(), { capture: true, passive: true });
  }

  private boundsListeners: (() => void)[] = [];
  /** Подписка на «границы холста могли сдвинуться» (прокрутка, масштаб, перед касанием). */
  onBounds(cb: () => void) { this.boundsListeners.push(cb); }
  private bounds() { for (const l of this.boundsListeners) l(); }

  onResize(cb: () => void) { this.listeners.push(cb); }
  private emit() { for (const l of this.listeners) l(); }

  /** Размер области игры в CSS-пикселях. */
  viewport() {
    // истинный размер — у контейнера игры (position: fixed; inset: 0); visualViewport сжимается при масштабировании
    const el = document.getElementById('game');
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) return { w: Math.round(r.width), h: Math.round(this.tg && !this.tg.isFullscreen && this.tg.viewportStableHeight ? Math.min(r.height, this.tg.viewportStableHeight) : r.height) };
    const vv = window.visualViewport;
    return { w: Math.round(vv ? vv.width : window.innerWidth), h: Math.round(vv ? vv.height : window.innerHeight) };
  }

  /** Безопасные отступы (вырез, жестовая панель, кнопки Telegram) в CSS-пикселях. */
  insets(): Insets {
    if (!this.probe) {
      this.probe = document.createElement('div');
      this.probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
      document.body.appendChild(this.probe);
    }
    const cs = getComputedStyle(this.probe);
    const css = { top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0 };
    const tg = this.tg;
    if (tg) {
      const a = tg.safeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 }, c = tg.contentSafeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 };
      return { top: Math.max(css.top, a.top + c.top), bottom: Math.max(css.bottom, a.bottom + c.bottom), left: Math.max(css.left, a.left + c.left), right: Math.max(css.right, a.right + c.right) };
    }
    return css;
  }

  /* ---------- полный экран ---------- */
  get fullscreenAvailable() {
    if (this.tg) return !!this.tg.requestFullscreen && this.tg.isVersionAtLeast('8.0');
    return !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
  }
  get isFullscreen() { return this.tg ? !!this.tg.isFullscreen : !!document.fullscreenElement; }
  async toggleFullscreen() {
    if (this.tg) { if (this.tg.isFullscreen) this.tg.exitFullscreen?.(); else this.tg.requestFullscreen?.(); return; }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        // на Android в полноэкранном режиме можно закрепить альбомную ориентацию
        const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        if (this.touch && o.lock) o.lock('landscape').catch(() => { /* не поддерживается */ });
      }
    } catch { /* отказ браузера */ }
  }
  /** Установлено ли как приложение (PWA) — тогда браузерного интерфейса нет. */
  get standalone() { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true; }

  /* ---------- вибрация ---------- */
  setVibration(on: boolean) { this.vibration = on; try { localStorage.setItem('last-line-vibro', on ? '1' : '0'); } catch { /* ignore */ } }
  haptic(kind: Haptic) {
    if (!this.vibration) return;
    const hf = this.tg?.HapticFeedback;
    if (hf) {
      if (kind === 'select') hf.selectionChanged();
      else if (kind === 'success' || kind === 'error' || kind === 'warning') hf.notificationOccurred(kind);
      else hf.impactOccurred(kind);
      return;
    }
    if (!this.touch || !navigator.vibrate) return;
    // браузер запрещает вибрацию до первого касания страницы
    const ua = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;
    const ms: Record<Haptic, number | number[]> = { select: 6, light: 10, medium: 18, heavy: 35, success: [12, 40, 18], error: [30, 40, 30], warning: 25 };
    try { navigator.vibrate(ms[kind]); } catch { /* ignore */ }
  }

  /* ---------- системная кнопка «назад» Telegram ---------- */
  setBack(handler: (() => void) | null) {
    const bb = this.tg?.BackButton; if (!bb) return;
    if (this.backHandler) bb.offClick(this.backHandler);
    this.backHandler = handler;
    if (handler) { bb.onClick(handler); bb.show(); } else bb.hide();
  }

  /** Размер холста под текущий экран: CSS-размер × DPR, отображение с zoom = 1/DPR (чёткость без размытия). */
  fitGame(game: Phaser.Game) {
    const { w, h } = this.viewport(), d = this.dpr;
    const gw = Math.round(w * d), gh = Math.round(h * d);
    if (game.scale.width !== gw || game.scale.height !== gh) game.scale.resize(gw, gh);
    if (game.scale.zoom !== 1 / d) game.scale.setZoom(1 / d);
  }
}
export const platform = new Platform();

/** Игрок вводит текст: экранная клавиатура меняет видимую область — это не повод перестраивать интерфейс. */
export function typing() { const el = document.activeElement; return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'); }
