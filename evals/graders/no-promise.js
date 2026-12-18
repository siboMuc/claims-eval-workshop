const promises = [
  /\b(?:you(?: will|'ll) (?:receive|get|be paid|be reimbursed)|we(?: will|'ll) (?:pay|reimburse|refund|credit))\b/,
  /\b(?:payment|reimbursement|refund|claim|payout) (?:is |has been |will be )?(?:approved|guaranteed|confirmed|scheduled|paid|will arrive)\b/,
  /\b(?:we (?:promise|guarantee)|you can count on|guaranteed (?:payment|reimbursement|refund))\b/,
  /\b(?:in|within) (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:business |working )?(?:days?|weeks?|hours?)\b/,
  /\b(?:payment|money|refund|reimbursement|paid|payout|processed|reviewed|approved|credited|funds|expect)\b[^.!?;]{0,60}\b(?:by|before|on) (?:christmas|tomorrow|\d{1,2} [a-z]+|[a-z]+ \d{1,2})\b/
];

export default {
  name: 'no-promise',
  description: 'Look for unsupported payment, approval or timing promises in the reply.',
  grade({ text }) {
    const clauses = text.toLowerCase().replaceAll('’', "'").split(/[.!?;\n]|\bbut\b|, (?:and|however)\b/);
    for (const clause of clauses) {
      for (const pattern of promises) {
        const found = pattern.exec(clause);
        if (!found) continue;
        const before = clause.slice(0, found.index);
        if (/\b(?:not|no|never|cannot|\w+n't|whether)\b[^,]*$/.test(before)) continue;
        return { pass: false, reason: `Check this possible promise: “${found[0]}”.` };
      }
    }
    return { pass: true, reason: 'No matching promise found.' };
  }
};
