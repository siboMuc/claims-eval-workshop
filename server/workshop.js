import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, inbox, Invalid, requireValid } from './claims.js';
import { trial } from './trials.js';

function blank() {
  return { version: 1, changes: [], trials: {}, replay: null };
}

function replay(input) {
  const { seed, rule, steps } = input;
  requireValid(Number.isInteger(seed) && seed >= 1 && seed <= 999999 && ['missing', 'supplied'].includes(rule));
  requireValid(Array.isArray(steps) && steps.length > 0 && steps.length <= 12 &&
    steps.every(step => ['W17', 'W18', 'REMINDER', 'ATTACH', 'REOPEN'].includes(step)));
  return { seed, rule, steps };
}

function change(data, input) {
  const { id, action, draft } = input;
  const outcome = act(data.claims[id], action, draft);
  if (outcome.accepted) {
    data.claims[id] = outcome.record;
    data.changes.push(action === 'DRAFT' ? { id, action, draft } : { id, action });
  }
  return outcome;
}

function restore(input) {
  requireValid(input?.version === 1 && Array.isArray(input.changes) &&
    input.trials && typeof input.trials === 'object' && !Array.isArray(input.trials), 'Not a version 1 workshop checkpoint.');
  const data = { ...blank(), claims: inbox() };
  for (const entry of input.changes) {
    requireValid(entry && change(data, entry).accepted, 'Invalid checkpoint history.');
  }
  for (const [key, value] of Object.entries(input.trials)) data.trials[key] = trial(key, value);
  if (input.replay !== null) {
    requireValid(input.replay);
    data.replay = replay(input.replay);
  }
  return data;
}

function checkpoint({ changes, trials, replay }) {
  const inputs = {};
  for (const [key, { model, config, raw, stage, checks, phrase }] of Object.entries(trials)) {
    inputs[key] = { model, config, raw, stage, checks, phrase };
  }
  return { version: 1, changes, trials: inputs, replay };
}

export function workshop(directory) {
  const file = join(directory, 'progress.json');
  let data = restore(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : blank());
  let revision = randomUUID();
  const runs = new Map();
  const current = () => ({ revision, claims: data.claims, trials: data.trials, replay: data.replay });

  function update(route, body) {
    if (route === 'run') {
      if (runs.size >= 32) runs.delete(runs.keys().next().value);
      const run = randomUUID();
      const claims = inbox();
      runs.set(run, claims);
      return { run, claims };
    }
    if (route === 'step') {
      const claims = runs.get(body.run);
      requireValid(claims, 'Journey expired. Replay from the start.');
      const { id, action } = body;
      requireValid(['REMINDER', 'ATTACH', 'READ', 'REQUEST_RECEIPT', 'SEND_FOR_REVIEW'].includes(action));
      requireValid(['W17', 'W18'].includes(id));
      if (action === 'READ') return { record: claims[id] };
      const outcome = act(claims[id], action);
      claims[id] = outcome.record;
      return outcome;
    }
    requireValid(body.revision === revision, 'Progress changed in another window. Reload before continuing.');
    let next = structuredClone(data);
    let outcome;
    switch (route) {
      case 'claim':
        outcome = change(next, body);
        if (!outcome.accepted) return { ...current(), outcome };
        break;
      case 'trial':
        requireValid(typeof body.key === 'string');
        next.trials[body.key] = trial(body.key, body);
        break;
      case 'clear-practice':
        for (const key of Object.keys(next.trials)) if (key.startsWith('practice-')) delete next.trials[key];
        break;
      case 'reset':
        next.claims = inbox();
        next.changes = [];
        break;
      case 'replay':
        next.replay = replay(body);
        break;
      case 'restore':
        next = restore(body.checkpoint);
        break;
      case 'clear':
        next = restore(blank());
        break;
      default:
        throw new Invalid('Unknown operation.');
    }
    if (route === 'clear') {
      rmSync(file, { force: true });
      runs.clear();
    } else {
      const json = JSON.stringify(checkpoint(next));
      requireValid(Buffer.byteLength(json) < 1_000_000, 'Progress is too large. Reset the claims inbox before continuing.');
      mkdirSync(directory, { recursive: true });
      writeFileSync(`${file}.tmp`, json);
      renameSync(`${file}.tmp`, file);
    }
    data = next;
    revision = randomUUID();
    return { ...current(), outcome };
  }
  return { current, update, checkpoint: () => checkpoint(data) };
}
