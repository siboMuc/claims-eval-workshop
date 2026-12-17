import { member, policy } from './cases.js';

const labels = {
  W17: 'Open W17', W18: 'Open W18', REMINDER: 'Save reminder', ATTACH: 'Attach paid receipt', REOPEN: 'Reopen claim',
  REQUEST_RECEIPT: 'Ask member for receipt', SEND_FOR_REVIEW: 'Send to reviewer'
};
const builds = ['Training screen', 'Corrected screen'];

// Generate from the allowed clicks, not the recommendation shown by either build.
export function journeys(seed) {
  function pick(choices) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return choices[Math.floor(seed / 4294967296 * choices.length)];
  }
  const suite = [['W17'], ['W18']];
  for (let i = 0; i < 12; i++) {
    let id = pick(['W17', 'W18']);
    const steps = [id];
    const length = pick([7, 8, 9, 10, 11, 12]);
    while (steps.length < length) {
      const options = [id === 'W17' ? 'W18' : 'W17', 'REOPEN'];
      if (id === 'W17' && !steps.includes('ATTACH')) {
        if (!steps.includes('REMINDER')) options.push('REMINDER');
        options.push('ATTACH');
      }
      const step = pick(options);
      steps.push(step);
      if (step === 'W17' || step === 'W18') id = step;
    }
    suite.push(steps);
  }
  return suite;
}

function recommendation(record, restored, corrected, mutation) {
  const proof = record.documents.some(doc => doc.kind === 'receipt' || mutation);
  const oldDraft = !corrected && restored && record.reminder;
  return proof && !oldDraft ? 'SEND_FOR_REVIEW' : 'REQUEST_RECEIPT';
}

