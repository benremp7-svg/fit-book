// Opens every product link in a real browser and reports what it finds.
// Never changes data: review reports/link-report.md, then approve price
// updates with `npm run apply-prices -- <pieceId> ...` (or `-- --all`).
//
// Usage: npm run check-links                          (all pieces, headless)
//        npm run check-links -- anfHood nikeTech      (just these)
//        npm run check-links -- --retry-blocked       (re-check only blocked ones, merge into report)
//        npm run check-links -- --retry-blocked --headed   (same, in a visible Chrome window;
//                                                       some retailers only block headless browsers)
import { chromium, type Page } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { book, usedColors } from '../src/data';
import type { Piece } from '../src/data/types';

type Status = 'ok' | 'redirected' | 'price changed' | 'not found' | 'blocked' | 'error';

export interface LinkResult {
  id: string;
  /** Piece id. `id` is "<piece>@<color>" for a color that has its own page. */
  piece: string;
  color: string | null;
  brand: string;
  name: string;
  url: string;
  finalUrl: string;
  httpStatus: number | null;
  title: string;
  nameMatch: boolean;
  priceOnFile: number;
  pricesFound: number[];
  priceSeen: number | null;
  colorsOnPage: string[];
  colorsMissing: string[];
  status: Status;
  notes: string[];
}

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[’'‘`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['the', 'kids', 'big', 'boys', 'and', 'with', 'for', 'of', 'a', 'in', '8', '20', 'pairs', '6']);

function nameMatches(p: Piece, haystack: string) {
  const words = norm(p.name.replace(/\(.*?\)/g, '')).split(' ').filter((w) => w.length > 1 && !STOP.has(w));
  const h = norm(haystack);
  const hits = words.filter((w) => h.includes(w)).length;
  return words.length ? hits / words.length >= 0.5 : true;
}

/** Prices from structured data first (most reliable), then visible "$12.34" text near the title. */
async function findPrices(page: Page): Promise<{ all: number[]; main: number | null }> {
  return page.evaluate(() => {
    const out: number[] = [];
    const push = (v: unknown) => {
      const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''));
      if (isFinite(n) && n > 1 && n < 1000) out.push(Math.round(n * 100) / 100);
    };
    const walk = (o: unknown): void => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      const r = o as Record<string, unknown>;
      for (const k of ['price', 'lowPrice', 'highPrice', 'salePrice']) if (k in r) push(r[k]);
      Object.values(r).forEach(walk);
    };
    document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
      try { walk(JSON.parse(s.textContent || '')); } catch { /* ignore */ }
    });
    document.querySelectorAll('meta[property="product:price:amount"],meta[property="og:price:amount"],meta[itemprop="price"]').forEach((m) => push((m as HTMLMetaElement).content));
    const structured = out.length > 0;
    if (!structured) {
      // No structured data: read prices from the text just after the product title,
      // so "you may also like" carousels further down don't count.
      const body = document.body?.innerText ?? '';
      const h1 = (document.querySelector('h1')?.textContent ?? '').trim();
      const at = h1 ? body.indexOf(h1) : -1;
      const text = at >= 0 ? body.slice(Math.max(0, at - 200), at + 900) : body.slice(0, 1500);
      for (const m of text.matchAll(/\$\s?(\d{1,3}(?:\.\d{2})?)/g)) push(m[1]);
    }
    return { all: [...new Set(out)].sort((a, b) => a - b), main: structured ? out[0] : null };
  });
}

interface Target { id: string; p: Piece; color: string | null; url: string; price: number }

/** The piece's main link, plus every color that has its own page and price. */
function targetsOf(p: Piece): Target[] {
  const out: Target[] = [{ id: p.id, p, color: null, url: p.url, price: p.price }];
  for (const [color, info] of Object.entries(p.colorInfo ?? {})) {
    if (info.url === p.url && info.price === p.price) continue;
    out.push({ id: `${p.id}@${color}`, p, color, url: info.url, price: info.price });
  }
  return out;
}

