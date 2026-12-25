import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../server/app.js';
import { loadSettings } from '../server/config/env.js';

let server;
let base;

before(async () => {
  const app = createApp({ corsOrigins: ['http://allowed.example'], distDir: '/nonexistent' });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

const get = async (path, headers) => {
  const response = await fetch(base + path, { headers });
  return { response, body: await response.json() };
};

describe('API', () => {
  it('reports health', async () => {
    const { response, body } = await get('/api/health');
    assert.equal(response.status, 200);
    assert.equal(body.status, 'ok');
  });

  it('lists the eight planets in order, with the Sun separate', async () => {
    const { body } = await get('/api/planets');
    assert.deepEqual(
      body.data.map((planet) => planet.id),
      ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
    );
    assert.equal(body.star.id, 'sun');
    assert.equal(body.meta.count, 8);
  });

  it('filters by type', async () => {
    const { body } = await get('/api/planets?type=ice-giant');
    assert.deepEqual(body.data.map((planet) => planet.id), ['uranus', 'neptune']);
  });

  it('returns one body, ignoring the case of the id', async () => {
    const { body } = await get('/api/planets/Saturn');
    assert.equal(body.data.name, 'Saturn');
    assert.equal(body.data.moons.count, 293);
    assert.equal((await get('/api/planets/sun')).body.data.type, 'star');
  });

  it('serves the simulation config', async () => {
    const { body } = await get('/api/config');
    assert.ok(body.data.simulation.speeds.length > 3);
    assert.match(body.data.dataRetrieved, /^\d{4}-\d{2}-\d{2}$/);
  });

  for (const [path, status, code] of [
    ['/api/planets/pluto', 404, 'not_found'],
    ['/api/planets/earth%20two', 400, 'invalid_id'],
    ['/api/planets/..%2F..%2Fpackage.json', 400, 'invalid_id'],
    ['/api/planets?type=dwarf', 400, 'invalid_query'],
    ['/api/planets?type=gas-giant&type=ice-giant', 400, 'invalid_query'],
    ['/api/planets?sort=name', 400, 'invalid_query'],
    ['/api/unknown', 404, 'not_found'],
    ['/api/planets/%E0%A4%A', 400, 'bad_request'],
  ]) {
    it(`answers ${status} for ${path}`, async () => {
      const { response, body } = await get(path);
      assert.equal(response.status, status);
      assert.equal(body.error.code, code);
      assert.deepEqual(Object.keys(body.error).sort(), ['code', 'message', 'status'], 'no stack traces');
    });
  }

  it('only allows configured origins', async () => {
    const allowed = await get('/api/health', { Origin: 'http://allowed.example' });
    assert.equal(allowed.response.headers.get('access-control-allow-origin'), 'http://allowed.example');
    const blocked = await get('/api/health', { Origin: 'http://other.example' });
    assert.equal(blocked.response.headers.get('access-control-allow-origin'), null);
  });

  it('hides the server implementation', async () => {
    const { response } = await get('/api/health');
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  });
});

describe('settings', () => {
  it('has safe defaults', () => {
    const settings = loadSettings({});
    assert.equal(settings.port, 3001);
    assert.ok(settings.corsOrigins.includes('http://localhost:5173'));
  });

  it('rejects a bad port', () => {
    assert.throws(() => loadSettings({ PORT: 'eighty' }), /PORT/);
  });
});
