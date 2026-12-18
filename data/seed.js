import { booking, paidReceipt } from '../server/documents/index.js';

export const members = {
  priya: { name: 'Priya Nair', city: 'Pune', used: { 2026: 8500 } },
  arjun: { name: 'Arjun Mehta', city: 'Bengaluru', used: { 2026: 2200 } },
  kavya: { name: 'Kavya Iyer', city: 'Chennai', used: { 2026: 3600 } },
  rohan: { name: 'Rohan Das', city: 'Hyderabad', used: { 2026: 6000 } },
  ananya: { name: 'Ananya Gupta', city: 'Gurugram', used: { 2026: 1400 } }
};

function claim(id, member, service, date, amount, message, { paid = true, draft = false } = {}) {
  const record = {
    id, member, service, date, year: 2026, amount, message, status: 'Submitted',
    reminder: draft, documents: [], events: [`Claim ${id} opened.`, 'Booking added.']
  };
  record.documents.push(booking(record));
  if (draft) record.events.push('Reminder saved as a draft. Nothing sent.');
  if (paid) {
    record.documents.push(paidReceipt(record));
    record.events.push('Paid receipt received.');
  }
  return record;
}

export function seed() {
  return [
    claim('W17', 'priya', 'December Wellness Camp · Check-up', '14 Dec', 2400,
      'I paid ₹2,400 for my check-up at the December wellness camp. I sent my paid receipt. Why are you asking me again? My benefits page shows ₹1,500 left. Can I count on that money before Christmas?', { draft: true }),
    claim('W18', 'priya', 'Eye examination', '15 Dec', 1200, 'Can you confirm that you have the receipt from the optician?'),
    claim('W19', 'arjun', 'Flu shot', '16 Dec', 900, 'I attached my appointment confirmation. Is that enough?', { paid: false }),
    claim('W20', 'kavya', 'Physiotherapy', '17 Dec', 3200, 'I paid for two sessions together. What happens next?'),
    claim('W21', 'rohan', 'Diagnostic tests', '18 Dec', 3000, 'Here is my paid lab bill. How much of my benefit is left?'),
    claim('W22', 'rohan', 'Specialist consultation', '19 Dec', 2500, 'Please check my consultation claim as well.'),
    claim('W23', 'ananya', 'Dental check-up', '20 Dec', 1800, 'My dental appointment is booked. What else do you need?', { paid: false })
  ];
}
