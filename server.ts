import 'dotenv/config';
import express from 'express';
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

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Octopus server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
