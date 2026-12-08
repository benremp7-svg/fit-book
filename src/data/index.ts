import raw from './lookbook.json';
import linkStatusRaw from './link-status.json';
import type { Lookbook, Outfit, Piece, Slot, Variant, Vibe, VibeId, ColorValue } from './types';

export const book = raw as unknown as Lookbook;
export const { vibes, pieces, outfits, checkedOn } = book;

export const pieceById: Record<string, Piece> = Object.fromEntries(pieces.map((p) => [p.id, p]));
export const vibeById = Object.fromEntries(vibes.map((v) => [v.id, v])) as Record<VibeId, Vibe>;
export const outfitByNumber = new Map(outfits.map((o) => [o.number, o]));

/** Every slot of an outfit: top, bottom, shoes, the open layer (if any), then extras. */
export const slotsOf = (o: Outfit): Slot[] => [o.top, o.bottom, o.shoes, ...(o.layer ? [o.layer] : []), ...o.extras];

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Price of a piece in one color: the store's price for that color when it differs, else the piece price. */
export const slotPrice = (s: Slot): number => pieceById[s.piece].colorInfo?.[s.color]?.price ?? pieceById[s.piece].price;
/** The page that opens this exact color when the store has one, else the product page. */
export const slotUrl = (s: Slot): string => pieceById[s.piece].colorInfo?.[s.color]?.url ?? pieceById[s.piece].url;

export const outfitTotal = (o: Outfit): number => round2(slotsOf(o).reduce((sum, s) => sum + slotPrice(s), 0));

export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n % 1 ? 2 : 0 });

export const checkedOnLabel = new Date(checkedOn + 'T12:00:00').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
});

export const brands = [...new Set(pieces.map((p) => p.brand))];

// ---------- variants ----------

const looks = new Map<string, Outfit>();
/**
 * The outfit with variant `v` applied (v = 0 is the original; 1..n are variants[v-1]).
 * Returns a full Outfit so every component can draw and price it the same way.
 */
export function applyVariant(o: Outfit, v: number): Outfit {
  const variant: Variant | undefined = v > 0 ? o.variants[v - 1] : undefined;
  if (!variant) return o;
  const k = `${o.number}:${v}`;
  const hit = looks.get(k);
  if (hit) return hit;
  const s = variant.swap;
  const look: Outfit = {
    ...o,
    top: { ...o.top, ...s.top },
    bottom: { ...o.bottom, ...s.bottom },
    shoes: { ...o.shoes, ...s.shoes },
    layer: s.layer === undefined ? o.layer : s.layer ?? undefined,
    extras: s.extras ?? o.extras,
    whiteTeeUnder: s.whiteTeeUnder ?? o.whiteTeeUnder,
  };
  if (!look.layer) delete look.layer;
  looks.set(k, look);
  return look;
}

/** Saved-list key for an outfit or one of its variants: "23" or "23:2". */
export const lookKey = (n: number, v = 0) => (v ? `${n}:${v}` : `${n}`);
export function parseLookKey(key: string | number): { outfit: Outfit; v: number } | null {
  const [n, v = '0'] = String(key).split(':');
  const outfit = outfitByNumber.get(Number(n));
  const vi = Number(v);
  if (!outfit || !Number.isInteger(vi) || vi < 0 || vi > outfit.variants.length) return null;
  return { outfit, v: vi };
}
export const variantLabel = (o: Outfit, v: number) => (v ? o.variants[v - 1].label : 'Original');

/** How much a budget variant saves against the original (positive number), else 0. */
export const variantSavings = (o: Outfit, v: number) => (v ? round2(outfitTotal(o) - outfitTotal(applyVariant(o, v))) : 0);

// ---------- owned pieces ----------

/** Pieces marked owned in the data (the two jeans). The device list starts from these. */
export const ownedByDefault = pieces.filter((p) => p.owned).map((p) => p.id);

/** Distinct pieces in an outfit, and how many of those are owned. */
export function ownedSummary(o: Outfit, owned: readonly string[]) {
  const ids = [...new Set(slotsOf(o).map((s) => s.piece))];
  return { have: ids.filter((id) => owned.includes(id)).length, of: ids.length };
}
/** Total of the pieces still to buy. */
export const toBuyTotal = (o: Outfit, owned: readonly string[]) =>
  round2(slotsOf(o).filter((s) => !owned.includes(s.piece)).reduce((sum, s) => sum + slotPrice(s), 0));

// ---------- colors ----------

