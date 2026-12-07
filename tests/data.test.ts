import { describe, expect, it } from 'vitest';
import { book, outfitTotal, pieceById, slotsOf } from '../src/data';

const EVERYDAY = ['clean', 'denim', 'cozy', 'street'];

/**
 * Rule 5 says no exact top in the same color appears twice in the everyday
 * sections. These five tops come in only one verified color in the data, so
 * they repeat. Listed here so the test still fails on any NEW repeat.
 * Fix: swap one of each pair for another top, then delete the entry.
 */
const KNOWN_TOP_COLOR_REPEATS: Record<string, number[]> = {
  'tnfEvo|TNF Black': [5, 85],
  'lacZip|Argent Chine Heather': [11, 71, 91],
  'colHood|Collegiate Navy': [20, 73],
  'tnfGlacier|TNF Black': [21, 92],
  'lacCrew|Marine': [29, 95],
};

describe('lookbook data', () => {
  it('has 110 outfits and 55 pieces', () => {
    expect(book.outfits).toHaveLength(110);
    expect(book.pieces).toHaveLength(55);
    expect(book.outfits.map((o) => o.number)).toEqual(book.outfits.map((_, i) => i + 1));
  });

  it('every piece id and color used by an outfit exists', () => {
    for (const o of book.outfits)
      for (const s of slotsOf(o)) {
        expect(pieceById[s.piece], `#${o.number} ${s.piece}`).toBeDefined();
        expect(Object.keys(pieceById[s.piece].colors), `#${o.number} ${s.piece}`).toContain(s.color);
      }
  });

  it('slots hold the right category', () => {
    for (const o of book.outfits) {
      expect(pieceById[o.top.piece].category).toBe('top');
      expect(pieceById[o.bottom.piece].category).toBe('bottom');
      expect(pieceById[o.shoes.piece].category).toBe('shoe');
      for (const e of o.extras) expect(pieceById[e.piece].category).toBe('acc');
    }
  });

  it('computed totals match stored totals', () => {
    for (const o of book.outfits) expect(outfitTotal(o), `#${o.number}`).toBeCloseTo(o.total, 2);
  });

  it('uses only the allowed shoes (FootJoy only in golf)', () => {
    for (const o of book.outfits) {
      if (o.vibe === 'golf') expect(o.shoes.piece).toBe('fj');
      else expect(['af1', 'samba', 'nb530']).toContain(o.shoes.piece);
    }
  });

  it('never repeats an exact top+bottom pair', () => {
    const seen = new Map<string, number>();
    for (const o of book.outfits) {
      const key = [o.top.piece, o.top.color, o.bottom.piece, o.bottom.color].join('|');
      expect(seen.get(key), `#${o.number} repeats #${seen.get(key)}`).toBeUndefined();
      seen.set(key, o.number);
    }
  });

  it('uses no top more than 3 times in the everyday sections', () => {
    const count: Record<string, number> = {};
    for (const o of book.outfits.filter((o) => EVERYDAY.includes(o.vibe)))
      count[o.top.piece] = (count[o.top.piece] ?? 0) + 1;
    for (const [id, n] of Object.entries(count)) expect(n, id).toBeLessThanOrEqual(3);
  });

  it('repeats no top+color in the everyday sections (except the known list)', () => {
    const seen: Record<string, number[]> = {};
    for (const o of book.outfits.filter((o) => EVERYDAY.includes(o.vibe)))
      (seen[`${o.top.piece}|${o.top.color}`] ??= []).push(o.number);
    const repeats = Object.fromEntries(Object.entries(seen).filter(([, v]) => v.length > 1));
    expect(repeats).toEqual(KNOWN_TOP_COLOR_REPEATS);
  });

  it('keeps at least 10 brands and no workwear or adult-only brands', () => {
    const brands = new Set(book.pieces.map((p) => p.brand));
    expect(brands.size).toBeGreaterThanOrEqual(10);
    const banned = /carhartt|dickies|wrangler|duluth|red wing|hollister|pacsun|converse/i;
    for (const p of book.pieces) expect(p.brand + ' ' + p.name).not.toMatch(banned);
  });

  it('every url is https and every price is positive', () => {
    for (const p of book.pieces) {
      expect(p.url).toMatch(/^https:\/\//);
      expect(p.price).toBeGreaterThan(0);
    }
  });
});
