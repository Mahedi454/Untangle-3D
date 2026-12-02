import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const modelsDir = path.resolve(root, '..', '..', 'assets', 'kingdom', 'models');
const referencesDir = path.resolve(root, '..', '..', 'assets', 'kingdom', 'references');

/**
 * Dev-server helpers so the browser UI can write straight into the project (a web page cannot write files):
 *   POST /api/save?name=town_hall_lv05.glb   -> assets/kingdom/models/<name>
 *   GET  /models/<name>                      -> serves a file from assets/kingdom/models
 * File names are restricted to simple .glb / .zip names inside that one folder.
 */
function projectFiles() {
  const safe = /^[a-z0-9_]+\.(glb|zip)$/;
  return {
    name: 'kingdom-project-files',
    configureServer(server) {
      server.middlewares.use('/api/save', (req, res) => {
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
        if (req.method !== 'POST' || !safe.test(name)) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'bad request' }));
          return;
        }
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          fs.mkdirSync(modelsDir, { recursive: true });
          const data = Buffer.concat(chunks);
          fs.writeFileSync(path.join(modelsDir, name), data);
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, name, bytes: data.length }));
        });
      });
      server.middlewares.use('/models', (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0]);
        if (!safe.test(name) || !fs.existsSync(path.join(modelsDir, name))) return next();
        res.setHeader('Content-Type', name.endsWith('.glb') ? 'model/gltf-binary' : 'application/zip');
        res.end(fs.readFileSync(path.join(modelsDir, name)));
      });
      // the existing 2D references, shown beside the 3D preview (read-only)
      server.middlewares.use('/assets/kingdom/references', (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0]);
        if (!/^[a-z0-9_]+\.png$/.test(name) || !fs.existsSync(path.join(referencesDir, name))) return next();
        res.setHeader('Content-Type', 'image/png');
        res.end(fs.readFileSync(path.join(referencesDir, name)));
      });
    },
  };
}

export default defineConfig({
  root,
  plugins: [projectFiles()],
  server: { port: 5199, strictPort: true },
});
