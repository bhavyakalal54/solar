import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { simulation } from '../../simulation/instance.js';
import { simulationStore } from '../../store/simulationStore.js';
import { createBodyMaterial } from '../../three/factories.js';
import { quatRotate } from '../../utils/vector.js';
import Atmosphere from './Atmosphere.jsx';
import HitTarget from './HitTarget.jsx';
import PlanetRings from './PlanetRings.jsx';
import { useBodyTextures } from './useBodyTextures.js';
import { useDispose } from './useDispose.js';

export default function Planet({ planet, segments }) {
  const group = useRef();
  const surface = useRef();
  const body = simulation.get(planet.id);
  const material = useMemo(() => createBodyMaterial(planet.look), [planet]);
  const ring = useMemo(
    () =>
      planet.rings && {
        axis: quatRotate(body.tilt, [0, 1, 0]),
        range: [planet.radius * planet.rings.inner, planet.radius * planet.rings.outer],
      },
    [planet, body],
  );
  useDispose(material);
  useBodyTextures(material, planet);

  useFrame(() => {
    group.current.position.fromArray(body.position);
    surface.current.rotation.y = body.spin;

    const { uniforms } = material;
    const { hoveredId, showMoons } = simulationStore.get();
    uniforms.uHighlight.value = hoveredId === planet.id ? 0.6 : 0;

    // Up to four moons can cast shadows on their planet.
    const occluders = uniforms.uOccluders.value;
    occluders.fill(0);
    if (showMoons) {
      planet.moons.slice(0, 4).forEach((moon, i) => {
        occluders.set(simulation.get(moon.id).position, i * 4);
        occluders[i * 4 + 3] = moon.radius;
      });
    }

    if (planet.look.earth) {
      uniforms.uCloudShift.value = body.spin * 0.035; // clouds drift over the surface
      return;
    }
    uniforms.uTime.value = body.spin * 9;
    uniforms.uShift.value = body.spin * (planet.look.drift ?? 0);
    if (ring) {
      uniforms.uCentre.value = body.position;
      uniforms.uRingAxis.value = ring.axis;
      uniforms.uRingRange.value = ring.range;
    }
  });

  return (
    <group ref={group}>
      <group quaternion={body.tilt}>
        <mesh ref={surface} material={material}>
          <sphereGeometry args={[planet.radius, segments, segments]} />
        </mesh>
        {planet.rings && <PlanetRings planet={planet} />}
      </group>
      {planet.atmosphere && (
        <Atmosphere bodyId={planet.id} radius={planet.radius} atmosphere={planet.atmosphere} segments={segments} />
      )}
      <HitTarget id={planet.id} radius={planet.radius} />
    </group>
  );
}
