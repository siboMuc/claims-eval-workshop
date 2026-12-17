import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Invalid, requireValid } from './claims.js';
import { workshop } from './workshop.js';

const port = Number(process.env.PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Set PORT to a number from 1 to 65535.');
  process.exit(1);
}
const host = `127.0.0.1:${port}`;
const state = workshop(fileURLToPath(new URL('../.workshop/', import.meta.url)));
const assets = new Set(['index.html', 'style.css', 'app.js', 'lab.js', 'eval.js', 'cards.js', 'examples.js', 'cases.js']);

async function readBody(req) {
  requireValid(req.headers.origin === undefined || req.headers.origin === `http://${host}`, 'Use the printed local URL.');
  requireValid(req.headers['content-type'] === 'application/json', 'Expected JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    requireValid(size <= 1_100_000, 'Input too large.');
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Invalid('Could not read JSON.');
  }
  requireValid(body && typeof body === 'object' && !Array.isArray(body));
  return body;
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    requireValid(req.headers.host === host, 'Use the printed local URL.');
    const path = req.url.slice(1) || 'index.html';
    if (req.method === 'GET' && assets.has(path)) {
      const directory = path === 'cases.js' ? 'fixtures' : 'client';
      const content = readFileSync(new URL(`../${directory}/${path}`, import.meta.url));
      const type = path.endsWith('.html') ? 'html' : path.endsWith('.css') ? 'css' : 'javascript';
      res.setHeader('Content-Type', `text/${type}; charset=utf-8`);
      res.end(content);
    } else if (req.method === 'GET' && path === 'favicon.ico') {
      res.writeHead(204).end();
    } else if (req.method === 'GET' && path === 'api/state') {
      res.end(JSON.stringify(state.current()));
    } else if (req.method === 'GET' && path === 'api/checkpoint') {
      res.setHeader('Content-Disposition', 'attachment; filename="claims-checkpoint.json"');
      res.end(JSON.stringify(state.checkpoint()));
    } else if (req.method === 'POST' && path.startsWith('api/')) {
      res.end(JSON.stringify(state.update(path.slice(4), await readBody(req))));
    } else {
      res.writeHead(404).end('{"error":"Not found."}');
    }
  } catch (error) {
    const invalid = error instanceof Invalid;
    if (!invalid) console.error('Workshop operation failed:', error.code ?? error.name);
    res.writeHead(invalid ? 400 : 500).end(JSON.stringify({
      error: invalid ? error.message : 'Could not read or save local data. Check folder permissions and disk space.'
    }));
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Stop the other server or set PORT to another number.` : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log(`Claims desk · http://${host}/`));
