/* Handles OS Web Share Target POST requests locally inside the service worker */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const files = formData.getAll('files').filter((item) => item && typeof item !== 'string');
          const title = String(formData.get('title') || '');
          const text = String(formData.get('text') || '');
          const sharedUrl = String(formData.get('url') || '');

          const cache = await caches.open('intab-share-target');
          const keys = await cache.keys();
          await Promise.all(keys.map((req) => cache.delete(req)));

          const meta = {
            title,
            text,
            url: sharedUrl,
            files: [],
          };

          for (let i = 0; i < files.length; i += 1) {
            const file = files[i];
            const cacheKey = `/__shared_file__/${i}`;
            const headers = new Headers({
              'Content-Type': file.type || 'application/octet-stream',
            });
            await cache.put(cacheKey, new Response(file, { headers }));
            meta.files.push({
              cacheKey,
              name: file.name || `shared-${i + 1}`,
              type: file.type || 'application/octet-stream',
            });
          }

          await cache.put(
            '/__shared_meta__',
            new Response(JSON.stringify(meta), {
              headers: { 'Content-Type': 'application/json' },
            })
          );
        } catch {
          // Ignore malformed share payloads and redirect cleanly
        }
        return Response.redirect('/?shared=1', 303);
      })()
    );
  }
});
