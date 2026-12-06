import { audit, readCSV, DEMO_CSV, DEMO_MAPPING, STATUS_KEYS } from './audit.js';

const get = id => document.getElementById(id);
const columns = ['group', 'status', 'amount'];
const labels = STATUS_KEYS.slice(0, 3);
const announce = message => { get('notice').textContent = message; };
let loaded = null;
let revision = 0;
const node = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

function load(csv, label, mapping) {
  loaded = readCSV(csv);
  for (const key of columns) {
    const blank = node('option', 'Choose a column…');
    blank.value = '';
    get(key).replaceChildren(blank, ...loaded.header.map(c => {
      const opt = node('option', c); opt.value = c; return opt;
    }));
    get(key).value = mapping?.[key] ?? '';
  }
  for (const key of labels) get(key).value = mapping?.labels[key].join(', ') ?? '';
  get('mapping').hidden = false;
  get('results').hidden = true;
  announce(label + ' · ' + loaded.rows.length + ' records');
  if (mapping) run(mapping);
}

function displayRow(name, buckets) {
  const tr = document.createElement('tr');
  const heading = node('th', name);
  heading.scope = 'row';
  tr.append(heading);
  for (const key of STATUS_KEYS) {
    const item = buckets[key];
    const td = node('td', item.commission);
    td.append(node('small', item.rows + ' rows' + (item.missingAmount ? ' · ' + item.missingAmount + ' invalid amounts' : '')));
    tr.append(td);
  }
  return tr;
}

function run(mapping) {
  const result = audit(loaded, mapping);
  const fragment = document.createDocumentFragment();
  fragment.append(displayRow('All rows', result.totals));
  const shown = result.groups.slice(0, 200);
  for (const group of shown) fragment.append(displayRow(group.subId ?? '(No Sub ID)', group.buckets));
  get('rows').replaceChildren(fragment);
  const counts = [`${result.unattributed} without Sub ID`];
  if (shown.length < result.groups.length) counts.push('Showing the first 200 Sub IDs; totals cover all groups. Use the CLI for the complete breakdown.');
  if (result.unknownStatuses.length) {
    counts.push('Unmapped: ' + result.unknownStatuses.slice(0, 10).map(s => (s.label || '(blank)') + ' (' + s.rows + ')').join('; ')
      + (result.unknownStatuses.length > 10 ? '; more labels omitted' : ''));
  }
  if (result.invalidAmountRecords.length) {
    const first = result.invalidAmountRecords.slice(0, 12);
    counts.push('Amounts missing or invalid on ' + result.invalidAmountRecords.length + ' record(s); omitted from sums. Record IDs: ' + first.join(', ')
      + (result.invalidAmountRecords.length > first.length ? ', …' : ''));
  }
  get('checks').textContent = counts.join(' · ');
  get('results').hidden = false;
}

const fail = error => {
  get('results').hidden = true;
  announce(error.message);
};
get('demo').addEventListener('click', () => {
  revision++;
  get('upload').value = '';
  try { load(DEMO_CSV, 'Synthetic demo', DEMO_MAPPING); } catch (error) { fail(error); }
});
get('upload').addEventListener('change', async event => {
  const file = event.currentTarget.files[0];
  if (!file) return;
  const ticket = ++revision;
  loaded = null;
  get('mapping').hidden = true;
  get('results').hidden = true;
  announce('Reading locally…');
  try {
    if (file.size > 5_000_000) throw Error('Choose a file up to 5 MB, or use the CLI for larger reports.');
    const buffer = await file.arrayBuffer();
    if (ticket !== revision) return;
    let csv;
    try { csv = new TextDecoder('utf-8', { fatal: true }).decode(buffer); } catch { throw Error('Save the report as UTF-8 CSV, then try again.'); }
    load(csv, 'Local CSV loaded');
  } catch (error) { if (ticket === revision) fail(error); }
});
get('config').addEventListener('submit', event => {
  event.preventDefault();
  if (!loaded) return;
  try {
    run({
      ...Object.fromEntries(columns.map(key => [key, get(key).value])),
      labels: Object.fromEntries(labels.map(key => [key, get(key).value.split(',')])),
    });
    announce('Report audited locally.');
  } catch (error) { fail(error); }
});
