// Turns the plain shader and vertex-data modules into three.js objects.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three';
import { atmosphereShader } from './shaders/atmosphere.js';
import { earthShader } from './shaders/earth.js';
import { planetShader } from './shaders/planet.js';
import { ringShader } from './shaders/ring.js';
import { orbitShader, pointsShader } from './shaders/space.js';
import { coronaShader, prominenceShader, sunSurfaceShader } from './shaders/sun.js';

const ITEM_SIZE = { position: 3, normal: 3, uv: 2, aColor: 3, aSize: 1, aPhase: 1, aAnomaly: 1 };

export function toGeometry({ index, ...attributes }) {
  const geometry = new BufferGeometry();
  for (const [name, array] of Object.entries(attributes)) {
    geometry.setAttribute(name, new BufferAttribute(array, ITEM_SIZE[name]));
  }
  if (index) geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

const material = (shader, uniforms, options) =>
  new ShaderMaterial({ vertexShader: shader.vertexShader, fragmentShader: shader.fragmentShader, uniforms, ...options });

const glow = { transparent: true, depthWrite: false, blending: AdditiveBlending };

export const createBodyMaterial = (look) =>
  look.earth ? material(earthShader, earthShader.uniforms()) : material(planetShader, planetShader.uniforms(look));

export const createAtmosphereMaterial = (radius, atmosphere) =>
  material(atmosphereShader, atmosphereShader.uniforms(radius, atmosphere), { ...glow, side: BackSide });

export const createRingMaterial = (planetRadius, rings) =>
  material(ringShader, ringShader.uniforms(planetRadius, rings), {
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });

export const createSunMaterial = () => material(sunSurfaceShader, sunSurfaceShader.uniforms());
export const createCoronaMaterial = (radius) => material(coronaShader, coronaShader.uniforms(radius), glow);
export const createProminenceMaterial = () =>
  material(prominenceShader, prominenceShader.uniforms(), { ...glow, side: DoubleSide });

export const createPointsMaterial = (twinkle) => material(pointsShader, pointsShader.uniforms(twinkle), glow);

export const createOrbitMaterial = (colour) =>
  material(orbitShader, orbitShader.uniforms(new Color(colour).toArray()), { transparent: true, depthWrite: false });
