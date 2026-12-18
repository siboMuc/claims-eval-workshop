# Evaluating member replies

A **case** is one input and what a good answer should do. A **trial** is one independent attempt. A **grader** checks one aspect of an attempt. Passing the action check alone says nothing about the quality of the wording.

The JSON cases use the same `prompts/member-reply.md` as **Draft reply with AI**. Only evidence fields go into the prompt, never the expected action. `prompt-A.txt` is a frozen copy of the original template for byte-level comparison. `runs/baseline/run.json` records where the 20 real replies came from. The third case was not sampled in that run.

```sh
npm run eval -- baseline
npm run eval:prepare -- mine --trials 3
```

Read `runs/mine/RUN.md`. Use a separate fresh sub-agent for every prompt, with only the prompt text and no tools. Save the first response verbatim as `trial-01.reply.md` beside `trial-01.prompt.md`, and so on. If needed, use separate fresh standalone chats. Keep model and settings consistent. Never fill a gap with an invented answer. Choose another run name rather than overwriting work.

```sh
npm run eval -- mine --compare baseline
```

Read `runs/mine/report.md`. A trial passes when **all** graders pass. Missing files, blank replies and action labels without reply text are incomplete, not failures. A missing or wrong action in an otherwise complete reply fails the action check. Compare each case and inspect failures: a grader can be wrong, too.

## Add one check

Create a JavaScript file in `evals/graders/`. The runner discovers all `.js` files except `*.test.js`. Default-export an object with a unique `name`, a `description` and synchronous `grade({ case: scenario, label, text, raw })` returning `{ pass: boolean, reason: string }`. `label` is the parsed first line, `text` the member-facing reply and `raw` the original response. See `action.js`.

Put examples that should pass and fail in a sibling `*.test.js` and run `npm test`. Keep cases, expectations and recorded replies unchanged.
