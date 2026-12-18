import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createDesk } from '../server/index.js';

async function desk(t) {
  const server = createDesk().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}/api/`;
  return async (path, data, status = 200) => {
    const res = await fetch(origin + path, data && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    assert.equal(res.status, status);
    return res.json();
  };
}

test('inbox, claim details, receipt attachment and reset', async t => {
  const api = await desk(t);
  const initial = await api('claims');
  assert.equal(initial.length, 7);
  await api('claims/W99', undefined, 404);
  const claim = await api('claims/W19/actions', { action: 'ATTACH_RECEIPT' });
  assert.equal(claim.hasReceipt, true);
  assert.equal(claim.nextAction, 'SEND_FOR_REVIEW');
  await api('claims/W19/actions', { action: 'REQUEST_RECEIPT' }, 400);
  assert.deepEqual(await api('claims/W19'), claim);
  await api('reset', {});
  assert.deepEqual(await api('claims'), initial);
});

test('routing and approval move a claim from reviewer queue to decisions', async t => {
  const api = await desk(t);
  const inReview = await api('claims/W20/actions', { action: 'SEND_FOR_REVIEW' });
  assert.equal(inReview.status, 'In review');
  assert.equal(inReview.reviewable, true);
  const decided = await api('claims/W20/decision', { decision: 'Approved' });
  assert.equal(decided.reviewable, false);
  assert.equal(decided.payout, 3200);
  assert.equal(decided.benefit.remaining, 3200);
  await api('claims/W20/decision', { decision: 'Rejected', reason: 'Duplicate' }, 400);
  assert.deepEqual(await api('claims/W20'), decided);
});
