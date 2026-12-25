import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { simulation } from '../../simulation/instance.js';
import { createRingMaterial, toGeometry } from '../../three/factories.js';
import { textureStore } from '../../three/textureStore.js';
import { ringData } from '../../utils/geometryData.js';
import { quatRotate } from '../../utils/vector.js';
import { useDispose } from './useDispose.js';

/** Rings lie in the planet's equatorial plane, so they sit inside its tilt group. */
export default function PlanetRings({ planet }) {
  const geometry = useMemo(
    () => toGeometry(ringData(planet.radius * planet.rings.inner, planet.radius * planet.rings.outer)),
    [planet],
  );
  const material = useMemo(() => createRingMaterial(planet.radius, planet.rings), [planet]);
  useDispose(geometry);
  useDispose(material);

  useEffect(
    () =>
      textureStore.bind(planet.rings.map, (texture) => {
        material.uniforms.uMap.value = texture;
      }),
    [material, planet],
  );

  useFrame(() => {
    const body = simulation.get(planet.id);
    material.uniforms.uCentre.value = body.position;
    material.uniforms.uAxis.value = quatRotate(body.tilt, [0, 1, 0]);
  });

  return <mesh geometry={geometry} material={material} renderOrder={2} />;
}
