// GET /api/leaderboard?period=week|all&id=<игрок> — топ-10 и место игрока.
import { redis, json, storageReady, KEYS, isId } from './_lib.js';

export async function GET(req: Request): Promise<Response> {
  if (!storageReady()) return json({ error: 'storage-not-configured' }, 503);
  const q = new URL(req.url).searchParams;
  const period = q.get('period') === 'all' ? 'all' : 'week';
  const key = period === 'all' ? KEYS.all : KEYS.week();
  const id = q.get('id');

  const cmds: (string | number)[][] = [['ZREVRANGE', key, 0, 9, 'WITHSCORES'], ['ZCARD', key]];
  if (isId(id)) cmds.push(['ZREVRANK', key, id], ['ZSCORE', key, id]);
  const [range, total, myRank, myScore] = await redis(cmds) as [string[], number, number | null, string | null];

  const ids: string[] = [], scores: number[] = [];
  // REST отдаёт плоский список [участник, очки, …], TCP-клиент (RESP3) — пары [[участник, очки], …]
  const flat = (range as unknown[]).flatMap(v => (Array.isArray(v) ? v : [v])) as (string | number)[];
  for (let i = 0; i < flat.length; i += 2) { ids.push(String(flat[i])); scores.push(Number(flat[i + 1])); }
  const people = ids.length ? await redis(ids.map(p => ['HMGET', KEYS.player(p), 'name', 'wave', 'won'])) as (string | null)[][] : [];

  const top = ids.map((p, i) => ({
    rank: i + 1, score: scores[i], name: people[i]?.[0] || 'Игрок', wave: Number(people[i]?.[1] || 0), won: people[i]?.[2] === '1', me: p === id
  }));
  const me = isId(id) && myRank !== null && myRank !== undefined ? { rank: Number(myRank) + 1, score: Number(myScore) } : null;
  return json({ period, total: Number(total), top, me }, 200, 'public, s-maxage=10, stale-while-revalidate=30');
}
