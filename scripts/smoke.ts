// End-to-end smoke test against a running preview (npm run build && npm run preview).
// Usage: npx tsx scripts/smoke.ts [baseUrl]
import { chromium } from 'playwright';
import { applyVariant, outfitByNumber, outfits, ownedByDefault, slotsOf, variantLabel } from '../src/data';

const N = outfits.length;
const uniq = (nums: [number, number][]) =>
  new Set(nums.flatMap(([n, v]) => slotsOf(applyVariant(outfitByNumber.get(n)!, v)).filter((s) => !ownedByDefault.includes(s.piece)).map((s) => `${s.piece}|${s.color}`))).size;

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
  if (atEnd && (await page.locator('.outfit-card .board svg[role=img]').count()) === N) break;
}
check(`${N} outfit cards render`, (await page.locator('.outfit-card').count()) === N, String(await page.locator('.outfit-card').count()));
check(`${N} mockups render`, (await page.locator('.outfit-card .board svg[role=img]').count()) === N, String(await page.locator('.outfit-card .board svg[role=img]').count()));
const ids = await page.evaluate(() => [...document.querySelectorAll('svg [id]')].map((e) => e.id));
check('no duplicate SVG ids on page', new Set(ids).size === ids.length, `${ids.length} ids`);
const shop = await page.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].every((a) => (a as HTMLAnchorElement).rel.includes('noopener')));
check('every new-tab link has rel=noopener', shop);

// Search
await page.goto(base + '/outfits?q=camo', { waitUntil: 'networkidle' });
const camo = await page.locator('.outfit-card').count();
check('search "camo" filters', camo > 0 && camo < N, `${camo} results`);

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
check('detail title tag set', (await page.title()).includes(outfitByNumber.get(23)!.name));
await page.getByRole('button', { name: 'Save', exact: true }).click();

// Variants: chip updates the URL, the board and the save button saves that variant
const o23 = outfitByNumber.get(23)!;
await page.getByRole('button', { name: variantLabel(o23, 2), exact: true }).click();
await page.waitForTimeout(200);
check('variant chip sets ?v=2', page.url().endsWith('/outfits/23?v=2'), page.url());
check('variant chip is pressed', (await page.getByRole('button', { name: variantLabel(o23, 2), exact: true }).getAttribute('aria-pressed')) === 'true');
await page.getByRole('button', { name: 'Save this variant' }).click();
await page.getByRole('button', { name: 'Compare all' }).click();
await page.waitForTimeout(300);
const cmp = await page.evaluate(() => { const r = document.querySelector('.compare-row')!; return [r.scrollWidth, r.clientWidth, document.documentElement.scrollWidth]; });
check('compare scrolls sideways on a phone, page does not', cmp[0] > cmp[1] && cmp[2] <= 390, cmp.join(' / '));
check(`compare shows all ${o23.variants.length + 1} looks`, (await page.locator('.compare-card').count()) === o23.variants.length + 1);
await page.goto(base + '/outfits/69', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Save', exact: true }).click();

// Owned: "I own this" lowers the left-to-buy total
const firstOwn = page.getByRole('button', { name: 'I own this' }).first();
const beforeTotal = await page.locator('.detail-total strong').textContent();
await firstOwn.click();
const afterTotal = await page.locator('.detail-total strong').textContent();
check('"I own this" changes the total to left-to-buy', beforeTotal !== afterTotal && (await page.locator('.detail-total').textContent())!.includes('You own 1'), `${beforeTotal} -> ${afterTotal}`);
await firstOwn.click();

// Saved + checklist
await page.goto(base + '/saved', { waitUntil: 'networkidle' });
const items = await page.locator('.cl-list li').count();
const expected = uniq([[23, 0], [23, 2], [69, 0]]);
check('checklist shows unique pieces of the 3 saved looks', items === expected, `${items} items, expected ${expected}`);
await page.locator('.cl-check').first().click();
const left = await page.locator('.cl-head strong').textContent();
check('checking an item updates left-to-buy', left!.startsWith(`${expected - 1} pieces`), left!);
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
check('works offline after first visit', ((await op.locator('h1').textContent().catch(() => '')) ?? '').includes(outfitByNumber.get(42)!.name));
await off.close();

check('no JS errors', errors.length === 0, errors.join('; '));
await browser.close();
for (const [name, ok, info] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`);
process.exit(results.every((r) => r[1]) ? 0 : 1);
