import { startTransition, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  chapters, lookKey, maxTotal, minTotal, money, outfitTotal, outfits, pieceById, searchText, shoeFilters, slotsOf, variantCount, vibes,
} from '../data';
import type { Outfit } from '../data/types';
import { OutfitCard } from '../components/bits';
import { CloseIcon, FilterIcon } from '../components/Icons';
import { ownedStore, savedStore } from '../lib/store';
import { useMeta } from '../lib/useMeta';
import { useReady } from '../lib/useReady';
import { useInView } from '../lib/useInView';

const isWish = (o: Outfit) => slotsOf(o).some((s) => pieceById[s.piece].onWishlist);
const texts = new Map(outfits.map((o) => [o.number, searchText(o)]));

// Chapters already shown this session render straight away on return, so the
// page has the same height and back-navigation restores the exact scroll spot.
const shownChapters = new Set<string>();
const shownCount = new Map<string, number>();
const PAGE = 12;
const colsNow = () => {
  const w = typeof window === 'undefined' ? 390 : window.innerWidth;
  return w >= 1240 ? 4 : w >= 960 ? 3 : w >= 640 ? 2 : 1;
};

function Chapter({ ch, force }: { ch: (typeof chapters)[number]; force: boolean }) {
  const first = ch.vibe.id === chapters[0].vibe.id;
  const [ref, near] = useInView<HTMLDivElement>('1600px');
  const ready = useReady();
  const show = force || near || shownChapters.has(ch.vibe.id) || (first && ready);
  if (show) shownChapters.add(ch.vibe.id);
  const list = show ? ch.outfits : first ? ch.outfits.slice(0, 4) : [];
  const rows = Math.ceil(ch.outfits.length / colsNow());
  return (
    <section className="chapter" aria-labelledby={`h-${ch.vibe.id}`}>
      <header className="chapter-head" id={ch.vibe.id}>
        <h2 id={`h-${ch.vibe.id}`} className="chapter-title">{ch.vibe.label}</h2>
        <p className="chapter-blurb">{ch.vibe.blurb}</p>
        <p className="chapter-meta">No. {ch.first}–{ch.last} · {ch.outfits.length} outfits</p>
      </header>
      <div ref={ref} className="grid" style={show ? undefined : { minHeight: rows * 780 }}>
        {list.map((o, i) => <OutfitCard key={o.number} outfit={o} index={i} />)}
      </div>
    </section>
  );
}

function PagedGrid({ list, cacheKey }: { list: Outfit[]; cacheKey: string }) {
  const [count, setCount] = useState(() => shownCount.get(cacheKey) ?? PAGE);
  useEffect(() => { shownCount.set(cacheKey, count); }, [cacheKey, count]);
  return (
    <>
      <div className="grid">{list.slice(0, count).map((o, i) => <OutfitCard key={o.number} outfit={o} index={i} />)}</div>
      {count < list.length && <Sentinel key={count} onNear={() => startTransition(() => setCount((c) => c + PAGE))} />}
    </>
  );
}

