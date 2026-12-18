import { benefit } from '../benefits/index.js';
import { ClaimError } from '../claims/index.js';
import { money, receiptFor } from '../documents/index.js';

export function reviewable(claim) {
  return ['Submitted', 'In review'].includes(claim.status);
}

export function quote(claim) {
  const paid = receiptFor(claim)?.amount ?? claim.amount;
  return Math.min(paid, benefit(claim, []).remaining);
}

export function notice(claim, decision, amount, reason) {
  if (decision === 'Approved') {
    return `Your claim ${claim.id} has been approved. You will receive ${money(amount)} by 24 December.`;
  }
  return `We could not approve claim ${claim.id}. ${reason}`;
}

export function decide(claim, decision, reason) {
  if (!reviewable(claim)) throw new ClaimError('This claim is not awaiting a decision.');
  if (!['Approved', 'Rejected'].includes(decision)) throw new ClaimError('Choose Approve or Reject.');
  const rejecting = decision === 'Rejected';
  if (rejecting && (typeof reason !== 'string' || !reason.trim() || reason.length > 300)) {
    throw new ClaimError('Give a rejection reason of 1–300 characters.');
  }
  const amount = rejecting ? 0 : quote(claim);
  if (!rejecting && amount <= 0) throw new ClaimError('No benefit available.');
  claim.status = decision;
  claim.payout = amount;
  claim.reason = rejecting ? reason.trim() : '';
  claim.notice = notice(claim, decision, amount, claim.reason);
  claim.events.push(rejecting ? `Rejected: ${claim.reason}` : `Approved for ${money(amount)}.`);
}
