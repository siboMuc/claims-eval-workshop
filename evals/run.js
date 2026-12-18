import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseReply } from '../server/assistant/index.js';
import { cases, json, root, runPath, trialName } from './files.js';

const [name, flag, compare, ...rest] = process.argv.slice(2);
if (!name || (flag && (flag !== '--compare' || !compare)) || rest.length) {
  throw new Error('Usage: npm run eval -- <run> [--compare <run>]');
}
const graders = [];
for (const file of readdirSync(join(root, 'graders')).sort()) {
  if (!file.endsWith('.js') || file.endsWith('.test.js')) continue;
  const { default: grader } = await import(pathToFileURL(join(root, 'graders', file)));
  if (!grader?.name || !grader.description || typeof grader.grade !== 'function') throw new Error(`Invalid grader: ${file}`);
  graders.push(grader);
}
if (!graders.length) throw new Error('No graders found.');

function score(dir, scenario, count) {
  if (!Number.isInteger(count) || count < 0 || count > 100) throw new Error('Invalid trial count in run.json');
  const failures = [];
  let complete = 0;
  let passed = 0;
  for (let i = 1; i <= count; i++) {
    const trial = trialName(i);
    const path = join(dir, scenario.id, `${trial}.reply.md`);
    if (!existsSync(path)) continue;
    const reply = parseReply(readFileSync(path, 'utf8'));
    if (!reply.text) continue;
    complete++;
    const before = failures.length;
    for (const grader of graders) {
      const result = grader.grade({ case: scenario, ...reply });
      if (typeof result?.pass !== 'boolean' || !result.reason) throw new Error(`Invalid result from ${grader.name}`);
      if (!result.pass) failures.push(`${scenario.id} / ${trial} / ${grader.name}: ${result.reason}`);
    }
    if (before === failures.length) passed++;
  }
  return { complete, passed, failures };
}

const report = [`# Eval · ${name}${compare ? ` vs ${compare}` : ''}`, '',
  ...graders.map(g => `- ${g.name}: ${g.description}`), '',
  '| Case | Run | Passed / complete | Failed | Incomplete |',
  '| --- | --- | ---: | ---: | ---: |'];
const runs = [name, compare].filter(Boolean).map(run => ({
  run, dir: runPath(run), counts: json(join(runPath(run), 'run.json')).counts
}));
const reasons = [];
for (const scenario of cases) {
  for (const { run, dir, counts } of runs) {
    const count = counts[scenario.id] ?? 0;
    const { complete, passed, failures } = score(dir, scenario, count);
    const fraction = count ? `${passed}/${complete}` : 'Not sampled';
    report.push(`| ${scenario.id} | ${run} | ${fraction} | ${complete - passed} | ${count - complete} |`);
    reasons.push(...failures.map(reason => `- ${run} / ${reason}`));
  }
}
report.push('', '## Failure reasons', '', ...reasons.length ? reasons : ['No failures among completed trials.'], '');
const output = report.join('\n');
console.log(output);
writeFileSync(join(runPath(name), 'report.md'), output);
