import { useState } from 'react';
import { Link } from 'react-router-dom';
import { money, outfitByNumber, pieceById, shortSize, slotsOf, swatchCss } from '../data';
import type { Outfit } from '../data/types';
import { OutfitCard } from '../components/bits';
import { ArrowUpRight, CheckIcon } from '../components/Icons';
import { boughtStore, savedStore } from '../lib/store';
import { useMeta } from '../lib/useMeta';

interface Item { key: string; pieceId: string; color: string; outfits: number[] }

function checklist(list: Outfit[]): Item[] {
  const map = new Map<string, Item>();
  for (const o of list)
    for (const s of slotsOf(o)) {
      const key = `${s.piece}|${s.color}`;
      const item = map.get(key) ?? { key, pieceId: s.piece, color: s.color, outfits: [] };
      item.outfits.push(o.number);
      map.set(key, item);
    }
  const order = { top: 0, bottom: 1, shoe: 2, acc: 3 };
  return [...map.values()].sort((a, b) => order[pieceById[a.pieceId].category] - order[pieceById[b.pieceId].category]);
}

export function Saved() {
  useMeta('Saved', 'Saved outfits and a shopping checklist.');
  const saved = savedStore.use();
  const bought = boughtStore.use();
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const list = saved.map((n) => outfitByNumber.get(n)).filter((o): o is Outfit => !!o).sort((a, b) => a.number - b.number);
  const items = checklist(list);
  const left = items.filter((i) => !bought.includes(i.key));
  const leftTotal = left.reduce((s, i) => s + pieceById[i.pieceId].price, 0);

  const copy = async () => {
    const lines = left.map((i) => {
      const p = pieceById[i.pieceId];
      return `- ${p.brand} ${p.name} | ${i.color} | size ${shortSize(p)} | ${money(p.price)}\n  ${p.url}`;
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
        <p className="lede">{list.length} {list.length === 1 ? 'outfit' : 'outfits'}, {items.length} unique pieces. Saved on this device only.</p>
      </header>

      <section className="card checklist" aria-labelledby="cl-h">
        <div className="cl-head">
          <div>
            <h2 id="cl-h" className="section-title">Shopping checklist</h2>
            <p className="muted">Left to buy: <strong className="ink">{left.length} pieces · {money(Math.round(leftTotal * 100) / 100)}</strong></p>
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
                    <span className="piece-meta">{i.color} · size {shortSize(p)} · {money(p.price)} · in No. {i.outfits.join(', ')}</span>
                  </span>
                </label>
                <a className="btn btn-shop" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Shop ${p.brand} ${p.name} (opens in a new tab)`}>Shop <ArrowUpRight /></a>
              </li>
            );
          })}
        </ul>
        {bought.length > 0 && <button type="button" className="btn btn-ghost small-btn" onClick={() => boughtStore.clear()}>Uncheck all</button>}
      </section>

      <h2 className="section-title">Saved outfits</h2>
      <div className="grid">{list.map((o, i) => <OutfitCard key={o.number} outfit={o} index={i} />)}</div>
    </div>
  );
}
