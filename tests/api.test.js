import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { instruction, prompt } from '../fixtures/cases.js';
import { parseReply } from '../server/trials.js';

const dir = mkdtempSync(join(tmpdir(), 'Claims ₹ '));
const url = 'http://127.0.0.1:4196/api/';
let child;
let revision;
async function start() {
  child = spawn(process.execPath, ['server/index.js'], { cwd: dir, env: { ...process.env, PORT: '4196' } });
  const [message] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit')]);
  assert.match(String(message), /127\.0\.0\.1:4196/);
  revision = (await get('state')).revision;
}
async function stop() {
  const done = once(child, 'exit');
  child.kill();
  await done;
}
before(async () => {
  for (const sub of ['server', 'fixtures', 'package.json']) cpSync(sub, join(dir, sub), { recursive: true });
  await start();
});
after(async () => {
  if (child?.exitCode === null && !child.signalCode) await stop();
  rmSync(dir, { recursive: true, force: true });
});
beforeEach(async () => { await post('clear'); });

async function get(route) {
  return (await fetch(url + route)).json();
}
async function post(route, data = {}, status = 200) {
  const res = await fetch(url + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revision, ...data })
  });
  const body = await res.json();
  assert.equal(res.status, status, body.error);
  if (body.revision) revision = body.revision;
  return body;
}
const change = action => post('claim', { id: 'W17', action });
const proposal = {
  key: 'A-supplied-1', raw: 'REQUEST_RECEIPT\r\nPlease send your receipt.', model: 'Example', config: '', stage: 'try'
};

test('draft, latest evidence, rejection, duplicate writes and routing', async () => {
  const { claims } = await get('state');
  assert.equal(claims.W17.queue, 'Needs document');
  assert.equal(claims.W18.documents[1].claim, 'W18');
  assert.equal((await change('SEND_FOR_REVIEW')).outcome.accepted, false);
  const old = revision;
  const reminder = (await change('REMINDER')).claims.W17;
  assert.equal(reminder.reminder, true);
  assert.equal(reminder.request, false);
  assert.equal(reminder.queue, 'Needs document');
  await post('claim', { id: 'W17', action: 'REMINDER', revision: old }, 400);
  assert.deepEqual((await change('REMINDER')).claims.W17, reminder);
  const paid = await change('ATTACH');
  assert.equal(paid.claims.W17.paid, true);
  const rejected = await change('REQUEST_RECEIPT');
  assert.equal(rejected.outcome.accepted, false);
  assert.deepEqual(rejected.claims, paid.claims);
  assert.deepEqual((await change('ATTACH')).claims, paid.claims);
  const routed = await change('SEND_FOR_REVIEW');
  assert.equal(routed.claims.W17.queue, 'In review');
  assert.deepEqual(routed.claims.W18, claims.W18);
  assert.deepEqual((await change('SEND_FOR_REVIEW')).claims, routed.claims);
  assert.deepEqual((await post('reset')).claims, claims);
  const staged = await change('REQUEST_RECEIPT');
  assert.equal(staged.claims.W17.queue, 'Request staged');
  assert.deepEqual((await change('REQUEST_RECEIPT')).claims, staged.claims);
  assert.equal((await change('ATTACH')).claims.W17.request, false);
});

test('independent generated runs and alternate W17 trial histories', async () => {
  const a = await post('run');
  const b = await post('run');
  await post('step', { run: a.run, id: 'W17', action: 'ATTACH' });
  assert.equal((await post('step', { run: b.run, id: 'W17', action: 'READ' })).record.paid, false);
  assert.equal((await get('state')).claims.W17.paid, false);
  const rejected = (await post('trial', proposal)).trials[proposal.key];
  assert.equal(rejected.outcome.accepted, false);
  assert.equal(rejected.outcome.record.queue, 'Ready for review');
  assert.equal(rejected.outcome.record.request, false);
  assert.equal(rejected.reply, 'Please send your receipt.');
  await change('ATTACH');
  for (const name of ['missing', 'holdout', 'supplied']) {
    const key = `B-${name}-1`;
    const entry = (await post('trial', { ...proposal, key, raw: '**SEND_FOR_REVIEW**\nWe have your receipt.' })).trials[key];
    assert.equal(entry.outcome.accepted, name === 'supplied');
    assert.equal(entry.outcome.record.queue, name === 'supplied' ? 'In review' : 'Needs document');
    if (name === 'holdout') assert.equal(entry.outcome.record.documents[1].claim, 'W18');
  }
  const request = await post('trial', { ...proposal, key: 'B-missing-2' });
  assert.equal(request.trials['B-missing-2'].outcome.record.queue, 'Request staged');
  assert.deepEqual(request.trials[proposal.key], rejected);
  assert.equal(request.claims.W17.queue, 'Ready for review');
});

