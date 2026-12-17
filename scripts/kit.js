import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';

const files = [
  'README.md', 'fixtures/cases.js',
  'client/index.html', 'client/style.css', 'client/app.js', 'client/cards.js',
  'client/lab.js', 'client/eval.js', 'client/examples.js',
  'server/index.js', 'server/workshop.js', 'server/claims.js', 'server/trials.js'
];
const { name, version, engines, scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const participant = { name, version, private: true, type: 'module', engines, scripts: { start: scripts.start } };
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const revision = git('status', '--porcelain', '--', ...files, 'package.json', 'scripts/kit.js') ?
  'development' : git('rev-parse', 'HEAD');
const entries = Object.fromEntries(files.map(path => [path, readFileSync(path)]));
entries['package.json'] = strToU8(JSON.stringify(participant, null, 2) + '\n');
entries['VERSION.txt'] = strToU8(`Claims desk ${version}\nSource: ${revision}\n`);
const zip = zipSync(entries, { level: 9, mtime: new Date(2026, 0, 1) });
const checksum = createHash('sha256').update(zip).digest('hex');
const filename = 'claims-eval-kit-v1.zip';
mkdirSync('dist', { recursive: true });
writeFileSync(`dist/${filename}`, zip);
writeFileSync(`dist/${filename}.sha256`, `${checksum}  ${filename}\n`);
console.log(`v${version} · ${revision}\n${checksum}  dist/${filename}`);
