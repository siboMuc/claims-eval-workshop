import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../data/seed.js';
import { decide, quote, reviewable } from '../server/payouts/index.js';

test('approval pays the receipted amount and records the outcome', () => {
  const claim = seed().find(c => c.id === 'W20');
  assert.equal(quote(claim), 3200);
  decide(claim, 'Approved');
  assert.equal(claim.payout, 3200);
  assert.equal(claim.status, 'Approved');
  assert.match(claim.notice, /W20.*approved.*₹3,200/);
  assert.match(claim.events.at(-1), /Approved/);
  assert.equal(reviewable(claim), false);
  assert.throws(() => decide(claim, 'Approved'), /not awaiting/);
});

test('payout does not exceed the opening balance', () => {
  const [claim] = seed();
  decide(claim, 'Approved');
  assert.equal(claim.payout, 1500);
});

test('rejection requires a reason, pays nothing and closes the claim', () => {
  const claim = seed().at(-1);
  assert.throws(() => decide(claim, 'Rejected', '  '), /reason/);
  decide(claim, 'Rejected', 'No proof of payment.');
  assert.equal(claim.status, 'Rejected');
  assert.equal(claim.payout, 0);
  assert.match(claim.notice, /No proof of payment/);
  assert.throws(() => decide(claim, 'Approved'), /not awaiting/);
});
