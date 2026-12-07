import { useMeta } from '../lib/useMeta';

const ROWS: [string, string, string, string][] = [
  ['Nike Big Kids', 'M (54–58″)', 'L (58–62″)', 'Nike’s 4′8″ model wears M in the Club Fleece hoodie. L adds room.'],
  ['Abercrombie Kids', '11/12', '13/14, pants in Short', 'Pants come in Short/Regular/Long with waist adjusters.'],
  ['Gap Kids', 'XL (12)', 'XXL (14/16), jeans 14', 'Oversized and ’90s Loose cuts already run roomy.'],
  ['Lacoste, The North Face, Columbia, Vineyard Vines, adidas', 'M (10/12)', 'L (14/16)', 'These kids’ sizes run close to Nike’s. Lacoste kids goes XS (8) to XL (16).'],
  ['Ralph Lauren Boys', 'M (10–12)', 'L (14–16)', 'Classic fit, so L reads slightly relaxed.'],
  ['Shoes', 'Your size', '+½ size', 'Half a size is safe room. A full size up creases and trips.'],
  ['FootJoy Traditions Junior', 'Junior sizes 1–6', '+½ size', 'Golf course only.'],
  ['Titleist beanie', 'One size', 'One size', 'Fits teens.'],
];

const TIPS: [string, string][] = [
  ['Why no Hollister or PacSun', 'They only make adult sizes. Even their XS is cut for about 5′5″ and up, so it would hang wrong at 4′8″.'],
  ['No workwear brands', 'Carhartt, Dickies, Wrangler, Duluth and Red Wing are left out on purpose. Not the look he wants.'],
  ['“Stock varies” and “check big-kid sizes”', 'Some colors sell out in some sizes. On those pages, pick the color first, then make sure the size list says Big Kids (8–20), not toddler or little kids.'],
  ['Windrunner color', 'The Nike Windrunner link opens on a bright color. Pick black, smoke grey or camo green on the page.'],
  ['The needlepoint golf belt', 'The kids’ needlepoint belt from the wishlist only goes up to boys’ pant size 10, so it’s left out.'],
];

export function Sizes() {
  useMeta('Sizes', 'Size guide for about 4′8″ (142 cm) with room to grow.');
  return (
    <div className="wrap page narrow">
      <header className="page-head">
        <h1 className="page-title">Sizes</h1>
        <p className="lede">He’s about 4′8″ (142 cm), near the top of most “fits now” sizes. For a relaxed fit and a year or more of growing, go one size up everywhere. Every pant in the book has an elastic or adjustable waist.</p>
      </header>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Size table">
        <table className="size-table">
          <thead><tr><th scope="col">Brand</th><th scope="col">Fits now</th><th scope="col">Order this</th><th scope="col">Why</th></tr></thead>
          <tbody>
            {ROWS.map(([b, now, order, why]) => (
              <tr key={b}><th scope="row">{b}</th><td>{now}</td><td><strong>{order}</strong></td><td>{why}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="section-title">Good to know</h2>
      <div className="tips">
        {TIPS.map(([t, body]) => (
          <article key={t} className="card tip"><h3>{t}</h3><p>{body}</p></article>
        ))}
      </div>
    </div>
  );
}
