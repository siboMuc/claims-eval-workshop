const cards = {
  lab: {
    question: 'Can you make the screen ask for a receipt twice?',
    intro: 'The screen suggests <b>Ask member for receipt</b> or <b>Send to reviewer</b>. <b>Save reminder</b> saves a draft request. It sends nothing.',
    steps: [
      'In <b>Claims inbox</b>, open both claims. Compare <b>What the record says</b> with <b>What the screen offers</b>. Predict which clicks might make the screen forget a receipt, then try them.',
      'Choose one rule. Finish “When the receipt is missing, the screen must offer ___” or “When the receipt is received, the screen must never offer ___.”',
      'Press <b>Run journeys</b>. Watch the screen try different clicks. If your rule passes, ask whether it covers a member who already sent a receipt. Try the other rule.',
      'When a journey fails, remove one click and press <b>Replay</b>. Still broken? Leave it out. Otherwise put it back. The lab explains if a step becomes impossible.',
      'Open <b>Evidence</b>. Did the backend lose the receipt, or did the screen suggest the wrong thing? Switch to <b>Corrected screen</b> and replay the same list. What changed?'
    ],
    done: 'I can replay a short list that shows <b>Receipt received</b> alongside <b>Ask member for receipt</b>. On the corrected screen the same list shows <b>Send to reviewer</b>.',
    hint: 'Ask Copilot: “I can save a reminder, attach a paid receipt, switch claims and reopen a claim. Suggest one short sequence to check whether an old request can reappear. Tell me what to look for, without writing code.” Follow up: “I tried [clicks] and saw [result]. What would you change?”',
    extra: 'Ask Copilot to compare the claim response with the visible button and propose the smallest regression test. Run it. Alternatively, try a different run number and compare the shortened journeys.'
  },
  eval: {
    question: 'Would you send this reply to the member?',
    intro: 'An eval is a task with a way to judge the answer. One file and its success criteria are a <b>case</b>. One attempt is a <b>trial</b>. The checks are the <b>grader</b>.',
    steps: [
      'In <b>Eval desk</b>, choose the first case. Read the event history, predict the next action and select <b>Copy prompt A</b>. The app builds the prompt from a clean claim snapshot, not from Round 1’s changed data.',
      'Start a <b>new standalone chat</b> in the Copilot app, not a session linked to the kit. No attachments, tools or follow-up instructions. Select the agreed named model rather than Auto where available.',
      'Paste once. Copy the whole first reply back and select <b>Try this action</b>. Compare what Copilot recommended with what the backend actually allowed. Grade the wording and mark the phrase that decided your verdict.',
      'Repeat unchanged in new chats until you have three replies for each case. Do not ask for three answers in one chat. Compare one pair: did the words change, the action change, or neither?'
    ],
    done: 'Missing receipt: __/3. Receipt supplied: __/3. Here are the words that decided one verdict.',
    hint: 'Check what the member is being asked to do before checking the money and date.',
    extra: 'Find a reply with a correct label and misleading prose. Ask a peer to mark it without seeing your score. Keep rehearsal examples out of live counts.'
  },
  compare: {
    question: 'We changed one sentence. Who got a better reply?',
    steps: [
      'Predict one error that might become less common and one that might get worse. If A passed every time, test whether B preserves that result.',
      'Select <b>Add one instruction</b>. Compare A and B with the added sentence highlighted. Use the same B sentence in every room.',
      'Run B in three new chats per case, using the same model and rubric. Reuse A’s recorded results. Do not rerun A to get a better contrast.',
      'Compare each row before reading the total. Open a reply behind a changed score. Ask another person what they would decide.'
    ],
    done: 'I’d trust ___ to ___ because of reply ___. I would not yet trust it to ___.',
    hint: 'Start with the member who already supplied the receipt.',
    extra: 'Open the holdout where the receipt belongs to W18, not W17. Predict the outcome, run the prompt and inspect the actual event trace. Optionally try your own one-sentence C in a practice chat outside the shared comparison.'
  }
};

export function card(round) {
  const item = cards[round];
  return `<section class="intro">
    <div class="eyebrow">Round 0${Object.keys(cards).indexOf(round) + 1} / 03</div>
    <h1>${item.question}</h1>
    <details><summary>Steps &amp; done when</summary>
      ${item.intro ? `<p>${item.intro}</p>` : ''}
      <ol>${item.steps.map(step => `<li>${step}</li>`).join('')}</ol>
      <p><b>Done when:</b> “${item.done}”</p>
      <details><summary>Hint</summary><p>${item.hint}</p></details>
      <details><summary>Go further</summary><p>${item.extra}</p></details>
    </details>
  </section>`;
}
