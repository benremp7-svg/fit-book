import { describe, expect, it } from 'vitest';
import * as D from '../src/data';
import {
  allLooks, applyVariant, book, chapters, everyday, outfitTotal, ownedByDefault, parseLookKey, pieceById,
  slotPrice, slotsOf, toBuyTotal, variantSavings, warnings,
} from '../src/data';
import type { Outfit } from '../src/data/types';

const EVERYDAY_SHOES = ['af1', 'samba', 'nb530'];
const TOP_FAMILY: Record<string, string> = {
  hoodie: 'hoodie', waffle: 'hoodie', zip: 'hoodie', crew: 'sweatshirt', mock: 'quarter-zip', qzip: 'quarter-zip', halfzip: 'quarter-zip', snap: 'quarter-zip',
  tee: 'tee', ls: 'tee', polo: 'polo', knitpolo: 'polo', rugby: 'polo', flannel: 'shirt', oxford: 'shirt', cordshirt: 'shirt',
  sweater: 'sweater', henley: 'sweater', fairisle: 'sweater', cardigan: 'sweater',
  denimjkt: 'jacket', leather: 'jacket', puffer: 'jacket', wind: 'jacket', sherpa: 'jacket', coach: 'jacket', rain: 'jacket', field: 'jacket', quilted: 'jacket',
  vest: 'vest', puffvest: 'vest',
};
const BOTTOM_FAMILY: Record<string, string> = {
  sweat: 'sweatpants', wide: 'sweatpants', jogger: 'joggers', jean: 'jeans', twill: 'chinos', chino: 'chinos', trouser: 'chinos', cord: 'cords',
  cargo: 'cargo', track: 'track', nylon: 'nylon', tech: 'track',
};
const kind = (id: string) => pieceById[id].drawKind;
const isJean = (o: Outfit) => kind(o.bottom.piece) === 'jean';
/** Tops and layers of an outfit (both count as "top pieces" for the variety rules). */
const upper = (o: Outfit) => [o.top, ...(o.layer ? [o.layer] : [])];

