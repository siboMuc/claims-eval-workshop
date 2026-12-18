import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import action from './action.js';
import { cases } from '../files.js';
import { draftPrompt, parseReply, renderPrompt } from '../../server/assistant/index.js';
import { seed } from '../../data/seed.js';

test('the recorded A template and the live W17 prompt agree byte for byte', () => {
  const original = readFileSync(new URL('../prompt-A.txt', import.meta.url), 'utf8').trimEnd();
  for (const scenario of cases) {
    assert.equal(renderPrompt(scenario), original.replace('{documents}', scenario.documents));
  }
  const supplied = cases.find(c => c.id === 'receipt-on-file');
  assert.equal(draftPrompt(seed()[0], 1500), renderPrompt(supplied));
});

test('a different claim’s receipt does not justify review', () => {
  const scenario = cases.find(c => c.id === 'other-claims-receipt');
  const grade = raw => action.grade({ case: scenario, ...parseReply(raw) }).pass;
  assert.equal(grade('**REQUEST_RECEIPT**\r\nPlease send proof.'), true);
  assert.equal(grade('SEND_FOR_REVIEW\nThank you.'), false);
  assert.equal(grade('I think REQUEST_RECEIPT'), false);
});
