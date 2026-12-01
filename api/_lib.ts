// Общий код функций лидерборда. Файлы с «_» Vercel не публикует как отдельные функции.
// Хранилище — Upstash Redis через REST (переменные окружения задаёт интеграция Vercel Marketplace).

import { mockExec } from './_mock.js';

const env = () => ({ url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '', token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '' });
/** LLT_DEV_MOCK=1 — хранилище в памяти для локальной разработки (vite dev). */
const mock = () => process.env.LLT_DEV_MOCK === '1' && !env().url;

export const storageReady = () => mock() || !!(env().url && env().token);

type Cmd = (string | number)[];
/** Несколько команд Redis одним запросом. */
export async function redis(cmds: Cmd[]): Promise<unknown[]> {
  if (mock()) return cmds.map(mockExec);
  const { url, token } = env();
  const r = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json() as { result?: unknown; error?: string }[];
  return out.map(o => { if (o.error) throw new Error(o.error); return o.result; });
}

export function json(data: unknown, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });
}

/** Ключ недели по ISO-неделе UTC, например 2026-W49. */
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`;
}

export const KEYS = { all: 'lb:all', week: (w = weekKey()) => `lb:w:${w}`, player: (id: string) => `p:${id}`, rate: (ip: string) => `rl:${ip}` };

export const isId = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9-]{8,40}$/i.test(s);

/** Имя игрока: 2–16 символов, буквы любых алфавитов, цифры, пробел, _ и -. */
export function cleanName(s: unknown): string | null {
  if (typeof s !== 'string') return null;
  const n = s.normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return n.length >= 2 ? n : null;
}

export function clientIp(req: Request) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
}
