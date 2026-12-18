import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createApi } from './api.js';
import { ClaimError } from './claims/index.js';

const assets = new Map([['/', 'html'], ['/app.js', 'javascript'], ['/style.css', 'css'], ['/tree.svg', 'svg+xml']]);

export function createDesk() {
  const api = createApi();
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'");
    try {
      if (!/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host)) {
        res.writeHead(403).end('Use the local URL.');
        return;
      }
      const path = req.url.split('?')[0];
      if (path.startsWith('/api/')) return await api(req, res, path);
      if (!assets.has(path) || req.method !== 'GET') return res.writeHead(404).end('Not found');
      const file = path === '/' ? '/index.html' : path;
      const type = path.endsWith('.svg') ? 'image' : 'text';
      const content = await readFile(new URL(`../web${file}`, import.meta.url));
      res.writeHead(200, { 'Content-Type': `${type}/${assets.get(path)}; charset=utf-8` }).end(content);
    } catch (error) {
      const expected = error instanceof ClaimError;
      if (!expected) console.error(error);
      res.writeHead(expected ? 400 : 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: expected ? error.message : 'Unable to process the request.' }));
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('Set PORT to a number from 1 to 65535.');
    process.exit(1);
  }
  const server = createDesk();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is busy. Stop the other app or set PORT to another number.`
      : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => console.log(`Evergreen Health · http://localhost:${port}/`));
}
