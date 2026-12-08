// Renders the app icons and the 1200x630 Open Graph image into public/.
// Usage: npm run assets
import { chromium } from 'playwright';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { flatLayMarkup } from '../src/components/flatlayEngine';
import { book, brands, outfitByNumber, variantCount } from '../src/data';

const root = resolve(import.meta.dirname, '..');
const font = (w: number) =>
  pathToFileURL(join(root, `node_modules/@fontsource/archivo/files/archivo-latin-${w}-normal.woff2`)).href;
const fontCss = [400, 600, 800].map((w) => `@font-face{font-family:Archivo;font-weight:${w};src:url(${font(w)}) format('woff2')}`).join('');
const tmp = mkdtempSync(join(tmpdir(), 'fb-assets-'));

const icon = (size: number, textPct: number, radius = 0) => `<!doctype html><html><head><style>${fontCss}
html,body{margin:0;width:${size}px;height:${size}px;background:transparent}
div{width:${size}px;height:${size}px;background:#151619;border-radius:${radius}px;display:flex;align-items:center;justify-content:center;
color:#fff;font:800 ${Math.round(size * textPct)}px/1 Archivo;letter-spacing:-0.03em}</style></head><body><div>FB</div></body></html>`;

const svg = (n: number) => `<svg viewBox="0 0 260 290">${flatLayMarkup(outfitByNumber.get(n)!, `og${n}`)}</svg>`;
const og = `<!doctype html><html><head><style>${fontCss}
html,body{margin:0;width:1200px;height:630px;background:#151619;color:#ececea;font-family:Archivo;overflow:hidden}
.l{position:absolute;left:72px;top:0;bottom:0;width:540px;display:flex;flex-direction:column;justify-content:center}
.k{font-size:22px;color:#a2a5ab}
h1{font-weight:800;font-size:80px;letter-spacing:-0.015em;line-height:1.02;margin:16px 0 20px;color:#fff}
p{font-size:26px;color:#c9cacc;margin:0;line-height:1.35}
.s{margin-top:34px;font-size:21px;color:#a2a5ab}.s b{color:#fff;font-weight:600}
.fan{position:absolute;right:40px;top:95px;width:560px;height:440px}
.b{position:absolute;top:0;width:250px;height:279px;background:#eeedea;border-radius:16px;box-shadow:0 22px 48px rgba(0,0,0,.45)}
.b svg{width:100%;height:100%}
.b0{left:0;top:40px;transform:rotate(-5deg) scale(.88)}.b2{right:0;top:40px;transform:rotate(5deg) scale(.88)}
.b1{left:155px;top:20px;z-index:2;width:270px;height:301px}</style></head><body>
<div class="l"><div class="k">Winter 2026 · Built from a wishlist and Pinterest saves</div><h1>The Fit Book</h1>
<p>Trendy, not crazy. Sized for 4′8″ with room to grow.</p>
<div class="s"><b>${book.outfits.length}</b> outfits · <b>${variantCount}</b> variants · <b>${book.pieces.length}</b> pieces · <b>${brands.length}</b> brands</div></div>
<div class="fan"><div class="b b0">${svg(19)}</div><div class="b b1">${svg(69)}</div><div class="b b2">${svg(37)}</div></div>
</body></html>`;

const browser = await chromium.launch();
async function shoot(html: string, w: number, h: number, out: string, transparent = false) {
  const f = join(tmp, out + '.html');
  writeFileSync(f, html);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(pathToFileURL(f).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'public', out), omitBackground: transparent });
  await page.close();
}
await shoot(icon(512, 0.42), 512, 512, 'icon-512.png');
await shoot(icon(192, 0.42), 192, 192, 'icon-192.png');
await shoot(icon(512, 0.3), 512, 512, 'icon-maskable-512.png'); // text inside the 80% safe zone
await shoot(icon(180, 0.42), 180, 180, 'apple-touch-icon.png');
await shoot(og, 1200, 630, 'og.png');
await browser.close();
console.log('wrote icons and og.png to public/');
