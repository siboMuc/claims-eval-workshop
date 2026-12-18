# Evergreen Health · Claims desk

Development source for a fictional health insurer. Search the **Claims inbox**, check a member’s documents and annual benefit, then open **Reviewer & Payouts** to record a decision. The assistant builds a prompt for a separate AI chat. No payment, message or model request is sent by the app.

## Get running

Use Git, Node.js 22+ with npm, and Edge or Chrome. In the GitHub Copilot app, clone `siboMuc/claims-eval-workshop`, choose **This computer** and **Interactive**, then ask: **Get this app running on my machine and open it in the browser.**

Or clone directly:

```sh
git clone https://github.com/siboMuc/claims-eval-workshop.git
cd claims-eval-workshop
npm install
npm start
```

Open [the inbox](http://localhost:4173/) in a browser. Leave the terminal running. Stop with Ctrl+C. If the port is busy, set `PORT` before starting, e.g. `$env:PORT=4180; npm start` in PowerShell or `PORT=4180 npm start` on Mac/Linux.

The server listens only on loopback. Records are **in memory**: **Reset data**, `POST /api/reset` or a restart restores the fictional seed. Node watches imported server modules and restarts after edits. Refresh after editing web files. Never enter real personal data.

For the three hands-on chapters, open [WORKSHOP.md](WORKSHOP.md). Work locally; no push required.

## Check a change

```sh
npm test
npm run test:ui
npm run eval -- baseline
```

Node runs unit, API and grader tests. Playwright starts a separate clean server on **4174**; keep that port free. Windows uses installed Edge, macOS uses installed Chrome if available, otherwise Playwright uses bundled Chromium. If Chromium is missing, run `npx playwright install chromium`. Override with `PW_CHANNEL` (`msedge`, `chrome` or `chromium`). For example, `$env:PW_CHANNEL='chromium'; npm run test:ui` in PowerShell.

## Source map

| Path | Responsibility |
| --- | --- |
| `web/` | Inbox, claim detail, reviewer queue, notice and prompt previews |
| `data/seed.js` | Seven fictional claims, members and opening benefit use |
| `server/index.js`, `server/api.js` | HTTP server, JSON routes and in-memory store |
| `server/claims/`, `server/documents/` | Lifecycle, timeline, suggested action and payment evidence |
| `server/benefits/`, `server/payouts/` | Annual benefits, decisions, amounts and notices; [payout specification](docs/specs/payouts.md) |
| `server/assistant/`, `prompts/` | Prompt rendering and reply parsing |
| `evals/` | [Cases, trials and graders](evals/README.md) |
| `tests/`, `proof/` | Executable checks and a [review evidence template](proof/README.md) |

`GET /api/claims`, `GET /api/claims/W17` and `GET /api/claims/W17/prompt` read the current state. POST JSON to `/api/claims/:id/actions` with `action` set to `SAVE_REMINDER`, `ATTACH_RECEIPT`, `REQUEST_RECEIPT` or `SEND_FOR_REVIEW`. POST to `/api/claims/:id/decision` with `{"decision":"Approved"}` or `{"decision":"Rejected","reason":"…"}`. Invalid transitions return an error without recording a decision.
