// Planet positions from JPL's "Approximate Positions of the Planets" (Table 1,
// valid 1800–2050): https://ssd.jpl.nasa.gov/planets/approx_pos.html
// World coordinates: the ecliptic is the XZ plane and ecliptic north is +Y.
import { DAY_MS, DEG, J2000_JD, UNIX_EPOCH_JD } from './constants.js';

// [a (au), e, inclination, mean longitude, longitude of perihelion, longitude of ascending node]
// followed by the change in each per Julian century. Angles are in degrees.
export const ELEMENTS = {
  mercury: [
    [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  ],
  venus: [
    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  ],
  // Earth uses the Earth–Moon barycentre.
  earth: [
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  ],
  mars: [
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ],
  jupiter: [
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  ],
  saturn: [
    [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  ],
  uranus: [
    [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503],
    [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  ],
  neptune: [
    [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  ],
};

export const julianDate = (ms) => ms / DAY_MS + UNIX_EPOCH_JD;
export const daysSinceJ2000 = (ms) => julianDate(ms) - J2000_JD;

export function elementsAt(id, ms) {
  const [base, rate] = ELEMENTS[id];
  const centuries = daysSinceJ2000(ms) / 36525;
  const [a, e, inclination, meanLongitude, perihelion, node] = base.map((value, i) => value + rate[i] * centuries);
  return { a, e, inclination, meanLongitude, perihelion, node };
}

/** Solves Kepler's equation M = E − e·sin E by Newton's method (radians). */
export function solveKepler(meanAnomaly, e) {
  let E = meanAnomaly + e * Math.sin(meanAnomaly);
  for (let i = 0; i < 12; i += 1) {
    const step = (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-10) break;
  }
  return E;
}

/** Position in astronomical units for a given eccentric anomaly on an orbit. */
export function orbitPoint({ a, e, inclination, perihelion, node }, E) {
  const px = a * (Math.cos(E) - e);
  const py = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const argument = (perihelion - node) * DEG;
  const [cw, sw] = [Math.cos(argument), Math.sin(argument)];
  const [co, so] = [Math.cos(node * DEG), Math.sin(node * DEG)];
  const [ci, si] = [Math.cos(inclination * DEG), Math.sin(inclination * DEG)];

  const x = (cw * co - sw * so * ci) * px + (-sw * co - cw * so * ci) * py;
  const y = (cw * so + sw * co * ci) * px + (-sw * so + cw * co * ci) * py;
  const z = sw * si * px + cw * si * py;
  return [x, z, -y];
}

export function heliocentricState(id, ms) {
  const elements = elementsAt(id, ms);
  let M = (elements.meanLongitude - elements.perihelion) % 360;
  if (M > 180) M -= 360;
  if (M < -180) M += 360;
  const anomaly = solveKepler(M * DEG, elements.e);
  return { elements, anomaly, position: orbitPoint(elements, anomaly) };
}

export const eclipticLongitude = ([x, , z]) => (Math.atan2(-z, x) / DEG + 360) % 360;

const OBLIQUITY = 23.43928 * DEG;

/** Converts an equatorial direction (e.g. a planet's north pole, RA/Dec) to world space. */
export function equatorialToWorld(raDeg, decDeg) {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  const x = Math.cos(dec) * Math.cos(ra);
  const yEq = Math.cos(dec) * Math.sin(ra);
  const zEq = Math.sin(dec);
  const y = yEq * Math.cos(OBLIQUITY) + zEq * Math.sin(OBLIQUITY);
  const z = -yEq * Math.sin(OBLIQUITY) + zEq * Math.cos(OBLIQUITY);
  return [x, z, -y];
}
