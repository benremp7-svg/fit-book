// Applies prices from reports/link-report.json ONLY for the ids you name.
// Ids are piece ids ("anfHood") or a piece's color ("anfBaggyChino@High Rise").
// Usage: npm run apply-prices -- anfHood "vvCord@Khaki"     or     npm run apply-prices -- --all
//        add --dry to print what would change without writing anything.
// Each applied piece gets checkedOn = report date; the book's checkedOn moves to the report date.
import { readFileSync, writeFileSync } from 'node:fs';
import type { LinkResult } from './check-links';

interface ColorInfo { price: number; url: string }
interface PieceJson { id: string; price: number; checkedOn: string; colorInfo?: Record<string, ColorInfo> }
interface SlotJson { piece: string; color: string }
interface OutfitJson { number: number; top: SlotJson; bottom: SlotJson; shoes: SlotJson; layer?: SlotJson; extras: SlotJson[]; total?: number }

const report = JSON.parse(readFileSync('reports/link-report.json', 'utf8')) as { checkedAt: string; results: LinkResult[] };
const args = process.argv.slice(2);
const all = args.includes('--all');
const dry = args.includes('--dry');
const changed = report.results.filter(
  (r) => r.status === 'price changed' && r.priceSeen !== null && (all || args.includes(r.id) || args.includes(r.piece)),
);
if (!changed.length) {
  console.log('Nothing to apply. Name ids from the report, or pass --all.');
  process.exit(0);
}

const path = 'src/data/lookbook.json';
const lines = readFileSync(path, 'utf8').split('\n');
// The file keeps one item per line; edit just the lines that change.
const lineOf = (re: RegExp) => lines.findIndex((l) => re.test(l));
const readLine = <T>(i: number): { obj: T; comma: boolean } => {
  const raw = lines[i].trim();
  const comma = raw.endsWith(',');
  return { obj: JSON.parse(comma ? raw.slice(0, -1) : raw) as T, comma };
};
const writeLine = (i: number, obj: unknown, comma: boolean) => {
  const indent = lines[i].match(/^\s*/)![0];
  lines[i] = indent + JSON.stringify(obj) + (comma ? ',' : '');
};

const pieces = new Map<string, PieceJson>();
for (const r of changed) {
  const i = lineOf(new RegExp(`^\\s*\\{"id":"${r.piece}",`));
  if (i < 0) { console.log(`skip ${r.id}: piece not found`); continue; }
  const { obj: p, comma } = readLine<PieceJson>(i);
  const before = r.color ? p.colorInfo?.[r.color]?.price : p.price;
  if (r.color && p.colorInfo?.[r.color]) p.colorInfo[r.color].price = r.priceSeen!;
  else if (!r.color) {
    // The main link's price: colors that share the main link share its price.
    for (const c of Object.values(p.colorInfo ?? {})) if (c.price === p.price) c.price = r.priceSeen!;
    p.price = r.priceSeen!;
  }
  if (p.colorInfo) p.price = Math.min(...Object.values(p.colorInfo).map((c) => c.price));
  p.checkedOn = report.checkedAt;
  writeLine(i, p, comma);
  pieces.set(p.id, p);
  console.log(`${r.id}: $${before} -> $${r.priceSeen}`);
}

// Keep each outfit's stored total in step (the site computes totals itself; this keeps the file honest).
const allPieces = new Map<string, PieceJson>();
for (const l of lines) {
  const m = l.match(/^\s*\{"id":"([^"]+)",/);
  if (m && l.includes('"category"')) allPieces.set(m[1], readLine<PieceJson>(lines.indexOf(l)).obj);
}
const priceOf = (s: SlotJson) => { const p = allPieces.get(s.piece)!; return p.colorInfo?.[s.color]?.price ?? p.price; };
lines.forEach((l, i) => {
  if (!/^\s*\{"name":.*"number":/.test(l)) return;
  const { obj: o, comma } = readLine<OutfitJson>(i);
  if (o.total === undefined) return;
  const slots = [o.top, o.bottom, o.shoes, ...(o.layer ? [o.layer] : []), ...o.extras];
  if (!slots.some((s) => pieces.has(s.piece))) return;
  const total = Math.round(slots.reduce((sum, s) => sum + priceOf(s), 0) * 100) / 100;
  if (total !== o.total) { console.log(`No. ${o.number} total: $${o.total} -> $${total}`); o.total = total; writeLine(i, o, comma); }
});

const text = lines.join('\n').replace(/"checkedOn":"[0-9-]+"/, `"checkedOn":"${report.checkedAt}"`);
JSON.parse(text); // must still be valid JSON before writing
if (dry) { console.log('Dry run: nothing written.'); process.exit(0); }
writeFileSync(path, text);

// The applied prices now match the page, so drop their "price may have changed" note.
const statusPath = 'src/data/link-status.json';
const status = JSON.parse(readFileSync(statusPath, 'utf8')) as { pieces: Record<string, { status: string; priceSeen: number | null; pricedOn?: string }> };
for (const r of changed) {
  if (r.color) continue;
  const samePage = r.finalUrl === '' || r.finalUrl === r.url;
  status.pieces[r.piece] = { status: samePage ? 'ok' : 'redirected', priceSeen: null, pricedOn: report.checkedAt };
}
writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');
console.log(`Applied ${changed.length} price(s). checkedOn -> ${report.checkedAt}.`);
