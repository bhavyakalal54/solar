import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import configRoutes from './routes/configRoutes.js';
import planetRoutes from './routes/planetRoutes.js';

const DIST_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

export function createApp({ corsOrigins = [], distDir = DIST_DIR } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    });
    next();
  });

  const allowed = new Set(corsOrigins);
  app.use(
    '/api',
    cors({
      origin: (origin, callback) => callback(null, !origin || allowed.has(origin)),
      methods: ['GET', 'HEAD', 'OPTIONS'],
    }),
  );

  app.use('/api/planets', planetRoutes);
  app.use('/api', configRoutes);
  app.use('/api', notFound);

  // After `npm run build`, the same process also serves the website.
  if (existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || path.extname(req.path) || !req.accepts('html')) return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
