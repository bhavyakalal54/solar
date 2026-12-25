const DEFAULT_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173';

/** Load .env (if present) and return validated server settings. */
export function loadSettings(source = process.env) {
  if (source === process.env) {
    try {
      process.loadEnvFile('.env');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const port = Number(source.PORT || 3001);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT must be a number between 0 and 65535 (got "${source.PORT}")`);
  }

  return {
    port,
    host: source.HOST || '0.0.0.0',
    corsOrigins: (source.CORS_ORIGINS || DEFAULT_ORIGINS)
      .split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean),
    isProduction: source.NODE_ENV === 'production',
  };
}
