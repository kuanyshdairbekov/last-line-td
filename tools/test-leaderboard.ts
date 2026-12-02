// Локальная проверка функций лидерборда на имитации Upstash Redis (без сети).
// Запуск: npx tsx tools/test-leaderboard.ts
process.env.KV_REST_API_URL = 'https://mock.upstash';
process.env.KV_REST_API_TOKEN = 'test';

import { mockExec as exec } from '../api/_mock';
globalThis.fetch = (async (_u: string, init: RequestInit) => {
  const cmds = JSON.parse(String(init.body)) as (string | number)[][];
  return new Response(JSON.stringify(cmds.map(c => ({ result: exec(c) }))));
}) as typeof fetch;

const { POST } = await import('../api/score');
const { GET } = await import('../api/leaderboard');
const post = async (body: object, ip = '1.1.1.1') => { const r = await POST(new Request('https://x/api/score', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': ip } })); return [r.status, await r.json()]; };

let ok = true;
const check = (name: string, cond: boolean, info?: unknown) => { console.log(`${cond ? 'OK ' : 'FAIL'} ${name}`, cond ? '' : JSON.stringify(info)); ok &&= cond; };

const a = { id: 'aaaaaaaa-1111', name: 'Куаныш', score: 5000, wave: 10, kills: 200, won: false, duration: 300 };
let [s, r] = await post(a); check('первая отправка', s === 200 && r.rankAll === 1, r);
[s, r] = await post({ ...a, id: 'bbbbbbbb-2222', name: 'Medina', score: 8000 }); check('второй игрок выше', s === 200 && r.rankAll === 1, r);
[s, r] = await post({ ...a, score: 3000 }); check('худший результат не затирает лучший', s === 200 && r.bestAll === 5000 && r.rankAll === 2, r);
[s, r] = await post({ ...a, score: 9_999_999 }); check('неправдоподобные очки отклонены', s === 422 && r.error === 'implausible-score', r);
[s, r] = await post({ ...a, duration: 5 }); check('слишком быстрая партия отклонена', s === 422, r);
[s, r] = await post({ ...a, won: true }); check('победа не на 30-й волне отклонена', s === 422, r);
[s, r] = await post({ ...a, name: '<b>' }); check('плохое имя отклонено', s === 400, r);
for (let i = 0; i < 12; i++) await post(a, '9.9.9.9');
[s, r] = await post(a, '9.9.9.9'); check('ограничение частоты', s === 429, r);

const lb = await (await GET(new Request('https://x/api/leaderboard?period=all&id=aaaaaaaa-1111'))).json() as { top: { name: string; score: number; me: boolean }[]; me: { rank: number } };
check('топ упорядочен', lb.top.length === 2 && lb.top[0].name === 'Medina' && lb.top[1].me, lb);
check('место игрока', lb.me?.rank === 2, lb.me);
const wk = await (await GET(new Request('https://x/api/leaderboard?period=week'))).json() as { top: unknown[] };
check('недельная таблица', wk.top.length === 2, wk);
// у зимней карты свой рейтинг
[s, r] = await post({ ...a, id: 'cccccccc-3333', name: 'Зима', map: 'winter', score: 4000 }, '2.2.2.2'); check('зимний результат принят', s === 200 && r.rankAll === 1, r);
const wl = await (await GET(new Request('https://x/api/leaderboard?map=winter&period=all'))).json() as { top: { name: string }[] };
check('зимний рейтинг отдельно', wl.top.length === 1 && wl.top[0].name === 'Зима', wl);
const sl = await (await GET(new Request('https://x/api/leaderboard?period=all'))).json() as { top: unknown[] };
check('рейтинг сакуры не смешан с зимним', sl.top.length === 2, sl);
// и у пустынной — тоже
[s, r] = await post({ ...a, id: 'dddddddd-4444', name: 'Пустыня', map: 'desert', score: 3000 }, '3.3.3.3'); check('пустынный результат принят', s === 200 && r.rankAll === 1, r);
const dl = await (await GET(new Request('https://x/api/leaderboard?map=desert&period=all'))).json() as { top: { name: string }[] };
check('пустынный рейтинг отдельно', dl.top.length === 1 && dl.top[0].name === 'Пустыня', dl);
console.log(ok ? '\nВсе проверки пройдены' : '\nЕсть ошибки'); process.exit(ok ? 0 : 1);
