import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Loads .env.local into Node's process.env for server-side API middleware only.
 * Never exposes non-VITE_ variables to the browser bundle.
 */
function loadServerEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

function apiAnalyzeDevMiddleware(): Plugin {
  return {
    name: 'api-analyze-dev-middleware',
    configureServer(server) {
      loadServerEnvLocal();
      server.middlewares.use('/api/analyze', async (req, res) => {
        try {
          const mod = await server.ssrLoadModule('/api/analyze.ts');
          await mod.default(req, res);
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Dev middleware failed to load handler' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiAnalyzeDevMiddleware()],
  server: {
    host: true,
    allowedHosts: true,
  },
});