/** Primary color (hex or "camo") of a color value. */
export const baseColor = (v: ColorValue): string => (typeof v === 'string' ? v : v.base);
export const colorOf = (s: Slot): ColorValue => pieceById[s.piece].colors[s.color];

export const swatchCss = (v: ColorValue): string => {
  const c = baseColor(v);
  return c === 'camo'
    ? 'repeating-linear-gradient(45deg,#8f9092 0 4px,#bdbebf 4px 8px,#e4e4e2 8px 10px)'
    : c;
};

/** Every look in the book: each outfit and each of its variants. */
export const allLooks: { outfit: Outfit; v: number; look: Outfit }[] = outfits.flatMap((o) =>
  [0, ...o.variants.map((_, i) => i + 1)].map((v) => ({ outfit: o, v, look: applyVariant(o, v) })),
);

/** Outfits that use a piece, in book order. */
export const outfitsUsing = (pieceId: string) =>
  outfits.filter((o) => slotsOf(o).some((s) => s.piece === pieceId));

export const useCount: Record<string, number> = Object.fromEntries(
  pieces.map((p) => [p.id, outfitsUsing(p.id).length]),
);
/** Variants (not originals) that bring a piece in. */
export const variantUseCount: Record<string, number> = Object.fromEntries(pieces.map((p) => [p.id, 0]));
const colorsUsed = new Map<string, Set<string>>(pieces.map((p) => [p.id, new Set()]));
for (const l of allLooks) {
  const ids = new Set<string>();
  for (const s of slotsOf(l.look)) {
    colorsUsed.get(s.piece)!.add(s.color);
    ids.add(s.piece);
  }
  if (l.v) for (const id of ids) variantUseCount[id]++;
}

/** Colors of a piece that some outfit or variant actually uses, in the piece's own color order. */
const usedColorsCache = new Map<string, string[]>();
export const usedColors = (pieceId: string): string[] => {
  let hit = usedColorsCache.get(pieceId);
  if (!hit) {
    const set = colorsUsed.get(pieceId)!;
    hit = Object.keys(pieceById[pieceId].colors).filter((c) => set.has(c));
    usedColorsCache.set(pieceId, hit);
  }
  return hit;
};

/** One link opens one color, but the book uses several colors of this piece. */
export const pickColorOnPage = (pieceId: string): boolean => {
  const p = pieceById[pieceId];
  if (p.category === 'shoe') return false;
  const cs = usedColors(pieceId);
  if (cs.length < 2) return false;
  return !p.colorInfo || new Set(cs.map((c) => p.colorInfo?.[c]?.url ?? p.url)).size < cs.length;
};

/** Short accent notes for real warnings only (stock varies, big-kid sizes, pick your color, golf only). */
export function warnings(pieceId: string): string[] {
  const p = pieceById[pieceId];
  const out: string[] = [];
  if (p.note && !/pick your color/i.test(p.note)) out.push(p.note[0].toUpperCase() + p.note.slice(1));
  if (pickColorOnPage(pieceId)) out.push('Pick your color on the page');
  return out;
}

export const chapters = vibes.map((v) => {
  const list = outfits.filter((o) => o.vibe === v.id);
  return { vibe: v, outfits: list, first: list[0].number, last: list[list.length - 1].number };
});
export const everyday = outfits.filter((o) => o.vibe !== 'golf');
export const golfCount = outfits.length - everyday.length;
export const variantCount = outfits.reduce((n, o) => n + o.variants.length, 0);

export const totals = outfits.map(outfitTotal);
export const minTotal = Math.floor(Math.min(...totals));
export const maxTotal = Math.ceil(Math.max(...totals));

export const shoeFilters = [
  { id: 'af1', label: 'Air Force 1' },
  { id: 'samba', label: 'Samba' },
  { id: 'nb530', label: '530' },
  { id: 'fj', label: 'FootJoy' },
] as const;
export const everydayShoeCount = new Set(everyday.map((o) => o.shoes.piece)).size;

export const searchText = (o: Outfit): string =>
  [
    o.name, vibeById[o.vibe].label, o.pinNote ?? '',
    ...slotsOf(o).flatMap((s) => {
      const p = pieceById[s.piece];
      return [p.brand, p.name, s.color, p.retailer];
    }),
    ...o.variants.map((v) => v.label),
  ].join(' ').toLowerCase();

