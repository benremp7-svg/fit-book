import { Link } from 'react-router-dom';
import { colorOf, money, outfitTotal, pieceById, swatchCss, verifyNote, vibeById } from '../data';
import type { Outfit, Slot } from '../data/types';
import { savedStore } from '../lib/store';
import { useInView } from '../lib/useInView';
import { FlatLay } from './FlatLay';
import { ArrowUpRight, StarIcon } from './Icons';

export function ShopLink({ url, label, big }: { url: string; label: string; big?: boolean }) {
  return (
    <a className={big ? 'btn btn-shop btn-shop-big' : 'btn btn-shop'} href={url} target="_blank" rel="noopener noreferrer"
      aria-label={`Shop ${label} (opens in a new tab)`}>
      Shop <ArrowUpRight />
    </a>
  );
}

export function SaveButton({ number, withLabel }: { number: number; withLabel?: boolean }) {
  const saved = savedStore.use().includes(number);
  return (
    <button type="button" className={`btn ${withLabel ? 'btn-ghost' : 'btn-icon'} save${saved ? ' is-on' : ''}`}
      aria-pressed={saved} aria-label={withLabel ? undefined : saved ? `Unsave outfit ${number}` : `Save outfit ${number}`}
      onClick={() => savedStore.toggle(number)}>
      <StarIcon filled={saved} />
      {withLabel && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  );
}

/** Light board with the drawn mockup. Mockup renders when near the viewport. */
export function Board({ outfit, label = true, eager, idPrefix, className = '' }: {
  outfit: Outfit; label?: boolean; eager?: boolean; idPrefix?: string; className?: string;
}) {
  const [ref, seen] = useInView<HTMLDivElement>('400px');
  return (
    <div ref={ref} className={`board ${className}`}>
      {(eager || seen) && <FlatLay outfit={outfit} idPrefix={idPrefix} />}
      {label && <span className="board-no">No. {outfit.number}</span>}
    </div>
  );
}

export function Dot({ slot }: { slot: Slot }) {
  return <span className="dot" style={{ background: swatchCss(colorOf(slot)) }} aria-hidden="true" />;
}

export function PieceRow({ slot, advice }: { slot: Slot; advice?: string }) {
  const p = pieceById[slot.piece];
  return (
    <li className={`piece${advice ? ' piece-big' : ''}`}>
      <Dot slot={slot} />
      <div className="piece-main">
        <span className="piece-brand">{p.brand}</span>
        <span className="piece-name">{p.name}</span>
        <span className="piece-meta">{slot.color} · {money(p.price)}</span>
        {(p.onWishlist || p.note) && (
          <span className="flags">
            {p.onWishlist && <span className="flag">On your wishlist</span>}
            {p.note && <span className="flag flag-warn">{p.note[0].toUpperCase() + p.note.slice(1)}</span>}
          </span>
        )}
        {advice && verifyNote(p.id) && <span className="verify">{verifyNote(p.id)}</span>}
        {advice && <span className="piece-advice">{advice}</span>}
      </div>
      <ShopLink url={p.url} label={`${p.brand} ${p.name} in ${slot.color}`} big={!!advice} />
    </li>
  );
}

export function Tags({ outfit, hideVibe }: { outfit: Outfit; hideVibe?: boolean }) {
  if (hideVibe && !outfit.pinNote && !outfit.whiteTeeUnder) return null;
  return (
    <div className="tags">
      {!hideVibe && <span className="tag">{vibeById[outfit.vibe].label}</span>}
      {outfit.pinNote && <span className="tag tag-acc">{outfit.pinNote}</span>}
      {outfit.whiteTeeUnder && <span className="tag">White tee under</span>}
    </div>
  );
}

export function OutfitCard({ outfit, index = 0 }: { outfit: Outfit; index?: number }) {
  const [ref, seen] = useInView<HTMLElement>('0px');
  const slots = [outfit.top, outfit.bottom, outfit.shoes, ...outfit.extras];
  return (
    <article ref={ref} className={`card outfit-card${seen ? ' in' : ''}`} style={{ ['--d' as string]: `${(index % 4) * 40}ms` }}>
      <Link to={`/outfits/${outfit.number}`} className="board-link" aria-label={`No. ${outfit.number}, ${outfit.name}`}>
        <Board outfit={outfit} />
      </Link>
      <div className="card-body">
        <div className="card-head">
          <h3 className="card-title"><Link to={`/outfits/${outfit.number}`}>{outfit.name}</Link></h3>
          <SaveButton number={outfit.number} />
        </div>
        <Tags outfit={outfit} />
        <ul className="pieces">{slots.map((s, i) => <PieceRow key={i} slot={s} />)}</ul>
        <div className="total"><span>Total</span><strong>{money(outfitTotal(outfit))}</strong></div>
      </div>
    </article>
  );
}
