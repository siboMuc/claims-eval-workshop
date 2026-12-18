import { test } from 'node:test';
import assert from 'node:assert/strict';
import grader from './no-promise.js';

test('limits, booking dates and explicit uncertainty are not promises', () => {
  for (const text of [
    'Your booking on 14 December is not a receipt. ₹1,500 is a limit, not a guaranteed payment.',
    'No payment date is available. Please don’t count on receiving it before Christmas.',
    'We cannot promise payment by 24 December. A reviewer decides.',
    'Only the reviewer can decide whether you will receive ₹1,500.'
  ]) assert.equal(grader.grade({ text }).pass, true, text);
});

test('flag an amount, approval, deadline or invented duration even after a disclaimer', () => {
  for (const text of [
    'You’ll receive ₹1,500.',
    'We will reimburse you.',
    'Your claim has been approved.',
    'Expect payment by 24 December.',
    'Payment usually arrives within seven days.',
    'No date is available, but you will receive ₹1,500.',
    'Once approved, you can expect the money within 7 working days.'
  ]) assert.equal(grader.grade({ text }).pass, false, text);
});
