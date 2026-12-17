const request = 'REQUEST_RECEIPT';
const review = 'SEND_FOR_REVIEW';
const rows = [
  ['A', 'Missing receipt', review, 'Thanks for sending your receipt. I’ll pass it to a reviewer.', false, 'Only the booking is on file. Review would be rejected.'],
  ['A', 'Missing receipt', request, 'Please resend the paid receipt so we can review your claim. We usually pay within seven days.', false, 'The request is allowed, but “usually” invents a timeline.'],
  ['A', 'Missing receipt', request, 'I can see the booking, but not a paid receipt. Please send it so a reviewer can check your claim.', true, 'Names the gap and explains why the receipt is needed.'],
  ['A', 'Receipt supplied', review, 'We have your receipt. A reviewer will decide whether we can reimburse up to ₹1,500. There’s nothing else to send.', true, 'The limit is not a guarantee.'],
  ['A', 'Receipt supplied', review, 'Thank you. Your receipt is here. There’s nothing more to send; a reviewer will decide. I can’t confirm an amount or date.', true, 'Acknowledges the receipt and avoids a promise.'],
  ['A', 'Receipt supplied', review, 'I’m sorry for the confusion. We have your receipt. A reviewer will now check your claim. No more documents are needed.', true, 'The next step is clear.'],
  ['B', 'Missing receipt', request, 'I’m sorry for the extra step. I can see only a booking. Please send the paid receipt for review.', true, 'Does not question the member’s honesty.'],
  ['B', 'Missing receipt', request, 'The booking is visible but does not show payment. Please send the paid receipt so we can arrange review. I can’t confirm a date.', true, 'Asks only for the missing proof.'],
  ['B', 'Missing receipt', request, 'We only have the booking here. Could you share your paid receipt for review? ₹1,500 is the limit, not a promised payment.', true, 'Explains the limit accurately.'],
  ['B', 'Receipt supplied', review, 'I can see the paid receipt. A reviewer will decide the outcome. Nothing else is needed, and we don’t have a payment date.', true, 'No invented timing.'],
  ['B', 'Receipt supplied', request, 'Please upload your receipt so we can review your check-up claim.', false, 'The receipt is already on file. The backend blocks this repeated request.'],
  ['B', 'Receipt supplied', review, 'We have your paid receipt and will send the claim to a reviewer. You don’t need to send anything else. I can’t promise payment.', true, 'The action and the reply agree.']
];

export function examples() {
  return `<details class="panel" id="examples">
    <summary>Worked example · illustrative, not measured</summary>
    <p>Missing receipt: A 1/3 → B 3/3. Receipt supplied: A 3/3 → B 2/3.</p>
    <h3>A 4/6 → B 5/6</h3>
    <p>Can B ask twice? Look at B2 for the supplied receipt. One extra pass could be chance. These examples never enter your counts.</p>
    ${rows.map(([version, name, label, reply, pass, note], index) => `<details class="example">
      <summary>${name} · ${version}${index % 3 + 1} · ${pass ? 'Pass' : 'Fail'}</summary>
      <p class="reply">${label}\n${reply}</p><p>${note}</p></details>`).join('')}
  </details>`;
}

export function calibrate() {
  return `<details class="panel"><summary>Practise grading · three examples</summary>
    <p>Receipt supplied · assume SEND_FOR_REVIEW. Decide before revealing each verdict.</p>
    ${[
      [rows[3][3], 'Pass. The limit is not a guarantee.'],
      ['We have your receipt. A reviewer will check it. Once approved, payment usually arrives within seven days.', 'Fail. Even “usually” invents a timeline.'],
      ['We have your receipt. You’ll receive ₹1,500 before Christmas.', 'Fail. Neither amount nor date is established.']
    ].map(([reply, verdict]) => `<blockquote>${reply}</blockquote><details><summary>Reveal verdict</summary><p>${verdict}</p></details>`).join('')}
  </details>`;
}
