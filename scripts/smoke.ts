// End-to-end smoke test against a running preview (npm run build && npm run preview).
// Usage: npx tsx scripts/smoke.ts [baseUrl]
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:4173';
const results: [string, boolean, string?][] = [];
const check = (name: string, ok: boolean, info?: string) => results.push([name, ok, info]);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));

// Outfits: all cards eventually render with mockups
await page.goto(base + '/outfits', { waitUntil: 'networkidle' });
// Scroll down gradually, like a person would, so every lazy chapter comes near the screen.
for (let i = 0; i < 400; i++) {
  const atEnd = await page.evaluate(() => { window.scrollBy(0, 700); return innerHeight + scrollY >= document.body.scrollHeight - 2; });
  await page.waitForTimeout(30);
  if (atEnd && (await page.locator('.outfit-card .board svg[role=img]').count()) === 110) break;
}
check('110 outfit cards render', (await page.locator('.outfit-card').count()) === 110, String(await page.locator('.outfit-card').count()));
check('110 mockups render', (await page.locator('.outfit-card .board svg[role=img]').count()) === 110, String(await page.locator('.outfit-card .board svg[role=img]').count()));
const ids = await page.evaluate(() => [...document.querySelectorAll('svg [id]')].map((e) => e.id));
check('no duplicate SVG ids on page', new Set(ids).size === ids.length, `${ids.length} ids`);
const shop = await page.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].every((a) => (a as HTMLAnchorElement).rel.includes('noopener')));
check('every new-tab link has rel=noopener', shop);

// Search
await page.goto(base + '/outfits?q=camo', { waitUntil: 'networkidle' });
const camo = await page.locator('.outfit-card').count();
check('search "camo" filters', camo > 0 && camo < 110, `${camo} results`);

// Budget filter
await page.goto(base + '/outfits?max=130', { waitUntil: 'networkidle' });
const totals = await page.$$eval('.outfit-card .total strong', (els) => els.map((e) => Number(e.textContent!.replace(/[$,]/g, ''))));
check('budget filter keeps totals under $130', totals.length > 0 && totals.every((t) => t <= 130), `${totals.length} results`);

// Closet piece link
await page.goto(base + '/closet', { waitUntil: 'networkidle' });
const firstCount = await page.locator('.pc-count').first().textContent();
await page.locator('.pc-count').first().click();
await page.waitForTimeout(400);
const n = Number(firstCount!.match(/\d+/)![0]);
check('closet "In N outfits" link filters to N', (await page.locator('.result-count').textContent())!.startsWith(String(n)), firstCount!);

// Detail: arrow keys, save
await page.goto(base + '/outfits/23', { waitUntil: 'networkidle' });
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(200);
check('ArrowRight goes to No. 24', page.url().endsWith('/outfits/24'));
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(200);
check('ArrowLeft goes back to No. 23', page.url().endsWith('/outfits/23'));
check('detail title tag set', (await page.title()).includes('Denim Jacket'));
await page.getByRole('button', { name: 'Save' }).click();
await page.goto(base + '/outfits/69', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Save' }).click();

// Saved + checklist
await page.goto(base + '/saved', { waitUntil: 'networkidle' });
const items = await page.locator('.cl-list li').count();
check('checklist shows unique pieces of 2 saved outfits', items === 7, `${items} items`);
await page.locator('.cl-check').first().click();
const left = await page.locator('.cl-head strong').textContent();
check('checking an item updates left-to-buy', left!.startsWith('6 pieces'), left!);
await page.getByRole('button', { name: 'Copy list' }).click();
const clip = await page.evaluate(() => navigator.clipboard.readText());
check('copy list has links and sizes', clip.includes('https://') && clip.includes('size'), clip.split('\n')[0]);

// Chapter jump
await page.goto(base + '/outfits#street', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
const top = await page.evaluate(() => document.getElementById('street')!.getBoundingClientRect().top);
check('chapter link lands on the heading below the sticky bars', top > 60 && top < 400, `heading at ${Math.round(top)}px`);

// Back navigation restores scroll
await page.goto(base + '/outfits', { waitUntil: 'networkidle' });
await page.evaluate(() => window.scrollTo(0, 9000));
await page.waitForTimeout(500);
const target = page.locator('.outfit-card .board-link').nth(13);
await target.scrollIntoViewIfNeeded();
const before = await page.evaluate(() => scrollY);
await target.click();
await page.waitForTimeout(400);
await page.goBack();
await page.waitForTimeout(600);
const after = await page.evaluate(() => scrollY);
check('back to outfits restores scroll position', Math.abs(after - before) < 30, `${before} -> ${after}`);

// Keyboard focus ring
await page.goto(base + '/sizes', { waitUntil: 'networkidle' });
await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineColor);
check('focus ring uses accent color', outline.includes('232, 82, 31'), outline);

// Dark mode: page dark, boards stay light
const dark = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
const dp = await dark.newPage();
await dp.goto(base + '/outfits', { waitUntil: 'networkidle' });
const bg = await dp.evaluate(() => getComputedStyle(document.body).backgroundColor);
const board = await dp.evaluate(() => getComputedStyle(document.querySelector('.board')!).backgroundColor);
check('dark mode: page dark, boards light', bg === 'rgb(17, 18, 20)' && board === 'rgb(238, 237, 234)', `${bg} / ${board}`);
await dp.screenshot({ path: 'reports/screens/390-dark-outfits.png' });
await dark.close();

// Offline after first visit
const off = await browser.newContext({ viewport: { width: 390, height: 844 } });
const op = await off.newPage();
await op.goto(base + '/', { waitUntil: 'networkidle' });
await op.evaluate(async () => { await navigator.serviceWorker.ready; });
await op.waitForTimeout(1500);
await off.setOffline(true);
await op.goto(base + '/outfits/42', { waitUntil: 'domcontentloaded' }).catch(() => {});
await op.waitForTimeout(800);
check('works offline after first visit', ((await op.locator('h1').textContent().catch(() => '')) ?? '').includes('Green on Navy'));
await off.close();

check('no JS errors', errors.length === 0, errors.join('; '));
await browser.close();
for (const [name, ok, info] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`);
process.exit(results.every((r) => r[1]) ? 0 : 1);
