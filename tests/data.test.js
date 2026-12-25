import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bodies, planets, star } from '../server/data/index.js';
import { BODY_IDS, MOONS, PLANETS, SUN, visualFor } from '../src/data/planets.js';
import { TEXTURES, texturePath, texturesFor } from '../src/data/textures.js';

const asset = (path) => fileURLToPath(new URL(`../public/assets/${path}`, import.meta.url));

describe('planet data', () => {
  it('matches the scene one to one, in order from the Sun', () => {
    assert.deepEqual([star.id, ...planets.map((p) => p.id)], BODY_IDS);
  });

  it('has every field the information panel shows', () => {
    for (const body of bodies) {
      for (const field of ['name', 'description', 'diameterKm', 'rotationPeriodHours', 'temperature', 'atmosphere', 'facts']) {
        assert.ok(body[field] !== undefined && body[field] !== null, `${body.id}.${field}`);
      }
    }
  });

  it('lists only moons that the scene can draw or a count says exist', () => {
    for (const planet of planets) {
      const drawn = MOONS.filter((moon) => moon.parentId === planet.id).length;
      assert.ok(drawn <= planet.moons.count, planet.id);
    }
  });
});

describe('textures', () => {
  it('ships every file in the catalogue', () => {
    for (const [key, entry] of Object.entries(TEXTURES)) {
      for (const file of [entry.file, entry.small].filter(Boolean)) {
        assert.ok(existsSync(asset(texturePath(file))), `${key}: ${file}`);
      }
    }
  });

  it('covers every body the scene draws', () => {
    for (const body of [...PLANETS, ...MOONS]) {
      const keys = texturesFor(visualFor(body.id));
      assert.ok(keys.length > 0, body.id);
      for (const key of keys) assert.ok(TEXTURES[key], `${body.id} uses unknown texture ${key}`);
    }
  });

  it('has a thumbnail for the Sun and each planet', () => {
    for (const id of BODY_IDS) assert.ok(existsSync(asset(`icons/${id}.webp`)), id);
    assert.equal(SUN.id, BODY_IDS[0]);
  });

  it('ships an empty texture manifest that the fetch script can fill', () => {
    const manifest = JSON.parse(readFileSync(asset('textures/manifest.json'), 'utf8'));
    assert.deepEqual(manifest.textures, {});
  });
});
