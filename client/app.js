import { card } from './cards.js';
import { lab } from './lab.js';
import { evaluation } from './eval.js';

const root = document.querySelector('#workspace');
const dialog = document.querySelector('dialog');
const error = document.querySelector('#error');
const status = document.querySelector('#notice');
let state;
let page;
let busy = false;
let navigating = false;
let timer;

function notice(message) {
  clearTimeout(timer);
  status.textContent = message;
  timer = setTimeout(() => { status.textContent = ''; }, 4500);
}

function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

async function api(route, body) {
  const res = await fetch(`/api/${route}`, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}

async function save(route, input) {
  const { outcome, ...next } = await api(route, { ...input, revision: state.revision });
  state = next;
  return outcome;
}

function report(exception) {
  dialog.close();
  error.hidden = false;
  error.textContent = `Could not finish. ${exception.message}`;
  error.scrollIntoView({ block: 'nearest' });
}

async function handle(fn) {
  if (busy) return;
  busy = true;
  error.hidden = true;
  root.setAttribute('aria-busy', 'true');
  try {
    await fn();
  } catch (exception) {
    report(exception);
  } finally {
    busy = false;
    root.removeAttribute('aria-busy');
    if (navigating && state) navigate();
  }
}

function route() {
  const round = ['eval', 'compare'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'lab';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === `#${round}`) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('#card').innerHTML = card(round);
  const tools = { root, api, save, state: () => state, notice, escape, report };
  page = round === 'lab' ? lab(tools) : evaluation(tools, round);
  page.render();
  window.scrollTo(0, 0);
}

root.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || !page) return;
  if (page.generated?.(button)) return;
  handle(() => page.click(button));
});
root.addEventListener('input', event => page?.input?.(event.target));
root.addEventListener('change', event => {
  if (!busy && page?.change) handle(() => page.change(event.target));
});
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  root.focus();
  root.scrollIntoView();
};
function navigate() {
  navigating = busy;
  if (busy && root.inert) notice('Finishing this journey before switching rounds.');
  if (busy || !state) return;
  handle(async () => {
    await page.flush?.();
    route();
  });
}
window.addEventListener('hashchange', navigate);
window.addEventListener('beforeunload', event => {
  if (busy || page?.dirty?.()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
document.querySelector('#progress').onclick = () => handle(async () => {
  await page?.flush?.();
  dialog.showModal();
});
document.querySelector('#close').onclick = () => dialog.close();
document.querySelector('#restore').onchange = event => handle(async () => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || !confirm('Replace current progress with this checkpoint?')) return;
  if (file.size > 1_000_000) throw new Error('Checkpoint too large.');
  await save('restore', { checkpoint: JSON.parse(await file.text()) });
  dialog.close();
  route();
  notice('Checkpoint restored.');
});
document.querySelector('#clear').onclick = () => handle(async () => {
  if (!confirm('Remove all saved workshop data from this server?')) return;
  await save('clear');
  dialog.close();
  history.replaceState(null, '', '#lab');
  route();
  notice('Workshop data cleared.');
});
handle(async () => {
  state = await api('state');
  route();
});
