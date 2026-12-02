// Общий код функций лидерборда. Файлы с «_» Vercel не публикует как отдельные функции.
// Хранилище — Redis из Vercel Marketplace: REDIS_URL (TCP, клиент `redis`) или Upstash REST (KV_REST_API_* / UPSTASH_REDIS_REST_*).

import { createClient } from 'redis';
import { mockExec } from './_mock.js';

const env = () => ({
  tcp: process.env.REDIS_URL || process.env.KV_URL || '',
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
});
/** LLT_DEV_MOCK=1 — хранилище в памяти для локальной разработки (vite dev). */
const mock = () => process.env.LLT_DEV_MOCK === '1' && !env().url && !env().tcp;

export const storageReady = () => mock() || !!env().tcp || !!(env().url && env().token);

type Cmd = (string | number)[];

// TCP-соединение переживает «тёплые» вызовы функции — переподключаемся только при обрыве
interface Tcp { sendCommand(args: string[]): Promise<unknown>; }
let tcpClient: Promise<Tcp> | null = null;
function tcp() {
  if (!tcpClient) {
    const c = createClient({ url: env().tcp, socket: { connectTimeout: 5000, reconnectStrategy: false } });
    c.on('error', () => { tcpClient = null; });
    tcpClient = c.connect().then(() => c as unknown as Tcp).catch(e => { tcpClient = null; throw e; });
  }
  return tcpClient;
}

/** Несколько команд Redis одним запросом. */
export async function redis(cmds: Cmd[]): Promise<unknown[]> {
  if (mock()) return cmds.map(mockExec);
  const { tcp: tcpUrl, url, token } = env();
  if (tcpUrl) {
    const c = await tcp();
    // команды отправляются конвейером (клиент сам объединяет параллельные запросы)
    return Promise.all(cmds.map(cmd => c.sendCommand(cmd.map(String))));
  }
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

// у превью и локальной разработки свой префикс — их тестовые данные не попадают в настоящий рейтинг (база общая)
const NS = () => (process.env.VERCEL_ENV === 'production' ? '' : `${process.env.VERCEL_ENV || 'dev'}:`);
// у каждой карты свой рейтинг; ключи первой карты (сакура) остались прежними
export type Board = 'sakura' | 'winter' | 'desert';
export const boardOf = (v: unknown): Board => (v === 'winter' || v === 'desert' ? v : 'sakura');
const MP = (m: Board) => (m === 'sakura' ? '' : `${m}:`);
export const KEYS = {
  all: (m: Board = 'sakura') => `${NS()}lb:${MP(m)}all`,
  week: (m: Board = 'sakura', w = weekKey()) => `${NS()}lb:${MP(m)}w:${w}`,
  player: (id: string, m: Board = 'sakura') => `${NS()}p:${MP(m)}${id}`,
  rate: (ip: string) => `${NS()}rl:${ip}`
};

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
