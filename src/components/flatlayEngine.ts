// Flat-lay mockup engine. Builds the inner SVG markup for an outfit board (viewBox 0 0 260 290).
// Layout: top upper left, pants below, extras in the right column, a matched pair of shoes bottom right.
// Garments are drawn from their real construction (seams, plackets, ribbing, pockets) with a fabric
// texture and soft shading. No logos, brand marks or signature brand stripes are drawn anywhere.
import { pieceById } from '../data';
import type { ColorValue, Outfit, Slot } from '../data/types';

// ---------- color ----------
const hx = (h: string) => {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16));
};
/** Shade a hex color: p < 0 darkens, p > 0 lightens. Non-hex passes through. */
export const sh = (h: string, p: number): string => {
  if (!h || h[0] !== '#') return h;
  const c = hx(h).map((v) => Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p));
  return '#' + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
};
const lum = (h: string) => {
  if (!h || h[0] !== '#') return 0.5;
  const [r, g, b] = hx(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const split = (v: ColorValue): [string, string | null] => (typeof v === 'string' ? [v, null] : [v.base, v.stripe]);
const col = (s: Slot) => pieceById[s.piece].colors[s.color];
const kind = (s: Slot) => pieceById[s.piece].drawKind as string;
const J = 'stroke-linejoin="round" stroke-linecap="round"';
const CAMO_BASE = '#8c8f80';

/** Mirror every "x,y" pair across the board's garment center line (x = 95). */
const mir = (d: string) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${+(190 - +x).toFixed(2)},${y}`);
const pair = (d: string) => `${d} ${mir(d)}`;

interface Ctx { u: string; defs: string[] }

/** One garment panel: base color, fabric texture, then soft shading on top. */
function fab(ctx: Ctx, d: string, c: string, tex?: string | null, shade: 'v' | 's' | 'l' | 'none' = 'v', stroke = true): string {
  const base = c === 'camo' ? CAMO_BASE : c;
  const fill = c === 'camo' ? `url(#cm${ctx.u})` : c;
  const line = stroke ? ` stroke="${sh(base, -0.42)}" stroke-opacity=".5" stroke-width=".8" ${J}` : '';
  let s = `<path d="${d}" fill="${fill}"${line}/>`;
  if (tex) s += `<path d="${d}" fill="url(#${tex}${ctx.u})"/>`;
  if (shade !== 'none') s += `<path d="${d}" fill="url(#g${shade}${ctx.u})"/>`;
  return s;
}
/** Soft fold or crease: a shadow line with a faint highlight beside it. */
function fold(d: string, c: string, w = 1.3): string {
  const base = c === 'camo' ? CAMO_BASE : c;
  const dark = lum(base) < 0.22;
  return `<path d="${d}" fill="none" stroke="${dark ? sh(base, 0.22) : sh(base, -0.28)}" stroke-opacity="${dark ? 0.45 : 0.4}" stroke-width="${w}" stroke-linecap="round"/>`
    + `<path d="${d}" transform="translate(.9,.6)" fill="none" stroke="#fff" stroke-opacity="${dark ? 0.06 : 0.16}" stroke-width="${w * 0.7}" stroke-linecap="round"/>`;
}
/** Topstitching. */
function stitch(d: string, c: string, thread?: string): string {
  const base = c === 'camo' ? CAMO_BASE : c;
  const t = thread ?? (lum(base) > 0.55 ? sh(base, -0.34) : sh(base, 0.3));
  return `<path d="${d}" fill="none" stroke="${t}" stroke-opacity=".8" stroke-width=".6" stroke-dasharray="1.6 1.2"/>`;
}
const line = (d: string, c: string, w = 0.8, o = 0.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" ${J}/>`;
const button = (x: number, y: number, c: string, r = 1.5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${sh(c, -0.4)}" stroke-width=".5"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff" opacity=".35"/>`;
const snapBtn = (x: number, y: number, c: string) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${sh(c, 0.15)}" stroke="${sh(c, -0.45)}" stroke-width=".6"/><circle cx="${x}" cy="${y}" r=".7" fill="${sh(c, -0.4)}"/>`;
const zipper = (x: number, y1: number, y2: number, c: string, pull = true) => {
  const m = lum(c) > 0.55 ? sh(c, -0.5) : sh(c, 0.42);
  return `<path d="M${x},${y1} L${x},${y2}" stroke="${sh(c, -0.35)}" stroke-width="2.6"/><path d="M${x},${y1} L${x},${y2}" stroke="${m}" stroke-width="1.6" stroke-dasharray=".8 .8"/>`
    + (pull ? `<path d="M${x - 1.6},${y1 + 2} L${x + 1.6},${y1 + 2} L${x + 1.1},${y1 + 9} L${x - 1.1},${y1 + 9} Z" fill="${m}" stroke="${sh(m, -0.4)}" stroke-width=".4"/>` : '');
};

// ---------- top geometry ----------
const BODY_RIB = 'M52,42 Q66,37 80,35 Q95,38 110,35 Q124,37 138,42 L143,114 Q95,118 47,114 Z';
const BODY_LONG = 'M52,42 Q66,37 80,35 Q95,38 110,35 Q124,37 138,42 L144,121 Q95,125 46,121 Z';
const BODY_SHIRT = 'M52,42 Q66,37 80,35 Q95,38 110,35 Q124,37 138,42 L144,116 Q124,125 95,121 Q66,125 46,116 Z';
const HEM_RIB = 'M47,114 Q95,118 143,114 L144,123 Q95,127 46,123 Z';
const SLEEVE_L = 'M52,42 Q38,44 32,56 Q22,80 15,104 L35,110 Q42,88 49,72 Z';
const CUFF_L = 'M15,104 L35,110 L33,119 L13,113 Z';
const SLEEVE_S = 'M52,42 Q38,44 31,55 L21,79 L43,86 L49,67 Z';
const SHEM_S = 'M21,79 L43,86 L42.2,89 L20.2,82 Z';
const VEST_BODY = 'M58,42 Q68,37 80,35 Q95,38 110,35 Q122,37 132,42 Q128,58 140,72 L144,121 Q95,125 46,121 L50,72 Q62,58 58,42 Z';
const HOOD = 'M68,41 C58,6 132,6 122,41 Q95,48 68,41 Z';
const HOOD_IN = 'M78,40 C74,16 116,16 112,40 Q95,45 78,40 Z';
const FOLDS_BODY = ['M62,98 Q74,93 84,99', 'M106,99 Q117,93 130,97', 'M96,64 Q93,84 97,104'];
const FOLDS_SLEEVE = ['M26,80 Q30,83 35,81', 'M22,92 Q27,95 32,93'];

type Fabric = 'fleece' | 'jersey' | 'knit' | 'rib' | 'cable' | 'waffle' | 'sherpa' | 'pique' | 'oxford' | 'cord' | 'denim' | 'twill' | 'nylon' | 'quilt' | 'polar' | 'leather' | 'none';

const FABRIC_BY_ID: Record<string, Fabric> = {
  anfKnitQZ: 'knit', prlEstateQZ: 'rib', anfSweater: 'knit', anfHenley: 'knit', prlPoloSweater: 'cable', fahertyFairIsle: 'knit',
  primaryCardigan: 'knit', tnfGlacier: 'polar', tnfGlacierQZ: 'polar', colGlacial: 'polar', colSnap: 'polar', colVest: 'polar', colHood: 'fleece',
  vvQZ: 'jersey', nikeTech: 'jersey', gapCordShirt: 'cord', prlOxford: 'oxford', prlGDOxford: 'oxford', llbField: 'twill', prlBarn: 'quilt',
};
const FABRIC_BY_KIND: Record<string, Fabric> = {
  hoodie: 'fleece', waffle: 'waffle', zip: 'fleece', sherpa: 'sherpa', crew: 'fleece', mock: 'fleece', qzip: 'fleece', sweater: 'knit', tee: 'jersey',
  polo: 'pique', ls: 'jersey', henley: 'knit', rugby: 'jersey', flannel: 'twill', denimjkt: 'denim', leather: 'leather', puffer: 'nylon', wind: 'nylon',
  oxford: 'oxford', cordshirt: 'cord', cardigan: 'knit', knitpolo: 'cable', fairisle: 'knit', halfzip: 'polar', snap: 'polar', vest: 'polar',
  puffvest: 'nylon', coach: 'nylon', rain: 'nylon', field: 'twill', quilted: 'quilt',
};
const fabricOf = (s: Slot): Fabric => FABRIC_BY_ID[s.piece] ?? FABRIC_BY_KIND[kind(s)] ?? 'jersey';
const shadeOf = (f: Fabric): 'v' | 's' => (f === 'nylon' || f === 'leather' ? 's' : 'v');
const tex = (f: Fabric): string | null => (f === 'none' || f === 'nylon' || f === 'leather' ? null : `t${f}`);

/** Per-board patterns that need the garment's own colors (plaid, rugby stripes, Fair Isle). */
function colorPatterns(ctx: Ctx, s: Slot, id: string): string | null {
  const k = kind(s);
  const [c, stripe] = split(col(s));
  if (k === 'flannel') {
    const p = stripe || sh(c, -0.45);
    ctx.defs.push(`<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${c}"/><rect y="5" width="18" height="6" fill="${p}" opacity=".5"/><rect x="5" width="6" height="18" fill="${p}" opacity=".45"/><rect y="14" width="18" height="1.2" fill="${sh(c, 0.45)}" opacity=".5"/><rect x="14" width="1.2" height="18" fill="${sh(c, 0.45)}" opacity=".45"/></pattern>`);
    return `url(#${id})`;
  }
  if ((k === 'rugby' || s.piece === 'levisRugby') && stripe) {
    ctx.defs.push(`<pattern id="${id}" width="20" height="16" patternUnits="userSpaceOnUse"><rect width="20" height="16" fill="${c}"/><rect y="8" width="20" height="8" fill="${stripe}"/></pattern>`);
    return `url(#${id})`;
  }
  return null;
}

/** Fill for a garment: its color pattern if it has one, else the plain color. */
function fill(ctx: Ctx, s: Slot, tag: string): { f: string; c: string } {
  const [c] = split(col(s));
  const pat = colorPatterns(ctx, s, `${tag}${ctx.u}`);
  return { f: pat ?? c, c: c === 'camo' ? CAMO_BASE : c };
}

/** A garment panel that may use a color pattern fill. */
function panel(ctx: Ctx, d: string, fillCss: string, c: string, fabric: Fabric, shade: 'v' | 's' | 'l' = 'v'): string {
  if (fillCss.startsWith('url(')) {
    return `<path d="${d}" fill="${fillCss}" stroke="${sh(c, -0.42)}" stroke-opacity=".5" stroke-width=".8" ${J}/>`
      + (tex(fabric) ? `<path d="${d}" fill="url(#${tex(fabric)}${ctx.u})"/>` : '') + `<path d="${d}" fill="url(#g${shade}${ctx.u})"/>`;
  }
  return fab(ctx, d, fillCss, tex(fabric), shade);
}

const HOODED = new Set(['hoodie', 'waffle', 'zip', 'sherpa', 'puffer', 'wind', 'rain', 'denimjkt']);
const OPEN_FRONT = new Set(['zip', 'sherpa', 'denimjkt', 'leather', 'puffer', 'wind', 'coach', 'rain', 'field', 'quilted', 'vest', 'puffvest', 'cardigan', 'flannel', 'oxford', 'cordshirt']);
const SHORT_SLEEVE = new Set(['tee', 'polo']);
const NO_SLEEVE = new Set(['vest', 'puffvest']);
const RIB_HEM = new Set(['hoodie', 'waffle', 'zip', 'crew', 'mock', 'qzip', 'sweater', 'fairisle', 'cardigan', 'knitpolo', 'halfzip', 'snap', 'henley']);
const SHIRT_HEM = new Set(['flannel', 'oxford', 'cordshirt', 'rugby']);

/** Hood behind the shoulders (drawn before the body). */
function hoodBack(ctx: Ctx, s: Slot): string {
  const k = kind(s);
  const { c } = fill(ctx, s, 'hb');
  const hc = k === 'denimjkt' ? '#a3a5a9' : k === 'sherpa' ? c : c;
  const f = k === 'denimjkt' ? 'fleece' : fabricOf(s);
  let x = fab(ctx, HOOD, hc, tex(f), shadeOf(f));
  x += fab(ctx, HOOD_IN, sh(hc, lum(hc) < 0.2 ? 0.12 : -0.32), null, 'none', false);
  if (k === 'puffer') x += `<path d="M79,40 C74,14 116,14 111,40" fill="none" stroke="#ddd5c6" stroke-width="7" stroke-linecap="round"/><path d="M79,40 C74,14 116,14 111,40" fill="none" stroke="#b9b09e" stroke-width="7" stroke-dasharray="1.2 1.6" stroke-linecap="round" opacity=".6"/>`;
  if (k === 'rain') x += line('M70,30 Q95,22 120,30', sh(hc, -0.4), 0.9);
  x += fold('M74,26 Q80,18 90,15', hc, 1.1) + fold('M116,26 Q110,18 100,15', hc, 1.1);
  return x;
}

/** Sleeves (long or short), with cuffs. */
function sleeves(ctx: Ctx, s: Slot, f: string, c: string, fabric: Fabric): string {
  const k = kind(s);
  if (NO_SLEEVE.has(k)) return '';
  if (SHORT_SLEEVE.has(k)) {
    let x = panel(ctx, pair(SLEEVE_S), f, c, fabric, 'v');
    x += k === 'polo' ? fab(ctx, pair(SHEM_S), sh(c, -0.06), 'trib', 'none') : stitch(pair('M22,77 L43.5,84'), c);
    x += fold(pair('M34,58 Q38,64 44,66'), c, 1);
    return x;
  }
  let x = panel(ctx, pair(SLEEVE_L), f, c, fabric, shadeOf(fabric) === 's' ? 's' : 'v');
  x += FOLDS_SLEEVE.map((d) => fold(pair(d), c, 1.1)).join('');
  const shirtCuff = k === 'flannel' || k === 'oxford' || k === 'cordshirt' || k === 'denimjkt' || k === 'field';
  if (shirtCuff) {
    x += panel(ctx, pair(CUFF_L), f, c, fabric) + stitch(pair('M15.5,106.5 L34.5,112'), c) + button(25, 113, sh(c, k === 'denimjkt' ? 0 : 0.2), 1.1) + button(165, 113, sh(c, 0.2), 1.1);
  } else if (k === 'wind' || k === 'coach' || k === 'rain' || k === 'puffer' || k === 'leather' || k === 'quilted') {
    x += fab(ctx, pair(CUFF_L), sh(c, -0.12), k === 'rain' ? null : 'trib', 's');
    if (k === 'rain') x += fab(ctx, pair('M18,112 L30,115.5 L29.3,119 L17.3,115.5 Z'), sh(c, -0.2), null, 'none');
  } else {
    x += fab(ctx, pair(CUFF_L), sh(c, -0.07), 'trib', 'none');
  }
  return x;
}

/** The torso panel(s). */
function body(ctx: Ctx, s: Slot, f: string, c: string, fabric: Fabric, open: boolean): string {
  const k = kind(s);
  const shape = NO_SLEEVE.has(k) ? VEST_BODY : RIB_HEM.has(k) ? BODY_RIB : SHIRT_HEM.has(k) ? BODY_SHIRT : BODY_LONG;
  if (open) {
    // Open over another top: two front panels with the middle showing through.
    const L = NO_SLEEVE.has(k)
      ? 'M58,42 Q68,37 80,35 L85,52 L83,121 L46,121 L50,72 Q62,58 58,42 Z'
      : RIB_HEM.has(k) ? 'M52,42 Q66,37 80,35 L85,52 L83,123 L46,123 Z' : 'M52,42 Q66,37 80,35 L85,52 L83,121 L46,121 Z';
    let x = panel(ctx, L, f, c, fabric, shadeOf(fabric)) + panel(ctx, mir(L), f, c, fabric, shadeOf(fabric));
    x += fold('M83,60 Q80,90 82,118', c, 1.6) + fold('M107,60 Q110,90 108,118', c, 1.6);
    return x;
  }
  return panel(ctx, shape, f, c, fabric, shadeOf(fabric)) + FOLDS_BODY.map((d) => fold(d, c)).join('');
}

/** Neckline / collar / closure details. */
function front(ctx: Ctx, s: Slot, c: string, open: boolean, under: boolean): string {
  const k = kind(s);
  const dk = sh(c, -0.18);
  const inner = sh(c, lum(c) < 0.2 ? 0.1 : -0.3);
  const ribNeck = (w = 5.5) => `<path d="M80,33.6 Q95,30.5 110,33.6 Q95,38.5 80,33.6 Z" fill="${inner}"/>`
    + (under ? `<path d="M81.5,35.6 Q95,44.5 108.5,35.6" fill="none" stroke="#f4f4f1" stroke-width="2.4"/>` : '')
    + `<path d="M79.5,36 Q95,50 110.5,36" fill="none" stroke="${dk}" stroke-width="${w}" stroke-linecap="round"/><path d="M79.5,36 Q95,50 110.5,36" fill="none" stroke="url(#trib${ctx.u})" stroke-width="${w}" stroke-linecap="round"/>`;
  const standCollar = (zipTo: number) =>
    fab(ctx, 'M80,25 Q95,22.5 110,25 L111.5,39 Q95,44 78.5,39 Z', sh(c, -0.05), tex(fabricOf(s)), 'v')
    + `<path d="M80,25 Q95,29 110,25" fill="none" stroke="${inner}" stroke-width="1.6"/>` + zipper(95, 26, zipTo, c);
  const pointCollar = (cc: string, wide = false) => {
    const w = wide ? 'M79,32 L95,49 L84,62 L69,40 Z' : 'M79.5,32 L94.5,48 L84,59 L72.5,38 Z';
    return `<path d="M80,31 Q95,26.5 110,31 L110,35.5 Q95,31.5 80,35.5 Z" fill="${sh(cc, -0.12)}"/>` + fab(ctx, pair(w), cc, null, 'v') + fold(pair('M80,36 L90,48'), cc, 0.8);
  };
  const placket = (y1: number, y2: number, btn: string, n: number) => {
    let x = `<path d="M91.8,${y1} L98.2,${y1} L98.2,${y2} L91.8,${y2} Z" fill="${sh(c, -0.03)}" stroke="${sh(c, -0.3)}" stroke-opacity=".5" stroke-width=".6"/>`;
    for (let i = 0; i < n; i++) x += button(95, y1 + 5 + i * ((y2 - y1 - 8) / Math.max(1, n - 1)), btn, 1.35);
    return x;
  };
  let x = '';
  switch (k) {
    case 'hoodie': case 'waffle':
      x += `<path d="M78,40 Q95,47 112,40" fill="none" stroke="${sh(c, -0.25)}" stroke-width="1.4"/>`;
      x += fab(ctx, 'M65,84 Q95,81 125,84 L131,112 L59,112 Z', c, tex(fabricOf(s)), 'v') + fold('M66,84 L60,111', c, 1.2) + fold('M124,84 L130,111', c, 1.2) + stitch('M66,86 Q95,83 124,86', c);
      x += `<path d="M88,43 Q86,56 86.5,68 M102,43 Q104,56 103.5,68" fill="none" stroke="${sh(c, lum(c) < 0.3 ? 0.55 : -0.2)}" stroke-width="1.6" ${J}/><rect x="85.4" y="67" width="2.2" height="5" rx=".8" fill="${sh(c, lum(c) < 0.3 ? 0.6 : -0.35)}"/><rect x="102.4" y="67" width="2.2" height="5" rx=".8" fill="${sh(c, lum(c) < 0.3 ? 0.6 : -0.35)}"/>`;
      break;
    case 'zip': case 'sherpa':
      if (!open) x += zipper(95, 40, 123, c) + fold('M66,92 L71,110', c, 1.6) + fold('M124,92 L119,110', c, 1.6);
      if (s.piece === 'nikeTech') x += line('M58,48 Q70,62 70,80 M132,48 Q120,62 120,80', sh(c, lum(c) < 0.25 ? 0.3 : -0.35), 0.8, 0.7) + (open ? '' : zipper(116, 56, 74, c, false));
      x += `<path d="M84,43 Q84,56 85,64 M106,43 Q106,56 105,64" fill="none" stroke="${sh(c, lum(c) < 0.3 ? 0.55 : -0.2)}" stroke-width="1.5" ${J}/>`;
      break;
    case 'crew': case 'sweater': case 'fairisle':
      if (k === 'fairisle') {
        const [, st] = split(col(s));
        const m = st || '#efe8d8';
        x += fab(ctx, 'M51,50 Q95,43 139,50 L140.6,64 Q95,57 49.4,64 Z', sh(c, -0.04), 'tknit', 'none', false)
          + `<path d="M52,54 Q95,47 138,54 M51,60 Q95,53 139,60" fill="none" stroke="${m}" stroke-width="2.2" stroke-dasharray="2.2 2.2"/><path d="M51.5,57 Q95,50 138.5,57" fill="none" stroke="${sh(m, -0.25)}" stroke-width="1.4" stroke-dasharray="1 3.4"/>`
          + `<path d="${pair('M18.5,98 L36.5,103.5')}" fill="none" stroke="${m}" stroke-width="2" stroke-dasharray="2 2"/>`;
      }
      x += ribNeck();
      break;
    case 'mock': case 'qzip': case 'halfzip':
      x += standCollar(k === 'halfzip' ? 74 : 66);
      break;
    case 'snap':
      x += fab(ctx, 'M80,25 Q95,22.5 110,25 L111.5,39 Q95,44 78.5,39 Z', sh(c, -0.05), 'tpolar', 'v');
      x += fab(ctx, 'M89,38 L101,38 L101,70 L89,70 Z', sh(c, -0.1), null, 'none') + [44, 52, 60, 66].map((y) => snapBtn(95, y, sh(c, -0.1))).join('');
      x += fab(ctx, 'M106,54 L124,52 L125,70 L107,72 Z', sh(c, -0.06), 'tpolar', 'none') + fab(ctx, 'M105.5,52 L124.5,50 L124.8,56 L105.8,58 Z', sh(c, -0.14), null, 'none') + snapBtn(115, 54, sh(c, -0.1));
      break;
    case 'tee': case 'ls':
      x += `<path d="M80,33.6 Q95,30.5 110,33.6 Q95,38.5 80,33.6 Z" fill="${inner}"/><path d="M80,35.6 Q95,46 110,35.6" fill="none" stroke="${dk}" stroke-width="3.2" stroke-linecap="round"/>`;
      x += stitch(k === 'tee' ? 'M48,116 Q95,120 142,116' : 'M47,118 Q95,122 143,118', c);
      break;
    case 'henley':
      x += ribNeck(4.5) + placket(42, 66, sh(c, -0.35), 3);
      break;
    case 'polo': case 'knitpolo':
      x += placket(44, 68, k === 'polo' ? '#f3f1ea' : sh(c, -0.25), 2) + pointCollar(sh(c, -0.02));
      if (k === 'polo') x += stitch('M48,116 Q95,120 142,116', c) + line('M46.5,112 L49,121 M143.5,112 L141,121', sh(c, -0.35), 0.8);
      break;
    case 'rugby': {
      const w = '#f2efe6';
      x += placket(42, 70, '#c9c4b8', 2).replace(new RegExp(`fill="${sh(c, -0.03)}"`), `fill="${w}"`) + pointCollar(w, true);
      break;
    }
    case 'oxford': case 'cordshirt': case 'flannel': {
      const btn = k === 'oxford' ? '#f3f1ea' : sh(c, -0.4);
      if (!open) x += placket(44, 121, btn, 6);
      x += pointCollar(c);
      if (k === 'oxford') x += button(83, 57, btn, 0.9) + button(107, 57, btn, 0.9);
      const pocket = (px: number) => fab(ctx, `M${px},58 L${px + 17},58 L${px + 17},75 Q${px + 8.5},78 ${px},75 Z`, c, tex(fabricOf(s)), 'none') + stitch(`M${px + 1},60 L${px + 16},60`, c);
      const flapPocket = (px: number) => fab(ctx, `M${px},60 L${px + 17},60 L${px + 17},78 L${px},78 Z`, c, tex(fabricOf(s)), 'none')
        + fab(ctx, `M${px - 0.5},57 L${px + 17.5},57 L${px + 17.5},63 L${px + 8.5},65.5 L${px - 0.5},63 Z`, sh(c, -0.06), null, 'none') + button(px + 8.5, 62.6, btn, 1);
      if (k === 'oxford') x += pocket(104);
      else x += flapPocket(66) + flapPocket(107);
      break;
    }
    case 'cardigan': {
      if (!open) {
        x += `<path d="M80.5,35.5 L95,78 L109.5,35.5 Q95,38 80.5,35.5 Z" fill="#f3f3f0"/><path d="M82,36 Q95,45 108,36" fill="none" stroke="#dddcd6" stroke-width="2.4"/>`;
        x += `<path d="M80,35 L94,79 L94,123 M110,35 L96,79 L96,123" fill="none" stroke="${dk}" stroke-width="5" ${J}/><path d="M80,35 L94,79 L94,123 M110,35 L96,79 L96,123" fill="none" stroke="url(#trib${ctx.u})" stroke-width="5"/>`;
        for (let y = 84; y < 122; y += 9) x += button(95, y, sh(c, -0.4), 1.4);
      } else {
        x += `<path d="M80,35 L85,52 L83,123 M110,35 L105,52 L107,123" fill="none" stroke="${dk}" stroke-width="4.5" ${J}/>`;
        for (let y = 60; y < 122; y += 11) x += button(84, y, sh(c, -0.4), 1.3);
      }
      x += fab(ctx, pair('M58,92 L76,92 L76,110 L58,110 Z'), c, 'tknit', 'none') + line(pair('M58,93.5 L76,93.5'), sh(c, -0.35), 1.6, 0.7);
      break;
    }
    case 'denimjkt': {
      const thread = '#c99a55';
      if (!open) x += placket(40, 121, '#9a8a6a', 6);
      x += stitch(pair('M52,52 Q72,48 92,49'), c, thread);
      const flap = (px: number) => fab(ctx, `M${px},55 L${px + 18},55 L${px + 18},72 L${px + 9},74 L${px},72 Z`, c, 'tdenim', 'none') + fab(ctx, `M${px - 0.5},53 L${px + 18.5},53 L${px + 18.5},59 L${px + 9},61.5 L${px - 0.5},59 Z`, sh(c, -0.08), 'tdenim', 'none') + stitch(`M${px + 1},58 L${px + 9},60.5 L${px + 17},58`, c, thread) + button(px + 9, 59.4, '#9a8a6a', 1.1);
      x += flap(open ? 60 : 64) + flap(open ? 112 : 108);
      x += fab(ctx, open ? `${'M46,113 L83,113 L83,121 L46,121 Z'} ${mir('M46,113 L83,113 L83,121 L46,121 Z')}` : 'M46,113 Q95,117 144,113 L144,121 Q95,125 46,121 Z', c, 'tdenim', 'none') + stitch('M47,115 Q95,119 143,115', c, thread);
      x += stitch(pair('M68,74 L66,112'), c, thread);
      break;
    }
    case 'leather': {
      const sherpa = '#ece5d6';
      x += fab(ctx, pair('M79,31 L95,50 L82,70 L64,42 Z'), sherpa, 'tsherpa', 'v');
      if (!open) x += zipper(95, 48, 121, c);
      x += line(pair('M60,86 L70,98'), sh(c, -0.5), 1.6, 0.8) + stitch(pair('M56,60 Q70,64 80,62'), c);
      break;
    }
    case 'puffer': case 'puffvest': {
      const ch = (y0: number, y1: number, xl: number, xr: number) => {
        let q = '';
        for (let y = y0; y < y1; y += 12) q += `M${xl},${y} Q95,${y + 3.5} ${xr},${y} `;
        return `<path d="${q}" fill="none" stroke="${sh(c, lum(c) < 0.25 ? 0.18 : -0.32)}" stroke-width="1.1"/><path d="${q}" transform="translate(0,4)" fill="none" stroke="#fff" stroke-opacity="${lum(c) < 0.25 ? 0.1 : 0.22}" stroke-width="3.2" stroke-linecap="round"/>`;
      };
      x += ch(54, 121, 47, 143);
      if (k === 'puffer') {
        let q = '';
        for (let t = 0; t < 4; t++) { const y = 56 + t * 13; q += `M${48 - t * 4.5},${y - 6} L${36 - t * 3.6},${y + 1} `; }
        x += line(pair(q.trim()), sh(c, lum(c) < 0.25 ? 0.18 : -0.32), 1, 0.9);
      }
      if (k === 'puffvest') x += fab(ctx, 'M80,25 Q95,22.5 110,25 L111.5,39 Q95,44 78.5,39 Z', sh(c, -0.05), null, 's');
      if (!open) x += fab(ctx, 'M91.5,40 L98.5,40 L98.5,123 L91.5,123 Z', sh(c, -0.06), null, 's') + zipper(95, k === 'puffvest' ? 26 : 42, 123, c);
      if (k === 'puffvest' && s.piece === 'colPowderVest') {
        const [, st] = split(col(s));
        if (st) x += fab(ctx, 'M80,25 Q95,22.5 110,25 L111.5,39 Q95,44 78.5,39 Z', st, null, 's');
      }
      break;
    }
    case 'vest':
      x += fab(ctx, 'M80,25 Q95,22.5 110,25 L111.5,39 Q95,44 78.5,39 Z', sh(c, -0.05), 'tpolar', 'v') + line(pair('M58,42 Q62,58 50,72'), sh(c, -0.35), 2.2, 0.7);
      if (!open) x += zipper(95, 26, 123, c);
      x += line(pair('M58,96 L64,112'), sh(c, -0.45), 1.2, 0.8);
      break;
    case 'wind': {
      const [, st] = split(col(s));
      const a = st || sh(c, -0.3);
      const chev = open ? `${'M46,80 L83,66 L83,80 L46,94 Z'} ${mir('M46,80 L83,66 L83,80 L46,94 Z')}` : 'M46,80 L95,62 L144,80 L144,94 L95,76 L46,94 Z';
      x += fab(ctx, chev, a, null, 's') + fab(ctx, pair('M17.5,94 L45,80.5 L47.5,92 L21,106 Z'), a, null, 's');
      if (!open) x += zipper(95, 40, 121, c);
      x += line(pair('M47,118 L50,121'), sh(c, -0.4), 1, 0.6);
      break;
    }
    case 'coach':
      x += pointCollar(c, true);
      if (!open) for (let y = 52; y < 121; y += 13) x += snapBtn(95, y, sh(c, 0.2));
      x += line(pair('M58,84 L66,104'), sh(c, -0.5), 1.4, 0.8);
      x += line('M48,117 Q95,121 142,117', sh(c, lum(c) < 0.25 ? 0.25 : -0.35), 0.8) + `<rect x="47" y="117" width="3" height="7" rx="1" fill="${sh(c, 0.35)}"/><rect x="140" y="117" width="3" height="7" rx="1" fill="${sh(c, 0.35)}"/>`;
      break;
    case 'rain':
      if (!open) x += fab(ctx, 'M90,40 L100,40 L100,121 L90,121 Z', sh(c, -0.05), null, 's') + zipper(95, 40, 121, c, true);
      x += line(pair('M58,88 L72,80'), sh(c, -0.55), 1.4, 0.8) + stitch(pair('M50,64 Q70,60 86,62'), c);
      break;
    case 'field': case 'quilted': {
      const cord = '#5a4632';
      x += fab(ctx, pair('M79,31 L94.5,48 L83,61 L68,39 Z'), cord, 'tcord', 'v') + `<path d="M80,31 Q95,26.5 110,31 L110,35.5 Q95,31.5 80,35.5 Z" fill="${sh(cord, -0.2)}"/>`;
      if (!open) {
        x += line('M95,48 L95,121', sh(c, -0.4), 1, 0.7);
        for (let y = 56; y < 121; y += 13) x += snapBtn(95.5, y, '#6b5a44');
      }
      const lp = (px: number) => fab(ctx, `M${px},88 L${px + 22},88 L${px + 22},112 L${px},112 Z`, c, tex(fabricOf(s)), 'none') + fab(ctx, `M${px - 0.5},85 L${px + 22.5},85 L${px + 22.5},92 L${px - 0.5},92 Z`, sh(c, -0.07), null, 'none') + snapBtn(px + 11, 88.5, '#6b5a44');
      x += lp(open ? 56 : 60) + lp(open ? 112 : 108);
      if (k === 'field') x += fab(ctx, 'M104,56 L120,56 L120,72 L104,72 Z', c, 'ttwill', 'none') + fab(ctx, 'M103.5,54 L120.5,54 L120.5,59 L103.5,59 Z', sh(c, -0.07), null, 'none');
      break;
    }
  }
  return x;
}

/** A complete top. `open` draws it as an open layer over another top. */
function drawTop(ctx: Ctx, s: Slot, tag: string, open: boolean, under: boolean): { back: string; front: string } {
  const k = kind(s);
  const { f, c } = fill(ctx, s, tag);
  const fabric = fabricOf(s);
  const back = HOODED.has(k) || /hooded/i.test(pieceById[s.piece].name) ? hoodBack(ctx, s) : '';
  let x = body(ctx, s, f, c, fabric, open);
  if (RIB_HEM.has(k) && !open) x += fab(ctx, HEM_RIB, sh(c, -0.07), 'trib', 'none');
  if (RIB_HEM.has(k) && open) x += fab(ctx, `${'M46,115 L83,115 L83,123 L46,123 Z'} ${mir('M46,115 L83,115 L83,123 L46,123 Z')}`, sh(c, -0.07), 'trib', 'none');
  x += sleeves(ctx, s, f, c, fabric);
  if (k === 'rugby' || s.piece === 'levisRugby') x += fab(ctx, pair(CUFF_L), '#f2efe6', 'trib', 'none');
  x += front(ctx, s, c, open, under);
  if (open && OPEN_FRONT.has(k)) x += line('M85,52 L83,121 M105,52 L107,121', sh(c, -0.45), 0.8, 0.6);
  return { back, front: x };
}

// ---------- bottoms ----------
interface LegShape { xl: number; hw: number; crotch: number; hem: number }
const LEG: Record<string, LegShape> = {
  sweat: { xl: 50, hw: 40, crotch: 176, hem: 270 }, wide: { xl: 46, hw: 44, crotch: 178, hem: 270 },
  jogger: { xl: 62, hw: 27, crotch: 174, hem: 258 }, jean: { xl: 49, hw: 41, crotch: 172, hem: 270 },
  twill: { xl: 50, hw: 40, crotch: 174, hem: 270 }, chino: { xl: 56, hw: 34, crotch: 170, hem: 270 },
  trouser: { xl: 55, hw: 35, crotch: 170, hem: 270 }, cargo: { xl: 49, hw: 41, crotch: 174, hem: 270 },
  cord: { xl: 52, hw: 38, crotch: 172, hem: 270 }, track: { xl: 56, hw: 33, crotch: 174, hem: 270 },
  nylon: { xl: 51, hw: 39, crotch: 174, hem: 270 }, tech: { xl: 57, hw: 32, crotch: 172, hem: 270 },
};
const legsPath = ({ xl, hw, crotch, hem }: LegShape) => {
  const xr = 190 - xl, ir = 190 - xl - hw, il = xl + hw;
  return `M59,136 L131,136 C133,172 ${xr},214 ${xr},${hem} L${ir},${hem} L95,${crotch} L${il},${hem} L${xl},${hem} C${xl},214 57,172 59,136 Z`;
};
const ELASTIC = new Set(['sweat', 'wide', 'jogger', 'twill', 'track', 'nylon', 'tech', 'cargo']);
const BELTED_IDS = new Set(['gapQuickCargo', 'colTechTrail', 'prlChinoCargo', 'colSilverRidge', 'vvOTG', 'anfGolf', 'uaWoven']);
const BFAB: Record<string, Fabric> = {
  sweat: 'fleece', wide: 'fleece', jogger: 'fleece', jean: 'denim', twill: 'twill', chino: 'twill', trouser: 'twill', cargo: 'twill',
  cord: 'cord', track: 'jersey', nylon: 'nylon', tech: 'nylon',
};
const BFAB_ID: Record<string, Fabric> = { uaIconKnit: 'jersey', pumaFlex: 'jersey', nikeWovenJogger: 'nylon', colTechTrail: 'nylon', vvOTG: 'twill', anfGolf: 'twill' };

function drawBottom(ctx: Ctx, s: Slot): string {
  const k = kind(s);
  const [c0, stripe] = split(col(s));
  const c = c0 === 'camo' ? CAMO_BASE : c0;
  const shape = LEG[k] ?? LEG.sweat;
  const fabric = BFAB_ID[s.piece] ?? BFAB[k] ?? 'twill';
  const legs = legsPath(shape);
  const denim = k === 'jean';
  const thread = denim ? '#c99a55' : undefined;
  let x = fab(ctx, legs, c0, tex(fabric), 'none') + `<path d="${legs}" fill="url(#gl${ctx.u})"/>` + (fabric === 'nylon' ? `<path d="${legs}" fill="url(#gs${ctx.u})" opacity=".7"/>` : '');
  const { xl, hw, hem, crotch } = shape;
  const xr = 190 - xl, il = xl + hw, ir = 190 - xl - hw;
  // inner-leg shadow and knee/hem folds (relaxed fit stacks a little at the hem)
  x += `<path d="M95,${crotch} L${il},${hem} M95,${crotch} L${ir},${hem}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="3"/>`;
  const kx = (xl + il) / 2, kxr = (xr + ir) / 2;
  x += fold(`M${kx - 8},206 Q${kx},202 ${kx + 7},208`, c) + fold(`M${kxr - 7},208 Q${kxr},202 ${kxr + 8},206`, c);
  x += fold(`M${kx - 6},218 Q${kx + 2},214 ${kx + 9},219`, c, 1) + fold(`M${kxr - 9},219 Q${kxr - 2},214 ${kxr + 6},218`, c, 1);
  if (k !== 'jogger') x += fold(`M${xl + 3},${hem - 12} Q${kx},${hem - 17} ${il - 3},${hem - 11}`, c, 1.1) + fold(`M${ir + 3},${hem - 11} Q${kxr},${hem - 17} ${xr - 3},${hem - 12}`, c, 1.1);
  x += fold('M74,150 Q84,160 92,158', c, 1) + fold('M116,150 Q106,160 98,158', c, 1);
  // waistband
  const elastic = ELASTIC.has(k) && !BELTED_IDS.has(s.piece);
  x += fab(ctx, 'M59,126 L131,126 L131.6,137 L58.4,137 Z', sh(c, elastic ? -0.1 : -0.04), elastic ? 'trib' : tex(fabric), 'v');
  if (elastic) {
    const cord = lum(c) < 0.3 ? '#e9e9e6' : sh(c, -0.45);
    x += line('M66,128.6 L124,128.6 M66,134.4 L124,134.4', sh(c, -0.35), 0.5, 0.6)
      + `<path d="M92,135 Q90,145 89,153 M98,135 Q100,145 101,153" fill="none" stroke="${cord}" stroke-width="1.5" ${J}/><rect x="87.9" y="152" width="2.2" height="5" rx=".8" fill="${cord}"/><rect x="99.9" y="152" width="2.2" height="5" rx=".8" fill="${cord}"/>`;
  } else {
    x += [66, 82, 108, 124].map((lx) => `<rect x="${lx - 1.3}" y="125.2" width="2.6" height="12.6" rx=".8" fill="${sh(c, -0.06)}" stroke="${sh(c, -0.35)}" stroke-opacity=".6" stroke-width=".5"/>`).join('');
    x += button(95, 131.5, denim ? '#8f7b58' : sh(c, -0.35), 2);
    x += stitch('M100,137 L100,158 Q100,164 95,166', c, thread);
  }
  // pockets
  if (denim) {
    x += stitch('M61.5,139 Q72,152 81,139', c, thread) + stitch('M128.5,139 Q118,152 109,139', c, thread) + stitch('M118,139 L118,146 L124,146 L124,139', c, thread);
    x += `<path d="M78,147 Q86,154 92,149 M112,147 Q104,154 98,149" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.6"/>`;
    x += stitch(`M${xl + 1},${hem - 3} L${il - 1},${hem - 3} M${ir + 1},${hem - 3} L${xr - 1},${hem - 3}`, c, thread);
  } else if (k === 'chino' || k === 'trouser' || k === 'cord' || (!elastic && k !== 'jean')) {
    x += line('M63,138 L71,158 M127,138 L119,158', sh(c, -0.4), 0.9, 0.7);
  } else {
    x += line('M62,140 L68,162 M128,140 L122,162', sh(c, -0.4), 0.8, 0.55);
  }
  if (k === 'trouser' || k === 'chino') x += line(`M${kx},166 L${kx - 1},${hem - 2} M${kxr},166 L${kxr + 1},${hem - 2}`, sh(c, -0.18), 0.9, 0.55) + line(`M${kx + 1},166 L${kx},${hem - 2}`, '#fff', 0.6, 0.18);
  if (k === 'cargo' || s.piece === 'lacCargoFleece' || s.piece === 'prlFleeceCargo') {
    const py = 184;
    const cp = `M${xl - 1},${py} L${xl + 22},${py - 1} L${xl + 22.5},${py + 34} L${xl + 1},${py + 35} Z`;
    x += fab(ctx, pair(cp), c0, tex(fabric), 'v') + fab(ctx, pair(`M${xl - 2},${py - 2} L${xl + 23},${py - 3} L${xl + 23},${py + 7} L${xl - 1.5},${py + 8} Z`), sh(c, -0.07), tex(fabric), 'none');
    x += stitch(pair(`M${xl + 1},${py + 10} L${xl + 21},${py + 9}`), c) + snapBtn(xl + 10.5, py + 3, sh(c, -0.2)) + snapBtn(190 - xl - 10.5, py + 3, sh(c, -0.2));
  }
  if (k === 'track') {
    const st = stripe ?? (lum(c) < 0.35 ? '#e9e9e6' : '#2a2b2e');
    x += `<path d="M58.5,138 C57,174 ${xl + 1},214 ${xl + 1.5},${hem}" fill="none" stroke="${st}" stroke-width="2.4"/><path d="M131.5,138 C133,174 ${xr - 1},214 ${xr - 1.5},${hem}" fill="none" stroke="${st}" stroke-width="2.4"/>`;
  }
  if (k === 'nylon' || s.piece === 'nikeWovenJogger') {
    const t = lum(c) < 0.3 ? '#cfd0d2' : '#2a2b2e';
    x += `<path d="M${xl + 4},${hem - 1} L${xl + 2},${hem + 5} M${xr - 4},${hem - 1} L${xr - 2},${hem + 5}" stroke="${t}" stroke-width="1.1"/><rect x="${xl}" y="${hem + 4}" width="3" height="4.5" rx="1" fill="${t}"/><rect x="${xr - 3}" y="${hem + 4}" width="3" height="4.5" rx="1" fill="${t}"/>`;
  }
  if (k === 'tech') x += line(pair(`M${xl + 2},204 Q${kx},199 ${il - 1},206`), sh(c, -0.4), 0.8, 0.6) + zipper(75, 150, 164, c, false);
  if (k === 'jogger') {
    const cuff = `M${xl},${hem} L${il},${hem} L${il - 0.5},${hem + 12} L${xl + 0.5},${hem + 12} Z`;
    x += fab(ctx, pair(cuff), sh(c, -0.1), 'trib', 'none');
    x += fold(`M${xl + 2},${hem - 4} Q${kx},${hem - 12} ${il - 2},${hem - 4}`, c, 1.2) + fold(`M${ir + 2},${hem - 4} Q${kxr},${hem - 12} ${xr - 2},${hem - 4}`, c, 1.2);
  } else if (k === 'sweat' || k === 'wide') {
    x += stitch(`M${xl + 1},${hem - 3} L${il - 1},${hem - 3} M${ir + 1},${hem - 3} L${xr - 1},${hem - 3}`, c);
  } else if (!denim) {
    x += line(`M${xl + 0.5},${hem - 3} L${il - 0.5},${hem - 3} M${ir + 0.5},${hem - 3} L${xr - 0.5},${hem - 3}`, sh(c, -0.3), 0.6, 0.6);
  }
  return x;
}

// ---------- shoes (3/4 view, matched pair, no brand marks) ----------
function shoe(k: string, c: string, u: string): string {
  const out = 'stroke="#8d9096" stroke-opacity=".75" stroke-width=".8" stroke-linejoin="round"';
  const laces = (pts: [number, number][], lc = '#f4f4f2') =>
    pts.map(([x, y], i) => `<path d="M${x - 3},${y + 2.5} L${x + 3},${y - 2.5}" stroke="${lc}" stroke-width="1.5" stroke-linecap="round"/>${i % 2 ? '' : `<path d="M${x - 3},${y - 1.5} L${x + 3},${y + 1.5}" stroke="${sh(lc, -0.12)}" stroke-width="1.3" stroke-linecap="round"/>`}`).join('');
  const lacePts = (x0: number, y0: number, x1: number, y1: number, n: number) =>
    Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)] as [number, number]);
  if (k === 'af1') {
    const up = 'M4,31 C2,22 8,18 18,17 C27,16 34,12 41,8 L51,4 C58,2 68,1 75,3 C80,5 82,13 82,30 Z';
    return `<path d="M2,30.5 L82.5,29.5 L82.5,38.5 Q82.5,44.5 76,44.5 L8.5,44.5 Q2,44.5 2,38.5 Z" fill="#fafaf8" ${out}/>`
      + `<path d="M2.4,40.6 L82.2,40.6 Q82,44.3 76,44.4 L8.5,44.4 Q2.6,44.3 2.4,40.6 Z" fill="#dadcdf"/><path d="M4,35.5 L81,35" stroke="#b8bbc0" stroke-width=".7" stroke-dasharray="1.4 1.1"/>`
      + `<path d="${up}" fill="${c}" ${out}/><path d="${up}" fill="url(#gshoe${u})"/>`
      + `<path d="M4,31 C3,24 8,20 16,19 L25,19 C23,24 23,28 25,31 Z" fill="${c}" stroke="#a9acb1" stroke-width=".7"/>`
      + [[9, 24], [13, 23], [17, 23], [11, 27], [15, 27], [19, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".55" fill="#b9bcc1"/>`).join('')
      + `<path d="M26,30 Q48,25 80,25.5" fill="none" stroke="#b5b8bd" stroke-width=".7" stroke-dasharray="1.3 1"/><path d="M69,5 Q76,14 76.5,30" fill="none" stroke="#b5b8bd" stroke-width=".7"/>`
      + `<path d="M28,17.5 L52,5 L56,9.5 L32,21.5 Z" fill="${c}" stroke="#a9acb1" stroke-width=".7"/>` + laces(lacePts(32, 17, 51, 7.5, 5))
      + `<path d="M55,6.5 C61,1.5 72,0.5 78,4 C73,8 62,9 55,6.5 Z" fill="#c9ccd1"/><path d="M51,6 L53,1 L60,1.2 L59,6 Z" fill="#fbfbfa" ${out}/>`
      + `<path d="M76,4 L80,4.5 L81,14 L78,14 Z" fill="#f1f1ef" stroke="#a9acb1" stroke-width=".6"/>`;
  }
  if (k === 'samba') {
    const up = 'M3,35 C1,27 6,23 15,22 C26,21 34,17 42,13 L52,9 C60,7 70,7 76,9 C81,11 83,18 83,34 Z';
    return `<path d="M2,34.5 L83.5,33.5 L83.5,39 Q83.5,42.6 79,42.6 L6,42.6 Q2,42.6 2,39 Z" fill="#b8865a" stroke="#8a6342" stroke-width=".7"/><path d="M2.5,39.6 L83,39.4" stroke="#8a6342" stroke-width=".8" opacity=".6"/>`
      + `<path d="${up}" fill="${c}" ${out}/><path d="${up}" fill="url(#gshoe${u})"/>`
      + `<path d="M3,35 C1,28 6,24 14,23 L24,22.2 C22.5,27 23,31 25,35 Z" fill="#d9d6ce" stroke="#b9b5ab" stroke-width=".6"/><path d="M3,35 C1,28 6,24 14,23 L24,22.2 C22.5,27 23,31 25,35 Z" fill="url(#tsuede${u})"/>`
      + `<path d="M21,22.5 L33,17.5 L35,23.5 L24,27.5 Z" fill="#d9d6ce" stroke="#b9b5ab" stroke-width=".6"/>`
      + `<path d="M31,19 L53,9.5 L56,13.5 L34,23 Z" fill="${c}" stroke="#a9acb1" stroke-width=".7"/>` + laces(lacePts(35, 18.5, 52, 11, 4))
      + `<path d="M73,9 C79,11 82,17 82.5,24 L77.5,24 C77,17 75.5,12.5 72,10 Z" fill="#1e1f22"/>`
      + `<path d="M57,10.5 C63,7 72,7 77,9.5 C72,12.5 62,13 57,10.5 Z" fill="#c4c6ca"/><path d="M51,11 L52.5,3 L60.5,3 L60,10 Z" fill="#fbfbfa" ${out}/><path d="M52.4,5 L60.4,5" stroke="#1e1f22" stroke-width="2"/>`
      + `<path d="M30,33.5 Q55,30 82,30" fill="none" stroke="#bfc1c5" stroke-width=".6" stroke-dasharray="1.3 1"/>`;
  }
  if (k === 'runner') {
    const up = 'M3,30 C1,22 7,18 16,17 C26,16 34,12 42,8 L52,4 C60,2 70,2 76,5 C81,9 83,16 83,29 Z';
    const ov = '#b4bac2', ov2 = '#8f969f';
    return `<path d="M2,29.5 L83.5,28.5 L83.5,40 L2,40.5 Z" fill="#f7f7f6" ${out}/><path d="M44,31.5 L68,31 L68,38.2 L44,38.6 Z" fill="#c6cad0"/><path d="M47,32.5 L47,37.6 M51,32.4 L51,37.5 M55,32.3 L55,37.4" stroke="#a3a8af" stroke-width=".6"/>`
      + `<path d="M2,40.2 L83.5,39.8 Q83.5,45.4 78,45.4 L7,45.4 Q2,45.4 2,40.2 Z" fill="#6c7077"/>`
      + `<path d="${up}" fill="${c}" ${out}/><path d="${up}" fill="url(#tmesh${u})"/><path d="${up}" fill="url(#gshoe${u})"/>`
      + `<path d="M3,30 C1,23 6,20 13,19.5 L20,19.5 L17.5,30 Z" fill="${ov}" stroke="${ov2}" stroke-width=".6"/>`
      + `<path d="M15,29.5 Q30,17 49,12 L53,16.5 Q36,21 25,29.5 Z" fill="${ov}" stroke="${ov2}" stroke-width=".6"/><path d="M33,29 Q47,20 62,18 L64,22 Q52,24 44,29 Z" fill="#f3f4f5" stroke="${ov2}" stroke-width=".6"/>`
      + `<path d="M66,6 C76,6 82,14 83,28.5 L69,28.5 Q71,16 66,6 Z" fill="${ov2}" stroke="#747b84" stroke-width=".6"/>`
      + `<path d="M30,17.5 L52,6 L55.5,10 L33.5,21.5 Z" fill="${ov}" stroke="${ov2}" stroke-width=".6"/>` + laces(lacePts(34, 17, 51, 8.5, 5))
      + `<path d="M56,7 C62,2.5 72,2 78,5.5 C73,9 62,9.5 56,7 Z" fill="#9aa0a8"/><path d="M50.5,7.5 L52.5,1 L60.5,1.2 L59.5,7 Z" fill="#eef0f2" ${out}/>`;
  }
  // FootJoy-style classic golf shoe (no marks): white leather, saddle/wing overlay with perforations, cleated sole.
  const up = 'M3,34 C1,26 6,22 15,21 C26,20 34,16 42,12 L52,8 C60,6 70,6 76,8 C81,10 83,17 83,33 Z';
  const sad = '#e9e8e3';
  return `<path d="M2,33.5 L83.5,32.5 L83.5,38.5 L2,39.2 Z" fill="#f1f1ee" ${out}/><path d="M2,38.8 L83.5,38.2 L83.5,41 Q83.5,42 82,42 L3.5,42 Q2,42 2,41 Z" fill="#2c2d31"/>`
    + [8, 18, 30, 56, 68, 77].map((x) => `<path d="M${x},42 L${x + 1},45 L${x + 4},45 L${x + 5},42 Z" fill="#3a3b40"/>`).join('')
    + `<path d="${up}" fill="${c}" ${out}/><path d="${up}" fill="url(#gshoe${u})"/>`
    + `<path d="M3,34 C1,27 6,23 13,22 L22,21.2 Q19,27 23,34 Z" fill="${sad}" stroke="#b9bbbe" stroke-width=".6"/>`
    + `<path d="M22,21.4 Q30,26 28,34 M28,18.2 L36,33.5" fill="none" stroke="#b9bbbe" stroke-width=".6"/><path d="M30,17 Q46,24 62,33 L70,33 Q56,20 46,11 Z" fill="${sad}" stroke="#b9bbbe" stroke-width=".6"/>`
    + `<path d="M31,18.5 Q46,25 61,32" fill="none" stroke="#a5a8ac" stroke-width=".8" stroke-dasharray=".5 1.4" stroke-linecap="round"/><path d="M5,30 Q12,24 21,23" fill="none" stroke="#a5a8ac" stroke-width=".8" stroke-dasharray=".5 1.4" stroke-linecap="round"/>`
    + `<path d="M31,18 L52,8.5 L55,12.5 L34,22 Z" fill="${c}" stroke="#a9acb1" stroke-width=".7"/>` + laces(lacePts(35, 17.5, 51, 10, 4))
    + `<path d="M57,9.5 C63,6 72,6 77,8.5 C72,11.5 62,12 57,9.5 Z" fill="#c9cbcf"/><path d="M51,10 L53,4 L61,4.2 L60,9 Z" fill="#fbfbfa" ${out}/>`
    + `<path d="M72,8.4 C78,11 81,17 82,26 L76,26 Q75,15 70,9.5 Z" fill="${sad}" stroke="#b9bbbe" stroke-width=".6"/>`;
}

function shoes(o: Outfit, u: string): string {
  const k = kind(o.shoes);
  const c = split(col(o.shoes))[0];
  const one = shoe(k, c, u);
  const ground = `<ellipse cx="43" cy="45.5" rx="40" ry="2.6" fill="#000" opacity=".13"/>`;
  return `<g transform="translate(181,225) scale(.86)" filter="url(#ds${u})">${ground}${one}</g>`
    + `<g transform="translate(164,240) scale(.9)" filter="url(#ds${u})">${ground}${one}</g>`;
}

// ---------- extras (right column) ----------
function extras(o: Outfit, u: string): string {
  const f = `filter="url(#ds${u})"`;
  const order = ['cap', 'anfBucket', 'beanie', 'titBeanie', 'tnfGaiter', 'jester', 'nikeCrossbody', 'socks'];
  const items = [...o.extras].sort((a, b) => order.indexOf(a.piece) - order.indexOf(b.piece));
  const crowded = items.length >= 3;
  let y = 12;
  let x = '';
  for (const it of items) {
    const c = split(col(it))[0];
    const k = kind(it);
    if (k === 'cap') {
      x += `<g transform="translate(190,${y})" ${f}><path d="M2,26 C1,9 12,1 27,1 C41,1 51,9 51,24 Q30,30 2,26 Z" fill="${c}" stroke="${sh(c, -0.35)}" stroke-opacity=".6" stroke-width=".8"/><path d="M2,26 C1,9 12,1 27,1 C41,1 51,9 51,24 Q30,30 2,26 Z" fill="url(#gv${u})"/>`
        + `<path d="M16,3.5 Q20,14 19,26.5 M37,3 Q35,14 36,25.8" fill="none" stroke="${sh(c, lum(c) < 0.25 ? 0.25 : -0.22)}" stroke-width=".7" stroke-dasharray="1.3 1"/><circle cx="10" cy="14" r=".9" fill="${sh(c, -0.35)}"/><circle cx="27" cy="1.6" r="2.2" fill="${sh(c, -0.15)}"/>`
        + `<path d="M2,25.5 Q-6,30 -2,35 Q14,40 30,30 Q16,28 2,25.5 Z" fill="${sh(c, -0.12)}" stroke="${sh(c, -0.35)}" stroke-opacity=".6" stroke-width=".8"/><path d="M0,31 Q13,35 26,30" fill="none" stroke="${sh(c, lum(c) < 0.25 ? 0.25 : -0.25)}" stroke-width=".6" stroke-dasharray="1.2 1"/></g>`;
      y += 44;
    } else if (k === 'bucket') {
      x += `<g transform="translate(190,${y})" ${f}><path d="M2,30 Q28,42 60,30 Q64,37 31,45 Q-2,38 2,30 Z" fill="${sh(c, -0.06)}" stroke="${sh(c, -0.35)}" stroke-opacity=".6" stroke-width=".8"/><path d="M5,33 Q30,43 57,33 M8,35.5 Q31,44 54,35.5" fill="none" stroke="${sh(c, -0.3)}" stroke-width=".6" stroke-dasharray="1.3 1"/>`
        + `<path d="M13,31 Q11,10 19,5 Q31,0 43,5 Q51,10 49,31 Q31,36 13,31 Z" fill="${c}" stroke="${sh(c, -0.35)}" stroke-opacity=".6" stroke-width=".8"/><path d="M13,31 Q11,10 19,5 Q31,0 43,5 Q51,10 49,31 Q31,36 13,31 Z" fill="url(#gv${u})"/><path d="M14,24 Q31,28 48,24" fill="none" stroke="${sh(c, -0.3)}" stroke-width=".6" stroke-dasharray="1.3 1"/></g>`;
      y += 50;
    } else if (k === 'beanie') {
      const patch = it.piece === 'titBeanie' ? `<rect x="19" y="31.5" width="14" height="7" rx="1.2" fill="${lum(c) > 0.5 ? '#2a2b2e' : '#f1f1ee'}" opacity=".9"/>` : '';
      x += `<g transform="translate(194,${y})" ${f}><path d="M2,28 C1,5 51,5 50,28 Z" fill="${c}" stroke="${sh(c, -0.3)}" stroke-opacity=".5" stroke-width=".8"/><path d="M2,28 C1,5 51,5 50,28 Z" fill="url(#tknit${u})"/><path d="M2,28 C1,5 51,5 50,28 Z" fill="url(#gv${u})"/>`
        + `<path d="M0,25 L52,25 L52,42 Q52,44 50,44 L2,44 Q0,44 0,42 Z" fill="${sh(c, -0.08)}" stroke="${sh(c, -0.3)}" stroke-opacity=".5" stroke-width=".8"/><path d="M0,25 L52,25 L52,42 Q52,44 50,44 L2,44 Q0,44 0,42 Z" fill="url(#trib${u})"/>${patch}</g>`;
      y += 50;
    } else if (k === 'gaiter') {
      x += `<g transform="translate(200,${y})" ${f}><path d="M2,0 L38,0 Q41,22 38,44 L2,44 Q-1,22 2,0 Z" fill="${c}" stroke="${sh(c, 0.3)}" stroke-opacity=".35" stroke-width=".8"/><path d="M2,0 L38,0 Q41,22 38,44 L2,44 Q-1,22 2,0 Z" fill="url(#tpolar${u})"/><path d="M2,0 L38,0 Q41,22 38,44 L2,44 Q-1,22 2,0 Z" fill="url(#gv${u})"/>`
        + `<path d="M2,2.4 L38,2.4 M2,41.6 L38,41.6" stroke="${sh(c, 0.25)}" stroke-width=".7" stroke-dasharray="1.3 1"/><path d="M8,14 Q20,10 32,15 M7,28 Q20,24 33,29 M30,4 Q33,22 30,40" fill="none" stroke="${sh(c, 0.2)}" stroke-opacity=".5" stroke-width="1.2"/></g>`;
      y += 52;
    } else if (k === 'bag') {
      const h = crowded ? 70 : 86;
      x += `<g transform="translate(192,${y + 4})" ${f}><path d="M20,8 Q29,-3 38,8" fill="none" stroke="#232427" stroke-width="3" stroke-linecap="round"/><rect x="0" y="6" width="58" height="${h}" rx="17" fill="${c}"/><rect x="0" y="6" width="58" height="${h}" rx="17" fill="url(#tpolar${u})"/><rect x="0" y="6" width="58" height="${h}" rx="17" fill="url(#gv${u})"/>`
        + `<path d="M6,26 Q29,17 52,26" fill="none" stroke="${sh(c, -0.25)}" stroke-width="1.3"/><rect x="7" y="${h * 0.42 + 6}" width="44" height="${h * 0.48}" rx="12" fill="#26272a"/><path d="M12,${h * 0.42 + 14} Q29,${h * 0.42 + 8} 46,${h * 0.42 + 14}" fill="none" stroke="#45474c" stroke-width="1.2"/><rect x="42" y="${h * 0.42 + 11}" width="3" height="8" rx="1" fill="#9a9ca1"/><rect x="40" y="20" width="3" height="8" rx="1" fill="#2b2c30"/></g>`;
      y += h + 14;
    } else if (k === 'crossbody') {
      x += `<g transform="translate(190,${y})" ${f}><path d="M8,22 C2,8 10,2 30,2 C50,2 58,8 52,22" fill="none" stroke="#2a2b2e" stroke-width="2.4"/><path d="M8,22 C2,8 10,2 30,2 C50,2 58,8 52,22" fill="none" stroke="#55575c" stroke-width=".6" stroke-dasharray="1.2 1"/>`
        + `<path d="M3,24 Q30,17 57,24 Q60,36 52,40 Q30,45 8,40 Q0,36 3,24 Z" fill="${c}" stroke="#000" stroke-opacity=".4" stroke-width=".7"/><path d="M3,24 Q30,17 57,24 Q60,36 52,40 Q30,45 8,40 Q0,36 3,24 Z" fill="url(#gs${u})"/>`
        + `<path d="M6,26.5 Q30,20.5 54,26.5" fill="none" stroke="#6b6d72" stroke-width="1"/><rect x="46" y="23" width="2.4" height="6" rx="1" fill="#a3a5aa"/><path d="M10,33 Q30,30 50,33" fill="none" stroke="#3a3b40" stroke-width=".8"/>`
        + `<rect x="4" y="21" width="5" height="5" rx="1" fill="#3a3b40"/><rect x="51" y="21" width="5" height="5" rx="1" fill="#3a3b40"/></g>`;
      y += 52;
    } else if (k === 'socks') {
      const sock = (tx: number, ty: number, sc: string, toe: string) =>
        `<g transform="translate(${tx},${ty})" ${f}><path d="M0,0 L16,0 L16,28 Q16,36 26,38 L30,38 Q36,38 36,44 Q36,50 30,50 L6,50 Q0,50 0,42 Z" fill="${sc}" stroke="${sh(sc, -0.25)}" stroke-width=".7"/><path d="M0,0 L16,0 L16,9 L0,9 Z" fill="url(#trib${u})"/><path d="M24,38.2 Q36,38 36,44 Q36,50 30,50 L26,50 Q31,44 24,38.2 Z" fill="${toe}" opacity=".9"/><path d="M0,40 Q0,50 6,50 L10,50 Q4,46 4,40 Z" fill="${toe}" opacity=".9"/><path d="M0,0 L16,0 L16,28 Q16,36 26,38 L30,38 Q36,38 36,44 Q36,50 30,50 L6,50 Q0,50 0,42 Z" fill="url(#gv${u})"/></g>`;
      x += sock(196, y, '#fbfbfa', '#e1e2e4') + sock(212, y + 7, '#232427', '#3a3b40');
      y += 64;
    }
  }
  return x;
}

// ---------- defs ----------
function defs(ctx: Ctx): string {
  const u = ctx.u;
  return `<defs><filter id="ds${u}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.7" flood-color="#000" flood-opacity=".17"/></filter>`
    + `<linearGradient id="gv${u}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>`
    + `<linearGradient id="gs${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/><stop offset=".42" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>`
    + `<linearGradient id="gl${u}" gradientUnits="userSpaceOnUse" x1="46" y1="0" x2="144" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset=".18" stop-color="#fff" stop-opacity=".06"/><stop offset=".42" stop-color="#000" stop-opacity=".04"/><stop offset=".5" stop-color="#000" stop-opacity=".1"/><stop offset=".58" stop-color="#000" stop-opacity=".04"/><stop offset=".82" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>`
    + `<pattern id="cm${u}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#8c8f80"/><path d="M4,6 q8,-6 14,2 q4,8 -6,10 q-10,0 -8,-12Z M24,20 q10,-4 12,6 q-2,10 -12,6 q-6,-6 0,-12Z M6,28 q6,-2 8,4 q-2,6 -8,4Z" fill="#5f6352"/><path d="M20,2 q6,0 6,6 q-6,4 -8,-2Z M30,32 q6,0 4,6 q-6,0 -4,-6Z M2,18 q4,-2 6,2 q-4,4 -6,-2Z" fill="#b5b29c"/><path d="M12,30 q6,-3 9,2 q-3,5 -9,2Z" fill="#3e4136"/></pattern>`
    + `<pattern id="tfleece${u}" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#fff" opacity=".07"/><circle cx="3" cy="3" r=".45" fill="#000" opacity=".06"/></pattern>`
    + `<pattern id="tjersey${u}" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0,1.5 L3,1.5" stroke="#000" stroke-opacity=".035" stroke-width=".6"/></pattern>`
    + `<pattern id="trib${u}" width="2.2" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="4" fill="#000" opacity=".13"/><rect x="1.1" width=".5" height="4" fill="#fff" opacity=".08"/></pattern>`
    + `<pattern id="tknit${u}" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0,0 L2,2.4 L4,0 M0,2 L2,4.4 L4,2" fill="none" stroke="#000" stroke-opacity=".1" stroke-width=".55"/><path d="M0,.8 L2,3.2 L4,.8" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width=".5"/></pattern>`
    + `<pattern id="tcable${u}" width="14" height="16" patternUnits="userSpaceOnUse"><path d="M3,0 C3,4 11,4 11,8 C11,12 3,12 3,16 M11,0 C11,4 3,4 3,8 C3,12 11,12 11,16" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.3"/><path d="M0,0 L0,16 M13.6,0 L13.6,16" stroke="#000" stroke-opacity=".1" stroke-width=".8"/><path d="M3.6,0 C3.6,4 11.6,4 11.6,8" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width=".6"/></pattern>`
    + `<pattern id="twaffle${u}" width="4.5" height="4.5" patternUnits="userSpaceOnUse"><path d="M0,0 L4.5,0 M0,0 L0,4.5" stroke="#000" stroke-opacity=".14" stroke-width=".9"/><path d="M.8,.8 L4.2,.8" stroke="#fff" stroke-opacity=".08" stroke-width=".5"/></pattern>`
    + `<pattern id="tsherpa${u}" width="7" height="6" patternUnits="userSpaceOnUse"><path d="M.6,2 q1,-1.4 2,0 q1,1.4 2,0 M3.6,5 q1,-1.4 2,0" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width=".8"/><path d="M1.2,3 q1,-1.2 2,0 M4.2,.8 q1,-1.2 2,0" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".7"/></pattern>`
    + `<pattern id="tpolar${u}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.4" r=".7" fill="#fff" opacity=".04"/><circle cx="3.8" cy="3.6" r=".7" fill="#000" opacity=".045"/></pattern>`
    + `<pattern id="tpique${u}" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".4" fill="#000" opacity=".05"/></pattern>`
    + `<pattern id="toxford${u}" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0,1 L2,1" stroke="#000" stroke-opacity=".06" stroke-width=".5"/><path d="M1,0 L1,2" stroke="#fff" stroke-opacity=".1" stroke-width=".5"/></pattern>`
    + `<pattern id="tcord${u}" width="2.6" height="4" patternUnits="userSpaceOnUse"><rect width="1.1" height="4" fill="#000" opacity=".085"/><rect x="1.3" width=".7" height="4" fill="#fff" opacity=".06"/></pattern>`
    + `<pattern id="twale${u}" width="3.2" height="4" patternUnits="userSpaceOnUse"><rect width="1.2" height="4" fill="#000" opacity=".075"/><rect x="1.6" width=".9" height="4" fill="#fff" opacity=".07"/></pattern>`
    + `<pattern id="tdenim${u}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0,1.5 L3,1.5" stroke="#fff" stroke-opacity=".13" stroke-width=".9"/><path d="M0,.2 L3,.2" stroke="#000" stroke-opacity=".08" stroke-width=".5"/></pattern>`
    + `<pattern id="ttwill${u}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0,1.5 L3,1.5" stroke="#000" stroke-opacity=".07" stroke-width=".7"/><path d="M0,.4 L3,.4" stroke="#fff" stroke-opacity=".06" stroke-width=".5"/></pattern>`
    + `<pattern id="tquilt${u}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L12,0 M0,0 L0,12" stroke="#000" stroke-opacity=".2" stroke-width=".8" stroke-dasharray="1.4 1"/><path d="M1,1 L11,1" stroke="#fff" stroke-opacity=".1" stroke-width="1.4"/></pattern>`
    + `<pattern id="tsuede${u}" width="2" height="2" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#000" opacity=".07"/></pattern>`
    + `<pattern id="tmesh${u}" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".45" fill="#000" opacity=".08"/></pattern>`
    + `<linearGradient id="gshoe${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>`
    + ctx.defs.join('') + `</defs>`;
}

/** Inner markup (no <svg> wrapper). `u` must be unique per rendered board. */
export function flatLayMarkup(o: Outfit, u: string): string {
  const ctx: Ctx = { u, defs: [] };
  const top = drawTop(ctx, o.top, 'pt', false, o.whiteTeeUnder);
  const layer = o.layer ? drawTop(ctx, o.layer, 'pl', true, false) : null;
  const under = o.whiteTeeUnder
    ? `<path d="M47,113 Q95,117 143,113 L143.5,127.5 Q95,131.5 46.5,127.5 Z" fill="#f6f6f3" stroke="#d4d4cf" stroke-width=".7"/><path d="M47.5,125 Q95,129 142.5,125" fill="none" stroke="#c9c9c3" stroke-width=".6" stroke-dasharray="1.6 1.2"/>`
    : '';
  const grow = 'transform="translate(95,78) scale(1.045,1.03) translate(-95,-78)"';
  const body = `${drawBottom(ctx, o.bottom)}${layer ? `<g ${grow}>${layer.back}</g>` : ''}${top.back}${under}${top.front}${layer ? `<g ${grow}>${layer.front}</g>` : ''}`;
  const rest = `${extras(o, u)}${shoes(o, u)}`;
  return `${defs(ctx)}<g filter="url(#ds${u})">${body}</g>${rest}`;
}

const TOP_NOUN: Record<string, string> = {
  hoodie: 'hoodie', waffle: 'waffle hoodie', zip: 'zip hoodie', sherpa: 'sherpa jacket', crew: 'crewneck', mock: 'mock neck', qzip: 'quarter-zip',
  sweater: 'sweater', tee: 'tee', polo: 'polo', ls: 'long-sleeve tee', henley: 'henley', rugby: 'rugby shirt', flannel: 'flannel', denimjkt: 'denim jacket',
  leather: 'leather jacket', puffer: 'puffer', wind: 'windbreaker', oxford: 'oxford shirt', cordshirt: 'corduroy shirt', cardigan: 'cardigan',
  knitpolo: 'cable-knit polo', fairisle: 'Fair Isle sweater', halfzip: 'half-zip fleece', snap: 'snap fleece', vest: 'fleece vest', puffvest: 'puffer vest',
  coach: 'coach jacket', rain: 'rain jacket', field: 'field jacket', quilted: 'quilted jacket',
};
const BOTTOM_NOUN: Record<string, string> = {
  sweat: 'loose sweatpants', wide: 'wide-leg sweatpants', jogger: 'joggers', jean: 'baggy jeans', twill: 'twill pants', chino: 'chinos',
  trouser: 'trousers', cargo: 'cargo pants', cord: 'cords', track: 'track pants', nylon: 'nylon pants', tech: 'tech pants',
};
const SHOE_NOUN: Record<string, string> = { af1: 'white Air Force 1s', samba: 'Sambas', runner: 'New Balance 530s', golf: 'FootJoy golf shoes' };

export function flatLayLabel(o: Outfit): string {
  const parts = [
    `${o.top.color} ${TOP_NOUN[kind(o.top)]}`,
    ...(o.layer ? [`open ${o.layer.color} ${TOP_NOUN[kind(o.layer)]} over it`] : []),
    `${o.bottom.color} ${BOTTOM_NOUN[kind(o.bottom)]}`,
    SHOE_NOUN[kind(o.shoes)],
  ];
  return `${o.name}: ${parts.join(', ')}`;
}
