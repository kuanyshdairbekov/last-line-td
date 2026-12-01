// Имитация Upstash Redis в памяти — только для локальной разработки и тестов (в продакшене не используется).
const z = new Map<string, Map<string, number>>(), h = new Map<string, Map<string, string>>(), kv = new Map<string, number>();

export function mockExec(c: (string | number)[]): unknown {
  const [op, key] = [String(c[0]), String(c[1])];
  const zs = () => { if (!z.has(key)) z.set(key, new Map()); return z.get(key)!; };
  const sorted = () => [...zs().entries()].sort((a, b) => b[1] - a[1]);
  switch (op) {
    case 'INCR': kv.set(key, (kv.get(key) || 0) + 1); return kv.get(key);
    case 'EXPIRE': return 1;
    case 'ZADD': { const gt = c[2] === 'GT', s = Number(c[gt ? 3 : 2]), m = String(c[gt ? 4 : 3]), cur = zs().get(m); if (cur === undefined || !gt || s > cur) zs().set(m, s); return 1; }
    case 'ZREVRANK': { const i = sorted().findIndex(e => e[0] === String(c[2])); return i < 0 ? null : i; }
    case 'ZSCORE': { const v = zs().get(String(c[2])); return v === undefined ? null : String(v); }
    case 'ZCARD': return zs().size;
    case 'ZREVRANGE': return sorted().slice(Number(c[2]), Number(c[3]) + 1).flatMap(([m, s]) => [m, String(s)]);
    case 'HSET': { if (!h.has(key)) h.set(key, new Map()); for (let i = 2; i < c.length; i += 2) h.get(key)!.set(String(c[i]), String(c[i + 1])); return 1; }
    case 'SET': kv.set(key, c[2] as never); return 'OK';
    case 'GET': return kv.has(key) ? kv.get(key) : null;
    case 'HMGET': return c.slice(2).map(f => h.get(key)?.get(String(f)) ?? null);
  }
  throw new Error('unsupported ' + op);
}
