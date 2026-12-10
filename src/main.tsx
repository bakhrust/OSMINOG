import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/dev-sw.js?dev-sw', {scope: '/', type: 'classic'})
      .then(() => navigator.serviceWorker.ready)
      .then(async () => {
        if (!('caches' in window)) return;
        const cache = await caches.open('app-runtime-assets');
        const entries = performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .filter(
            (u) =>
              u.startsWith(window.location.origin) &&
              !u.includes('/api/') &&
              !u.endsWith('/dev-sw.js')
          );
        const urls = Array.from(new Set([...entries, `${window.location.origin}/index.html`]));
        await Promise.allSettled(
          urls.map(async (url) => {
            const hit = await cache.match(url);
            if (!hit) {
              await cache.add(url);
            }
          })
        );
      })
      .catch(() => {});
  }
} else {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
