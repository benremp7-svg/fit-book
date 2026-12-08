import { NavLink, Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { brands, checkedOnLabel, outfits, parseLookKey, pieces, variantCount } from '../data';
import { UpdateToast } from './UpdateToast';
import { savedStore, themeStore, type ThemePref } from '../lib/store';

const LOAD_ID = Math.round(performance.timeOrigin);

function Header() {
  const { pathname } = useLocation();
  const saved = savedStore.use().filter((k) => parseLookKey(k)).length;
  const dark = pathname === '/';
  const tab = (to: string, label: string, extra?: React.ReactNode) => (
    <NavLink to={to} className={({ isActive }) => `tab${isActive ? ' is-active' : ''}`}>
      {label}{extra}
    </NavLink>
  );
  return (
    <header className={`site-head${dark ? ' on-cover' : ''}`}>
      <div className="wrap head-inner">
        <Link to="/" className="logo">The Fit Book</Link>
        <nav aria-label="Main" className="tabs">
          {tab('/outfits', 'Outfits')}
          {tab('/closet', 'Closet')}
          {tab('/sizes', 'Sizes')}
          {tab('/saved', 'Saved', saved > 0 ? <span className="count-badge" aria-label={`${saved} saved`}>{saved}</span> : null)}
        </nav>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const t = themeStore.use();
  const opts: [ThemePref, string][] = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
  return (
    <div className="seg" role="group" aria-label="Color theme">
      {opts.map(([v, l]) => (
        <button key={v} type="button" className={t === v ? 'is-on' : ''} aria-pressed={t === v} onClick={() => themeStore.set(v)}>{l}</button>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap foot-inner">
        <div>
          <p className="foot-strong">Every link opened and checked {checkedOnLabel}. Prices change with sales.</p>
          <p>{outfits.length} outfits · {variantCount} variants · {pieces.length} pieces · {brands.length} brands</p>
          <p>{brands.join(' · ')}</p>
          <p>Drawings are illustrations of each outfit’s colors and shapes, not product photos.</p>
        </div>
        <ThemeToggle />
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <UpdateToast />
      {/* The first entry of every page load has key "default"; make it unique per load so
          a fresh visit never restores some earlier page's scroll position. */}
      <ScrollRestoration getKey={(loc) => (loc.key === 'default' ? `load-${LOAD_ID}` : loc.key)} />
    </>
  );
}
