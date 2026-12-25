// Every image the scene uses, relative to /assets/textures/. `small` loads first;
// the full-size file replaces it when the body is looked at closely.
// `fallback` colours are used to paint a stand-in if a file fails to load.

const colour = (file, small, fallback) => ({ file, small, fallback, srgb: true });
const data = (file, small, fallback) => ({ file, small, fallback, srgb: false });
const moon = (name, fallback = ['#6f6a66', '#a29c94']) => colour(`moons/${name}.jpg`, null, fallback);

export const TEXTURES = {
  earthDay: colour('earth/day.jpg', 'earth/day_sm.jpg', ['#123a66', '#3d6b45']),
  earthNight: colour('earth/night.jpg', 'earth/night_sm.jpg', ['#000000', '#0a0702']),
  earthClouds: data('earth/clouds.jpg', 'earth/clouds_sm.jpg', ['#000000', '#303030']),
  earthNormal: data('earth/normal.jpg', 'earth/normal_sm.jpg', ['#8080ff', '#8080ff']),
  earthSpecular: data('earth/specular.jpg', null, ['#000000', '#000000']),
  mercury: colour('mercury/color.jpg', 'mercury/color_sm.jpg', ['#6d665f', '#9b9389']),
  mercuryNormal: data('mercury/normal.jpg', null, ['#8080ff', '#8080ff']),
  venus: colour('venus/clouds.jpg', 'venus/clouds_sm.jpg', ['#c79a55', '#ead6a0']),
  mars: colour('mars/color.jpg', 'mars/color_sm.jpg', ['#8c3f22', '#c9774a']),
  marsNormal: data('mars/normal.jpg', null, ['#8080ff', '#8080ff']),
  jupiter: colour('jupiter/color.jpg', 'jupiter/color_sm.jpg', ['#a57f62', '#e3d2b8']),
  saturn: colour('saturn/color.jpg', 'saturn/color_sm.jpg', ['#b49a68', '#e8d7ac']),
  saturnRing: colour('saturn/ring.png', null, ['#8d7d66', '#cbbb9c']),
  uranus: colour('uranus/color.jpg', null, ['#8fd0d6', '#b9e8ea']),
  uranusRing: colour('uranus/ring.png', null, ['#5a646e', '#8b95a0']),
  neptune: colour('neptune/color.jpg', 'neptune/color_sm.jpg', ['#2546a8', '#4f78e0']),
  moon: colour('moons/moon.jpg', 'moons/moon_sm.jpg', ['#6f6c68', '#a9a59e']),
  moonNormal: data('moons/moon_normal.jpg', null, ['#8080ff', '#8080ff']),
  io: moon('io', ['#b89a3e', '#e6d37a']),
  europa: moon('europa', ['#b6a58c', '#e8e0d0']),
  ganymede: moon('ganymede'),
  callisto: moon('callisto', ['#3f3a35', '#776e64']),
  enceladus: moon('enceladus', ['#c9d2d8', '#f2f6f8']),
  rhea: moon('rhea'),
  titan: moon('titan', ['#a9752f', '#d8a751']),
  iapetus: moon('iapetus', ['#3a3029', '#cfc8bd']),
  titania: moon('titania'),
  oberon: moon('oberon'),
  triton: moon('triton', ['#a9908a', '#ded3cd']),
  phobos: moon('phobos', ['#4f463f', '#7d7066']),
  deimos: moon('deimos', ['#5b5047', '#8d8074']),
  sky: { file: '/backgrounds/sky.jpg', small: null, fallback: ['#03040c', '#0b0d24'], srgb: true },
};

/** Path under public/assets. A leading slash means "not in the textures folder". */
export const texturePath = (file) => (file.startsWith('/') ? file.slice(1) : `textures/${file}`);

export const isRingTexture = (key) => key.endsWith('Ring');

/** Which textures a body needs, given its entry in data/planets.js. */
export function texturesFor(body) {
  if (body.look?.earth) return ['earthDay', 'earthNight', 'earthClouds', 'earthNormal', 'earthSpecular'];
  const keys = [body.look?.map ?? body.map, body.look?.normal ?? body.normal, body.rings?.map];
  return keys.filter(Boolean);
}
