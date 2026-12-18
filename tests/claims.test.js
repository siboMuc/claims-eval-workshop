import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../data/seed.js';
import { update } from '../server/claims/index.js';
import { nextAction } from '../server/claims/next-action.js';
import { receiptFor } from '../server/documents/index.js';
import { benefit } from '../server/benefits/index.js';

test('a booking and a receipt belonging to a different claim are insufficient', () => {
  const [, other, booking] = seed();
  booking.documents.push(receiptFor(other));
  assert.equal(nextAction(booking), 'REQUEST_RECEIPT');
  assert.throws(() => update(booking, 'SEND_FOR_REVIEW'), /paid receipt/);
  update(booking, 'SAVE_REMINDER');
  assert.equal(booking.status, 'Submitted');
  assert.equal(booking.reminder, true);
});

test('request, receive evidence and route a claim once', () => {
  const claim = seed().find(c => c.id === 'W19');
  update(claim, 'REQUEST_RECEIPT');
  assert.equal(claim.status, 'Awaiting receipt');
  update(claim, 'ATTACH_RECEIPT');
  assert.equal(nextAction(claim), 'SEND_FOR_REVIEW');
  assert.throws(() => update(claim, 'ATTACH_RECEIPT'), /already/);
  update(claim, 'SEND_FOR_REVIEW');
  assert.equal(nextAction(claim), null);
  assert.equal(claim.status, 'In review');
});

test('the annual benefit is shared within a member and year only', () => {
  const claims = seed();
  const first = claims.find(c => c.id === 'W21');
  const second = claims.find(c => c.id === 'W22');
  assert.equal(benefit(second, claims).remaining, 4000);
  Object.assign(first, { status: 'Approved', payout: 3000 });
  assert.equal(benefit(second, claims).remaining, 1000);
  assert.equal(benefit(claims[0], claims).remaining, 1500);
  assert.equal(benefit({ ...second, year: 2027 }, claims).remaining, 10000);
});
