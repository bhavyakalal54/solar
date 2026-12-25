import { createApp } from './app.js';
import { loadSettings } from './config/env.js';

const settings = loadSettings();
const app = createApp(settings);

const server = app.listen(settings.port, settings.host, (error) => {
  if (error) {
    const hint = error.code === 'EADDRINUSE' ? ` Port ${settings.port} is already in use; set PORT in .env.` : '';
    console.error(`[api] failed to start: ${error.message}.${hint}`);
    process.exit(1);
  }
  console.log(`[api] listening on http://localhost:${settings.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => process.exit(0)));
}
