import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';
import { audit, cents, formatCents, parseCSV, readCSV, DEMO_CSV, DEMO_MAPPING } from './audit.js';
const summarize = input => audit(readCSV(input), DEMO_MAPPING);

test('UTF-8 BOM, quoted commas, escaped quotes, CRLF and multiline records', () => {
  assert.deepEqual(parseCSV('\uFEFFa,b,c\r\n"tag, abc","""valid""","1,002.30"\r\nx,"hey\nthere",10'), [
    ['a', 'b', 'c'], ['tag, abc', '"valid"', '1,002.30'], ['x', 'hey\nthere', '10'],
  ]);
});
test('malformed quoted fields or inconsistent widths fail explicitly', () => {
  assert.throws(() => parseCSV('a,"unterminated'), /quoted field/);
  assert.throws(() => parseCSV('"a"bb,c'), /Malformed CSV/);
  assert.throws(() => readCSV('a,b,c\n1,2'), /record 2/);
  assert.throws(() => readCSV('a,a,c'), /unique/);
});
test('fixed point arithmetic and invalid amounts', () => {
  assert.equal(cents('0.10') + cents('0.20'), 30n);
  assert.equal(formatCents(cents('-1,002.30')), '-1002.30');
  assert.equal(formatCents(cents('12')), '12.00');
  for (const invalid of ['', '1,23', '1e6', '4.002', 'NT$ 10']) assert.equal(cents(invalid), null);
});
test('demo keeps status buckets separate and does not treat unknown as valid', () => {
  const r = summarize(DEMO_CSV);
  assert.equal(r.rows, 7);
  assert.equal(r.unattributed, 1);
  assert.equal(r.totals.valid.commission, '183.15');
  assert.equal(r.totals.pending.commission, '80.00');
  assert.equal(r.totals.cancelled.commission, '60.00');
  assert.equal(r.totals.unmapped.commission, '18.25');
  assert.deepEqual(r.unknownStatuses, [{ label: '審核保留', rows: 1 }]);
  assert.deepEqual(r.invalidAmountRecords, [8]);
});
test('missing Sub ID is separate from a literal label of the same name', () => {
  const r = summarize(DEMO_CSV + '(No Sub ID),有效,1\n');
  assert.ok(r.groups.some(g => g.subId === '(No Sub ID)'));
  assert.ok(r.groups.some(g => g.subId === null));
});
test('requires explicit mapping and rejects overlap', () => {
  const data = readCSV(DEMO_CSV);
  assert.throws(() => audit(data, { ...DEMO_MAPPING, group: 'does-not-exist' }), /columns/);
  assert.throws(() => audit(data, { ...DEMO_MAPPING, labels: { valid: [' complete '], pending: ['Complete'] } }), /two groups/);
  assert.throws(() => audit(data, { ...DEMO_MAPPING, labels: {} }), /Map at least/);
});
test('CLI matches the synthetic fixture and reports invalid arguments', () => {
  const output = JSON.parse(execFileSync(process.execPath, ['cli.mjs', '--demo'], { encoding: 'utf8' }));
  assert.equal(output.totals.valid.commission, '183.15');
  assert.match(output.note, /not confirmed payouts/);
  const code = spawnSync(process.execPath, ['cli.mjs'], { encoding: 'utf8' });
  assert.equal(code.status, 1);
});
