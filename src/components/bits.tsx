import { Link } from 'react-router-dom';
import {
  colorOf, lookKey, money, outfitTotal, ownedSummary, pieceById, slotPrice, slotUrl, swatchCss, toBuyTotal, verifyNote,
  vibeById, warnings,
} from '../data';
import type { Outfit, Slot } from '../data/types';
import { ownedStore, savedStore } from '../lib/store';
import { useInView } from '../lib/useInView';
import { FlatLay } from './FlatLay';
import { ArrowUpRight, CheckIcon, StarIcon } from './Icons';

export function ShopLink({ url, label, big }: { url: string; label: string; big?: boolean }) {
  return (
    <a className={big ? 'btn btn-shop btn-shop-big' : 'btn btn-shop'} href={url} target="_blank" rel="noopener noreferrer"
      aria-label={`Shop ${label} (opens in a new tab)`}>
      Shop <ArrowUpRight />
    </a>
  );
}

/** Saves one look: the outfit (v = 0) or one of its variants. */
export function SaveButton({ number, v = 0, withLabel }: { number: number; v?: number; withLabel?: boolean }) {
  const key = lookKey(number, v);
  const saved = savedStore.use().includes(key);
  const what = v ? `outfit ${number}, variant ${v}` : `outfit ${number}`;
  return (
    <button type="button" className={`btn ${withLabel ? 'btn-ghost' : 'btn-icon'} save${saved ? ' is-on' : ''}`}
      aria-pressed={saved} aria-label={withLabel ? undefined : saved ? `Unsave ${what}` : `Save ${what}`}
      onClick={() => savedStore.toggle(key)}>
      <StarIcon filled={saved} />
      {withLabel && <span>{saved ? 'Saved' : v ? 'Save this variant' : 'Save'}</span>}
    </button>
  );
}

/** "I own this" switch for a piece. Kept on this device only. */
export function OwnToggle({ pieceId, compact }: { pieceId: string; compact?: boolean }) {
  const owned = ownedStore.use().includes(pieceId);
  const p = pieceById[pieceId];
  return (
    <button type="button" className={`own${owned ? ' is-on' : ''}${compact ? ' own-compact' : ''}`} aria-pressed={owned}
      aria-label={compact ? `I own the ${p.brand} ${p.name}` : undefined} onClick={() => ownedStore.toggle(pieceId)}>
      <span className="own-box" aria-hidden="true"><CheckIcon /></span>
      <span>{compact ? 'Own' : 'I own this'}</span>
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

export function Flags({ pieceId }: { pieceId: string }) {
  const p = pieceById[pieceId];
  const warn = warnings(pieceId);
  if (!p.onWishlist && !warn.length) return null;
  return (
    <span className="flags">
      {p.onWishlist && <span className="flag">On your wishlist</span>}
      {warn.map((w) => <span key={w} className="flag flag-warn">{w}</span>)}
    </span>
  );
}

export function PieceRow({ slot, advice, owned }: { slot: Slot; advice?: string; owned?: boolean }) {
  const p = pieceById[slot.piece];
  const note = verifyNote(p.id);
  return (
    <li className={`piece${advice ? ' piece-big' : ''}${owned ? ' is-owned' : ''}`}>
      <Dot slot={slot} />
      <div className="piece-main">
        <span className="piece-brand">{p.brand}</span>
        <span className="piece-name">{p.name}</span>
        <span className="piece-meta">{slot.color} · {owned ? 'You own this' : money(slotPrice(slot))}</span>
        <Flags pieceId={p.id} />
        {advice && note && <span className="verify">{note}</span>}
        {advice && <span className="piece-advice">{advice}</span>}
        {advice && <OwnToggle pieceId={p.id} />}
      </div>
      <ShopLink url={slotUrl(slot)} label={`${p.brand} ${p.name} in ${slot.color}`} big={!!advice} />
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

/** Card for an outfit, or for one variant of it when v > 0 (the look is passed in already applied). */
export function OutfitCard({ outfit, look = outfit, v = 0, index = 0 }: { outfit: Outfit; look?: Outfit; v?: number; index?: number }) {
  const [ref, seen] = useInView<HTMLElement>('0px');
  const owned = ownedStore.use();
  const slots = [look.top, look.bottom, look.shoes, ...(look.layer ? [look.layer] : []), ...look.extras];
  const href = v ? `/outfits/${outfit.number}?v=${v}` : `/outfits/${outfit.number}`;
  const own = ownedSummary(look, owned);
  const n = outfit.variants.length;
  return (
    <article ref={ref} className={`card outfit-card${seen ? ' in' : ''}`} style={{ ['--d' as string]: `${(index % 4) * 40}ms` }}>
      <Link to={href} className="board-link" aria-label={`No. ${outfit.number}, ${outfit.name}${v ? `, ${outfit.variants[v - 1].label}` : ''}`}>
        <Board outfit={look} />
      </Link>
      <div className="card-body">
        <div className="card-head">
          <h3 className="card-title"><Link to={href}>{outfit.name}</Link></h3>
          <SaveButton number={outfit.number} v={v} />
        </div>
        {v > 0 && <p className="card-variant">{outfit.variants[v - 1].label}</p>}
        <Tags outfit={outfit} />
        <ul className="pieces">{slots.map((s, i) => <PieceRow key={i} slot={s} owned={owned.includes(s.piece)} />)}</ul>
        <div className="card-foot">
          {!v && n > 0 && <Link to={`${href}?v=1`} className="variants-link">{n} variants</Link>}
          {own.have > 0 && <span className="owned-note">You own {own.have} of {own.of}</span>}
        </div>
        <div className="total">
          <span>{own.have ? 'Left to buy' : 'Total'}</span>
          <strong>{money(own.have ? toBuyTotal(look, owned) : outfitTotal(look))}</strong>
        </div>
      </div>
    </article>
  );
}
