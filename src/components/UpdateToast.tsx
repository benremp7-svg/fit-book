import { useEffect, useState } from 'react';

/**
 * Registers the service worker (built with registerType "autoUpdate", so a new
 * version installs and takes over by itself). When that happens on an open page,
 * show a small toast instead of reloading under the reader's thumb.
 */
export function UpdateToast() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    const hadController = !!navigator.serviceWorker.controller;
    const onChange = () => { if (hadController) setReady(true); };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    let timer: number | undefined;
    const onVisible = () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {}); };
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(() => {
      timer = window.setInterval(onVisible, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', onVisible);
    }).catch(() => { /* no offline support: the site still works */ });
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);
  if (!ready) return null;
  return (
    <div className="toast" role="status">
      <button type="button" className="toast-btn" onClick={() => location.reload()}>
        New version available, tap to refresh
      </button>
    </div>
  );
}
