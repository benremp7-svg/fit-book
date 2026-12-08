import { Link } from 'react-router-dom';
import { outfits } from '../data';
import { useMeta } from '../lib/useMeta';

export function NotFound() {
  useMeta('Page not found');
  return (
    <div className="wrap page narrow notfound">
      <h1 className="page-title">That page isn’t in the book</h1>
      <p className="lede">The link may be old, or the outfit number doesn’t exist. There are {outfits.length} outfits.</p>
      <Link to="/outfits" className="btn btn-dark">Back to outfits</Link>
    </div>
  );
}
