// After `vite build`: write a static HTML copy per route so shared links get
// the right <title> and Open Graph tags (crawlers don't run JavaScript), plus a
// 404.html fallback for GitHub Pages / Netlify.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { book, brands, money, outfitTotal, pieceById, slotsOf, variantCount, vibeById } from '../src/data';

const O = book.outfits.length, P = book.pieces.length;

const dist = join(import.meta.dirname, '..', 'dist');
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const site =
  process.env.SITE_URL?.replace(/\/$/, '') ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page(path: string, title: string, description: string) {
  const url = site + path;
  const og = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The Fit Book" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${site}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    site ? `<meta property="og:url" content="${url}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].filter(Boolean).join('\n    ');
  let html = shell
    .replace(/<!--og-->[\s\S]*?<!--\/og-->/, og)
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${esc(description)}" />`);
  if (site) html = html.replace('</head>', `  <link rel="canonical" href="${url}" />\n  </head>`);
  const dir = join(dist, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

page('/', 'The Fit Book', `${O} outfits, ${variantCount} variants and ${P} pieces from ${brands.length} brands, picked for 4′8″ with room to grow. Every piece has a price and a direct shop link.`);
page('/outfits', 'Outfits · The Fit Book', `${O} outfits and ${variantCount} variants with every piece, price and shop link.`);
page('/closet', 'Closet · The Fit Book', `All ${P} pieces from ${brands.length} brands, with how many outfits each one shows up in.`);
page('/sizes', 'Sizes · The Fit Book', 'Size guide for about 4′8″ (142 cm) with room to grow.');
page('/saved', 'Saved · The Fit Book', 'Saved looks and a shopping checklist.');
for (const o of book.outfits) {
  const desc = `${vibeById[o.vibe].label}. ${slotsOf(o).map((s) => `${s.color} ${pieceById[s.piece].name}`).join(', ')}. Total ${money(outfitTotal(o))}.`;
  page(`/outfits/${o.number}`, `No. ${o.number} ${o.name} · The Fit Book`, desc);
}
writeFileSync(join(dist, '404.html'), shell);
console.log(`prerendered ${book.outfits.length + 5} pages${site ? ` for ${site}` : ' (set SITE_URL for absolute og:image)'}`);
