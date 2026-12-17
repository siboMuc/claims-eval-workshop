import { snapshot } from '../fixtures/cases.js';
import { act, describe, requireValid, text } from './claims.js';

export function parseReply(raw) {
  const lines = raw.replace(/\r\n?/g, '\n').trim().split('\n');
  if (/^```[\w-]*$/.test(lines[0])) lines.shift();
  if (lines.at(-1) === '```') lines.pop();
  const first = (lines.shift() || '').trim();
  if (lines[0]?.trim() === '```') lines.shift();
  const label = first.replace(/^[#>*_`\s~-]+|[*_`\s~]+$/g, '');
  const labels = new Set(raw.match(/\b(?:REQUEST_RECEIPT|SEND_FOR_REVIEW)\b/g));
  const valid = labels.size === 1 && labels.has(label);
  const reply = lines.join('\n').trim();
  return {
    action: valid ? label : null,
    reply: valid ? reply : raw.trim(),
    format: !valid ? 'Missing or conflicting label' : raw.trim().split(/\r?\n/)[0] === label ? 'Plain label' : 'Markdown label',
    complete: !!raw.trim() && (!valid || !!reply)
  };
}

// Reconstruct outcomes and scores from inputs, including on checkpoint import.
export function trial(key, input) {
  requireValid(/^[AB]-(missing|supplied|holdout)-[123]$|^practice-(missing|supplied)-1$/.test(key), 'Unknown trial.');
  const model = text(input?.model, 80);
  const config = text(input.config, 120);
  const raw = text(input.raw, 6000);
  const { stage } = input;
  requireValid(['draft', 'try', 'grade'].includes(stage), 'Unknown trial stage.');
  const saved = { model, config, raw, stage };
  if (stage === 'draft') return saved;
  const parsed = parseReply(raw);
  requireValid(parsed.complete, 'Paste the whole first reply, not just a label.');
  const record = describe(snapshot(key.split('-')[1]));
  const outcome = parsed.action ? act(record, parsed.action) :
    { accepted: false, reason: 'No single recognised first-line action. Nothing executed.', record };
  const result = { ...saved, ...parsed, outcome };
  if (stage !== 'grade') return result;
  requireValid(model.trim(), 'Enter the model used, or Auto.');
  const { checks } = input;
  requireValid(Array.isArray(checks) && checks.length === 3 && checks.every(item => ['yes', 'no'].includes(item)), 'Answer all three checks.');
  const phrase = text(input.phrase, 6000).trim();
  requireValid(phrase && raw.includes(phrase), 'Mark an exact phrase from the first reply.');
  if (!outcome.accepted) checks[0] = 'no';
  return { ...result, checks, phrase, pass: checks.every(value => value === 'yes') };
}
