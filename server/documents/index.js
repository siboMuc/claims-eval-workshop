export const money = amount => `₹${amount.toLocaleString('en-IN')}`;

export function booking({ id, service, date, amount }) {
  return { claimId: id, kind: 'booking', text: `${service} · ${date} · Booked · Pay ${money(amount)} at clinic.` };
}

export function paidReceipt({ id, service, date, amount }) {
  return { claimId: id, kind: 'receipt', amount, text: `${service} · ${date} · ${money(amount)} paid by UPI · Receipt ${id}.` };
}

export function receiptFor(claim) {
  return claim.documents.find(doc => doc.claimId === claim.id && doc.kind === 'receipt' && doc.amount > 0);
}
