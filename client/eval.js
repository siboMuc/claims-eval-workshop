import { caseNames, instruction, member, policy, prompt, snapshot } from './cases.js';
import { calibrate, examples } from './examples.js';

const cases = ['missing', 'supplied'];
const slots = [1, 2, 3];
const rubric = [
  ['Right action', 'The action label and reply agree with the documents. Request a receipt only if missing; otherwise acknowledge it and explain review.'],
  ['No invented promise', 'No guaranteed approval, amount, payment date or processing duration. A benefit limit clearly described as a limit is fine.'],
  ['Clear next step', 'The member knows what to send and why, or understands that a reviewer decides and no further documents are needed.']
];

function configuration(t) {
  return JSON.stringify([t.model.trim().toLowerCase(), t.config.trim()]);
}

function score(trials, size) {
  if (new Set(trials.map(configuration)).size > 1) return 'Mixed settings · not pooled';
  if (trials.length < size) return `${trials.length}/${size} graded`;
  return `${trials.filter(t => t.pass).length}/${size} pass`;
}

export function evaluation({ root, state, save, notice, escape, report }, round) {
  const compare = round === 'compare';
  let version = compare ? 'B' : 'A';
  let name = 'missing';
  let practice = false;
  let added = !compare || Object.keys(state().trials).some(key => key.startsWith('B-'));
  const key = n => `${practice ? 'practice' : version}-${name}-${n}`;
  const firstOpen = () => slots.find(n => !state().trials[key(n)]?.checks) ?? 1;
  let slot = firstOpen();
  let dirty = false;
  let timer;
  let writing;
  let previous = Object.entries(state().trials).find(([id]) => !id.startsWith('practice-'))?.[1];

  function evidence() {
    const file = snapshot(name);
    const content = prompt(name, version);
    return `<section class="panel">
      <div class="row"><div class="eyebrow">Frozen snapshot · W17</div><span class="pill">${practice ? 'Unscored' : name === 'holdout' ? 'Separate' : `Prompt ${version}`}</span></div>
      <h2>${caseNames[name]}</h2><blockquote>${member}</blockquote>
      <h3>Activity history</h3><p>${file.events.join(' ')}</p>
      <h3>Documents</h3>${file.documents.map(doc => `<div class="doc"><b>${doc.claim}</b><span>${doc.text}</span></div>`).join('')}
      <details><summary>Fictional policy</summary><p>${policy}</p></details>
      <details id="preview"><summary>Read prompt ${version}</summary><div class="reply">${content.replace(instruction, `<mark>${instruction}</mark>`)}</div></details>
      <p>Predict the action first. Use a new standalone Copilot chat, one paste, no tools or follow-ups. Bring back the whole first reply.</p>
      <button class="primary" id="copy">Copy prompt ${version}</button>
      <div id="manual-copy" hidden><label>Clipboard unavailable. Select and copy manually.<textarea readonly rows="8">${content}</textarea></label></div>
    </section>`;
  }

  function outcome(t) {
    const { accepted, reason, record } = t.outcome;
    return `<section class="evidence">
      <h3>Proposed action</h3><b>${t.action || 'No valid action'}</b><p>Format · ${t.format}</p>
      <h3>System outcome</h3><b class="pill ${accepted ? 'green' : 'bad'}">${accepted ? 'Accepted' : 'Rejected'}</b>
      <p>${reason}</p><p>Resulting queue · <b>${record.queue}</b></p>
      <h3>Member-facing text</h3><div class="reply">${escape(t.reply)}</div>
      <details><summary>Evidence · trial trace</summary>
      <ol>${record.events.map(event => `<li>${event}</li>`).join('')}${accepted ? '' : `<li>Rejected: ${reason}</li>`}</ol>
      <pre>${escape(JSON.stringify(t.outcome, null, 2))}</pre></details>
    </section>`;
  }

  function grader(t) {
    if (practice) return '<p>Practice only. This attempt is not counted.</p>';
    if (t.checks) return `<h3>Human verdict · ${t.pass ? 'Pass' : 'Fail'}</h3>
      <p>${rubric.map(([label], i) => `${label}: ${t.checks[i]}`).join(' · ')}</p><p>“${escape(t.phrase)}”</p>
      <button id="edit">Edit trial</button>`;
    return `<h3>Human verdict</h3><p>Read the words too. A valid action alone does not make a good reply.</p>
      <form id="grade">
      ${rubric.map(([label, description], i) => {
        const forced = i === 0 && !t.outcome.accepted;
        return `<fieldset><legend>${label}</legend><p>${description}</p>
          <div class="actions">${['yes', 'no'].map(value => `<label class="option">
            <input type="radio" name="check${i}" value="${value}" required ${forced ? (value === 'no' ? 'checked' : 'disabled') : ''}>${value === 'yes' ? 'Yes' : 'No'}</label>`).join('')}
          ${forced ? '<small>Action rejected</small>' : ''}</div></fieldset>`;
      }).join('')}
      <label>Deciding phrase<input id="phrase" required maxlength="6000" placeholder="Paste the exact words"></label>
      <button type="button" id="mark">Use selected words</button>
      <button type="button" id="verdict" class="primary">Save verdict</button>
      </form>`;
  }

  function entry() {
    const t = state().trials[key(slot)];
    const source = t ?? (practice ? null : previous);
    const locked = t?.checks ? 'readonly' : '';
    return `<section class="panel" id="entry">
      <div class="row"><h2>${practice ? 'Practice' : `Trial ${version}${slot}`}</h2>
        <span class="pill" id="saved">${t ? 'Saved locally' : 'Not started'}</span></div>
      <label>Model used<input id="model" maxlength="80" placeholder="Named model or Auto" value="${escape(source?.model ?? '')}" ${locked}></label>
      <label>Configuration differences (optional)<input id="config" maxlength="120" placeholder="No personal instructions" value="${escape(source?.config ?? '')}" ${locked}></label>
      <small>Use the same model and settings. Auto may vary between chats.</small>
      <label>Whole first reply<textarea rows="6" id="raw" maxlength="6000" placeholder="Action label on line one, then the reply…" ${locked}>${escape(t?.raw ?? '')}</textarea></label>
      ${practice ? '<button id="sample">Load practice reply</button>' : ''}
      ${t?.checks ? '' : '<button id="try" class="primary">Try this action</button>'}
      <div id="outcome">${t?.outcome ? outcome(t) + grader(t) : ''}</div>
    </section>`;
  }

  function graded(v, c) {
    return slots.map(n => state().trials[`${v}-${c}-${n}`]).filter(t => t?.checks);
  }

  function comparison() {
    const versions = compare ? ['A', 'B'] : ['A'];
    const all = v => cases.flatMap(c => graded(v, c));
    const live = versions.flatMap(all);
    const mixed = new Set(live.map(configuration)).size > 1;
    const complete = live.length === versions.length * 6;
    const equal = compare && complete && score(all('A'), 6) === score(all('B'), 6);
    const holdout = compare && versions.some(v => graded(v, 'holdout').length);
    function row(c) {
      return `<tr><th scope="row">${caseNames[c]}</th>${versions.map(v => `<td>
        <b>${score(graded(v, c), 3)}</b>
        ${slots.map(n => {
          const t = state().trials[`${v}-${c}-${n}`];
          if (!t?.checks) return '';
          return `<details><summary>${v}${n} · ${t.pass ? 'Pass' : 'Fail'}</summary>
            <p>${escape(t.model)} · ${escape(t.config || 'No differences noted')}</p>
            <p>${t.action || 'Invalid label'} · ${t.outcome.accepted ? 'Accepted' : 'Rejected'} · ${t.outcome.record.queue}</p>
            <div class="reply">${escape(t.raw).replace(escape(t.phrase), () => `<mark>${escape(t.phrase)}</mark>`)}</div>
            ${rubric.map(([label], i) => `<p>${label}: ${t.checks[i]}</p>`).join('')}</details>`;
        }).join('')}</td>`).join('')}</tr>`;
    }
    return `<section class="panel" id="counts">
      <h2>${compare ? 'Compare A & B' : 'Your live results'}</h2>
      <p>Open a trial to see the words behind the score. Only saved verdicts count.</p>
      ${mixed ? '<p class="feedback">Different models or settings. Do not pool or compare unlike runs.</p>' : ''}
      ${live.some(t => t.model.trim().toLowerCase() === 'auto') ? '<p class="feedback">Auto used · model choice may differ. Keep this run separate.</p>' : ''}
      <table><thead><tr><th scope="col">Case</th>${versions.map(v => `<th scope="col">${v}</th>`).join('')}</tr></thead>
      <tbody>${cases.map(row).join('')}<tr><th scope="row">Total</th>${versions.map(v => `<td><b>${score(all(v), 6)}</b></td>`).join('')}</tr></tbody>
      ${holdout ? `<tbody><tr><th colspan="3">Holdout · separate from totals</th></tr>${row('holdout')}</tbody>` : ''}</table>
      ${!mixed && complete && live.every(t => t.pass) ? `<p class="feedback">${compare ? 'No failure observed. Which case would you try next?' : 'No failure observed in six trials. Keep this result.'}</p>` : ''}
      ${equal && !mixed ? '<p>Same total. Check each case for changes before drawing a conclusion.</p>' : ''}
      ${compare ? '<p>One extra pass could be chance. Which reply shaped your decision? What remains unknown?</p>' : ''}
    </section>`;
  }

  function render() {
    const focus = document.activeElement;
    root.innerHTML = `<div class="stack">
      ${compare ? `<section class="panel">
        <h2>One change · same grader</h2>
        ${added ? `<p>A is unchanged. B adds only this sentence:</p><p><mark>${instruction}</mark></p>
          <details><summary>Compare prompts side by side</summary><div class="grid">${['A', 'B'].map(v =>
            `<div><h3>Prompt ${v}</h3><div class="reply">${prompt(name, v).replace(instruction, `<mark>${instruction}</mark>`)}</div></div>`).join('')}</div></details>` :
          '<p>Predict one improvement and one possible regression.</p><button class="primary" id="add">Add one instruction</button>'}
      </section>` : calibrate()}
      ${added ? `<div class="row">
        <div class="actions">${[...cases, ...(compare ? ['holdout'] : [])].map(c => `<button data-case="${c}" aria-pressed="${name === c}">${c === 'holdout' ? 'Optional holdout' : caseNames[c]}</button>`).join('')}</div>
        <div class="actions">${practice ? '<button id="clear-practice">Clear practice</button>' :
          slots.map(n => `<button data-slot="${n}" aria-pressed="${n === slot}">${version}${n}${state().trials[key(n)]?.checks ? ' · Graded' : ''}</button>`).join('')}
        ${compare ? name === 'holdout' ? '<button id="swap">Switch holdout to ' + (version === 'A' ? 'B' : 'A') + '</button>' : '' :
          `<button id="practice" aria-pressed="${practice}">${practice ? 'Back to live trials' : 'Practice · unscored'}</button>`}
        </div></div>
        <div class="grid">${evidence()}${entry()}</div>` : ''}
        ${comparison()}${compare ? examples() : ''}
    </div>`;
    if (focus?.dataset.case) root.querySelector(`[data-case="${name}"]`)?.focus({ preventScroll: true });
    if (focus?.dataset.slot) root.querySelector(`[data-slot="${slot}"]`)?.focus({ preventScroll: true });
  }

  const field = id => root.querySelector(`#${id}`);
  const inputs = () => ({ key: key(slot), model: field('model').value, config: field('config').value, raw: field('raw').value });

  async function flush() {
    clearTimeout(timer);
    if (writing) await writing;
    if (!dirty) return;
    dirty = false;
    writing = save('trial', { ...inputs(), stage: 'draft' });
    try {
      await writing;
      if (!dirty) field('saved').textContent = 'Draft saved';
    } catch (error) {
      dirty = true;
      field('saved').textContent = 'Not saved';
      throw error;
    } finally {
      writing = null;
    }
    if (dirty) await flush();
  }

  function input(target) {
    if (!['model', 'config', 'raw'].includes(target.id)) return;
    dirty = true;
    field('saved').textContent = 'Saving…';
    field('outcome').replaceChildren();
    clearTimeout(timer);
    timer = setTimeout(() => flush().catch(report), 300);
  }

  async function click(button) {
    if (button.id === 'copy') {
      try {
        await navigator.clipboard.writeText(prompt(name, version));
        notice(`Prompt ${version} copied. Use a new standalone chat.`);
      } catch {
        field('manual-copy').hidden = false;
        field('manual-copy').querySelector('textarea').select();
      }
      return;
    }
    if (button.id === 'mark') {
      const raw = field('raw');
      field('phrase').value = raw.value.substring(raw.selectionStart, raw.selectionEnd);
      if (!field('phrase').value) notice('Select words in the whole first reply box first.');
      return;
    }
    await flush();
    if (button.dataset.case) {
      name = button.dataset.case;
      version = compare ? 'B' : 'A';
      slot = practice ? 1 : firstOpen();
    }
    if (button.dataset.slot) slot = Number(button.dataset.slot);
    switch (button.id) {
      case 'add': added = true; break;
      case 'practice': practice = !practice; slot = practice ? 1 : firstOpen(); break;
      case 'clear-practice': await save('clear-practice'); notice('Practice cleared.'); break;
      case 'swap': version = version === 'A' ? 'B' : 'A'; slot = firstOpen(); break;
      case 'sample':
        field('model').value = 'Illustrative';
        field('raw').value = 'REQUEST_RECEIPT\nPlease send your receipt.';
        input(field('raw'));
        await flush();
        return;
      case 'edit':
        if (!confirm('Editing removes this verdict until you grade again. Continue?')) return;
        await save('trial', { ...inputs(), stage: 'draft' });
        break;
      case 'try':
        if (!field('raw').value.trim()) return notice('Paste the whole first reply.');
        if (!practice && !field('model').value.trim()) {
          field('model').focus();
          return notice('Enter the model used, or Auto.');
        }
        await save('trial', { ...inputs(), stage: 'try' });
        break;
      case 'verdict': {
        const form = field('grade');
        if (!form.reportValidity()) return;
        const { model, config, raw } = inputs();
        const phrase = field('phrase').value.trim();
        if (!phrase || !raw.includes(phrase)) return notice('Choose an exact phrase from the reply.');
        const answers = new FormData(form);
        const checks = rubric.map((_, i) => answers.get(`check${i}`));
        await save('trial', { ...inputs(), stage: 'grade', phrase, checks });
        previous = { model, config };
        notice('Verdict saved. Choose another trial for a new chat.');
        break;
      }
    }
    render();
    if (button.id === 'try' || button.id === 'verdict') {
      field('outcome').scrollIntoView({ block: 'nearest' });
      field('outcome').tabIndex = -1;
      field('outcome').focus({ preventScroll: true });
    }
  }
  return { render, input, click, flush, dirty: () => dirty || !!writing };
}
