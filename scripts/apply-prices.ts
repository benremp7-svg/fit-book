// Applies prices from reports/link-report.json ONLY for the piece ids you name.
// Usage: npm run apply-prices -- anfHood nikeTech     or     npm run apply-prices -- --all
// Also sets the top-level checkedOn date to the report date.
import { readFileSync, writeFileSync } from 'node:fs';
import type { LinkResult } from './check-links';

const report = JSON.parse(readFileSync('reports/link-report.json', 'utf8')) as { checkedAt: string; results: LinkResult[] };
const args = process.argv.slice(2);
const all = args.includes('--all');
const changed = report.results.filter(
  (r) => r.status === 'price changed' && r.priceSeen !== null && (all || args.includes(r.id)),
);
if (!changed.length) {
  console.log('Nothing to apply. Name piece ids from the report, or pass --all.');
  process.exit(0);
}
const path = 'src/data/lookbook.json';
let text = readFileSync(path, 'utf8');
for (const r of changed) {
  // Edit in place so the file keeps its one-line-per-item layout.
  const re = new RegExp(`(\\{"id":"${r.id}",[^\\n]*?"price":)([0-9.]+)`);
  if (!re.test(text)) {
    console.log(`skip ${r.id}: not found`);
    continue;
  }
  text = text.replace(re, `$1${r.priceSeen}`);
  console.log(`${r.id}: $${r.priceOnFile} -> $${r.priceSeen}`);
}
text = text.replace(/"checkedOn":"[0-9-]+"/, `"checkedOn":"${report.checkedAt}"`);

// Keep each outfit's stored total in step with the new prices.
const data = JSON.parse(text) as {
  pieces: { id: string; price: number }[];
  outfits: { number: number; top: { piece: string }; bottom: { piece: string }; shoes: { piece: string }; extras: { piece: string }[]; total: number }[];
};
const price = new Map(data.pieces.map((p) => [p.id, p.price]));
for (const o of data.outfits) {
  const total = Math.round([o.top, o.bottom, o.shoes, ...o.extras].reduce((s, x) => s + price.get(x.piece)!, 0) * 100) / 100;
  if (total === o.total) continue;
  const re = new RegExp(`(\\{"number":${o.number},[^\\n]*?"total":)([0-9.]+)`);
  text = text.replace(re, `$1${total}`);
  console.log(`No. ${o.number} total: $${o.total} -> $${total}`);
}
JSON.parse(text); // must still be valid JSON before writing
writeFileSync(path, text);

// The applied prices now match the page, so drop their "price may have changed" note.
const statusPath = 'src/data/link-status.json';
const status = JSON.parse(readFileSync(statusPath, 'utf8')) as { pieces: Record<string, { status: string; priceSeen: number | null }> };
for (const r of changed) {
  const samePage = r.finalUrl === '' || r.finalUrl === r.url;
  status.pieces[r.id] = { status: samePage ? 'ok' : 'redirected', priceSeen: null };
}
writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');
console.log(`checkedOn -> ${report.checkedAt}. Outfit totals are computed from prices, so they update automatically.`);
