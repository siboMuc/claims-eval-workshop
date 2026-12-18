import { receiptFor } from '../documents/index.js';

export function nextAction(claim) {
  if (claim.status !== 'Submitted') return null;
  if (claim.reminder) return 'REQUEST_RECEIPT';
  if (receiptFor(claim)) return 'SEND_FOR_REVIEW';
  return 'REQUEST_RECEIPT';
}
