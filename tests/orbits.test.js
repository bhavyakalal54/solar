import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Simulation } from '../src/simulation/engine.js';
import { PLANETS, MOONS } from '../src/data/planets.js';
import { DAY_MS, DEG, SIM_RANGE } from '../src/utils/constants.js';
import {
  eclipticLongitude,
  equatorialToWorld,
  heliocentricState,
  solveKepler,
} from '../src/utils/orbitalMechanics.js';
import { length, normalize, quatConjugate, quatRotate, scale, sub } from '../src/utils/vector.js';

const separation = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const longitudeAt = (id, ms) => eclipticLongitude(heliocentricState(id, ms).position);

describe('orbital mechanics', () => {
  it('solves Kepler’s equation across eccentricities', () => {
    for (const e of [0, 0.01, 0.2, 0.6]) {
      for (let M = -3.1; M <= 3.1; M += 0.37) {
        const E = solveKepler(M, e);
        assert.ok(Math.abs(E - e * Math.sin(E) - M) < 1e-8);
      }
    }
  });

  // Known opposition dates: the planet and Earth share a heliocentric longitude.
  for (const [planet, date] of [
    ['jupiter', '2026-01-10'],
    ['saturn', '2026-10-04'],
    ['neptune', '2026-09-25'],
    ['uranus', '2026-11-25'],
    ['mars', '2027-02-19'],
  ]) {
    it(`puts ${planet} opposite the Sun on ${date}`, () => {
      const ms = Date.parse(`${date}T12:00:00Z`);
      const gap = separation(longitudeAt(planet, ms), longitudeAt('earth', ms));
      assert.ok(gap < 2, `off by ${gap.toFixed(2)}°`);
    });
  }

  it('has Earth closest to the Sun in early January', () => {
    const at = (date) => length(heliocentricState('earth', Date.parse(date)).position);
    assert.ok(Math.abs(at('2027-01-03') - 0.9833) < 0.001);
    assert.ok(Math.abs(at('2026-07-05') - 1.0167) < 0.001);
  });

  it('tilts Earth’s pole 23.4° from the ecliptic normal', () => {
    const pole = equatorialToWorld(0, 90);
    assert.ok(Math.abs(Math.acos(pole[1]) / DEG - 23.44) < 0.01);
  });
});

describe('simulation', () => {
  const start = Date.UTC(2026, 11, 25, 12);

  it('moves planets prograde and brings Mercury round in 88 days', () => {
    const before = longitudeAt('mercury', start);
    assert.ok(separation(longitudeAt('mercury', start + 87.969 * DAY_MS), before) < 0.2);
    const later = (longitudeAt('earth', start + DAY_MS) - longitudeAt('earth', start) + 360) % 360;
    assert.ok(later > 0.9 && later < 1.1);
  });

  it('keeps the planets in order without their orbits crossing', () => {
    for (let i = 1; i < PLANETS.length; i += 1) {
      const inner = PLANETS[i - 1];
      const outer = PLANETS[i];
      const e = (p) => heliocentricState(p.id, start).elements.e;
      assert.ok(inner.orbitRadius * (1 + e(inner)) + inner.radius < outer.orbitRadius * (1 - e(outer)) - outer.radius);
    }
  });

  it('keeps every moon at its own distance, clear of its planet and rings', () => {
    const sim = new Simulation(start);
    sim.advance(10, 5);
    for (const moon of MOONS) {
      const parent = PLANETS.find((p) => p.id === moon.parentId);
      const distance = length(sub(sim.get(moon.id).position, sim.get(parent.id).position));
      assert.ok(Math.abs(distance - moon.distance) < 1e-6);
      const reach = parent.radius * (parent.rings?.outer ?? 1);
      assert.ok(moon.distance - moon.radius > reach, `${moon.id} is inside ${parent.id}`);
    }
  });

  it('stops at the end of the supported date range', () => {
    const sim = new Simulation(SIM_RANGE.max - DAY_MS);
    assert.equal(sim.advance(1, 365), true);
    assert.equal(sim.ms, SIM_RANGE.max);
    sim.setDate(Date.UTC(1500, 0, 1));
    assert.equal(sim.ms, SIM_RANGE.min);
  });

  it('starts with the Sun over the right longitude on Earth', () => {
    for (const hour of [0, 6, 12, 18]) {
      const sim = new Simulation(Date.UTC(2026, 2, 20, hour));
      const earth = sim.get('earth');
      const local = quatRotate(quatConjugate(earth.tilt), normalize(scale(earth.position, -1)));
      const geographic = (Math.atan2(-local[2], local[0]) - earth.spin) / DEG;
      assert.ok(separation(geographic, -15 * (hour - 12)) < 0.5);
    }
  });
});
