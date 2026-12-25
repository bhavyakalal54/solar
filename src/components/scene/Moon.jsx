import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { SphereGeometry } from 'three';
import { visualFor } from '../../data/planets.js';
import { simulation } from '../../simulation/instance.js';
import { simulationStore, useStore } from '../../store/simulationStore.js';
import { createBodyMaterial } from '../../three/factories.js';
import { roughen } from '../../utils/geometryData.js';
import Atmosphere from './Atmosphere.jsx';
import HitTarget from './HitTarget.jsx';
import { useBodyTextures } from './useBodyTextures.js';
import { useDispose } from './useDispose.js';

export default function Moon({ moon, segments }) {
  const group = useRef();
  const body = simulation.get(moon.id);
  const parentSelected = useStore((state) => state.selectedId === moon.parentId);

  const material = useMemo(
    () =>
      createBodyMaterial({
        map: moon.map,
        normal: moon.normal,
        lunar: 0.6,
        terminator: 0.02,
        rim: moon.haze?.map((channel) => channel * 0.5),
      }),
    [moon],
  );
  const geometry = useMemo(() => {
    const sphere = new SphereGeometry(moon.radius, segments, Math.round(segments * 0.75));
    if (moon.irregular) {
      roughen(sphere.attributes.position.array, moon.irregular);
      sphere.computeVertexNormals();
    }
    return sphere;
  }, [moon, segments]);
  const haze = useMemo(
    () => moon.haze && { colour: moon.haze, thickness: 0.16, intensity: 0.8 },
    [moon],
  );

  useDispose(material);
  useDispose(geometry);
  useBodyTextures(material, moon);

  useFrame(() => {
    group.current.position.fromArray(body.position);
    group.current.quaternion.fromArray(body.quaternion);
    // The parent planet can eclipse its moon.
    const occluders = material.uniforms.uOccluders.value;
    occluders.set(simulation.get(moon.parentId).position, 0);
    occluders[3] = visualFor(moon.parentId).radius;
    material.uniforms.uHighlight.value = simulationStore.get().hoveredId === moon.id ? 0.8 : 0;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={material} />
      {haze && <Atmosphere bodyId={moon.id} radius={moon.radius} atmosphere={haze} segments={40} />}
      {/* Far-off moons keep a small target so they do not steal their planet's clicks. */}
      <HitTarget id={moon.id} radius={moon.radius} reach={parentSelected ? 0.012 : 0} />
    </group>
  );
}
