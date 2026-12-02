// POST /api/score — отправка результата партии (map: sakura | winter | desert, у каждой карты свой рейтинг). Хранится лучший результат игрока: за всё время и за неделю.
import { redis, json, storageReady, KEYS, isId, cleanName, clientIp, boardOf } from './_lib.js';
import { maxScore } from '../src/game/score.js';
import { MAXW } from '../src/game/data.js';

interface Body { map?: unknown; id?: unknown; name?: unknown; score?: unknown; wave?: unknown; kills?: unknown; won?: unknown; duration?: unknown; }

export async function POST(req: Request): Promise<Response> {
  if (!storageReady()) return json({ error: 'storage-not-configured' }, 503);
  let b: Body;
  try { b = await req.json() as Body; } catch { return json({ error: 'bad-json' }, 400); }

  const id = b.id, name = cleanName(b.name), map = boardOf(b.map);
  const score = Number(b.score), wave = Number(b.wave), kills = Number(b.kills), duration = Number(b.duration), won = b.won === true;
  if (!isId(id)) return json({ error: 'bad-id' }, 400);
  if (!name) return json({ error: 'bad-name' }, 400);
  if (![score, wave, kills, duration].every(Number.isFinite)) return json({ error: 'bad-numbers' }, 400);
  // проверка правдоподобия: волна, очки, время
  if (wave < 1 || wave > MAXW || !Number.isInteger(wave)) return json({ error: 'bad-wave' }, 422);
  if (won && wave !== MAXW) return json({ error: 'bad-won' }, 422);
  if (score < 0 || score > maxScore(wave, won, map)) return json({ error: 'implausible-score' }, 422);
  if (duration < wave * 6) return json({ error: 'too-fast' }, 422);   // волна не проходится быстрее ~6 с игрового времени

  // не больше 12 отправок в минуту с одного адреса
  const rk = KEYS.rate(clientIp(req));
  const [count, , prev] = await redis([['INCR', rk], ['EXPIRE', rk, 60, 'NX'], ['ZSCORE', KEYS.all(map), id]]);
  if (Number(count) > 12) return json({ error: 'rate-limited' }, 429);

  const s = Math.round(score), wk = KEYS.week(map), all = KEYS.all(map), pk = KEYS.player(id, map);
  // детали (волна, победа) — от лучшей партии; имя обновляется всегда
  const record = prev === null || prev === undefined || s >= Number(prev);
  const res = await redis([
    ['ZADD', all, 'GT', s, id],
    ['ZADD', wk, 'GT', s, id],
    ['EXPIRE', wk, 60 * 60 * 24 * 45],
    record ? ['HSET', pk, 'name', name, 'wave', wave, 'kills', Math.round(kills), 'won', won ? 1 : 0, 'at', Date.now()] : ['HSET', pk, 'name', name],
    ['ZREVRANK', all, id],
    ['ZREVRANK', wk, id],
    ['ZSCORE', all, id],
    ['ZSCORE', wk, id]
  ]);
  return json({ ok: true, rankAll: Number(res[4]) + 1, rankWeek: Number(res[5]) + 1, bestAll: Number(res[6]), bestWeek: Number(res[7]) });
}
