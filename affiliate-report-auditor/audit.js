export const STATUS_KEYS = ['valid', 'pending', 'cancelled', 'unmapped'];
export const DEMO_MAPPING = {
  group: 'Demo Sub ID', status: 'Demo status', amount: 'Demo commission TWD',
  labels: { valid: ['有效'], pending: ['處理中'], cancelled: ['取消'] },
};
export const DEMO_CSV = `Demo Sub ID,Demo status,Demo commission TWD
threads-a,有效,120.40
threads-a,處理中,80
threads-a,取消,60
threads-b,有效,42.75
threads-b,審核保留,18.25
,有效,20
threads-b,有效,
`;

export function parseCSV(text) {
  const input = text.replace(/^\uFEFF/u, '');
  const records = [];
  let row = [], field = '', state = 'start';
  const finishField = () => { row.push(field); field = ''; state = 'start'; };
  const finishRow = () => { finishField(); records.push(row); row = []; };
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (state === 'quoted') {
      if (ch !== '"') field += ch;
      else if (input[i + 1] === '"') { field += '"'; i++; }
      else state = 'closed';
      continue;
    }
    if (ch === ',') finishField();
    else if (ch === '\n' || ch === '\r') {
      finishRow();
      if (ch === '\r' && input[i + 1] === '\n') i++;
    } else if (state === 'closed' || (ch === '"' && state !== 'start')) {
      throw Error(`Malformed CSV near record ${records.length + 1}.`);
    } else if (ch === '"') state = 'quoted';
    else { field += ch; state = 'plain'; }
  }
  if (state === 'quoted') throw Error('CSV ends inside a quoted field.');
  if (row.length || field.length || state === 'closed') finishRow();
  return records;
}

export function readCSV(text) {
  const records = parseCSV(text);
  const header = records.shift()?.map(x => x.trim()) ?? [];
  if (header.length < 3) throw Error('Expected a comma-separated CSV with at least three columns.');
  if (header.some(x => !x) || new Set(header).size !== header.length) {
    throw Error('Column names must be non-empty and unique.');
  }
  const rows = [];
  for (const [i, cells] of records.entries()) {
    if (cells.length === 1 && !cells[0].trim()) continue;
    if (cells.length !== header.length) throw Error(`Wrong column count in CSV record ${i + 2}.`);
    rows.push({ cells, record: i + 2 });
  }
  return { header, rows };
}

export function cents(value) {
  const match = value.trim().match(/^([+-]?)((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+))(?:\.([0-9]{1,2}))?$/u);
  if (!match) return null;
  const [, sign, whole, fraction = ''] = match;
  if (whole.replaceAll(',', '').length > 18) return null;
  const result = BigInt(whole.replaceAll(',', '')) * 100n + BigInt(fraction.padEnd(2, '0'));
  return sign === '-' ? -result : result;
}

export function formatCents(value) {
  const negative = value < 0n;
  const number = negative ? -value : value;
  return `${negative ? '-' : ''}${number / 100n}.${String(number % 100n).padStart(2, '0')}`;
}

export function audit({ header, rows }, mapping) {
  const selections = ['group', 'status', 'amount'].map(k => header.indexOf(mapping[k]));
  if (selections.includes(-1) || new Set(selections).size !== 3) throw Error('Choose three different existing columns.');
  const labels = new Map();
  for (const key of STATUS_KEYS.slice(0, 3)) {
    for (const raw of mapping.labels?.[key] ?? []) {
      const label = raw.trim().toLowerCase();
      if (!label) continue;
      if (labels.has(label) && labels.get(label) !== key) throw Error('A status label cannot belong to two groups.');
      labels.set(label, key);
    }
  }
  if (!labels.size) throw Error('Map at least one status label.');
  const empty = () => Object.fromEntries(STATUS_KEYS.map(k => [k, { rows: 0, sum: 0n, missingAmount: 0 }]));
  const totals = empty(), byGroup = new Map(), badAmounts = [];
  const [groupIndex, statusIndex, amountIndex] = selections;
  const unknown = new Map();
  let unattributed = 0;
  for (const { cells, record } of rows) {
    const group = cells[groupIndex].trim() || null;
    const status = cells[statusIndex].trim();
    const key = labels.get(status.toLowerCase()) ?? 'unmapped';
    const amount = cents(cells[amountIndex]);
    if (key === 'unmapped') unknown.set(status, (unknown.get(status) ?? 0) + 1);
    if (amount === null) badAmounts.push(record);
    if (group === null) unattributed++;
    if (!byGroup.has(group)) byGroup.set(group, empty());
    for (const bucket of [totals[key], byGroup.get(group)[key]]) {
      bucket.rows++;
      if (amount === null) bucket.missingAmount++;
      else bucket.sum += amount;
    }
  }
  const groups = Array.from(byGroup).sort(([a], [b]) => a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);
  const convert = buckets => Object.fromEntries(STATUS_KEYS.map(k => [k, {
    rows: buckets[k].rows, commission: formatCents(buckets[k].sum), missingAmount: buckets[k].missingAmount,
  }]));
  return {
    rows: rows.length, unattributed, totals: convert(totals),
    groups: groups.map(([subId, buckets]) => ({ subId, buckets: convert(buckets) })),
    unknownStatuses: Array.from(unknown, ([label, rows]) => ({ label, rows })),
    invalidAmountRecords: badAmounts,
  };
}