const SIZE_BY_BRAND: Record<string, string> = {
  Nike: 'Order L (58–62″). Nike’s 4′8″ model wears M; L adds room.',
  'Abercrombie Kids': 'Order 13/14. Pants in Short length, waist adjusters inside.',
  'Gap Kids': 'Order XXL (14/16); jeans in 14. The cut already runs roomy.',
  Lacoste: 'Order L (14/16). Lacoste kids runs XS (8) to XL (16).',
  'The North Face': 'Order L (14/16).',
  Columbia: 'Order L (14/16).',
  'Vineyard Vines': 'Order L (14/16). Check you’re in big-kid sizes on the page.',
  adidas: 'Order L (14/16).',
  'Ralph Lauren': 'Order L (14–16). Classic fit, so it reads slightly relaxed.',
  Titleist: 'One size. Fits teens.',
  PUMA: 'Order L (14/16).',
  'Under Armour': 'Order YLG (14/16).',
  'L.L.Bean': 'Order L (14/16).',
  Faherty: 'Order 14. Faherty kids runs true to size.',
  Primary: 'Order 12. Primary runs roomy; 12 fits about 4′8″.',
  'Levi’s': 'Order L (14/16).',
};

export const sizeAdvice = (p: Piece): string => {
  if (p.category === 'shoe') return p.id === 'fj' ? 'Junior sizes 1–6. Go +½ size. Golf course only.' : 'Go +½ size from his current size. A full size up creases and trips.';
  if (p.id === 'jester' || p.id === 'anfBucket' || p.id === 'tnfGaiter' || p.id === 'nikeCrossbody') return 'One size.';
  if (p.id === 'socks') return 'Big-kid sock size that matches his shoe size.';
  if (p.id === 'beanie') return 'Big Kids one size.';
  if (p.size && !SIZE_BY_BRAND[p.brand]) return `Order ${p.size}.`;
  if (p.size) return `Order ${p.size} (in stock when checked). ${SIZE_BY_BRAND[p.brand].replace(/^Order [^.]*\.\s*/, '')}`.trim();
  return SIZE_BY_BRAND[p.brand] ?? 'Go one size up for room to grow.';
};

export const SHORT_SIZE: Record<string, string> = {
  Nike: 'L', 'Abercrombie Kids': '13/14', 'Gap Kids': 'XXL (14/16)', Lacoste: 'L (14/16)',
  'The North Face': 'L (14/16)', Columbia: 'L (14/16)', 'Vineyard Vines': 'L (14/16)', adidas: 'L (14/16)',
  'Ralph Lauren': 'L (14–16)', Titleist: 'One size', PUMA: 'L (14/16)', 'Under Armour': 'YLG',
  'L.L.Bean': 'L (14/16)', Faherty: '14', Primary: '12', 'Levi’s': 'L (14/16)',
};
export const shortSize = (p: Piece): string => {
  if (p.category === 'shoe') return 'his size +½';
  if (['jester', 'beanie', 'titBeanie', 'anfBucket', 'tnfGaiter', 'nikeCrossbody'].includes(p.id)) return 'One size';
  if (p.id === 'socks') return 'match shoe size';
  if (p.size) return p.size;
  if (p.id === 'gapDark' || p.id === 'gapCordBrown' || p.id === 'gapCordMoon') return '14';
  if (p.brand === 'Abercrombie Kids' && p.category === 'bottom') return '13/14 Short';
  return SHORT_SIZE[p.brand] ?? 'one size up';
};

export interface LinkStatus {
  status: string;
  priceSeen: number | null;
  /** Date the price on file was last confirmed on the store's page. */
  pricedOn?: string;
}
const linkStatus = linkStatusRaw as { checkedAt: string | null; pieces: Record<string, LinkStatus> };
export const shortDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** A quiet (muted) note about when the price was last confirmed, or a link problem; else null. */
export function verifyNote(pieceId: string): string | null {
  const p = pieceById[pieceId];
  const s = linkStatus.pieces[pieceId];
  if (!s) return p.checkedOn < checkedOn ? `Price from ${shortDate(p.checkedOn)}` : null;
  const when = linkStatus.checkedAt ? shortDate(linkStatus.checkedAt) : shortDate(checkedOn);
  const pricedOn = shortDate(s.pricedOn ?? p.checkedOn);
  if (s.status === 'blocked' || s.status === 'error') return `Price from ${pricedOn}`;
  if (s.status === 'price changed')
    return s.priceSeen ? `Price may have changed: the page showed $${s.priceSeen} on ${when}.` : `Price may have changed since ${pricedOn}.`;
  if (s.status === 'not found') return `This link may be gone (checked ${when}).`;
  return null;
}
