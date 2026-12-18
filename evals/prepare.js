import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderPrompt } from '../server/assistant/index.js';
import { cases, runPath, trialName } from './files.js';

const [name, flag, count, ...rest] = process.argv.slice(2);
const n = flag ? Number(count) : 3;
if (!name || (flag && flag !== '--trials') || !Number.isSafeInteger(n) || n < 1 || n > 100 || rest.length) {
  throw new Error('Usage: npm run eval:prepare -- <new-run> [--trials 1..100]');
}
const dir = runPath(name);
mkdirSync(dir);
const counts = {};
for (const scenario of cases) {
  counts[scenario.id] = n;
  const folder = join(dir, scenario.id);
  mkdirSync(folder);
  const prompt = renderPrompt(scenario);
  for (let i = 1; i <= n; i++) writeFileSync(join(folder, `${trialName(i)}.prompt.md`), prompt);
}
writeFileSync(join(dir, 'run.json'), JSON.stringify({ counts }, null, 2) + '\n');
writeFileSync(join(dir, 'RUN.md'), `# Run ${name}

Give each *.prompt.md file to a separate **fresh sub-agent** with only that prompt text.
Do not share repository files, expectations, other replies or grader results. Use no tools.
Save its entire first response verbatim beside the prompt, replacing .prompt.md with .reply.md.
Example: trial-01.prompt.md → trial-01.reply.md. Do not retry for a better answer.
If sub-agents are unavailable, use a fresh standalone chat per prompt. Leave missing replies blank.
Record model and settings in a source note, without personal information.
Run \`npm run eval -- ${name} --compare baseline\` when ready.
`);
console.log(`Prepared ${cases.length * n} prompts. Follow evals/runs/${name}/RUN.md`);