/** Keyed by count, so it re-mounts (and re-observes) after each page is added. */
function Sentinel({ onNear }: { onNear: () => void }) {
  const [ref, near] = useInView<HTMLDivElement>('1600px');
  useEffect(() => {
    if (near) onNear();
  }, [near]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className="sentinel" aria-hidden="true" />;
}

export function Outfits() {
  useMeta('Outfits', `${outfits.length} outfits and ${variantCount} variants with every piece, price and shop link.`);
  const [params, setParams] = useSearchParams();
  const saved = savedStore.use();
  const owned = ownedStore.use();
  const isSaved = (o: Outfit) => saved.some((k) => k === lookKey(o.number) || k.startsWith(`${o.number}:`));
  const usesOwned = (o: Outfit) => slotsOf(o).some((s) => owned.includes(s.piece));
  const [moreOpen, setMoreOpen] = useState(false);
  const { hash } = useLocation();
  // Chapter links (/outfits#denim) render every chapter so the jump lands exactly.
  const [jumped] = useState(() => !!hash);
  useEffect(() => {
    if (hash) requestAnimationFrame(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView());
  }, [hash]);

  const view = params.get('view') ?? 'all';
  const q = params.get('q') ?? '';
  const shoe = params.get('shoe') ?? '';
  const sort = params.get('sort') ?? 'order';
  const piece = params.get('piece') ?? '';
  const maxParam = Number(params.get('max'));
  const max = maxParam && maxParam < maxTotal ? maxParam : maxTotal;

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const viewChips = [
    { id: 'all', label: 'All', count: outfits.length },
    { id: 'saved', label: 'Saved', count: outfits.filter(isSaved).length },
    { id: 'own', label: 'Uses what I own', count: outfits.filter(usesOwned).length },
    { id: 'pins', label: 'From your pins', count: outfits.filter((o) => o.pinNote).length },
    { id: 'wish', label: 'Wishlist pieces', count: outfits.filter(isWish).length },
    ...vibes.map((v) => ({ id: v.id, label: v.label, count: outfits.filter((o) => o.vibe === v.id).length })),
  ];

  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = outfits.filter((o) => {
      if (view === 'saved' && !isSaved(o)) return false;
      if (view === 'own' && !usesOwned(o)) return false;
      if (view === 'pins' && !o.pinNote) return false;
      if (view === 'wish' && !isWish(o)) return false;
      if (vibes.some((v) => v.id === view) && o.vibe !== view) return false;
      if (shoe && o.shoes.piece !== shoe) return false;
      if (piece && !slotsOf(o).some((s) => s.piece === piece)) return false;
      if (outfitTotal(o) > max) return false;
      const t = texts.get(o.number)!;
      return words.every((w) => t.includes(w));
    });
    if (sort === 'low') list.sort((a, b) => outfitTotal(a) - outfitTotal(b));
    if (sort === 'high') list.sort((a, b) => outfitTotal(b) - outfitTotal(a));
    return list;
  }, [view, q, shoe, piece, max, sort, saved, owned]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = view === 'all' && !q && !shoe && !piece && max >= maxTotal && sort === 'order';
  const extraActive = (shoe ? 1 : 0) + (max < maxTotal ? 1 : 0) + (sort !== 'order' ? 1 : 0);

  return (
    <>
      <div className="filterbar">
        <div className="wrap">
          <div className="chips" role="group" aria-label="Show">
            {viewChips.map((c) => (
              <button key={c.id} type="button" className={`chip${view === c.id ? ' is-on' : ''}`} aria-pressed={view === c.id}
                onClick={() => set('view', c.id === 'all' ? null : c.id)}>
                {c.label} <span className="chip-n">{c.count}</span>
              </button>
            ))}
          </div>
          <div className="filter-row">
            <label className="search">
              <span className="sr-only">Search outfits</span>
              <input type="search" placeholder="Search name, brand, color, piece…" value={q}
                onChange={(e) => set('q', e.target.value)} />
            </label>
            <button type="button" className={`btn btn-ghost more-btn${moreOpen ? ' is-on' : ''}`} aria-expanded={moreOpen}
              aria-controls="more-filters" onClick={() => setMoreOpen((v) => !v)}>
              <FilterIcon /> Filters{extraActive ? ` · ${extraActive}` : ''}
            </button>
            <div id="more-filters" className={`more${moreOpen ? ' is-open' : ''}`}>
              <label className="field">
                <span>Shoes</span>
                <select value={shoe} onChange={(e) => set('shoe', e.target.value)}>
                  <option value="">Any shoes</option>
                  {shoeFilters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              <label className="field budget">
                <span>Up to <strong>{money(max)}</strong></span>
                <input type="range" min={minTotal} max={maxTotal} step={5} value={max}
                  aria-valuetext={`Up to ${money(max)}`}
                  onChange={(e) => set('max', Number(e.target.value) >= maxTotal ? null : e.target.value)} />
              </label>
              <label className="field">
                <span>Sort</span>
                <select value={sort} onChange={(e) => set('sort', e.target.value === 'order' ? null : e.target.value)}>
                  <option value="order">In order</option>
                  <option value="low">Lowest total</option>
                  <option value="high">Highest total</option>
                </select>
              </label>
            </div>
          </div>
          {piece && pieceById[piece] && (
            <div className="active-piece">
              <span>Outfits with <strong>{pieceById[piece].brand} {pieceById[piece].name}</strong></span>
              <button type="button" className="btn btn-icon" aria-label="Clear piece filter" onClick={() => set('piece', null)}><CloseIcon /></button>
            </div>
          )}
        </div>
      </div>

      <div className="wrap page">
        <h1 className="sr-only">Outfits</h1>
        {grouped ? (
          chapters.map((ch) => <Chapter key={ch.vibe.id} ch={ch} force={jumped} />)
        ) : (
          <section aria-live="polite">
            <h2 className="result-count">{filtered.length} {filtered.length === 1 ? 'outfit' : 'outfits'}</h2>
            {filtered.length ? (
              <PagedGrid key={params.toString()} cacheKey={params.toString()} list={filtered} />
            ) : (
              <div className="empty">
                <p>{view === 'own' ? 'No outfit uses a piece you own yet. Mark pieces with “I own this” on an outfit or in the closet.' : view === 'saved' && !saved.length ? 'Nothing saved yet. Tap the star on any outfit to keep it here.' : 'No outfits match. Try fewer filters.'}</p>
                <Link to="/outfits" className="btn btn-ghost">Clear filters</Link>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
