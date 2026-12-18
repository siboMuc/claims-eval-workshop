const $ = selector => document.querySelector(selector);
const main = $('#main');
const money = amount => `₹${amount.toLocaleString('en-IN')}`;
const esc = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
let query = '';
let filter = '';
let records = [];
let epoch = 0;
let timer;

async function request(path, body) {
  const res = await fetch(`/api/${path}`, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function failure(error) {
  $('#error').textContent = error.message;
  $('#error').hidden = false;
  $('#error').scrollIntoView({ block: 'nearest' });
}

function announce(message) {
  clearTimeout(timer);
  $('#status').textContent = message;
  timer = setTimeout(() => { $('#status').textContent = ''; }, 4000);
}

function heading(section, title, subtitle) {
  document.title = `${title} · Evergreen Health`;
  return `<div class="heading"><div class="overline">${section}</div><h1>${title}</h1><p>${subtitle}</p></div>`;
}

function badge(claim) {
  const style = { Approved: 'mint', Rejected: 'red', 'In review': 'blue', 'Awaiting receipt': 'gold' };
  return `<span class="badge ${style[claim.status] ?? ''}">${claim.status}</span>`;
}

function receipt(claim) {
  return `<span class="receipt ${claim.hasReceipt ? 'paid' : 'missing'}">${claim.hasReceipt ? 'Receipt received' : 'Receipt missing'}</span>`;
}

function inbox() {
  main.innerHTML = heading('Member services', 'Claims inbox', 'Find a claim, check the documents and choose the next action.') +
    `<section class="panel" aria-label="Inbox">
      <div class="row filters">
        <label>Search claims<input type="search" placeholder="Claim ID, member, city or service" id="search"></label>
        <label>Filter by status<select id="filter"><option value="">All statuses</option>
          ${['Submitted', 'Awaiting receipt', 'In review', 'Approved', 'Rejected'].map(status => `<option>${status}</option>`).join('')}
        </select></label>
        <span id="count" aria-live="polite"></span>
      </div>
      <div class="columns" aria-hidden="true"><span>Claim</span><span>Member</span><span>Service</span><span>Claimed</span><span>Evidence</span><span>Status</span></div>
      <div id="list"></div>
    </section>`;
  $('#search').value = query;
  $('#filter').value = filter;
  $('#search').oninput = event => { query = event.target.value; list(); };
  $('#filter').onchange = event => { filter = event.target.value; list(); };
  list();
}

function list() {
  const shown = records.filter(c => (!filter || c.status === filter) &&
    [c.id, c.name, c.city, c.service].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  $('#count').textContent = `${shown.length} of ${records.length} claims`;
  $('#list').innerHTML = shown.map(c => `<a class="claim-row" href="#claim/${c.id}" aria-label="Open ${c.id} · ${c.name}">
    <b>${c.id}</b><span><strong>${c.name}</strong><small>${c.city}</small></span>
    <span>${c.service}<small>${c.date}</small></span><b>${money(c.amount)}</b>${receipt(c)}${badge(c)}
    </a>`).join('') || '<p class="empty">No matching claims. Try another name or status.</p>';
}

function documents(c) {
  return `<section class="panel"><div class="row"><h2>Documents</h2>${receipt(c)}</div>
    ${c.documents.map(doc => `<div class="doc"><strong>${doc.kind === 'receipt' ? 'Paid receipt' : 'Booking'}</strong><span>${doc.text}</span></div>`).join('')}
    ${!c.hasReceipt && !c.notice ? `<button data-action="ATTACH_RECEIPT" data-id="${c.id}">Attach paid receipt</button>` : ''}
  </section>`;
}

function benefits(c) {
  const { remaining, used, limit } = c.benefit;
  return `<section class="panel"><h2>Annual benefit · ${c.year}</h2>
    <p class="amount">up to ${money(remaining)} <small>· limit, not a promise</small></p>
    <progress aria-label="Benefit used" value="${used}" max="${limit}"></progress>
    <small>${money(used)} used of ${money(limit)} this year</small></section>`;
}

function result(c) {
  return `<section class="panel"><div class="row"><h2>Payout · ${money(c.payout)}</h2>${badge(c)}</div>
    <h3>Member notice preview</h3><blockquote>${esc(c.notice)}</blockquote></section>`;
}

function detail(c) {
  main.innerHTML = `<div class="row back"><a href="#inbox">← Claims inbox</a><button id="reopen">Reopen claim</button></div>` +
    heading(`Claim ${c.id} · ${c.date} ${c.year}`, c.name, `${c.city} · ${c.service} · ${money(c.amount)}`) +
    `<div class="grid">
      <div class="stack">
        <section class="panel"><div class="row"><h2>Member message</h2>${badge(c)}</div>
          <blockquote>${c.message}</blockquote>
          <button data-prompt="${c.id}">Draft reply with AI</button>
        </section>
        ${documents(c)}
        <section class="panel"><h2>Timeline</h2><ol>${c.events.map(event => `<li>${esc(event)}</li>`).join('')}</ol></section>
      </div>
      <div class="stack">
        ${c.notice ? result(c) : `<section class="panel next"><h2>Next action</h2>
          ${c.nextAction ? `<button class="primary" data-action="${c.nextAction}" data-id="${c.id}">${c.nextAction === 'SEND_FOR_REVIEW' ? 'Send to reviewer' : 'Request receipt'}</button>` :
            c.status === 'In review' ? `<a href="#reviewer/${c.id}">Open in reviewer queue</a>` : '<p>Waiting for the member’s receipt.</p>'}
          ${c.reminder ? '<p>Reminder draft saved · not sent</p>' : !c.hasReceipt ? `<button data-action="SAVE_REMINDER" data-id="${c.id}">Save reminder</button>` : ''}
        </section>`}
        ${benefits(c)}
        <aside class="panel"><h2>Other claims</h2>${records.filter(other => other.member === c.member && other.id !== c.id)
          .map(other => `<a href="#claim/${other.id}">${other.id} · ${other.service}</a>`).join('') || '<p>No other claims for this member.</p>'}</aside>
      </div>
    </div>`;
}

function reviewer(id) {
  const queue = records.filter(c => c.reviewable);
  const decided = records.filter(c => c.notice);
  const selected = [...queue, ...decided].find(c => c.id === id) ?? queue[0] ?? decided[0];
  const group = (title, items) => `<section class="panel"><h2>${title} · ${items.length}</h2>
    ${items.map(c => `<a class="queue" href="#reviewer/${c.id}" ${selected === c ? 'aria-current="true"' : ''}>
      <span><b>${c.id} · ${c.name}</b><small>${c.city} · ${money(c.amount)}</small></span>${badge(c)}</a>`).join('') || '<p>No claims here.</p>'}</section>`;
  const c = selected;
  main.innerHTML = heading('Clinical review', 'Reviewer & Payouts', 'Check evidence, record a decision and preview the member notice.') +
    `<div class="grid review"><div class="stack">${group('Review queue', queue)}${group('Decisions', decided)}</div>
      ${c ? `<article class="stack" aria-label="Selected claim">
        <section class="panel"><div class="row"><h2>${c.id} · ${c.name}</h2><a href="#claim/${c.id}">Open claim</a></div>
        <p>${c.service} · ${c.date} · ${money(c.amount)}</p></section>
        ${documents(c)}${benefits(c)}
        ${c.notice ? result(c) : `<section class="panel"><h2>Proposed payout · ${money(c.estimate)}</h2>
          <label>Rejection reason<input id="reason" maxlength="300" placeholder="Required only for rejection"></label>
          <div class="actions"><button class="primary" data-decision="Approved" data-id="${c.id}">Approve</button>
          <button class="danger" data-decision="Rejected" data-id="${c.id}">Reject</button></div></section>`}
      </article>` : '<p>No claims are available for review.</p>'}
    </div>`;
}

async function render() {
  const token = ++epoch;
  const [page, id] = location.hash.slice(1).split('/');
  const data = await request('claims');
  if (token !== epoch) return;
  records = data;
  $('#error').hidden = true;
  $('dialog').close();
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (page === 'reviewer' ? '#reviewer' : '#inbox')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const selected = records.find(c => c.id === id);
  if (page === 'reviewer') reviewer(id);
  else if (page === 'claim' && selected) detail(selected);
  else inbox();
  main.focus({ preventScroll: true });
}

async function click(button) {
  const { action, id, decision, prompt } = button.dataset;
  if (prompt) {
    $('#prompt').value = (await request(`claims/${prompt}/prompt`)).prompt;
    $('#copy-status').textContent = '';
    $('dialog').showModal();
    return;
  }
  if (button.id === 'close') return $('dialog').close();
  if (button.id === 'copy') {
    try {
      await navigator.clipboard.writeText($('#prompt').value);
      $('#copy-status').textContent = 'Prompt copied';
    } catch {
      $('#prompt').select();
      $('#copy-status').textContent = 'Clipboard unavailable. Copy the selected text.';
    }
    return;
  }
  if (button.id === 'reset') {
    if (!confirm('Restore the original fictional records and discard all decisions?')) return;
    await request('reset', {});
    query = filter = '';
    history.replaceState(null, '', '#inbox');
    announce('Original records restored.');
  } else if (decision) {
    await request(`claims/${id}/decision`, { decision, reason: $('#reason').value });
    history.replaceState(null, '', `#reviewer/${id}`);
    announce(`${id} · ${decision}`);
  } else if (action) {
    const updated = await request(`claims/${id}/actions`, { action });
    announce(updated.events.at(-1));
  } else if (button.id === 'reopen') announce('Latest claim loaded.');
  await render();
}

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  button.disabled = true;
  try { await click(button); }
  catch (error) { failure(error); }
  finally { button.disabled = false; }
});
$('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
};
window.addEventListener('hashchange', () => render().catch(failure));
render().catch(failure);
