// How each body is DRAWN. Physical facts shown in the interface come from the API
// (server/data/planets.json). Sizes and distances here are compressed so the whole
// system fits on screen; they are deliberately not to scale.

export const SUN = {
  id: 'sun',
  name: 'Sun',
  radius: 6,
  color: '#ffb454',
  pole: [286.13, 63.87], // north pole, right ascension and declination (IAU)
  spinHours: 609,
  moons: [],
};

export const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    radius: 0.7,
    orbitRadius: 11,
    color: '#b9afa4',
    pole: [281.01, 61.41],
    spinHours: 1407.6,
    look: { map: 'mercury', normal: 'mercuryNormal', normalStrength: 1.1, lunar: 0.6, limb: 0, rim: [0, 0, 0], terminator: 0.02 },
    moons: [],
  },
  {
    id: 'venus',
    name: 'Venus',
    radius: 1.07,
    orbitRadius: 15.5,
    color: '#e8c98a',
    pole: [272.76, 67.16],
    spinHours: -5832,
    look: { map: 'venus', lunar: 0, limb: 0.42, rim: [0.55, 0.38, 0.14], terminator: 0.22, drift: 0.09, wobble: 0.004 },
    atmosphere: { colour: [1.0, 0.74, 0.38], thickness: 0.12, intensity: 0.8 },
    moons: [],
  },
  {
    id: 'earth',
    name: 'Earth',
    radius: 1.12,
    orbitRadius: 21,
    color: '#6ea8ff',
    pole: [0, 90],
    spinHours: 23.93,
    look: { earth: true },
    atmosphere: { colour: [0.2, 0.46, 1.0], thickness: 0.1, intensity: 1.15 },
    moons: [
      { id: 'moon', name: 'Moon', radius: 0.3, distance: 2.5, periodDays: 27.322, phase: 2.2, frame: 'ecliptic', inclination: 5.14, map: 'moon', normal: 'moonNormal' },
    ],
  },
  {
    id: 'mars',
    name: 'Mars',
    radius: 0.82,
    orbitRadius: 27.5,
    color: '#e07a52',
    pole: [317.68, 52.89],
    spinHours: 24.62,
    look: { map: 'mars', normal: 'marsNormal', normalStrength: 1.0, lunar: 0.2, limb: 0, rim: [0.3, 0.15, 0.09], terminator: 0.06 },
    atmosphere: { colour: [0.95, 0.55, 0.36], thickness: 0.07, intensity: 0.4 },
    moons: [
      { id: 'phobos', name: 'Phobos', radius: 0.12, distance: 1.3, periodDays: 0.3189, phase: 0.6, map: 'phobos', irregular: 11 },
      { id: 'deimos', name: 'Deimos', radius: 0.09, distance: 1.75, periodDays: 1.2624, phase: 3.9, map: 'deimos', irregular: 23 },
    ],
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    radius: 3.7,
    orbitRadius: 47,
    color: '#d9b791',
    pole: [268.06, 64.5],
    spinHours: 9.93,
    look: { map: 'jupiter', lunar: 0, limb: 0.6, rim: [0.22, 0.17, 0.12], terminator: 0.09, wobble: 0.0022 },
    atmosphere: { colour: [0.82, 0.7, 0.58], thickness: 0.045, intensity: 0.5 },
    moons: [
      { id: 'io', name: 'Io', radius: 0.34, distance: 5.1, periodDays: 1.769, phase: 0.3, map: 'io' },
      { id: 'europa', name: 'Europa', radius: 0.3, distance: 6.0, periodDays: 3.551, phase: 2.4, map: 'europa' },
      { id: 'ganymede', name: 'Ganymede', radius: 0.48, distance: 7.2, periodDays: 7.155, phase: 4.1, map: 'ganymede' },
      { id: 'callisto', name: 'Callisto', radius: 0.44, distance: 8.6, periodDays: 16.689, phase: 5.5, map: 'callisto' },
    ],
  },
  {
    id: 'saturn',
    name: 'Saturn',
    radius: 3.25,
    orbitRadius: 69,
    color: '#e6d09c',
    pole: [40.59, 83.54],
    spinHours: 10.66,
    look: { map: 'saturn', lunar: 0, limb: 0.55, rim: [0.2, 0.17, 0.1], terminator: 0.09, wobble: 0.0012 },
    atmosphere: { colour: [0.9, 0.8, 0.55], thickness: 0.045, intensity: 0.45 },
    // Radii in planet radii: the D-ring edge to the outer A ring.
    rings: { map: 'saturnRing', inner: 66900 / 60268, outer: 140500 / 60268, opacity: 1, brightness: 1.2 },
    moons: [
      { id: 'enceladus', name: 'Enceladus', radius: 0.2, distance: 8.3, periodDays: 1.37, phase: 1.2, map: 'enceladus' },
      { id: 'rhea', name: 'Rhea', radius: 0.27, distance: 9.4, periodDays: 4.518, phase: 3.3, map: 'rhea' },
      { id: 'titan', name: 'Titan', radius: 0.52, distance: 10.8, periodDays: 15.945, phase: 0.9, map: 'titan', haze: [0.95, 0.62, 0.2] },
      { id: 'iapetus', name: 'Iapetus', radius: 0.26, distance: 12.2, periodDays: 79.32, phase: 5.0, inclination: 15, map: 'iapetus' },
    ],
  },
  {
    id: 'uranus',
    name: 'Uranus',
    radius: 2.2,
    orbitRadius: 90,
    color: '#9fe3e6',
    pole: [257.31, -15.18],
    spinHours: -17.24,
    look: { map: 'uranus', lunar: 0, limb: 0.5, rim: [0.16, 0.42, 0.48], terminator: 0.11, wobble: 0.001 },
    atmosphere: { colour: [0.45, 0.88, 0.95], thickness: 0.07, intensity: 0.65 },
    rings: { map: 'uranusRing', inner: 40000 / 25559, outer: 52000 / 25559, opacity: 0.55, brightness: 0.55 },
    moons: [
      { id: 'titania', name: 'Titania', radius: 0.24, distance: 5.4, periodDays: 8.706, phase: 1.9, map: 'titania' },
      { id: 'oberon', name: 'Oberon', radius: 0.23, distance: 6.4, periodDays: 13.463, phase: 4.4, map: 'oberon' },
    ],
  },
  {
    id: 'neptune',
    name: 'Neptune',
    radius: 2.15,
    orbitRadius: 108,
    color: '#6488f5',
    pole: [299.36, 43.46],
    spinHours: 16.11,
    look: { map: 'neptune', lunar: 0, limb: 0.5, rim: [0.12, 0.26, 0.75], terminator: 0.11, wobble: 0.0025 },
    atmosphere: { colour: [0.24, 0.45, 1.0], thickness: 0.07, intensity: 0.85 },
    moons: [
      // An inclination above 90° makes Triton's orbit retrograde.
      { id: 'triton', name: 'Triton', radius: 0.36, distance: 4.0, periodDays: 5.877, phase: 2.8, inclination: 157, map: 'triton' },
    ],
  },
];

export const BODY_IDS = [SUN.id, ...PLANETS.map((planet) => planet.id)];

export const MOONS = PLANETS.flatMap((planet) => planet.moons.map((moon) => ({ ...moon, parentId: planet.id })));

const VISUALS = new Map([SUN, ...PLANETS, ...MOONS].map((body) => [body.id, body]));
export const visualFor = (id) => VISUALS.get(id) ?? null;

/** Radius of everything that should be framed when the camera focuses a body. */
export const frameRadius = (body) => body.radius * (body.rings ? 1 + (body.rings.outer - 1) * 0.72 : 1);
