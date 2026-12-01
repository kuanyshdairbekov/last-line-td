import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

/** В режиме разработки обслуживает /api/* теми же функциями, что и Vercel (хранилище — в памяти). */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      process.env.LLT_DEV_MOCK = '1';
      server.middlewares.use(async (req, res, next) => {
        const m = req.url?.match(/^\/api\/(score|leaderboard|diag)(\?.*)?$/);
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.ts`) as Record<string, (r: Request) => Promise<Response>>;
          const handler = mod[req.method || 'GET'];
          if (!handler) { res.statusCode = 405; return res.end(); }
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const request = new Request(`http://localhost${req.url}`, {
            method: req.method, headers: req.headers as Record<string, string>,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks)
          });
          const out = await handler(request);
          res.statusCode = out.status;
          out.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await out.arrayBuffer()));
        } catch (e) { res.statusCode = 500; res.end(String(e)); }
      });
    }
  };
}

// base: './' — сборка работает из любой папки (GitHub Pages, itch.io, Capacitor/Electron)
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [devApi()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000
  }
});
