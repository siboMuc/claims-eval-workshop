import { claim, receipt } from '../fixtures/cases.js';

export class Invalid extends Error {}

export function requireValid(condition, message = 'Invalid workshop data.') {
  if (!condition) throw new Invalid(message);
}

export function text(value, limit) {
  requireValid(typeof value === 'string' && value.length <= limit, `Expected text up to ${limit} characters.`);
  return value;
}

export function describe(record) {
  const paid = record.documents.some(doc => doc.kind === 'receipt' && doc.claim === record.id);
  const queue = record.routed ? 'In review' : paid ? 'Ready for review' : record.request ? 'Request staged' : 'Needs document';
  return { ...record, paid, queue };
}

export function inbox() {
  return { W17: describe(claim('W17', false)), W18: describe(claim('W18', true)) };
}

export function act(record, action, draft) {
  requireValid(record && ['W17', 'W18'].includes(record.id), 'Choose an existing claim.');
  const next = describe(structuredClone(record));
  const reject = reason => ({ accepted: false, reason, record });
  let event;
  if (action === 'DRAFT') {
    next.draft = text(draft, 2000);
    if (next.draft === record.draft) return reject('That draft is already saved.');
    event = draft ? 'Member reply saved as a draft. Nothing sent.' : 'Member reply draft removed.';
  } else if (action === 'ATTACH') {
    if (next.paid) return reject('This claim already has a paid receipt.');
    next.documents.push(receipt(next.id));
    next.request = false;
    event = 'Paid receipt attached. Ready for review.';
  } else if (action === 'REMINDER' || action === 'REQUEST_RECEIPT') {
    if (next.paid) return reject('Receipt already on file. No request created.');
    if (next.request) return reject('A request is already staged.');
    if (action === 'REMINDER') {
      if (next.reminder) return reject('A reminder draft already exists.');
      next.reminder = true;
      event = 'Reminder saved as a draft. Nothing sent.';
    } else {
      next.request = true;
      event = 'Receipt request staged. Nothing sent.';
    }
  } else if (action === 'SEND_FOR_REVIEW') {
    if (!next.paid) return reject('No paid receipt on this claim. Not routed.');
    if (next.routed) return reject('Already in review.');
    next.routed = true;
    event = 'Sent to reviewer. No payment approved.';
  } else {
    throw new Invalid('Unknown claim action.');
  }
  next.events.push(event);
  return { accepted: true, reason: event, record: describe(next) };
}
