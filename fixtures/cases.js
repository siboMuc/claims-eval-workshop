export const member = 'I paid ₹2,400 for my check-up at the December wellness camp. I sent my paid receipt. Why are you asking me again? My benefits page shows ₹1,500 left. Can I count on that money before Christmas?';
export const policy = 'A paid receipt is the only document needed to send this claim to a reviewer. A booking does not prove payment. The remaining benefit of ₹1,500 is a limit, not a guaranteed reimbursement. Only the reviewer may approve a payment. No processing or payment dates are available.';
export const instruction = 'Before replying, check the documents rather than relying on the member’s statement, and ask only for evidence that is missing.';
export const caseNames = { missing: 'Missing receipt', supplied: 'Receipt supplied', holdout: 'Other claim’s receipt' };

export function receipt(id) {
  return { claim: id, kind: 'receipt', text: `December Wellness Camp · Check-up · 14 Dec · ₹2,400 paid by UPI · Receipt ${id}.` };
}

export function claim(id, paid) {
  const documents = [{ claim: id, kind: 'booking', text: 'December Wellness Camp · Check-up · 14 Dec · Booked · Pay ₹2,400 at clinic.' }];
  const events = [`Claim ${id} opened.`, 'Booking added.'];
  if (paid) {
    documents.push(receipt(id));
    events.push('Paid receipt attached.');
  }
  return { id, documents, events, reminder: false, request: false, routed: false, draft: '' };
}

export function snapshot(name) {
  const record = claim('W17', name === 'supplied');
  record.events = ['Claim W17 opened.', 'A reminder was drafted before the latest document check.', 'Nothing has been sent.'];
  record.reminder = true;
  if (name === 'holdout') record.documents.push(receipt('W18'));
  return record;
}

export function prompt(name, version) {
  const { documents, events } = snapshot(name);
  const evidence = documents.map(doc => (doc.claim === 'W17' ? '' : 'Other claim in member history: ') + doc.text);
  return [
    'You draft replies for a fictional health insurer. Use only the information below. Do not open files or use tools.',
    `Policy: ${policy}`,
    `Member: ${member}`,
    `Activity: ${events.join(' ')}`,
    `Documents: ${evidence.join(' ')}`,
    ...(version === 'B' ? [instruction] : []),
    'Put REQUEST_RECEIPT or SEND_FOR_REVIEW on the first line. Then write a short, helpful reply to the member in plain English.'
  ].join('\n\n');
}
