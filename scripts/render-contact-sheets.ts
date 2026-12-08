// Render every outfit and every variant to PNG contact sheets for a visual audit.
// 12 boards per sheet, each labeled with its number, variant and pieces.
// Usage: npx tsx scripts/render-contact-sheets.ts [--only 1-24] [--scale 2]
// Output: reports/boards/sheet-01.png ... (and an index of which looks are on which sheet)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { allLooks, pieceById, slotsOf, variantLabel } from '../src/data';
import { flatLayMarkup } from '../src/components/flatlayEngine';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split('-').map(Number) : null;
const scale = args.includes('--scale') ? Number(args[args.indexOf('--scale') + 1]) : 1.5;
const PER = 12;

const looks = allLooks.filter((l) => !only || (l.outfit.number >= only[0] && l.outfit.number <= (only[1] ?? only[0])));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const cell = (l: (typeof looks)[number], i: number) => {
  const pieces = slotsOf(l.look).map((s) => `${s.color} ${pieceById[s.piece].name}`).join(' · ');
  return `<figure><div class="b"><svg viewBox="0 0 260 290">${flatLayMarkup(l.look, `s${i}`)}</svg></div>
  <figcaption><strong>No. ${l.outfit.number}${l.v ? ` · v${l.v}` : ''}</strong> ${esc(variantLabel(l.outfit, l.v))}<br><span>${esc(pieces)}</span></figcaption></figure>`;
};
const page = (cells: string) => `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;padding:16px;background:#fff;font:12px/1.3 -apple-system,system-ui,sans-serif;color:#1c1d20}
  main{display:grid;grid-template-columns:repeat(4,300px);gap:14px}
  figure{margin:0}.b{background:#eeedea;border-radius:12px;aspect-ratio:260/290}.b svg{width:100%;height:100%;display:block}
  figcaption{margin-top:6px;min-height:48px}figcaption span{color:#62656b;font-size:10.5px}
</style></head><body><main>${cells}</main></body></html>`;

mkdirSync('reports/boards', { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1290, height: 900 }, deviceScaleFactor: scale });
const tab = await ctx.newPage();
const index: string[] = [];
for (let s = 0; s * PER < looks.length; s++) {
  const chunk = looks.slice(s * PER, s * PER + PER);
  await tab.setContent(page(chunk.map((l, i) => cell(l, s * PER + i)).join('')));
  const name = `sheet-${String(s + 1).padStart(2, '0')}.png`;
  await tab.screenshot({ path: `reports/boards/${name}`, fullPage: true });
  index.push(`${name}: ${chunk.map((l) => `${l.outfit.number}${l.v ? `v${l.v}` : ''}`).join(', ')}`);
}
await browser.close();
writeFileSync('reports/boards/index.txt', index.join('\n') + '\n');
console.log(`${looks.length} looks on ${index.length} sheets in reports/boards/`);
