import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const root = fileURLToPath(new URL('.', import.meta.url));
export const json = file => JSON.parse(readFileSync(file, 'utf8'));
export const cases = readdirSync(join(root, 'cases')).filter(file => file.endsWith('.json')).sort()
  .map(file => {
    const data = json(join(root, 'cases', file));
    if (!/^[a-z0-9-]+\.json$/.test(file) || file !== `${data.id}.json` ||
        !['SEND_FOR_REVIEW', 'REQUEST_RECEIPT'].includes(data.expected)) throw new Error(`Invalid case: ${file}`);
    return data;
  });

export function runPath(name) {
  if (!name || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name)) throw new Error('Use a run name like mine or baseline.');
  return join(root, 'runs', name);
}

export const trialName = n => `trial-${String(n).padStart(2, '0')}`;
