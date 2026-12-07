import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { money, outfitByNumber, outfitTotal, outfits, pieceById, sizeAdvice, slotsOf, vibeById } from '../data';
import type { Outfit } from '../data/types';
import { Board, PieceRow, SaveButton, Tags } from '../components/bits';
import { ArrowUpRight, CheckIcon, ChevronLeft, ChevronRight, LinkIcon } from '../components/Icons';
import { useMeta } from '../lib/useMeta';
import { NotFound } from './NotFound';

/** Up to 3 other outfits that share this one's top piece, then its bottom piece. */
function swapIdeas(o: Outfit): Outfit[] {
  const others = outfits.filter((x) => x.number !== o.number);
  const sameTop = others.filter((x) => x.top.piece === o.top.piece);
  const sameBottom = others.filter((x) => x.bottom.piece === o.bottom.piece && x.top.piece !== o.top.piece);
  const picks: Outfit[] = [];
  // Alternate so you see both kinds of swap when both exist.
  for (let i = 0; picks.length < 3 && (i < sameTop.length || i < sameBottom.length); i++) {
    if (sameTop[i]) picks.push(sameTop[i]);
    if (picks.length < 3 && sameBottom[i]) picks.push(sameBottom[i]);
  }
  return picks;
}

export function OutfitDetail() {
  const { number } = useParams();
  const o = outfitByNumber.get(Number(number));
  if (!o) return <NotFound />;
  return <Detail key={o.number} o={o} />;
}

function Detail({ o }: { o: Outfit }) {
  const navigate = useNavigate();
  const total = outfitTotal(o);
  const vibe = vibeById[o.vibe];
  const prev = outfitByNumber.get(o.number - 1);
  const next = outfitByNumber.get(o.number + 1);
  const [copied, setCopied] = useState(false);
  const [popupNote, setPopupNote] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useMeta(`No. ${o.number} ${o.name}`, `${o.name}: ${slotsOf(o).map((s) => `${s.color} ${pieceById[s.piece].name}`).join(', ')}. Total ${money(total)}.`);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.altKey || e.metaKey || e.ctrlKey || /input|select|textarea/i.test(t.tagName)) return;
      if (e.key === 'ArrowLeft' && prev) navigate(`/outfits/${prev.number}`);
      if (e.key === 'ArrowRight' && next) navigate(`/outfits/${next.number}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next, navigate]);

  const copyLink = async () => {
    const url = `${location.origin}/outfits/${o.number}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `${o.name} · The Fit Book`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* user cancelled share, or clipboard blocked */
    }
  };

  const openAll = () => {
    setPopupNote(true);
    for (const s of slotsOf(o)) window.open(pieceById[s.piece].url, '_blank', 'noopener');
  };

  const swaps = swapIdeas(o);

  return (
    <div className="wrap page detail"
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) {
          if (dx < 0 && next) navigate(`/outfits/${next.number}`);
          if (dx > 0 && prev) navigate(`/outfits/${prev.number}`);
        }
      }}>
      <nav className="detail-nav" aria-label="Outfit navigation">
        <Link to={`/outfits#${o.vibe}`} className="back">{vibe.label}</Link>
        <div className="pager">
          {prev ? <Link className="btn btn-icon" to={`/outfits/${prev.number}`} aria-label={`Previous: No. ${prev.number} ${prev.name}`}><ChevronLeft /></Link>
            : <span className="btn btn-icon is-disabled" aria-hidden="true"><ChevronLeft /></span>}
          <span className="pager-n">{o.number} / {outfits.length}</span>
          {next ? <Link className="btn btn-icon" to={`/outfits/${next.number}`} aria-label={`Next: No. ${next.number} ${next.name}`}><ChevronRight /></Link>
            : <span className="btn btn-icon is-disabled" aria-hidden="true"><ChevronRight /></span>}
        </div>
      </nav>

      <div className="detail-grid">
        <div className="detail-board">
          <Board outfit={o} eager idPrefix="dt" className="board-xl" />
        </div>
        <div className="detail-info">
          <p className="detail-kicker">No. {o.number} · {vibe.label}</p>
          <h1 className="detail-title">{o.name}</h1>
          <Tags outfit={o} hideVibe />
          <p className="detail-total"><span>Total</span> <strong>{money(total)}</strong></p>
          <div className="actions">
            <SaveButton number={o.number} withLabel />
            <button type="button" className="btn btn-ghost" onClick={copyLink}>
              {copied ? <CheckIcon /> : <LinkIcon />} {copied ? 'Link copied' : 'Copy link'}
            </button>
            <button type="button" className="btn btn-dark" onClick={openAll}>
              Open all shop links <ArrowUpRight />
            </button>
          </div>
          {popupNote && (
            <p className="note" role="status">Opening {slotsOf(o).length} tabs. If only one opened, your browser blocked pop-ups: allow them for this site and tap again.</p>
          )}
          <ul className="pieces pieces-big">
            {slotsOf(o).map((s, i) => <PieceRow key={i} slot={s} advice={sizeAdvice(pieceById[s.piece])} />)}
          </ul>
          <p className="muted small">Sizes assume about 4′8″ and one size up for room to grow. <Link to="/sizes">Size guide</Link></p>
        </div>
      </div>

      {swaps.length > 0 && (
        <section className="swaps" aria-labelledby="swaps-h">
          <h2 id="swaps-h" className="section-title">Swap ideas</h2>
          <p className="muted">Other outfits with the same top or the same bottom.</p>
          <div className="swap-row">
            {swaps.map((s) => (
              <Link key={s.number} to={`/outfits/${s.number}`} className="swap card">
                <Board outfit={s} idPrefix="sw" />
                <span className="swap-name">{s.name}</span>
                <span className="muted small">{s.top.piece === o.top.piece ? 'Same top' : 'Same bottom'} · {money(outfitTotal(s))}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