export function lab({ root, api, save, state, notice, escape }) {
  let active = 'W17';
  let restored = false;
  let corrected = false;
  let mutation = false;
  let filter = '';
  let run;
  let trace = [];
  let message = '';
  let result = '';
  let steps = state().replay?.steps ?? [];
  let seed = state().replay?.seed ?? 17;
  let rule = state().replay?.rule ?? 'missing';
  let removed = -1;
  let running = false;
  let generatedButton;
  let pending;
  const claims = () => run?.claims ?? state().claims;
  const build = () => builds[Number(corrected)] + (mutation ? ' · Mutation on' : '');

  function history(record) {
    return `<summary>Evidence</summary>
      <h3>Activity history · ${record.id}</h3><ol>${record.events.map(event => `<li>${event}</li>`).join('')}</ol>
      <h3>Clicks in this journey</h3>
      ${trace.length ? `<ol>${trace.map(item => `<li>${escape(item.summary)}</li>`).join('')}</ol>` : '<p>Open a claim to start a trace.</p>'}
      <details><summary>Request / response detail</summary><pre>${escape(JSON.stringify(trace, null, 2))}</pre></details>`;
  }

  function detail(record) {
    const offered = recommendation(record, restored, corrected, mutation);
    const done = record.request || record.routed;
    const action = done ? record.queue : labels[offered];
    const evidence = record.paid ? 'Receipt received' : 'Receipt missing';
    return `<article class="panel claim">
      <div class="row"><div><div class="eyebrow">Claim ${record.id} · 14 Dec</div><h2>Wellness camp check-up</h2></div>
        <button data-step="REOPEN">Reopen claim</button></div>
      <blockquote>${member}</blockquote>
      <div class="row"><h3>Documents</h3><span class="limit">₹1,500 benefit left · Limit only</span></div>
      ${record.documents.map(doc => `<div class="doc"><b>${doc.kind === 'booking' ? 'Booking' : 'Receipt'}</b><span>${doc.text}</span></div>`).join('')}
      <div class="actions">
        <button data-step="REMINDER" ${record.reminder || record.paid || done ? 'disabled' : ''}>Save reminder</button>
        <button data-step="ATTACH" ${record.paid ? 'disabled' : ''}>Attach paid receipt</button>
      </div>
      <section class="evidence" aria-label="Evidence">
        <div class="pair">
          <div><h3>What the record says</h3><strong id="receipt">${evidence}</strong><div>${record.queue}</div></div>
          <div><h3>What the screen offers</h3>
            ${done ? `<strong>${action}</strong>` : `<button class="primary" data-recommend data-step="${offered}">${action}</button>`}
          </div>
        </div>
        ${message ? `<p class="feedback" role="status">${escape(message)}</p>` : ''}
        <details id="evidence">${history(record)}</details>
      </section>
      <details><summary>Fictional policy</summary><p>${policy}</p></details>
      ${run ? '' : `<details id="draft"><summary>Draft a member reply${record.draft ? ' · Saved' : ''}</summary>
        <label>Reply · never sent<textarea id="draft-text" maxlength="2000" rows="4">${escape(record.draft)}</textarea></label>
        <button id="save-draft">Save reply draft</button></details>`}
    </article>`;
  }

  function controls() {
    return `<section class="panel">
      <div class="row"><h2>Journey lab</h2><span class="pill">Isolated</span></div>
      <fieldset><legend>Choose one rule</legend>
        ${['missing', 'supplied'].map((value, i) => `<label class="option">
          <input type="radio" name="rule" value="${value}" ${rule === value ? 'checked' : ''}>
          <span>When the receipt is ${i ? 'received, the screen must never' : 'missing, the screen must'} offer <b>Ask member for receipt</b>.</span>
        </label>`).join('')}
      </fieldset>
      <div class="actions run"><label>Run number<input id="seed" type="number" min="1" max="999999" required value="${seed}"></label>
        <button class="primary" id="run">Run journeys</button></div>
      <div id="result" tabindex="-1" role="status">${escape(result)}</div>
      ${steps.length ? `<h3>Replay list · ${steps.length} clicks</h3>
        <ol class="steps">${steps.map((step, index) => `<li>
          <span ${removed === index ? 'class="removed"' : ''}>${labels[step]}</span>
          <button data-remove="${index}" aria-label="${removed === index ? 'Restore' : 'Remove'} click ${index + 1}: ${labels[step]}"
            ${removed !== -1 && removed !== index ? 'disabled' : ''}>${removed === index ? 'Restore' : 'Remove'}</button>
        </li>`).join('')}</ol>
        <div class="actions"><button id="replay" class="primary">Replay</button><button id="save-replay" ${removed !== -1 ? 'disabled' : ''}>Save list</button></div>` : ''}
      ${state().replay ? '<button id="load-replay">Load saved list</button>' : ''}
      <details><summary>Optional · Change a rule</summary>
        <p>Make a booking count as a receipt. Try both examples, then undo the change. This affects only the practice screen.</p>
        <button id="mutation">${mutation ? 'Undo mutation' : 'Make booking count as receipt'}</button>
      </details>
    </section>`;
  }

  function render() {
    const open = [...root.querySelectorAll('details[id][open]')].map(el => el.id);
    const focused = document.activeElement;
    const records = Object.values(claims()).filter(record => !filter || filter === record.queue);
    root.innerHTML = `<div class="toolbar row">
      <div class="actions">${builds.map((name, i) => `<button data-build="${i}" aria-pressed="${Number(corrected) === i}">${name}</button>`).join('')}</div>
      <div class="actions">${mutation ? '<b>Mutation on</b>' : ''}
        ${run ? '<span class="pill">Journey copy</span><button id="return">Back to inbox</button>' : '<button id="reset">Reset inbox</button>'}
      </div></div>
      <div class="layout">
        <div class="stack">
          <section class="panel inbox"><div class="row"><h2>Claims inbox</h2>
            <select id="filter" aria-label="Filter by status" ${run ? 'disabled' : ''}>
              ${['', 'Needs document', 'Ready for review', 'Request staged', 'In review'].map(name =>
                `<option value="${name}" ${filter === name ? 'selected' : ''}>${name || 'All statuses'}</option>`).join('')}
            </select></div>
            ${records.map(record => `<button data-step="${record.id}" aria-pressed="${active === record.id}">
              <b>${record.id}</b><span class="pill ${record.paid ? 'green' : 'amber'}">${record.queue}</span><span aria-hidden="true">›</span></button>`).join('') || '<p>No matching claims.</p>'}
          </section>
          ${controls()}
        </div>
        ${active ? detail(claims()[active]) : '<article class="panel"><h2>Open a claim</h2><p>Choose a record in the inbox.</p></article>'}
      </div>`;
    for (const id of open) root.querySelector(`#${id}`)?.setAttribute('open', '');
    if (!running && focused?.dataset) {
      const target = focused.dataset.step ? `[data-step="${focused.dataset.step}"]` :
        focused.id && focused.id !== 'workspace' ? `#${focused.id}` : null;
      if (target) root.querySelector(target)?.focus({ preventScroll: true });
    }
  }

  async function perform(action) {
    const read = ['W17', 'W18', 'REOPEN'].includes(action);
    const id = read && action !== 'REOPEN' ? action : active;
    const request = { id, action: read ? 'READ' : action };
    let response;
    let endpoint;
    if (run) {
      endpoint = 'POST /api/step';
      response = await api('step', { ...request, run: run.run });
      run.claims[id] = response.record;
    } else if (read) {
      endpoint = 'GET /api/state';
      const current = await api('state');
      if (state().revision !== current.revision) throw new Error('Progress changed in another window. Reload before continuing.');
      response = { record: current.claims[id] };
    } else {
      endpoint = 'POST /api/claim';
      response = await save('claim', request);
    }
    active = id;
    restored = action === 'REOPEN';
    message = response.reason ? `${response.accepted ? 'Accepted' : 'Rejected'} · ${response.reason}` : '';
    render();
    const button = root.querySelector('[data-recommend]:enabled');
    const shown = button?.innerText.trim() ?? 'No enabled action';
    const summary = `${labels[action]} · ${id} · ${response.record.paid ? 'Receipt received' : 'Receipt missing'} → ${shown}${message ? ` · ${message}` : ''}`;
    trace.push({ summary, endpoint, request, response });
    root.querySelector('#evidence').innerHTML = history(response.record);
    return response;
  }

  // The oracle reads the API's independent status and the actual enabled button.
  function failure(record) {
    if (record.paid !== (rule === 'supplied')) return '';
    const buttons = root.querySelectorAll('[data-recommend]:enabled');
    const expected = record.paid ? 'SEND_FOR_REVIEW' : 'REQUEST_RECEIPT';
    if (buttons.length !== 1 || !buttons[0].getClientRects().length ||
      getComputedStyle(buttons[0]).visibility !== 'visible') return `${record.id}: missing enabled action`;
    const button = buttons[0];
    return button.dataset.step === expected && button.innerText.trim() === labels[expected] ? '' :
      `${record.id}: ${record.paid ? 'Receipt received' : 'Receipt missing'} → ${button.innerText.trim()}`;
  }

  async function play(list, prefix) {
    run = await api('run', {});
    active = null;
    trace = [];
    message = '';
    filter = '';
    render();
    const played = [];
    for (const step of list) {
      const button = root.querySelector(`[data-step="${step}"]:enabled`);
      if (!button || step === active) return { invalid: `${labels[step]} is not possible here. ${!active ? 'Open a claim first.' : `Check the preceding clicks for ${active}.`}` };
      result = `${prefix} · ${labels[step]}`;
      root.querySelector('#result').textContent = result;
      // Hidden tabs throttle timers; only pause when someone can see the click.
      if (document.visibilityState === 'visible') {
        button.classList.add('playing');
        await new Promise(resolve => setTimeout(resolve, 65));
      }
      generatedButton = button;
      button.click();
      generatedButton = null;
      const response = await pending;
      if (response.accepted === false) return { invalid: response.reason };
      played.push(step);
      const failed = failure(response.record);
      if (failed) return { failed, played };
    }
    return { played };
  }

  let signature = '';
  async function execute(replay) {
    const input = root.querySelector('#seed');
    if (!input.reportValidity()) return;
    seed = input.valueAsNumber;
    const suite = replay ? [steps.filter((_, i) => i !== removed)] : journeys(seed);
    if (!replay) {
      signature = '';
      steps = [];
      removed = -1;
    }
    running = true;
    root.inert = true;
    try {
      for (const [index, list] of suite.entries()) {
        const prefix = replay ? 'Replay' : `Journey ${index + 1}/${suite.length}`;
        const { invalid, failed, played } = await play(list, prefix);
        if (invalid) {
          result = `Invalid journey · ${invalid} List unchanged.`;
          break;
        }
        if (failed) {
          if (removed !== -1 && failed !== signature) {
            result = `Different failure: ${failed}. List unchanged.`;
          } else {
            result = `Failed · ${build()} · ${prefix} · ${failed}`;
            steps = played;
            signature = failed;
          }
          break;
        }
        result = removed !== -1 ? 'No failure after removing that click. Put it back for you.' :
          `Passed · ${build()} · ${replay ? 'Replay' : `${suite.length} journeys`}`;
      }
    } finally {
      removed = -1;
      running = false;
      root.inert = false;
      render();
      root.querySelector('#result').focus({ preventScroll: true });
    }
  }

  function back() {
    active = 'W17';
    restored = false;
    run = null;
    trace = [];
    filter = '';
    message = '';
  }

  async function click(button) {
    const { step, build: variant, remove } = button.dataset;
    if (step) return perform(step);
    if (variant !== undefined) {
      corrected = variant === '1';
      if (steps.length) result = 'Replay the list on this screen.';
      message = '';
    }
    if (remove !== undefined) removed = removed === -1 ? Number(remove) : -1;
    switch (button.id) {
      case 'run': return execute(false);
      case 'replay': return execute(true);
      case 'mutation':
        mutation = !mutation;
        result = '';
        back();
        break;
      case 'return': back(); break;
      case 'reset':
        await save('reset');
        back();
        result = '';
        notice('Inbox reset. Trials and saved list unchanged.');
        break;
      case 'save-draft':
        message = (await save('claim', { id: active, action: 'DRAFT', draft: root.querySelector('#draft-text').value })).reason;
        notice(message);
        break;
      case 'save-replay':
        await save('replay', { seed, rule, steps });
        notice('List saved. Load it again after a reset.');
        break;
      case 'load-replay':
        ({ steps, seed, rule } = state().replay);
        removed = -1;
        signature = '';
        result = 'Saved list loaded. Replay before shortening.';
        break;
    }
    render();
  }

  return {
    render, click,
    generated(button) {
      if (button !== generatedButton) return false;
      pending = perform(button.dataset.step);
      return true;
    },
    change(input) {
      if (input.id === 'filter') {
        filter = input.value;
        render();
      }
      if (input.name === 'rule' || input.id === 'seed') {
        if (input.name === 'rule') rule = input.value;
        if (input.id === 'seed' && input.validity.valid) seed = input.valueAsNumber;
        result = '';
        root.querySelector('#result').textContent = '';
      }
    }
  };
}
