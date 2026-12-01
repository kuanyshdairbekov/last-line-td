// Диагностика ошибок на устройствах: кольцевой журнал событий ввода, пауз, смен размера и ошибок.
// По кнопке «Сообщить об ошибке» журнал отправляется на сервер и игрок получает короткий код.
type Entry = [number, string, Record<string, unknown>?];

const MAX = 250;
const log: Entry[] = [];
const t0 = performance.now();
const r1 = (n: number) => Math.round(n * 10) / 10;

export function diag(kind: string, data?: Record<string, unknown>) {
  log.push([Math.round(performance.now() - t0), kind, data]);
  if (log.length > MAX) log.splice(0, log.length - MAX);
}

/** Снимок окружения: экран, отступы, холст, масштаб. */
export function envSnapshot(extra: Record<string, unknown> = {}) {
  const vv = window.visualViewport, c = document.querySelector('#game canvas') as HTMLCanvasElement | null;
  const cr = c?.getBoundingClientRect(), gr = document.getElementById('game')?.getBoundingClientRect();
  return {
    ua: navigator.userAgent, dpr: devicePixelRatio, touchPoints: navigator.maxTouchPoints,
    inner: [innerWidth, innerHeight], scroll: [scrollX, scrollY],
    vv: vv ? [r1(vv.width), r1(vv.height), r1(vv.offsetLeft), r1(vv.offsetTop), r1(vv.scale)] : null,
    gameEl: gr ? [r1(gr.left), r1(gr.top), r1(gr.width), r1(gr.height)] : null,
    canvas: cr ? [r1(cr.left), r1(cr.top), r1(cr.width), r1(cr.height), c!.width, c!.height] : null,
    orientation: screen.orientation?.type, standalone: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches,
    ...extra
  };
}

/** Подключает сбор событий DOM: касания (в фазе перехвата), видимость, ошибки. */
export function installDiag() {
  const touch = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    diag(e.type, { x: t ? r1(t.clientX) : null, y: t ? r1(t.clientY) : null, n: e.touches.length, tgt: (e.target as Element)?.tagName, id: t?.identifier });
  };
  for (const ev of ['touchstart', 'touchend', 'touchcancel'] as const) window.addEventListener(ev, touch, { capture: true, passive: true });
  window.addEventListener('mousedown', e => diag('mousedown', { x: e.clientX, y: e.clientY, tgt: (e.target as Element)?.tagName }), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => diag('visibility', { hidden: document.hidden }));
  window.addEventListener('resize', () => diag('resize', { inner: [innerWidth, innerHeight] }));
  window.addEventListener('error', e => diag('error', { msg: String(e.message).slice(0, 200), at: `${e.filename}:${e.lineno}` }));
  window.addEventListener('unhandledrejection', e => diag('rejection', { msg: String((e as PromiseRejectionEvent).reason).slice(0, 200) }));
  diag('start', envSnapshot());
}

export function diagDump(extra: Record<string, unknown> = {}) {
  return { env: envSnapshot(extra), log: log.slice() };
}

/** Отправляет журнал; возвращает короткий код отчёта. */
export async function sendReport(extra: Record<string, unknown> = {}): Promise<string> {
  const r = await fetch('api/diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(diagDump(extra)) });
  const j = await r.json().catch(() => ({})) as { code?: string; error?: string };
  if (!r.ok || !j.code) throw new Error(j.error || `http-${r.status}`);
  return j.code;
}
