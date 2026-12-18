# Worked reference · Evergreen Health

Run `npm install` in this checkout. Use `npm start` for the desk, `npm test` for Node checks and `npm run test:ui` for the browser suite on its own port. All records are fictional.

## 1. Reproduce the failure

The starter [W17 screenshot](evidence/w17-before.png) already shows a receipt next to **Request receipt**. Starting instead from W19 on `main`, click **Save reminder → Attach paid receipt**. The error appears without even reopening. [The fixed W17](evidence/w17-after.png) offers **Send to reviewer** while retaining the historical reminder.

The same property files were run against the unchanged starter and the corrected app. On macOS arm64, Node 26.10.0, Chrome 159.0.8154.110 and fast-check 4.11.1:

| Check | Before | After |
|---|---|---|
| [Model commands](../tests/claims.property.test.js) | [First generated failure](evidence/domain-red.txt) already had just two effective commands | [1,000 runs passed](evidence/domain-green.txt) |
| [Playwright clicks](../tests/ui/claims.property.spec.js) | [Failed on run 4, shrunk twice](evidence/ui-red.txt) to `["Save reminder","Attach paid receipt"]` | [30 generated journeys, W17 and smoke passed](evidence/ui-green.txt) |

Seed `2412`, UI replay path `3:1:2`. The UI check reads the actual evidence and visible button after each enabled click. To reproduce red without modifying this checkout, copy the two linked property files to the same paths in a separate fresh `main` clone. Run `node --test tests/claims.property.test.js` and `npx playwright test tests/ui/claims.property.spec.js -g "every click"`. Run them again on this branch. The app change removes the reminder shortcut from `server/claims/next-action.js`.

### Optional Bombadil check

The [property](../bombadil/claims.spec.ts) runs with the standalone [Bombadil binary](https://antithesishq.github.io/bombadil/browser/2.1-installation.html), not an npm dependency. Start `main` and this branch on different ports, with fresh records. From this checkout run the command below once per URL. Replace `bombadil` with the path to your binary if needed.

```sh
bombadil browser test --headless --exit-on-violation --time-limit 10s --width 1380 --height 1100 --output-path main.bin 'http://127.0.0.1:4180/#claim/W17' bombadil/claims.spec.ts
bombadil browser test --headless --exit-on-violation --time-limit 10s --width 1380 --height 1100 --output-path reference.bin 'http://127.0.0.1:4181/#claim/W17' bombadil/claims.spec.ts
```

Use new trace filenames for repeats. This explores real controls, so **Reset data** afterwards. On Apple Silicon using Bombadil 0.9.0, `main` exited 2 with [a violation](evidence/bombadil-main.txt) in [state 0](evidence/bombadil-main.jpeg). The correction exited 0 at the [10-second limit](evidence/bombadil-reference.txt): no violation in 267 recorded states, including [W17 in frame 125](evidence/bombadil-reference.jpeg). This is bounded exploration, not proof for all possible states. Text logs omit local machine paths. Binary traces are not required to read the evidence.

## 2. Measure the replies

Run `npm run eval -- baseline` and `npm run eval -- mine --compare baseline`. This checkout **already contains** the nine first replies. Use a different name for a new run. Read the [comparison](../evals/runs/mine/report.md), [three-reply human check](../evals/runs/mine/README.md) and [grader examples](../evals/graders/no-promise.test.js). No new inference is needed to replay the results.

## 3. Review the delivery

The [review evidence](../proof/payouts.md) covers the specification, actual UI journeys, decision API results, screenshots, video and merge recommendation. The payout module remains as delivered so the review can be reproduced.
