// Owns the simulated date and where every body is. It knows nothing about React or
// three.js; the scene reads from it once per frame.
import { MOONS, PLANETS, SUN } from '../data/planets.js';
import { DAY_MS, DEG, SIM_RANGE, TAU } from '../utils/constants.js';
import { daysSinceJ2000, equatorialToWorld, heliocentricState } from '../utils/orbitalMechanics.js';
import {
  add,
  cross,
  normalize,
  quatConjugate,
  quatFromBasis,
  quatFromUnitVectors,
  quatRotate,
  rotateAround,
  scale,
  sub,
} from '../utils/vector.js';

/** Fastest a moon may visibly circle its planet, in radians per real second. */
const MOON_MAX_RATE = 1.1;

export const clampDate = (ms) => Math.min(SIM_RANGE.max, Math.max(SIM_RANGE.min, ms));

/**
 * Axial spin in radians per real second. Real rates would be a blur at most
 * simulation speeds, so rotation is compressed but keeps its order and direction.
 */
export const spinRate = (hours) => Math.sign(hours) * 0.1 * (24 / Math.abs(hours)) ** 0.3;

const tiltFor = (pole) => quatFromUnitVectors([0, 1, 0], equatorialToWorld(pole[0], pole[1]));

export class Simulation {
  constructor(dateMs = Date.now()) {
    this.ms = clampDate(dateMs);
    this.bodies = new Map();

    this.bodies.set(SUN.id, { position: [0, 0, 0], tilt: tiltFor(SUN.pole), spin: 0 });
    PLANETS.forEach((planet, index) => {
      this.bodies.set(planet.id, { position: [0, 0, 0], tilt: tiltFor(planet.pole), spin: index * 1.7, anomaly: 0 });
    });
    for (const moon of MOONS) {
      const angle = moon.phase + (TAU * daysSinceJ2000(this.ms)) / moon.periodDays;
      this.bodies.set(moon.id, { position: [0, 0, 0], quaternion: [0, 0, 0, 1], angle: angle % TAU });
    }
    this.update();
    this.alignEarth();
  }

  get(id) {
    return this.bodies.get(id);
  }

  /** Turns Earth so the lit hemisphere matches the real time of day at this date. */
  alignEarth() {
    const earth = this.get('earth');
    const toSun = normalize(scale(earth.position, -1));
    const local = quatRotate(quatConjugate(earth.tilt), toSun);
    const utcHours = (((this.ms % DAY_MS) + DAY_MS) % DAY_MS) / 3_600_000;
    const subsolarLongitude = -15 * (utcHours - 12) * DEG;
    earth.spin = Math.atan2(-local[2], local[0]) - subsolarLongitude;
  }

  /** Advances by `dt` real seconds. Returns true if the date hit the supported limit. */
  advance(dt, daysPerSecond) {
    const next = clampDate(this.ms + dt * daysPerSecond * DAY_MS);
    const days = (next - this.ms) / DAY_MS;
    const hitLimit = dt > 0 && next !== this.ms + dt * daysPerSecond * DAY_MS;
    this.ms = next;

    for (const body of [SUN, ...PLANETS]) this.get(body.id).spin += spinRate(body.spinHours) * dt;
    for (const moon of MOONS) {
      const step = (TAU * days) / moon.periodDays;
      const cap = MOON_MAX_RATE * dt;
      this.get(moon.id).angle += Math.max(-cap, Math.min(cap, step));
    }
    this.update();
    return hitLimit;
  }

  setDate(ms) {
    const next = clampDate(ms);
    const days = (next - this.ms) / DAY_MS;
    this.ms = next;
    for (const moon of MOONS) this.get(moon.id).angle += ((TAU * days) / moon.periodDays) % TAU;
    this.update();
  }

  update() {
    for (const planet of PLANETS) {
      const body = this.get(planet.id);
      const { position, elements, anomaly } = heliocentricState(planet.id, this.ms);
      body.position = scale(position, planet.orbitRadius / elements.a);
      body.anomaly = anomaly;
    }
    for (const moon of MOONS) this.updateMoon(moon);
  }

  updateMoon(moon) {
    const parent = this.get(moon.parentId);
    const body = this.get(moon.id);
    // Most large moons orbit near their planet's equator; ours follows the ecliptic.
    const frame = moon.frame === 'ecliptic' ? [0, 0, 0, 1] : parent.tilt;
    const u = quatRotate(frame, [1, 0, 0]);
    let normal = quatRotate(frame, [0, 1, 0]);
    let w = quatRotate(frame, [0, 0, -1]);
    if (moon.inclination) {
      normal = rotateAround(normal, u, moon.inclination * DEG);
      w = rotateAround(w, u, moon.inclination * DEG);
    }
    const offset = add(scale(u, Math.cos(body.angle) * moon.distance), scale(w, Math.sin(body.angle) * moon.distance));
    body.position = add(parent.position, offset);

    // Tidally locked: the texture's prime meridian (local +X) always faces the planet.
    const x = normalize(sub(parent.position, body.position));
    body.quaternion = quatFromBasis(x, normal, cross(x, normal));
  }
}
