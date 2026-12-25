import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { simulation } from '../../simulation/instance.js';
import { createAtmosphereMaterial } from '../../three/factories.js';
import { useDispose } from './useDispose.js';

export default function Atmosphere({ bodyId, radius, atmosphere, segments = 64 }) {
  const material = useMemo(() => createAtmosphereMaterial(radius, atmosphere), [radius, atmosphere]);
  useDispose(material);

  // Read from the simulation, not from the scene graph: the parent group is only
  // moved later in the frame, and a centre one frame old shows as a double edge.
  useFrame(() => {
    material.uniforms.uCentre.value = simulation.get(bodyId).position;
  });

  return (
    <mesh material={material} renderOrder={3}>
      <sphereGeometry args={[radius * (1 + atmosphere.thickness), segments, segments]} />
    </mesh>
  );
}