describe('closet', () => {
  it('has 85+ pieces from 16+ brands', () => {
    expect(book.pieces.length).toBeGreaterThanOrEqual(85);
    expect(new Set(book.pieces.map((p) => p.brand)).size).toBeGreaterThanOrEqual(16);
    expect(new Set(book.pieces.map((p) => p.id)).size).toBe(book.pieces.length);
  });

  it('every piece has a real link, a price, colors and a checkedOn date', () => {
    for (const p of book.pieces) {
      expect(p.url, p.id).toMatch(/^https:\/\//);
      expect(p.price, p.id).toBeGreaterThan(0);
      expect(Object.keys(p.colors).length, p.id).toBeGreaterThan(0);
      expect(p.checkedOn, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.checkedOn <= book.checkedOn, p.id).toBe(true);
      for (const [c, info] of Object.entries(p.colorInfo ?? {})) {
        expect(Object.keys(p.colors), `${p.id} colorInfo ${c}`).toContain(c);
        expect(info.url, `${p.id} ${c}`).toMatch(/^https:\/\//);
        expect(info.price, `${p.id} ${c}`).toBeGreaterThan(0);
      }
      if (p.colorInfo) expect(p.price, `${p.id} price is the lowest color price`).toBe(Math.min(...Object.values(p.colorInfo).map((i) => i.price)));
    }
  });

  it('has no workwear, adult-only or banned brands, and no Converse', () => {
    const banned = /carhartt|dickies|wrangler|duluth|red wing|hollister|pacsun|converse|ugg|timberland/i;
    for (const p of book.pieces) expect(p.brand + ' ' + p.name, p.id).not.toMatch(banned);
  });

  it('keeps Abercrombie Kids and Nike as the two main brands', () => {
    const count: Record<string, number> = {};
    for (const p of book.pieces) count[p.brand] = (count[p.brand] ?? 0) + 1;
    const top2 = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([b]) => b).sort();
    expect(top2).toEqual(['Abercrombie Kids', 'Nike']);
  });

  it('has exactly two jeans, one light and one dark wash, both owned', () => {
    const jeans = book.pieces.filter((p) => p.drawKind === 'jean');
    expect(jeans).toHaveLength(2);
    for (const j of jeans) {
      expect(j.owned, j.id).toBe(true);
      expect(Object.keys(j.colors), j.id).toHaveLength(1);
    }
    expect(jeans.map((j) => Object.keys(j.colors)[0]).sort()).toEqual(['Dark Wash', 'Light']);
    expect(ownedByDefault.sort()).toEqual(jeans.map((j) => j.id).sort());
  });

  it('every piece shows up in at least one outfit or variant', () => {
    const used = new Set(allLooks.flatMap((l) => slotsOf(l.look).map((s) => s.piece)));
    for (const p of book.pieces) expect(used.has(p.id), p.id).toBe(true);
  });
});

describe('outfits', () => {
  it('has 100 everyday outfits and 10 golf outfits, numbered in order', () => {
    expect(everyday).toHaveLength(100);
    expect(book.outfits.filter((o) => o.vibe === 'golf')).toHaveLength(10);
    expect(book.outfits.map((o) => o.number)).toEqual(book.outfits.map((_, i) => i + 1));
  });

  it('has the seven chapters in order, with no denim chapter', () => {
    expect(book.vibes.map((v) => v.label)).toEqual([
      'Clean gray & black', 'Smart casual', 'Preppy', 'Vintage earth tones', 'Cozy days', 'Cargo & street', 'Golf course',
    ]);
    for (const c of chapters) expect(c.outfits.length, c.vibe.id).toBeGreaterThan(0);
  });

  it('keeps the 9 Pinterest-pin outfits', () => {
    expect(book.outfits.filter((o) => o.pinNote)).toHaveLength(9);
  });

  it('every look (outfit and variant) uses pieces and colors that exist, in the right slots', () => {
    for (const { outfit, v, look } of allLooks) {
      const at = `#${outfit.number} v${v}`;
      for (const s of slotsOf(look)) {
        expect(pieceById[s.piece], `${at} ${s.piece}`).toBeDefined();
        expect(Object.keys(pieceById[s.piece].colors), `${at} ${s.piece}`).toContain(s.color);
      }
      expect(pieceById[look.top.piece].category, at).toBe('top');
      expect(pieceById[look.bottom.piece].category, at).toBe('bottom');
      expect(pieceById[look.shoes.piece].category, at).toBe('shoe');
      if (look.layer) {
        expect(pieceById[look.layer.piece].category, at).toBe('top');
        expect(look.layer.piece, at).not.toBe(look.top.piece);
      }
      for (const e of look.extras) expect(pieceById[e.piece].category, at).toBe('acc');
    }
  });

  it('uses only the three everyday shoes, and FootJoy only for golf, in every look', () => {
    for (const { outfit, v, look } of allLooks) {
      if (outfit.vibe === 'golf') expect(look.shoes.piece, `#${outfit.number} v${v}`).toBe('fj');
      else expect(EVERYDAY_SHOES, `#${outfit.number} v${v}`).toContain(look.shoes.piece);
    }
  });

  it('stored totals match the computed totals (per-color prices)', () => {
    for (const o of book.outfits) expect(outfitTotal(o), `#${o.number}`).toBeCloseTo(o.total, 2);
  });
});

describe('variety rules (everyday outfits)', () => {
  it('puts jeans in at most 12 everyday outfits, counting variants', () => {
    expect(everyday.filter(isJean).length).toBeLessThanOrEqual(12);
    const any = everyday.filter((o) => allLooks.some((l) => l.outfit === o && isJean(l.look)));
    expect(any.length).toBeLessThanOrEqual(12);
  });

  it('uses no top or bottom piece in more than 3 everyday outfits', () => {
    const count: Record<string, number> = {};
    for (const o of everyday) for (const id of new Set([...upper(o), o.bottom].map((s) => s.piece))) count[id] = (count[id] ?? 0) + 1;
    for (const [id, n] of Object.entries(count)) expect(n, id).toBeLessThanOrEqual(3);
  });

  it('uses no exact top+color or bottom+color in more than 2 everyday outfits', () => {
    const count: Record<string, number[]> = {};
    for (const o of everyday) for (const s of [...upper(o), o.bottom]) (count[`${s.piece}|${s.color}`] ??= []).push(o.number);
    for (const [k, list] of Object.entries(count)) expect(list.length, `${k} in ${list.join(', ')}`).toBeLessThanOrEqual(2);
  });

  it('never repeats an exact top+bottom pair (pieces and colors)', () => {
    const seen = new Map<string, number>();
    for (const o of everyday) {
      const key = `${o.top.piece}|${o.top.color}>${o.bottom.piece}|${o.bottom.color}`;
      expect(seen.get(key), `#${o.number} repeats #${seen.get(key)}`).toBeUndefined();
      seen.set(key, o.number);
    }
  });

  it('each chapter has at least 5 top kinds and 4 bottom kinds', () => {
    for (const c of chapters.filter((c) => c.vibe.id !== 'golf')) {
      const tops = new Set(c.outfits.flatMap((o) => upper(o).map((s) => TOP_FAMILY[kind(s.piece)])));
      const bottoms = new Set(c.outfits.map((o) => BOTTOM_FAMILY[kind(o.bottom.piece)]));
      expect(tops.size, `${c.vibe.id} tops ${[...tops]}`).toBeGreaterThanOrEqual(5);
      expect(bottoms.size, `${c.vibe.id} bottoms ${[...bottoms]}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('each everyday shoe is 25–40% of everyday outfits', () => {
    for (const shoe of EVERYDAY_SHOES) {
      const share = everyday.filter((o) => o.shoes.piece === shoe).length / everyday.length;
      expect(share, shoe).toBeGreaterThanOrEqual(0.25);
      expect(share, shoe).toBeLessThanOrEqual(0.4);
    }
  });
});

describe('variants', () => {
  it('every outfit has 3–5 variants with unique labels', () => {
    for (const o of book.outfits) {
      expect(o.variants.length, `#${o.number}`).toBeGreaterThanOrEqual(3);
      expect(o.variants.length, `#${o.number}`).toBeLessThanOrEqual(5);
      expect(new Set(o.variants.map((v) => v.label)).size, `#${o.number}`).toBe(o.variants.length);
    }
  });

  it('every variant changes something', () => {
    for (const { outfit, v, look } of allLooks.filter((l) => l.v))
      expect(JSON.stringify(look), `#${outfit.number} v${v}`).not.toBe(JSON.stringify(outfit));
  });

  it('shoe swaps are everyday-only and change the shoes; golf keeps FootJoy', () => {
    for (const o of book.outfits)
      o.variants.forEach((v, i) => {
        if (v.kind !== 'shoes') return;
        expect(o.vibe, `#${o.number}`).not.toBe('golf');
        expect(applyVariant(o, i + 1).shoes.piece).not.toBe(o.shoes.piece);
      });
  });

  it('warmer variants add a layer or a hat', () => {
    const hats = ['beanie', 'titBeanie'];
    for (const o of book.outfits)
      o.variants.forEach((v, i) => {
        if (v.kind !== 'warmer') return;
        const l = applyVariant(o, i + 1);
        const added = (!!l.layer && l.layer.piece !== o.layer?.piece) || l.extras.some((e) => hats.includes(e.piece));
        expect(added, `#${o.number} ${v.label}`).toBe(true);
      });
  });

  it('budget variants really save money, and the label says how much', () => {
    for (const o of book.outfits)
      o.variants.forEach((v, i) => {
        if (v.kind !== 'budget') return;
        const save = variantSavings(o, i + 1);
        expect(save, `#${o.number}`).toBeGreaterThan(0);
        expect(v.label, `#${o.number}`).toContain('$' + (save % 1 ? save.toFixed(2) : String(save)));
      });
  });

  it('applyVariant never changes the original outfit', () => {
    const before = JSON.stringify(book.outfits);
    for (const o of book.outfits) for (let i = 1; i <= o.variants.length; i++) applyVariant(o, i);
    expect(JSON.stringify(book.outfits)).toBe(before);
  });

  it('parses saved keys for outfits and variants', () => {
    expect(parseLookKey('23')?.v).toBe(0);
    expect(parseLookKey('23:2')?.v).toBe(2);
    expect(parseLookKey(23)?.outfit.number).toBe(23);
    expect(parseLookKey('23:9')).toBeNull();
    expect(parseLookKey('999')).toBeNull();
  });
});

describe('prices and owned pieces', () => {
  it('uses the per-color price when the store prices colors differently', () => {
    const p = book.pieces.find((x) => x.colorInfo && new Set(Object.values(x.colorInfo).map((i) => i.price)).size > 1)!;
    const [color, info] = Object.entries(p.colorInfo!).sort((a, b) => b[1].price - a[1].price)[0];
    expect(slotPrice({ piece: p.id, color })).toBe(info.price);
  });

  it('leaves owned pieces out of the to-buy total', () => {
    const o = everyday.find(isJean)!;
    const jean = slotPrice(o.bottom);
    expect(toBuyTotal(o, [o.bottom.piece])).toBeCloseTo(outfitTotal(o) - jean, 2);
    expect(toBuyTotal(o, [])).toBeCloseTo(outfitTotal(o), 2);
  });

  it('flags pick-your-color for one-link-many-colors pieces', () => {
    expect(warnings('nikeLoose')).toContain('Pick your color on the page');
    expect(warnings('nikeWind')).toContain('Pick your color on the page');
    for (const p of book.pieces) for (const w of warnings(p.id)) expect(w, p.id).not.toMatch(/blocked|re-check/i);
  });
});

describe('counts shown on the site come from the data', () => {
  it('every outfit and every variant is a look', () => {
    expect(D.allLooks.length).toBe(D.outfits.length + D.variantCount);
  });
  it('used colors and variant counts match a full recount', () => {
    for (const p of D.pieces) {
      const colors = new Set<string>();
      let inVariants = 0;
      for (const l of D.allLooks) {
        const slots = D.slotsOf(l.look).filter((s) => s.piece === p.id);
        slots.forEach((s) => colors.add(s.color));
        if (l.v && slots.length) inVariants++;
      }
      expect(new Set(D.usedColors(p.id))).toEqual(colors);
      expect(D.variantUseCount[p.id]).toBe(inVariants);
    }
  });
  it('chapter ranges cover every outfit number once', () => {
    const nums = D.chapters.flatMap((c) => c.outfits.map((o) => o.number));
    expect(nums).toEqual(D.outfits.map((o) => o.number));
    for (const c of D.chapters) expect([c.first, c.last]).toEqual([c.outfits[0].number, c.outfits.at(-1)!.number]);
  });
  it('the everyday shoe count matches the three allowed shoes', () => {
    expect(D.everydayShoeCount).toBe(3);
    expect(D.golfCount).toBe(10);
  });
});
