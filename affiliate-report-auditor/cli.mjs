import { readFile } from 'node:fs/promises';
import { audit, readCSV, DEMO_CSV, DEMO_MAPPING } from './audit.js';

try {
  const args = process.argv.slice(2);
  if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
    console.log('node cli.mjs --demo\nnode cli.mjs REPORT.csv COLUMN-MAPPING.json');
  } else {
    const demo = args.length === 1 && args[0] === '--demo';
    if (!demo && args.length !== 2) throw Error('Expected --demo or REPORT.csv COLUMN-MAPPING.json.');
    const csv = demo ? DEMO_CSV : await readFile(args[0], 'utf8');
    const mapping = demo ? DEMO_MAPPING : JSON.parse(await readFile(args[1], 'utf8'));
    const report = audit(readCSV(csv), mapping);
    console.log(JSON.stringify({ note: 'Reported commission by mapped status; not confirmed payouts. Counts are CSV records, not distinct orders.', ...report }, null, 2));
  }
} catch (e) {
  // Do not echo raw fields or local paths in CLI errors.
  const message = e.code ? `File read failed (${e.code}).` : e instanceof SyntaxError ? 'Invalid mapping JSON.' : e.message;
  console.error(message);
  process.exitCode = 1;
}
