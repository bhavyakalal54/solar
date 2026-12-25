// All HTTP access. If the API cannot be reached the app falls back to the same
// data files bundled with the build, read-only.
import bundledConfig from '../../server/data/config.json';
import bundled from '../../server/data/planets.json';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const TIMEOUT_MS = 6000;

async function getJson(path, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) throw new Error(body?.error?.message ?? `Request failed (${response.status})`);
    return body;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export const fetchHealth = (signal) => getJson('/api/health', signal);
export const fetchPlanets = (signal) => getJson('/api/planets', signal);
export const fetchPlanet = (id, signal) => getJson(`/api/planets/${encodeURIComponent(id)}`, signal);
export const fetchConfig = (signal) => getJson('/api/config', signal);

const byId = (bodies) => Object.fromEntries(bodies.map((body) => [body.id, body]));

export const bundledCatalog = () => ({
  bodies: byId(bundled.bodies),
  meta: bundled.meta,
  version: bundledConfig.version,
});

export async function loadCatalog(signal) {
  try {
    const [planets, config] = await Promise.all([fetchPlanets(signal), fetchConfig(signal)]);
    return { source: 'api', bodies: byId([planets.star, ...planets.data]), meta: planets.meta, version: config.data.version };
  } catch (error) {
    return { source: 'bundled', error: error.message, ...bundledCatalog() };
  }
}
