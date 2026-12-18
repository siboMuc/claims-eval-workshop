import { members, seed } from '../data/seed.js';
import { update, ClaimError } from './claims/index.js';
import { nextAction } from './claims/next-action.js';
import { receiptFor } from './documents/index.js';
import { benefit } from './benefits/index.js';
import { decide, quote, reviewable } from './payouts/index.js';
import { draftPrompt } from './assistant/index.js';

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new ClaimError('Expected a JSON request.');
  }
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) throw new ClaimError('Request too large.');
  }
  try {
    const value = JSON.parse(body);
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new ClaimError('Expected a JSON object.');
}

export function createApi() {
  let claims = seed();

  function details(claim) {
    const { name, city } = members[claim.member];
    return {
      ...claim, name, city, hasReceipt: Boolean(receiptFor(claim)),
      nextAction: nextAction(claim), benefit: benefit(claim, claims),
      reviewable: reviewable(claim), estimate: reviewable(claim) ? quote(claim) : null
    };
  }

  return async function api(req, res, path) {
    function send(data, status = 200) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    }
    const post = req.method === 'POST';
    if (post && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
      return send({ error: 'Use the local claims desk.' }, 403);
    }
    if (post && path === '/api/reset') {
      claims = seed();
      return send({ reset: true });
    }
    if (req.method === 'GET' && path === '/api/claims') return send(claims.map(details));
    const route = path.match(/^\/api\/claims\/(W\d+)(?:\/(actions|decision|prompt))?$/);
    if (!route) return send({ error: 'Unknown endpoint.' }, 404);
    const [, id, operation] = route;
    const body = post ? await readBody(req) : null;
    const claim = claims.find(item => item.id === id);
    if (!claim) return send({ error: 'Claim not found.' }, 404);
    if (req.method === 'GET' && !operation) return send(details(claim));
    if (req.method === 'GET' && operation === 'prompt') {
      return send({ prompt: draftPrompt(claim, benefit(claim, claims).remaining) });
    }
    if (post && operation === 'actions') update(claim, body.action);
    else if (post && operation === 'decision') decide(claim, body.decision, body.reason);
    else return send({ error: 'Method not supported.' }, 405);
    send(details(claim));
  };
}
