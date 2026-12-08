import { useState } from 'react';
import { Link } from 'react-router-dom';
import { applyVariant, money, parseLookKey, pieceById, shortSize, slotPrice, slotUrl, slotsOf, swatchCss } from '../data';
import type { Outfit } from '../data/types';
import { OutfitCard } from '../components/bits';
import { ArrowUpRight, CheckIcon } from '../components/Icons';
import { boughtStore, ownedStore, savedStore } from '../lib/store';
import { useMeta } from '../lib/useMeta';

interface Item { key: string; pieceId: string; color: string; price: number; url: string; outfits: string[] }
interface SavedLook { key: string; outfit: Outfit; v: number; look: Outfit }

function checklist(list: SavedLook[], owned: readonly string[]): Item[] {
  const map = new Map<string, Item>();
  for (const l of list)
    for (const s of slotsOf(l.look)) {
      if (owned.includes(s.piece)) continue;
      const key = `${s.piece}|${s.color}`;
      const item = map.get(key) ?? { key, pieceId: s.piece, color: s.color, price: slotPrice(s), url: slotUrl(s), outfits: [] };
      const tag = l.v ? `${l.outfit.number} v${l.v}` : `${l.outfit.number}`;
      if (!item.outfits.includes(tag)) item.outfits.push(tag);
      map.set(key, item);
    }
  const order = { top: 0, bottom: 1, shoe: 2, acc: 3 };
  return [...map.values()].sort((a, b) => order[pieceById[a.pieceId].category] - order[pieceById[b.pieceId].category]);
}

export function Saved() {
  useMeta('Saved', 'Saved looks and a shopping checklist.');
  const saved = savedStore.use();
  const bought = boughtStore.use();
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const owned = ownedStore.use();
  const list: SavedLook[] = saved
    .map((key) => {
      const r = parseLookKey(key);
      return r ? { key, outfit: r.outfit, v: r.v, look: applyVariant(r.outfit, r.v) } : null;
    })
    .filter((l): l is SavedLook => !!l)
    .sort((a, b) => a.outfit.number - b.outfit.number || a.v - b.v);
  const items = checklist(list, owned);
  const left = items.filter((i) => !bought.includes(i.key));
  const leftTotal = left.reduce((s, i) => s + i.price, 0);
  const ownedUsed = new Set(list.flatMap((l) => slotsOf(l.look).map((s) => s.piece)).filter((id) => owned.includes(id)));

  const copy = async () => {
    const lines = left.map((i) => {
      const p = pieceById[i.pieceId];
      return `- ${p.brand} ${p.name} | ${i.color} | size ${shortSize(p)} | ${money(i.price)}\n  ${i.url}`;
    });
    const text = `The Fit Book shopping list (${left.length} pieces, ${money(Math.round(leftTotal * 100) / 100)})\n\n${lines.join('\n')}\n\nPrices checked on the date shown on the site; they change with sales.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
    setTimeout(() => setCopied(null), 2200);
  };

  if (!list.length)
    return (
      <div className="wrap page narrow">
        <h1 className="page-title">Saved</h1>
        <p className="lede">Nothing saved yet. Tap the star on any outfit and it shows up here with a shopping checklist you can send to a parent.</p>
        <Link to="/outfits" className="btn btn-dark">Browse outfits</Link>
      </div>
    );

  return (
    <div className="wrap page">
      <header className="page-head">
        <h1 className="page-title">Saved</h1>
        <p className="lede">{list.length} {list.length === 1 ? 'look' : 'looks'}, {items.length} pieces to buy. Saved on this device only.</p>
      </header>

      <section className="card checklist" aria-labelledby="cl-h">
        <div className="cl-head">
          <div>
            <h2 id="cl-h" className="section-title">Shopping checklist</h2>
            <p className="muted">Left to buy: <strong className="ink">{left.length} pieces · {money(Math.round(leftTotal * 100) / 100)}</strong></p>
            {ownedUsed.size > 0 && <p className="muted small">Not counted: {ownedUsed.size} {ownedUsed.size === 1 ? 'piece' : 'pieces'} you already own ({[...ownedUsed].map((id) => pieceById[id].name).join(', ')}).</p>}
          </div>
          <button type="button" className="btn btn-dark" onClick={copy} disabled={!left.length}>
            {copied === 'ok' ? <><CheckIcon /> Copied</> : copied === 'fail' ? 'Copy blocked' : 'Copy list'}
          </button>
        </div>
        <ul className="cl-list">
          {items.map((i) => {
            const p = pieceById[i.pieceId];
            const done = bought.includes(i.key);
            return (
              <li key={i.key} className={done ? 'is-done' : ''}>
                <label className="cl-check">
                  <input type="checkbox" checked={done} onChange={() => boughtStore.toggle(i.key)} />
                  <span className="box" aria-hidden="true"><CheckIcon /></span>
                  <span className="dot" style={{ background: swatchCss(p.colors[i.color]) }} aria-hidden="true" />
                  <span className="cl-text">
                    <span className="piece-name">{p.brand} {p.name}</span>
                    <span className="piece-meta">{i.color} · size {shortSize(p)} · {money(i.price)} · in No. {i.outfits.join(', ')}</span>
                  </span>
                </label>
                <a className="btn btn-shop" href={i.url} target="_blank" rel="noopener noreferrer" aria-label={`Shop ${p.brand} ${p.name} (opens in a new tab)`}>Shop <ArrowUpRight /></a>
              </li>
            );
          })}
        </ul>
        {bought.length > 0 && <button type="button" className="btn btn-ghost small-btn" onClick={() => boughtStore.clear()}>Uncheck all</button>}
      </section>

      <h2 className="section-title">Saved looks</h2>
      <div className="grid">{list.map((l, i) => <OutfitCard key={l.key} outfit={l.outfit} look={l.look} v={l.v} index={i} />)}</div>
    </div>
  );
}
