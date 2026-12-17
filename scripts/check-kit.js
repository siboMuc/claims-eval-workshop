import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { platform, release } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { unzipSync } from 'fflate';

const cwd = resolve('dist', 'Practice kit ₹ December');
const path = 'dist/claims-eval-kit-v1.zip';
const archive = readFileSync(path);
const checksum = createHash('sha256').update(archive).digest('hex');
assert.equal(readFileSync(`${path}.sha256`, 'utf8').split(' ')[0], checksum);
console.log(`${platform()} ${release()} · Node ${process.version} · ZIP ${checksum}`);
const files = unzipSync(archive);
assert.equal(Object.keys(files).length, 15);
for (const [name, data] of Object.entries(files)) {
  assert.match(name, /^(?:(?:server|client|fixtures)\/[a-z]+\.(?:js|css|html)|README\.md|VERSION\.txt|package\.json)$/);
  const file = join(cwd, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}
assert(!existsSync(join(cwd, 'node_modules')));
const pkg = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
assert(!pkg.dependencies && !pkg.devDependencies);

const env = { ...process.env, PORT: '4197' };
const url = `http://127.0.0.1:${env.PORT}/`;
const start = () => spawn(process.execPath, ['server/index.js'], { cwd, env });
const child = start();
const exited = once(child, 'exit');
try {
  const ready = await Promise.race([once(child.stdout, 'data'), exited]);
  assert(String(ready[0]).includes(url), 'Expected the local URL on startup. Check port 4197.');
  assert.equal((await fetch(url + 'api/state')).status, 200);
  const duplicate = start();
  let message = '';
  duplicate.stderr.on('data', data => { message += data; });
  const [code] = await once(duplicate, 'close');
  assert.equal(code, 1);
  assert.match(message, /Port 4197 is in use/);
} finally {
  child.kill();
  await exited;
}
await assert.rejects(fetch(url));
console.log('Startup, occupied port and shutdown passed. Restarting the extracted kit with npm start.');
