// Screenshot key pages at several widths and check for sideways scrolling.
// Usage: npx tsx scripts/screens.ts [baseUrl]   (run `npm run preview` first)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173';
const widths = [360, 390, 768, 1280, 1600];
const paths = ['/', '/outfits', '/outfits/23', '/closet', '/sizes', '/saved', '/nope'];
mkdirSync('reports/screens', { recursive: true });
const browser = await chromium.launch();
const problems: string[] = [];
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, deviceScaleFactor: w < 800 ? 2 : 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${w} JS error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${w} console: ${m.text()}`); });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 0) problems.push(`${w}px ${p}: page is ${over}px wider than the screen`);
    if ((w === 390 && ['/', '/outfits/23', '/outfits'].includes(p)) || (w === 1280 && p !== '/nope'))
      await page.screenshot({ path: `reports/screens/${w}${p === '/' ? '-home' : p.replace(/\//g, '-')}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'No overflow or console errors at ' + widths.join(', '));
