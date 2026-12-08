import { Link } from 'react-router-dom';
import {
  brands, chapters, checkedOnLabel, everydayShoeCount, golfCount, money, outfitByNumber, outfits, pieceById, pieces, swatchCss, useCount,
  usedColors, variantCount,
} from '../data';
import { FlatLay } from '../components/FlatLay';
import { Board } from '../components/bits';
import { useMeta } from '../lib/useMeta';

const NUM: Record<number, string> = { 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine' };
const FAN = [19, 69, 37].map((n) => outfitByNumber.get(n)!);
const MOST_WORN = [...pieces].sort((a, b) => useCount[b.id] - useCount[a.id] || a.price - b.price).slice(0, 8);

export function Home() {
  useMeta(null, `${outfits.length} outfits, ${variantCount} variants and ${pieces.length} pieces, picked for 4′8″ with room to grow.`);
  return (
    <>
      <section className="cover">
        <div className="wrap cover-inner">
          <div className="cover-text">
            <p className="cover-line">Winter 2026 · Built from your wishlist and Pinterest saves</p>
            <h1 className="cover-title">The Fit Book</h1>
            <p className="cover-lede">Trendy, not crazy. Every outfit sized for 4′8″ with room to grow, with prices and a direct link for each piece.</p>
            <ul className="stats">
              <li><strong>{outfits.length}</strong> outfits</li>
              <li><strong>{variantCount}</strong> variants</li>
              <li><strong>{everydayShoeCount}</strong> shoes{golfCount ? ' + golf' : ''}</li>
              <li><strong>{pieces.length}</strong> pieces</li>
              <li><strong>{brands.length}</strong> brands</li>
              <li>Links checked {checkedOnLabel}</li>
            </ul>
            <div className="cover-cta">
              <Link to="/outfits" className="btn btn-light">See all outfits</Link>
              <Link to="/closet" className="btn btn-outline-light">Open the closet</Link>
            </div>
          </div>
          <div className="fan" aria-label="Three outfits from the book">
            {FAN.map((o, i) => (
              <Link key={o.number} to={`/outfits/${o.number}`} className={`fan-board fan-${i}`} aria-label={`No. ${o.number} ${o.name}`}>
                <FlatLay outfit={o} idPrefix="cv" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap page">
        <section aria-labelledby="ch-h">
          <h2 id="ch-h" className="section-title">{NUM[chapters.length] ?? chapters.length} chapters</h2>
          <div className="tiles">
            {chapters.map((ch) => (
              <Link key={ch.vibe.id} to={`/outfits#${ch.vibe.id}`} className="tile card">
                <div className="tile-text">
                  <span className="tile-name">{ch.vibe.label}</span>
                  <span className="tile-blurb">{ch.vibe.blurb}</span>
                  <span className="tile-count">{ch.outfits.length} outfits · No. {ch.first}–{ch.last}</span>
                </div>
                <Board outfit={ch.outfits[0]} label={false} idPrefix="tl" className="tile-board" />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="mw-h" className="home-section">
          <h2 id="mw-h" className="section-title">Most-worn pieces</h2>
          <p className="muted">The pieces that show up in the most outfits. Buy these first.</p>
          <ol className="most-worn">
            {MOST_WORN.map((p, i) => (
              <li key={p.id}>
                <Link to={`/outfits?piece=${p.id}`} className="mw card">
                  <span className="mw-rank">{i + 1}</span>
                  <span className="mw-swatches" aria-hidden="true">
                    {usedColors(p.id).slice(0, 5).map((c) => <span key={c} className="dot" style={{ background: swatchCss(pieceById[p.id].colors[c]) }} />)}
                  </span>
                  <span className="mw-text">
                    <span className="piece-brand">{p.brand}</span>
                    <span className="piece-name">{p.name}</span>
                    <span className="piece-meta">In {useCount[p.id]} outfits · {money(p.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="how-h" className="home-section how">
          <h2 id="how-h" className="section-title">How to use this</h2>
          <ol className="how-steps">
            <li><strong>Browse.</strong> Flip through the chapters or search for a color, brand or piece.</li>
            <li><strong>Star what you like.</strong> Saved outfits turn into a shopping checklist.</li>
            <li><strong>Check the size.</strong> Each piece says what size to order for 4′8″ with room to grow.</li>
            <li><strong>Send the list.</strong> Copy it and text it to whoever is buying.</li>
          </ol>
        </section>
      </div>
    </>
  );
}
