import assert from 'node:assert/strict';
import { test } from 'node:test';
import fc from 'fast-check';
import { seed } from '../data/seed.js';
import { update } from '../server/claims/index.js';
import { nextAction } from '../server/claims/next-action.js';

function command(name, allowed, change) {
  return fc.constant({
    check: allowed,
    run(model, record) {
      if (name !== 'REOPEN') update(record, name);
      change(model);
      assert.equal(nextAction(record), model.paid ? 'SEND_FOR_REVIEW' : 'REQUEST_RECEIPT');
    },
    toString: () => name
  });
}

test('a submitted claim’s next action follows its evidence after every command', () => {
  const sequences = fc.commands([
    command('SAVE_REMINDER', m => !m.paid && !m.draft, m => { m.draft = true; }),
    command('ATTACH_RECEIPT', m => !m.paid, m => { m.paid = true; }),
    command('REOPEN', () => true, () => {})
  ], { maxCommands: 12 });
  fc.assert(fc.property(sequences, commands => {
    fc.modelRun(() => ({
      model: { paid: false, draft: false },
      real: seed().find(c => c.id === 'W19')
    }), commands);
  }), { seed: 2412, numRuns: 1000 });
});
