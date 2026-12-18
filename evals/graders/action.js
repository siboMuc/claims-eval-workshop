export default {
  name: 'action',
  description: 'Does the first-line action match the evidence for this claim?',
  grade({ case: scenario, label }) {
    return label === scenario.expected
      ? { pass: true, reason: 'Action matches the documents.' }
      : { pass: false, reason: `Expected ${scenario.expected}, got ${label ?? 'no recognised label'}.` };
  }
};
