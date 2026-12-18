import { members } from '../../data/seed.js';

export const annualLimit = 10000;

export function benefit(claim, claims) {
  const prior = members[claim.member].used[claim.year] ?? 0;
  const approved = claims.filter(other => other.member === claim.member && other.year === claim.year &&
    other.status === 'Approved').reduce((sum, other) => sum + other.payout, 0);
  return { limit: annualLimit, used: prior + approved, remaining: Math.max(0, annualLimit - prior - approved) };
}
