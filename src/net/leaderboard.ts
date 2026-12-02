import type { MapId } from '../game/data';
// Клиент лидерборда: идентификатор игрока, имя, отправка результата, загрузка таблиц.
import { platform } from '../platform';

const ID_KEY = 'last-line-player', NAME_KEY = 'last-line-name', PENDING_KEY = 'last-line-pending';

export interface Entry { rank: number; score: number; name: string; wave: number; won: boolean; me: boolean; }
export interface Board { period: 'week' | 'all'; total: number; top: Entry[]; me: { rank: number; score: number } | null; }
export interface Submitted { rankAll: number; rankWeek: number; bestAll: number; bestWeek: number; }
export interface RunResult { score: number; wave: number; kills: number; won: boolean; duration: number; map?: MapId; }

function store(k: string, v?: string) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* приватный режим */ } return null; }

export function playerId(): string {
  let id = store(ID_KEY);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
    store(ID_KEY, id);
  }
  return id;
}

/** Сохранённое имя; в Telegram по умолчанию — имя из профиля. */
export function playerName(): string {
  const saved = store(NAME_KEY);
  if (saved) return saved;
  const u = platform.tg?.initDataUnsafe?.user;
  return (u?.first_name || u?.username || '').slice(0, 16);
}
export function hasName() { return !!store(NAME_KEY); }
export function setPlayerName(n: string) { store(NAME_KEY, n.trim().slice(0, 16)); }
export function validName(n: string) { return /^[\p{L}\p{N} _-]{2,16}$/u.test(n.trim()); }

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  if (!(r.headers.get('content-type') || '').includes('application/json')) throw Object.assign(new Error('no-api'), { status: r.status || 500 });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((data as { error?: string }).error || `http-${r.status}`), { status: r.status });
  return data as T;
}

export async function submitScore(res: RunResult): Promise<Submitted> {
  const body = { id: playerId(), name: playerName(), ...res };
  try {
    const out = await call<Submitted>('api/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    store(PENDING_KEY, '');
    return out;
  } catch (e) {
    // нет сети — запомним лучший неотправленный результат и отправим позже
    const prev = JSON.parse(store(PENDING_KEY) || 'null') as RunResult | null;
    if (!(e as { status?: number }).status && (!prev || prev.score < res.score)) store(PENDING_KEY, JSON.stringify(res));
    throw e;
  }
}

/** Отправка результата, сохранённого без сети (вызывается при открытии меню). */
export async function flushPending() {
  const p = JSON.parse(store(PENDING_KEY) || 'null') as RunResult | null;
  if (p && hasName()) { try { await submitScore(p); } catch { /* позже */ } }
}

export function fetchBoard(period: 'week' | 'all', map: MapId = 'sakura'): Promise<Board> {
  return call<Board>(`api/leaderboard?map=${map}&period=${period}&id=${encodeURIComponent(playerId())}`);
}

export function errorText(e: unknown): string {
  const m = (e as Error)?.message || '';
  if (m === 'storage-not-configured') return 'Рейтинг ещё не подключён к базе данных.';
  if (m === 'rate-limited') return 'Слишком часто — попробуйте через минуту.';
  if (m === 'implausible-score' || m === 'too-fast') return 'Результат не прошёл проверку.';
  if (!(e as { status?: number })?.status) return 'Нет связи с сервером. Результат отправится позже.';
  return 'Сервер рейтинга недоступен.';
}
