import raw from './lookbook.json';
import linkStatusRaw from './link-status.json';
import type { Lookbook, Outfit, Piece, Slot, Vibe, VibeId, ColorValue } from './types';

export const book = raw as unknown as Lookbook;
export const { vibes, pieces, outfits, checkedOn } = book;

export const pieceById: Record<string, Piece> = Object.fromEntries(pieces.map((p) => [p.id, p]));
export const vibeById = Object.fromEntries(vibes.map((v) => [v.id, v])) as Record<VibeId, Vibe>;
export const outfitByNumber = new Map(outfits.map((o) => [o.number, o]));

export const slotsOf = (o: Outfit): Slot[] => [o.top, o.bottom, o.shoes, ...o.extras];

const round2 = (n: number) => Math.round(n * 100) / 100;
export const outfitTotal = (o: Outfit): number =>
  round2(slotsOf(o).reduce((sum, s) => sum + pieceById[s.piece].price, 0));

export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n % 1 ? 2 : 0 });

export const checkedOnLabel = new Date(checkedOn + 'T12:00:00').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
});

export const brands = [...new Set(pieces.map((p) => p.brand))];

/** Primary color (hex or "camo") of a color value. */
export const baseColor = (v: ColorValue): string => (typeof v === 'string' ? v : v.base);
export const colorOf = (s: Slot): ColorValue => pieceById[s.piece].colors[s.color];

export const swatchCss = (v: ColorValue): string => {
  const c = baseColor(v);
  return c === 'camo'
    ? 'repeating-linear-gradient(45deg,#8f9092 0 4px,#bdbebf 4px 8px,#e4e4e2 8px 10px)'
    : c;
};

/** Outfits that use a piece, in book order. */
export const outfitsUsing = (pieceId: string) =>
  outfits.filter((o) => slotsOf(o).some((s) => s.piece === pieceId));

export const useCount: Record<string, number> = Object.fromEntries(
  pieces.map((p) => [p.id, outfitsUsing(p.id).length]),
);

/** Colors of a piece that some outfit actually uses. */
export const usedColors = (pieceId: string): string[] => {
  const set = new Set<string>();
  for (const o of outfits) for (const s of slotsOf(o)) if (s.piece === pieceId) set.add(s.color);
  return Object.keys(pieceById[pieceId].colors).filter((c) => set.has(c));
};

export const chapters = vibes.map((v) => {
  const list = outfits.filter((o) => o.vibe === v.id);
  return { vibe: v, outfits: list, first: list[0].number, last: list[list.length - 1].number };
});

export const totals = outfits.map(outfitTotal);
export const minTotal = Math.floor(Math.min(...totals));
export const maxTotal = Math.ceil(Math.max(...totals));

export const shoeFilters = [
  { id: 'af1', label: 'Air Force 1' },
  { id: 'samba', label: 'Samba' },
  { id: 'nb530', label: '530' },
  { id: 'fj', label: 'FootJoy' },
] as const;

export const searchText = (o: Outfit): string =>
  [
    o.name, vibeById[o.vibe].label, o.pinNote ?? '',
    ...slotsOf(o).flatMap((s) => {
      const p = pieceById[s.piece];
      return [p.brand, p.name, s.color, p.retailer];
    }),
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
};

export const sizeAdvice = (p: Piece): string => {
  if (p.category === 'shoe') return p.id === 'fj' ? 'Junior sizes 1–6. Go +½ size. Golf course only.' : 'Go +½ size from his current size. A full size up creases and trips.';
  if (p.id === 'jester') return 'One size.';
  if (p.id === 'socks') return 'Big-kid sock size that matches his shoe size.';
  if (p.id === 'beanie') return 'Big Kids one size.';
  return SIZE_BY_BRAND[p.brand] ?? 'Go one size up for room to grow.';
};

export const SHORT_SIZE: Record<string, string> = {
  Nike: 'L', 'Abercrombie Kids': '13/14', 'Gap Kids': 'XXL (14/16)', Lacoste: 'L (14/16)',
  'The North Face': 'L (14/16)', Columbia: 'L (14/16)', 'Vineyard Vines': 'L (14/16)', adidas: 'L (14/16)',
  'Ralph Lauren': 'L (14–16)', Titleist: 'One size',
};
export const shortSize = (p: Piece): string => {
  if (p.category === 'shoe') return 'his size +½';
  if (p.id === 'jester' || p.id === 'beanie' || p.id === 'titBeanie') return 'One size';
  if (p.id === 'socks') return 'match shoe size';
  if (p.id === 'gapBaggy' || p.id === 'gapDark' || p.id === 'gapCordBrown' || p.id === 'gapCordMoon') return '14';
  if (p.brand === 'Abercrombie Kids' && p.category === 'bottom') return '13/14 Short';
  return SHORT_SIZE[p.brand] ?? 'one size up';
};

export interface LinkStatus {
  status: string;
  priceSeen: number | null;
}
const linkStatus = linkStatusRaw as { checkedAt: string | null; pieces: Record<string, LinkStatus> };

/** A short honesty note for pieces the last link check couldn't confirm, else null. */
export function verifyNote(pieceId: string): string | null {
  const s = linkStatus.pieces[pieceId];
  if (!linkStatus.checkedAt || !s) return null;
  const when = new Date(linkStatus.checkedAt + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (s.status === 'blocked' || s.status === 'error')
    return `Store blocked our ${when} re-check. Confirm the price on its page.`;
  if (s.status === 'price changed')
    return s.priceSeen ? `Price may have changed: the page showed $${s.priceSeen} on ${when}.` : `Price may have changed since ${checkedOnLabel}.`;
  if (s.status === 'not found') return `This link may be gone (checked ${when}).`;
  return null;
}