async function checkOne(page: Page, t: Target): Promise<LinkResult> {
  const p = { ...t.p, url: t.url, price: t.price };
  const r: LinkResult = {
    id: t.id, piece: t.p.id, color: t.color, brand: p.brand, name: p.name + (t.color ? ` (${t.color})` : ''), url: p.url, finalUrl: '',
    httpStatus: null, title: '', nameMatch: false, priceOnFile: p.price, pricesFound: [], priceSeen: null, colorsOnPage: [],
    colorsMissing: [], status: 'error', notes: [],
  };
  try {
    const resp = await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => r.notes.push('network never went idle'));
    await sleep(1200);
    r.httpStatus = resp?.status() ?? null;
    r.finalUrl = page.url();
    r.title = (await page.title()).trim();
    const h1 = (await page.locator('h1').first().textContent({ timeout: 2000 }).catch(() => '')) ?? '';
    const body = await page.evaluate(() => document.body?.innerText ?? '');

    const blockedText = /access denied|has been denied|are you a human|verify you are human|captcha|request unsuccessful|pardon our interruption|unusual traffic|blocked/i;
    if (r.httpStatus === 403 || r.httpStatus === 429 || blockedText.test(r.title) || (blockedText.test(body.slice(0, 2000)) && !h1)) {
      r.status = 'blocked';
      r.notes.push('Retailer blocked the automated browser. Open the link by hand to verify.');
      return r;
    }
    const notFoundText = /page not found|no longer available|can.?t find (that|the) page|404|item is unavailable|product is not available/i;
    r.nameMatch = nameMatches(p, `${r.title} ${h1}`);
    if (r.httpStatus === 404 || r.httpStatus === 410 || (!r.nameMatch && notFoundText.test(r.title + ' ' + body.slice(0, 3000)))) {
      r.status = 'not found';
      return r;
    }

    const { all, main } = await findPrices(page);
    r.pricesFound = all;
    // Trust a new price only when the page shows exactly one (some stores list
    // every colorway and size in their data, so "the first price" means nothing).
    void main;
    r.priceSeen = all.includes(p.price) ? p.price : all.length === 1 ? all[0] : null;

    const lowerBody = body.toLowerCase();
    for (const c of t.color ? [t.color] : usedColors(p.id)) {
      const parts = c.toLowerCase().split('/').map((s) => s.trim());
      (lowerBody.includes(c.toLowerCase()) || lowerBody.includes(parts[0]) ? r.colorsOnPage : r.colorsMissing).push(c);
    }

    // Same page if the path matches, or the retailer kept the same product number
    // (Zappos rewrites slugs; Gap adds a variant id).
    const samePath = (a: string, b: string) => {
      try {
        const x = new URL(a), y = new URL(b);
        if (x.hostname.replace(/^www\./, '') !== y.hostname.replace(/^www\./, '')) return false;
        if (x.pathname.replace(/\/$/, '') === y.pathname.replace(/\/$/, '') && x.searchParams.get('pid') === y.searchParams.get('pid')) return true;
        const id = (u: URL) => u.pathname.match(/\/product\/(\d+)/)?.[1] ?? u.pathname.match(/\/([A-Z0-9]{5,}[-A-Z0-9]*)\.html$/i)?.[1];
        return !!id(x) && id(x) === id(y);
      } catch { return false; }
    };
    if (!r.nameMatch) r.notes.push(`Page title doesn’t look like “${p.name}”.`);
    if (r.colorsMissing.length) r.notes.push(`Color names not seen on the page: ${r.colorsMissing.join(', ')}.`);
    if (!all.length) r.notes.push('No price found on the page.');

    if (!r.nameMatch && !samePath(p.url, r.finalUrl)) r.status = 'not found';
    else if (all.length && !all.includes(p.price)) r.status = 'price changed';
    else if (!samePath(p.url, r.finalUrl)) r.status = 'redirected';
    else r.status = 'ok';
    if (r.status === 'price changed') r.notes.push(`On file $${p.price}; page shows ${all.map((x) => '$' + x).join(', ')}.`);
  } catch (e) {
    r.status = 'error';
    r.notes.push(String((e as Error).message).split('\n')[0]);
  }
  return r;
}

const args = process.argv.slice(2);
const headed = args.includes('--headed');
const retry = args.includes('--retry-blocked');
const only = args.filter((a) => !a.startsWith('-'));
const partial = retry || only.length > 0;
const previous: LinkResult[] = partial && existsSync('reports/link-report.json')
  ? JSON.parse(readFileSync('reports/link-report.json', 'utf8')).results : [];
