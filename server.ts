import 'dotenv/config';
import express, { type Request } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  handleOnlineCount,
  handleProtectedStats,
  handleStatsSetup,
  handleStatsStatus,
  handleStatsUnlock,
  handleTrack,
} from './server/analyticsHandlers.ts';
import {
  buildSitemapXml,
  DEFAULT_APP_URL,
  injectSeoIntoHtml,
  normalizeBaseUrl,
  resolvePageSeoMeta,
} from './src/utils/seoMeta.ts';

function resolveRequestBaseUrl(req: Request): string {
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host');
  if (
    host &&
    !host.startsWith('localhost') &&
    !host.startsWith('127.0.0.1') &&
    !host.startsWith('0.0.0.0')
  ) {
    const proto = forwardedProto === 'http' || !forwardedProto ? 'https' : forwardedProto;
    return normalizeBaseUrl(`${proto}://${host}`);
  }
  if (process.env.APP_URL) {
    return normalizeBaseUrl(process.env.APP_URL);
  }
  return DEFAULT_APP_URL;
}

function isHtmlPageRequest(req: Request): boolean {
  if (req.method !== 'GET') return false;
  const reqPath = req.path || '/';
  if (
    reqPath === '/og-intab-v3.jpg' ||
    reqPath.startsWith('/api/') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/assets/') ||
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/node_modules/')
  ) {
    return false;
  }
  const lastSegment = reqPath.split('/').pop() || '';
  if (lastSegment.includes('.')) {
    return false;
  }
  const accept = req.headers.accept || '';
  return !accept || accept.includes('text/html') || accept.includes('*/*');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/track', async (req, res) => {
    try {
      const result = await handleTrack(req.body);
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Tracking failed' });
    }
  });

  app.get('/api/online', async (_req, res) => {
    try {
      const result = await handleOnlineCount();
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to load online count' });
    }
  });

  app.get('/api/stats/status', async (_req, res) => {
    try {
      const result = await handleStatsStatus();
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to load stats auth status' });
    }
  });

  app.post('/api/stats/setup', async (req, res) => {
    try {
      const result = await handleStatsSetup(req.body);
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Setup failed' });
    }
  });

  app.post('/api/stats/unlock', async (req, res) => {
    try {
      const result = await handleStatsUnlock(req.body);
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Unlock failed' });
    }
  });

  app.get('/api/stats', async (req, res) => {
    try {
      const result = await handleProtectedStats(req.headers.authorization);
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to load stats' });
    }
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveRequestBaseUrl(req);
    res
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\nDisallow: /stats\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveRequestBaseUrl(req);
    const xml = buildSitemapXml(baseUrl);
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.get('/og-intab-v3.jpg', (_req, res) => {
    const distOg = path.resolve(process.cwd(), 'dist', 'og-intab-v3.jpg');
    const publicOg = path.resolve(process.cwd(), 'public', 'og-intab-v3.jpg');
    const filePath = isProd && fs.existsSync(distOg) ? distOg : publicOg;
    if (!fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl || '/@vite/client');
        if (!result) {
          return next();
        }
        const safeCode = result.code
          .replace('await wsTransport.connect(handlers);', 'return;')
          .replace('wsTransport.send(data);', 'return;');
        res
          .status(200)
          .set({
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-cache',
          })
          .send(safeCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(async (req, res, next) => {
      if (!isHtmlPageRequest(req)) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const search = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        const meta = resolvePageSeoMeta({
          pathname: req.path,
          search,
          baseUrl: resolveRequestBaseUrl(req),
        });
        const finalHtml = injectSeoIntoHtml(transformedHtml, meta, { includeRootFallback: true });
        res.status(meta.route.isNotFound ? 404 : 200).type('text/html; charset=utf-8').send(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexFile = path.resolve(distDir, 'index.html');
    const cachedTemplate = fs.existsSync(indexFile) ? fs.readFileSync(indexFile, 'utf-8') : '';

    app.use(express.static(distDir, { index: false }));

    app.get('*', (req, res) => {
      const template =
        cachedTemplate || (fs.existsSync(indexFile) ? fs.readFileSync(indexFile, 'utf-8') : '');
      if (!template) {
        res.status(404).send('Not found');
        return;
      }
      const search = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      const meta = resolvePageSeoMeta({
        pathname: req.path,
        search,
        baseUrl: resolveRequestBaseUrl(req),
      });
      const finalHtml = injectSeoIntoHtml(template, meta, { includeRootFallback: true });
      res.status(meta.route.isNotFound ? 404 : 200).type('text/html; charset=utf-8').send(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`InTab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
