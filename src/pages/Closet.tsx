import { useState } from 'react';
import { Link } from 'react-router-dom';
import { money, pieces, swatchCss, useCount, usedColors, verifyNote } from '../data';
import type { Category, Piece } from '../data/types';
import { ShopLink } from '../components/bits';
import { useMeta } from '../lib/useMeta';
import { useReady } from '../lib/useReady';

const GROUPS: [Category, string][] = [['top', 'Tops'], ['bottom', 'Bottoms'], ['shoe', 'Shoes'], ['acc', 'Extras']];
type SortKey = 'count' | 'price' | 'brand';

function PieceCard({ p }: { p: Piece }) {
  const colors = usedColors(p.id);
  const [shown, setShown] = useState<string | null>(null);
  const n = useCount[p.id];
  return (
    <article className="card piece-card">
      <div className="pc-top">
        <span className="piece-brand">{p.brand}</span>
        <h3 className="pc-name">{p.name}</h3>
        <span className="muted small">{p.retailer} · <strong className="ink">{money(p.price)}</strong></span>
      </div>
      <div className="swatches" role="group" aria-label="Colors used in outfits">
        {colors.map((c) => (
          <button key={c} type="button" className={`swatch${shown === c ? ' is-on' : ''}`} title={c} aria-label={c}
            style={{ background: swatchCss(p.colors[c]) }}
            onMouseEnter={() => setShown(c)} onMouseLeave={() => setShown(null)}
            onFocus={() => setShown(c)} onBlur={() => setShown(null)}
            onClick={() => setShown((v) => (v === c ? null : c))} />
        ))}
        <span className="swatch-name" aria-live="polite">{shown ?? `${colors.length} ${colors.length === 1 ? 'color' : 'colors'}`}</span>
      </div>
      {(p.onWishlist || p.note) && (
        <span className="flags">
          {p.onWishlist && <span className="flag">On your wishlist</span>}
          {p.note && <span className="flag flag-warn">{p.note[0].toUpperCase() + p.note.slice(1)}</span>}
        </span>
      )}
      {verifyNote(p.id) && <p className="verify">{verifyNote(p.id)}</p>}
      <div className="pc-foot">
        <Link to={`/outfits?piece=${p.id}`} className="pc-count">In {n} {n === 1 ? 'outfit' : 'outfits'}</Link>
        <ShopLink url={p.url} label={`${p.brand} ${p.name}`} />
      </div>
    </article>
  );
}

export function Closet() {
  useMeta('Closet', 'All 55 pieces, with how many outfits each one shows up in.');
  const [sort, setSort] = useState<SortKey>('count');
  const ready = useReady();
  const sorter = (a: Piece, b: Piece) =>
    sort === 'count' ? useCount[b.id] - useCount[a.id] || a.price - b.price
      : sort === 'price' ? a.price - b.price
        : a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name);
  return (
    <div className="wrap page">
      <header className="page-head">
        <h1 className="page-title">Closet</h1>
        <p className="lede">All {pieces.length} pieces. The ones in the most outfits are the best buys.</p>
        <label className="field inline">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="count">Most outfits</option>
            <option value="price">Price</option>
            <option value="brand">Brand</option>
          </select>
        </label>
      </header>
      {GROUPS.map(([cat, label]) => {
        const all = pieces.filter((p) => p.category === cat).sort(sorter);
        const list = ready ? all : cat === 'top' ? all.slice(0, 6) : [];
        return (
          <section key={cat} className="closet-group" aria-labelledby={`cg-${cat}`}>
            <h2 id={`cg-${cat}`} className="section-title">{label} <span className="muted">{all.length}</span></h2>
            <div className="grid grid-pieces">{list.map((p) => <PieceCard key={p.id} p={p} />)}</div>
          </section>
        );
      })}
    </div>
  );
}