const retryIds = previous.filter((r) => r.status === 'blocked' || r.status === 'error').map((r) => r.id);
const targets = book.pieces.flatMap(targetsOf)
  .filter((t) => (retry ? retryIds.includes(t.id) : !only.length || only.includes(t.p.id) || only.includes(t.id)));
const browser = await chromium
  .launch({ channel: process.env.PW_CHANNEL ?? 'chrome', headless: !headed })
  .catch(() => chromium.launch({ headless: !headed }));
const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1366, height: 900 }, locale: 'en-US', timezoneId: 'America/New_York' });
// tsx/esbuild wraps named functions in __name(); define it inside the page too.
await ctx.addInitScript('window.__name = (f) => f;');
const page = await ctx.newPage();
const results: LinkResult[] = [];
for (const [i, t] of targets.entries()) {
  const r = await checkOne(page, t);
  results.push(r);
  console.log(`${String(i + 1).padStart(2)}/${targets.length} ${r.status.padEnd(13)} ${t.id.padEnd(13)} ${r.pricesFound.length ? r.pricesFound.map((x) => '$' + x).join(' ') : ''}`);
  await sleep((headed ? 2500 : 1000) + Math.random() * 1500);
}
await browser.close();
if (partial) {
  // Merge: keep earlier results for pieces we didn't re-check.
  const byId = new Map(previous.map((r) => [r.id, r]));
  for (const r of results) byId.set(r.id, r);
  results.splice(0, results.length, ...book.pieces.flatMap(targetsOf).map((t) => byId.get(t.id)!).filter(Boolean));
}

const today = new Date().toISOString().slice(0, 10);
mkdirSync('reports', { recursive: true });
// When each price on file was last confirmed: today if the page matched, else keep the earlier date.
const statusFile = 'src/data/link-status.json';
const oldStatus: Record<string, { pricedOn?: string }> = existsSync(statusFile)
  ? JSON.parse(readFileSync(statusFile, 'utf8')).pieces : {};
const pieceOf = new Map(book.pieces.map((p) => [p.id, p]));
const pricedOn = (r: LinkResult) =>
  r.status === 'ok' || r.status === 'redirected' ? today : oldStatus[r.id]?.pricedOn ?? pieceOf.get(r.piece)?.checkedOn ?? book.checkedOn;
// Verification status shown on the site. Prices are NOT touched here: they
// change only through apply-prices, after you approve them.
writeFileSync(
  'src/data/link-status.json',
  JSON.stringify(
    {
      checkedAt: today,
      pieces: Object.fromEntries(
        results.filter((r) => !r.color).map((r) => [r.id, { status: r.status, priceSeen: r.status === 'price changed' ? r.priceSeen : null, pricedOn: pricedOn(r) }]),
      ),
    },
    null,
    2,
  ) + '\n',
);
writeFileSync('reports/link-report.json', JSON.stringify({ checkedAt: today, results }, null, 2));

const count = (s: Status) => results.filter((r) => r.status === s).length;
const statuses: Status[] = ['ok', 'redirected', 'price changed', 'not found', 'blocked', 'error'];
const md = [
  `# Link report, ${today}`,
  '',
  statuses.map((s) => `**${s}:** ${count(s)}`).join(' · '),
  '',
  'Nothing in `lookbook.json` was changed. To accept new prices: `npm run apply-prices -- <id> <id>` or `npm run apply-prices -- --all`.',
  '',
  '| Status | Piece | On file | Seen on page | Notes |',
  '|---|---|---|---|---|',
  ...results.map((r) => `| ${r.status} | [${r.brand} ${r.name}](${r.url}) \`${r.id}\` | $${r.priceOnFile} | ${r.pricesFound.map((x) => '$' + x).join(', ') || '–'} | ${[r.finalUrl && r.finalUrl !== r.url ? `Ended at ${r.finalUrl}` : '', ...r.notes].filter(Boolean).join(' ').replace(/\|/g, '/')} |`),
  '',
].join('\n');
writeFileSync('reports/link-report.md', md);
console.log('\n' + statuses.map((s) => `${s}: ${count(s)}`).join(' · '));
console.log('Wrote reports/link-report.md and reports/link-report.json. No data was changed.');
