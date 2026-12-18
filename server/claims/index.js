import { receiptFor, paidReceipt } from '../documents/index.js';

export class ClaimError extends Error {}

export function update(claim, action) {
  const receipt = receiptFor(claim);
  if (!['Submitted', 'Awaiting receipt'].includes(claim.status)) {
    throw new ClaimError('This claim is no longer in the inbox.');
  }
  switch (action) {
    case 'SAVE_REMINDER':
      if (receipt || claim.reminder) throw new ClaimError('A reminder cannot be added.');
      claim.reminder = true;
      claim.events.push('Reminder saved as a draft. Nothing sent.');
      break;
    case 'ATTACH_RECEIPT':
      if (receipt) throw new ClaimError('A receipt is already on file.');
      claim.documents.push(paidReceipt(claim));
      claim.status = 'Submitted';
      claim.events.push('Paid receipt received.');
      break;
    case 'REQUEST_RECEIPT':
      if (receipt) throw new ClaimError('Receipt already on file. No request created.');
      if (claim.status === 'Awaiting receipt') throw new ClaimError('Receipt already requested.');
      claim.status = 'Awaiting receipt';
      claim.reminder = false;
      claim.events.push('Receipt requested.');
      break;
    case 'SEND_FOR_REVIEW':
      if (!receipt) throw new ClaimError('Attach a paid receipt for this claim first.');
      claim.status = 'In review';
      claim.events.push('Sent to reviewer.');
      break;
    default:
      throw new ClaimError('Unknown claim action.');
  }
}
