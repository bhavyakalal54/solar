import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { SUN } from '../../data/planets.js';
import { simulation } from '../../simulation/instance.js';
import { simulationStore } from '../../store/simulationStore.js';
import {
  createCoronaMaterial,
  createProminenceMaterial,
  createSunMaterial,
  toGeometry,
} from '../../three/factories.js';
import { prominenceData } from '../../utils/geometryData.js';
import HitTarget from './HitTarget.jsx';
import { useDispose } from './useDispose.js';

export default function Sun({ segments }) {
  const surface = useRef();
  const body = simulation.get(SUN.id);
  const photosphere = useMemo(() => createSunMaterial(), []);
  const corona = useMemo(() => createCoronaMaterial(SUN.radius), []);
  const plasma = useMemo(() => createProminenceMaterial(), []);
  const arcs = useMemo(() => toGeometry(prominenceData(SUN.radius)), []);
  useDispose(photosphere);
  useDispose(corona);
  useDispose(plasma);
  useDispose(arcs);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1) * (simulationStore.get().reducedMotion ? 0.15 : 1);
    photosphere.uniforms.uTime.value += step;
    corona.uniforms.uTime.value += step;
    plasma.uniforms.uTime.value += step;
    surface.current.rotation.y = body.spin;
  });

  return (
    <group>
      <group quaternion={body.tilt}>
        <group ref={surface}>
          <mesh material={photosphere}>
            <sphereGeometry args={[SUN.radius, segments, segments]} />
          </mesh>
          <mesh geometry={arcs} material={plasma} renderOrder={4} />
        </group>
      </group>
      <mesh material={corona} renderOrder={4} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <HitTarget id={SUN.id} radius={SUN.radius} />
    </group>
  );
}
