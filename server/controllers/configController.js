import { config, meta } from '../data/index.js';

export function getHealth(req, res) {
  res.set('Cache-Control', 'no-store').json({
    status: 'ok',
    service: 'solaris-3d-api',
    version: config.version,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}

export function getConfig(req, res) {
  res.json({ data: { ...config, dataRetrieved: meta.retrieved } });
}
