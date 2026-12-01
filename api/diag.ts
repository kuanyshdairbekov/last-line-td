// Отчёты об ошибках с устройств игроков.
// POST /api/diag — сохранить журнал (до 120 КБ) на 14 дней, вернуть короткий код.
// GET  /api/diag?code=XXXXXX — прочитать отчёт по коду.
import { redis, json, storageReady, clientIp } from './_lib.js';

const NS = () => (process.env.VERCEL_ENV === 'production' ? '' : `${process.env.VERCEL_ENV || 'dev'}:`);
const key = (code: string) => `${NS()}diag:${code}`;
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export async function POST(req: Request): Promise<Response> {
  if (!storageReady()) return json({ error: 'storage-not-configured' }, 503);
  const body = await req.text();
  if (body.length > 120_000) return json({ error: 'too-large' }, 413);
  try { JSON.parse(body); } catch { return json({ error: 'bad-json' }, 400); }
  const rk = `${NS()}rl:diag:${clientIp(req)}`;
  const [count] = await redis([['INCR', rk], ['EXPIRE', rk, 3600, 'NX']]);
  if (Number(count) > 20) return json({ error: 'rate-limited' }, 429);
  let code = '';
  for (let i = 0; i < 6; i++) code += ALPH[Math.floor(Math.random() * ALPH.length)];
  await redis([['SET', key(code), body, 'EX', 60 * 60 * 24 * 14]]);
  return json({ code });
}

export async function GET(req: Request): Promise<Response> {
  if (!storageReady()) return json({ error: 'storage-not-configured' }, 503);
  const code = (new URL(req.url).searchParams.get('code') || '').toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'bad-code' }, 400);
  const [data] = await redis([['GET', key(code)]]);
  if (!data) return json({ error: 'not-found' }, 404);
  return new Response(String(data), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
