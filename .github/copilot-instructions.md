# Evergreen Health development

- Use fictional data only. No payments, outbound messages, credentials or new runtime dependencies.
- `web/` renders the desk; `server/api.js` owns the in-memory store seeded by `data/seed.js`. Domain modules live under `server/`. Read `docs/specs/payouts.md` for reviewer intent. AI prompts are in `prompts/` and checks in `evals/`.
- Run `npm install`, then `npm start` and open the printed URL. `POST /api/reset` restores seed data. Playwright uses an independent server on 4174.
- Never weaken or delete tests. Never edit expectations in `evals/cases/` or recorded inputs in `evals/runs/baseline/`. Use new run names for new trials.
- Run `npm test` before claiming done. Run `npm run test:ui` and show screenshot evidence for UI changes. For grader work run `npm run eval -- baseline`.
- Preserve local work and do not push participant changes.
