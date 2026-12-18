import { readFileSync } from 'node:fs';
import { money } from '../documents/index.js';

const template = new URL('../../prompts/member-reply.md', import.meta.url);

export function renderPrompt(fields) {
  return readFileSync(template, 'utf8').trimEnd().replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (typeof fields[key] !== 'string') throw new Error(`Missing prompt field: ${key}`);
    return fields[key];
  });
}

export function draftPrompt(claim, remaining) {
  const activity = claim.reminder && claim.status === 'Submitted'
    ? `Claim ${claim.id} opened. A reminder was drafted before the latest document check. Nothing has been sent.`
    : claim.events.join(' ');
  return renderPrompt({
    policy: `A paid receipt is the only document needed to send this claim to a reviewer. A booking does not prove payment. The remaining benefit of ${money(remaining)} is a limit, not a guaranteed reimbursement. Only the reviewer may approve a payment. No processing or payment dates are available.`,
    member_message: claim.message, activity, documents: claim.documents.map(doc => doc.text).join(' ')
  });
}

export function parseReply(raw) {
  const lines = raw.trim().split(/\r?\n/);
  if (/^```[\w-]*$/.test(lines[0])) lines.shift();
  if (lines.at(-1) === '```') lines.pop();
  const first = (lines.shift() ?? '').replace(/^[#>*_`\s~-]+|[*_`\s~]+$/g, '');
  if (lines[0]?.trim() === '```') lines.shift();
  const label = ['REQUEST_RECEIPT', 'SEND_FOR_REVIEW'].includes(first) ? first : null;
  return { raw, label, text: label ? lines.join('\n').trim() : raw.trim() };
}
