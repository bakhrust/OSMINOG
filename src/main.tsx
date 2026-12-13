import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import '@fontsource-variable/onest';
import '@fontsource-variable/golos-text';
import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    const cacheMigrationKey = 'intab-sw-font-reset-v3';
    const needsReset = !localStorage.getItem(cacheMigrationKey);

    if (hadController && needsReset) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          if (!sessionStorage.getItem(cacheMigrationKey)) {
            sessionStorage.setItem(cacheMigrationKey, '1');
            window.location.reload();
          }
        },
        {once: true}
      );
    }

    navigator.serviceWorker
      .register('/dev-sw.js?dev-sw', {scope: '/', type: 'classic'})
      .then((reg) => {
        reg.update().catch(() => {});
        return navigator.serviceWorker.ready;
      })
      .then(async () => {
        if (!('caches' in window)) return;
        const cacheKeys = await caches.keys();
        await Promise.allSettled(
          cacheKeys
            .filter(
              (k) =>
                k.startsWith('workbox-precache') ||
                k === 'pages-cache' ||
                (needsReset &&
                  (k === 'google-fonts-cache' ||
                    k === 'gstatic-fonts-cache' ||
                    k === 'app-runtime-assets'))
            )
            .map((k) => caches.delete(k))
        );
        if (needsReset) {
          localStorage.setItem(cacheMigrationKey, '1');
        }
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
        const urls = Array.from(new Set(entries));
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
