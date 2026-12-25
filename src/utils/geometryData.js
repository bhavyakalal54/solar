// Renderer-independent vertex data for the custom shapes in the scene.
import { TAU } from './constants.js';
import { elementsAt, orbitPoint } from './orbitalMechanics.js';
import { add, cross, normalize, scale, sub } from './vector.js';

/** Small seeded generator so stars and asteroids look the same on every visit. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomDirection(random) {
  const y = random() * 2 - 1;
  const angle = random() * TAU;
  const flat = Math.sqrt(1 - y * y);
  return [Math.cos(angle) * flat, y, Math.sin(angle) * flat];
}

/** Flat ring in the XZ plane; u runs from the inner to the outer edge. */
export function ringData(inner, outer, segments = 192) {
  const position = new Float32Array((segments + 1) * 2 * 3);
  const uv = new Float32Array((segments + 1) * 2 * 2);
  const index = new Uint16Array(segments * 6);
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * TAU;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    position.set([c * inner, 0, -s * inner, c * outer, 0, -s * outer], i * 6);
    uv.set([0, i / segments, 1, i / segments], i * 4);
    if (i < segments) {
      const a = i * 2;
      index.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], i * 6);
    }
  }
  return { position, uv, index };
}

/** Looping arcs of plasma anchored on the Sun's surface, as thin tubes. */
export function prominenceData(sunRadius, count = 9, seed = 7) {
  const random = mulberry32(seed);
  const along = 40;
  const around = 8;
  const position = [];
  const normal = [];
  const uv = [];
  const phase = [];
  const index = [];

  for (let loop = 0; loop < count; loop += 1) {
    const a = randomDirection(random);
    const tangent = normalize(cross(a, randomDirection(random)));
    const spread = 0.16 + random() * 0.3;
    const b = normalize(add(scale(a, Math.cos(spread)), scale(tangent, Math.sin(spread))));
    const start = scale(a, sunRadius * 0.995);
    const end = scale(b, sunRadius * 0.995);
    const apex = scale(normalize(add(a, b)), sunRadius * (1.2 + random() * 0.45));
    const thickness = sunRadius * (0.008 + random() * 0.014);
    const offsetPhase = random();
    const side = normalize(cross(sub(end, start), apex));

    const curve = (t) => {
      const u = 1 - t;
      return add(add(scale(start, u * u), scale(apex, 2 * u * t)), scale(end, t * t));
    };

    const first = position.length / 3;
    for (let i = 0; i <= along; i += 1) {
      const t = i / along;
      const centre = curve(t);
      const forward = normalize(sub(curve(Math.min(1, t + 0.01)), curve(Math.max(0, t - 0.01))));
      const up = normalize(cross(forward, side));
      const radius = thickness * (0.55 + Math.sin(Math.PI * t) * 0.9);
      for (let j = 0; j <= around; j += 1) {
        const angle = (j / around) * TAU;
        const n = add(scale(side, Math.cos(angle)), scale(up, Math.sin(angle)));
        position.push(...add(centre, scale(n, radius)));
        normal.push(...n);
        uv.push(t, j / around);
        phase.push(offsetPhase);
      }
    }
    for (let i = 0; i < along; i += 1) {
      for (let j = 0; j < around; j += 1) {
        const p = first + i * (around + 1) + j;
        const q = p + around + 1;
        index.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }

  return {
    position: new Float32Array(position),
    normal: new Float32Array(normal),
    uv: new Float32Array(uv),
    aPhase: new Float32Array(phase),
    index: new Uint16Array(index),
  };
}

/** Stars on a large shell, a share of them crowded along the galactic plane. */
export function starData(count, radius, seed = 41) {
  const random = mulberry32(seed);
  const galacticPole = normalize([-0.868, 0.497, 0]);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const tints = [
    [0.66, 0.76, 1.0],
    [0.85, 0.9, 1.0],
    [1.0, 1.0, 1.0],
    [1.0, 0.93, 0.82],
    [1.0, 0.82, 0.62],
  ];

  for (let i = 0; i < count; i += 1) {
    let direction = randomDirection(random);
    if (random() < 0.45) {
      const lean = direction[0] * galacticPole[0] + direction[1] * galacticPole[1] + direction[2] * galacticPole[2];
      direction = normalize(sub(direction, scale(galacticPole, lean * (0.82 + random() * 0.15))));
    }
    position.set(scale(direction, radius), i * 3);
    // Many faint stars, very few bright ones.
    const magnitude = random() ** 9;
    const tint = tints[Math.floor(random() * tints.length)];
    color.set(scale(tint, 0.22 + random() * 0.4 + magnitude * 1.1), i * 3);
    size[i] = 1.1 + random() * 1.1 + magnitude * 3.4;
    phase[i] = random();
  }
  return { position, aColor: color, aSize: size, aPhase: phase };
}

/** Faint dust motes spread through the system, which give gentle parallax. */
export function dustData(count, extent, seed = 97) {
  const random = mulberry32(seed);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    position.set([(random() - 0.5) * extent * 2, (random() - 0.5) * extent * 0.6, (random() - 0.5) * extent * 2], i * 3);
    color.set(scale(random() < 0.5 ? [0.45, 0.4, 0.9] : [0.55, 0.62, 0.8], 0.1 + random() * 0.14), i * 3);
    size[i] = 1.2 + random() * 1.8;
    phase[i] = random();
  }
  return { position, aColor: color, aSize: size, aPhase: phase };
}

export function asteroidData(count, { inner, outer, height }, seed = 5) {
  const random = mulberry32(seed);
  return Array.from({ length: count }, () => {
    const radius = inner + (outer - inner) * (random() + random()) * 0.5;
    const angle = random() * TAU;
    return {
      position: [Math.cos(angle) * radius, (random() - 0.5) * height * random() * 2, Math.sin(angle) * radius],
      // Kept well under the size of the smallest moon shown.
      scale: 0.012 + random() ** 5 * 0.06,
      stretch: [1, 0.55 + random() * 0.5, 0.65 + random() * 0.6],
      rotation: [random() * TAU, random() * TAU, random() * TAU],
      shade: 0.55 + random() * 0.45,
    };
  });
}

/** The same rocks as faint points, so the belt still reads from far away. */
export function beltPoints(rocks) {
  const position = new Float32Array(rocks.length * 3);
  const color = new Float32Array(rocks.length * 3);
  const size = new Float32Array(rocks.length);
  rocks.forEach((rock, i) => {
    position.set(rock.position, i * 3);
    color.set(scale([0.32, 0.28, 0.24], rock.shade), i * 3);
    size[i] = 1.2 + rock.scale * 14;
  });
  return { position, aColor: color, aSize: size, aPhase: new Float32Array(rocks.length) };
}

/** One closed orbit path, with each vertex's place along it in [0, 1). */
export function orbitData(planet, ms, segments = 720) {
  const elements = elementsAt(planet.id, ms);
  const factor = planet.orbitRadius / elements.a;
  const position = new Float32Array(segments * 3);
  const aAnomaly = new Float32Array(segments);
  for (let i = 0; i < segments; i += 1) {
    position.set(scale(orbitPoint(elements, (i / segments) * TAU), factor), i * 3);
    aAnomaly[i] = i / segments;
  }
  return { position, aAnomaly };
}

/** Roughens a sphere's vertices in place, for small potato-shaped moons. */
export function roughen(position, seed) {
  for (let i = 0; i < position.length; i += 3) {
    const n = normalize([position[i], position[i + 1], position[i + 2]]);
    const bump =
      Math.sin(n[0] * 3.1 + seed) * Math.sin(n[1] * 2.7 + seed * 2) * 0.16 +
      Math.sin(n[2] * 6.3 + seed * 3) * Math.sin(n[0] * 5.1) * 0.08;
    const stretch = 1 + bump + n[0] * n[0] * 0.18 - n[1] * n[1] * 0.12;
    position[i] *= stretch;
    position[i + 1] *= stretch;
    position[i + 2] *= stretch;
  }
}
