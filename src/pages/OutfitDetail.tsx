import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  applyVariant, money, outfitByNumber, outfitTotal, outfits, ownedSummary, pieceById, sizeAdvice, slotUrl, slotsOf, toBuyTotal,
  variantLabel, variantSavings, vibeById,
} from '../data';
import type { Outfit } from '../data/types';
import { Board, PieceRow, SaveButton, Tags } from '../components/bits';
import { ownedStore } from '../lib/store';
import { ArrowUpRight, CheckIcon, ChevronLeft, ChevronRight, LinkIcon } from '../components/Icons';
import { useMeta } from '../lib/useMeta';
import { NotFound } from './NotFound';

export function OutfitDetail() {
  const { number } = useParams();
  const o = outfitByNumber.get(Number(number));
  if (!o) return <NotFound />;
  return <Detail key={o.number} o={o} />;
}

function Detail({ o }: { o: Outfit }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const vRaw = Number(params.get('v') ?? 0);
  const v = Number.isInteger(vRaw) && vRaw >= 0 && vRaw <= o.variants.length ? vRaw : 0;
  const compare = params.get('compare') === '1';
  const look = applyVariant(o, v);
  const owned = ownedStore.use();
  const own = ownedSummary(look, owned);
  const total = outfitTotal(look);
  const setV = (next: number) => {
    const p = new URLSearchParams(params);
    if (next) p.set('v', String(next));
    else p.delete('v');
    setParams(p, { replace: true, preventScrollReset: true });
  };
  const setCompare = (on: boolean) => {
    const p = new URLSearchParams(params);
    if (on) p.set('compare', '1');
    else p.delete('compare');
    setParams(p, { replace: true, preventScrollReset: true });
  };
  const vibe = vibeById[o.vibe];
  const prev = outfitByNumber.get(o.number - 1);
  const next = outfitByNumber.get(o.number + 1);
  const [copied, setCopied] = useState(false);
  const [popupNote, setPopupNote] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useMeta(`No. ${o.number} ${o.name}${v ? ` · ${variantLabel(o, v)}` : ''}`, `${o.name}: ${slotsOf(look).map((s) => `${s.color} ${pieceById[s.piece].name}`).join(', ')}. Total ${money(total)}.`);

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
    const url = `${location.origin}/outfits/${o.number}${v ? `?v=${v}` : ''}`;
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
    for (const s of slotsOf(look).filter((x) => !owned.includes(x.piece))) window.open(slotUrl(s), '_blank', 'noopener');
  };

  const toOpen = slotsOf(look).filter((x) => !owned.includes(x.piece)).length;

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
          <Board outfit={look} eager idPrefix={`dt${v}`} className="board-xl" />
        </div>
        <div className="detail-info">
          <p className="detail-kicker">No. {o.number} · {vibe.label}</p>
          <h1 className="detail-title">{o.name}</h1>
          <Tags outfit={o} hideVibe />
          {o.variants.length > 0 && (
            <div className="variants" role="group" aria-label="Variants">
              {[0, ...o.variants.map((_, i) => i + 1)].map((i) => (
                <button key={i} type="button" className={`chip${v === i ? ' is-on' : ''}`} aria-pressed={v === i} onClick={() => setV(i)}>
                  {variantLabel(o, i)}
                </button>
              ))}
              <button type="button" className="chip chip-compare" aria-pressed={compare} onClick={() => setCompare(!compare)}>
                {compare ? 'Hide compare' : 'Compare all'}
              </button>
            </div>
          )}
          <p className="detail-total">
            <span>{own.have ? 'Left to buy' : 'Total'}</span> <strong>{money(own.have ? toBuyTotal(look, owned) : total)}</strong>
            {own.have > 0 && <span className="muted small">You own {own.have} of {own.of} · full look {money(total)}</span>}
            {v > 0 && variantSavings(o, v) > 0 && <span className="muted small">{money(variantSavings(o, v))} less than the original</span>}
          </p>
          <div className="actions">
            <SaveButton number={o.number} v={v} withLabel />
            <button type="button" className="btn btn-ghost" onClick={copyLink}>
              {copied ? <CheckIcon /> : <LinkIcon />} {copied ? 'Link copied' : 'Copy link'}
            </button>
            <button type="button" className="btn btn-dark" onClick={openAll}>
              {own.have ? `Open ${toOpen} shop links` : 'Open all shop links'} <ArrowUpRight />
            </button>
          </div>
          {popupNote && (
            <p className="note" role="status">Opening {toOpen} tabs. If only one opened, your browser blocked pop-ups: allow them for this site and tap again.</p>
          )}
          <ul className="pieces pieces-big">
            {slotsOf(look).map((s, i) => <PieceRow key={i} slot={s} advice={sizeAdvice(pieceById[s.piece])} owned={owned.includes(s.piece)} />)}
          </ul>
          <p className="muted small">Sizes assume about 4′8″ and one size up for room to grow. <Link to="/sizes">Size guide</Link></p>
        </div>
      </div>

      {compare && o.variants.length > 0 && (
        <section className="compare" aria-labelledby="cmp-h">
          <h2 id="cmp-h" className="section-title">Compare all {o.variants.length + 1}</h2>
          <p className="muted">Tap one to show it above. On a phone, swipe sideways.</p>
          <div className="compare-row">
            {[0, ...o.variants.map((_, i) => i + 1)].map((i) => {
              const l = applyVariant(o, i);
              return (
                <button key={i} type="button" className={`compare-card card${v === i ? ' is-on' : ''}`} aria-pressed={v === i}
                  onClick={() => { setV(i); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  <Board outfit={l} idPrefix={`cmp${i}`} label={false} />
                  <span className="swap-name">{variantLabel(o, i)}</span>
                  <span className="muted small">{money(outfitTotal(l))}</span>
                  <span className="compare-pieces">{slotsOf(l).map((s) => `${s.color} ${pieceById[s.piece].name}`).join(' · ')}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