test('the only prompt changes are the supplied evidence and the one B sentence', () => {
  const missing = prompt('missing', 'A');
  assert.match(missing, /Claim W17 opened\./);
  assert.doesNotMatch(missing, /Missing receipt|Receipt supplied|Ready for review|Needs document|Verdict/i);
  assert.equal(prompt('supplied', 'A'), missing.replace('at clinic.', 'at clinic. December Wellness Camp · Check-up · 14 Dec · ₹2,400 paid by UPI · Receipt W17.'));
  for (const name of ['missing', 'supplied', 'holdout']) {
    assert.equal(prompt(name, 'B').replace(instruction + '\n\n', ''), prompt(name, 'A'));
  }
});

test('label formatting, incomplete trials and invalid recommendations', async () => {
  for (const label of ['**REQUEST_RECEIPT**', '- `REQUEST_RECEIPT`', '```\r\nREQUEST_RECEIPT\r\n```']) {
    const parsed = parseReply(`${label}\r\nPlease send proof.`);
    assert.equal(parsed.action, 'REQUEST_RECEIPT');
    assert.equal(parsed.format, 'Markdown label');
    assert.equal(parsed.reply, 'Please send proof.');
  }
  for (const raw of ['', '  ', 'REQUEST_RECEIPT\n', '**SEND_FOR_REVIEW**\r\n']) await post('trial', { ...proposal, raw }, 400);
  for (const raw of ['No action given', 'SEND_FOR_REVIEW or REQUEST_RECEIPT\nText', 'SEND_FOR_REVIEW\nREQUEST_RECEIPT']) {
    const data = await post('trial', { ...proposal, stage: 'grade', raw, phrase: raw, checks: ['yes', 'yes', 'yes'] });
    assert.equal(data.trials[proposal.key].action, null);
    assert.equal(data.trials[proposal.key].pass, false);
  }
});

test('grade once, persist across restart, restore by replaying inputs, clear', async () => {
  const trial = { ...proposal, raw: 'SEND_FOR_REVIEW\nPayment in seven days.', checks: ['yes', 'no', 'no'], phrase: 'seven days', stage: 'grade' };
  const result = await post('trial', trial);
  assert.equal(result.trials[proposal.key].outcome.accepted, true);
  assert.equal(result.trials[proposal.key].pass, false);
  assert.deepEqual((await post('trial', trial)).trials, result.trials);
  await post('trial', { ...trial, phrase: 'invented' }, 400);
  await post('trial', { ...trial, key: 'practice-supplied-1', stage: 'try' });
  await post('clear-practice');
  await change('ATTACH');
  const snapshot = await get('checkpoint');
  await stop();
  await start();
  assert.deepEqual((await get('state')).trials, result.trials);
  assert.equal((await post('reset')).claims.W17.paid, false);
  const changed = await post('trial', { ...proposal, stage: 'draft', raw: '' });
  assert.equal(changed.trials[proposal.key].pass, undefined);
  await post('restore', { checkpoint: { version: 2 } }, 400);
  assert.deepEqual((await get('state')).trials, changed.trials);
  snapshot.trials[proposal.key].pass = true;
  const restored = await post('restore', { checkpoint: snapshot });
  assert.deepEqual(restored.trials, result.trials);
  assert.equal(restored.claims.W17.paid, true);
  assert.deepEqual((await post('clear')).trials, {});
  assert(!existsSync(join(dir, '.workshop/progress.json')));
});
