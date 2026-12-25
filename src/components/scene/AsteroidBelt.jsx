import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, DodecahedronGeometry, MeshStandardMaterial, Object3D } from 'three';
import { simulation } from '../../simulation/instance.js';
import { createPointsMaterial, toGeometry } from '../../three/factories.js';
import { ASTEROID_BELT, DAY_MS, TAU } from '../../utils/constants.js';
import { asteroidData, beltPoints } from '../../utils/geometryData.js';
import { useDispose } from './useDispose.js';

// Three instanced groups turning at slightly different rates.
const RATES = [0.9, 1, 1.12];

export default function AsteroidBelt({ count }) {
  const belts = useRef([]);
  const meshes = useRef([]);
  const geometry = useMemo(() => new DodecahedronGeometry(1, 0), []);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: '#948a80', roughness: 1, metalness: 0, flatShading: true }),
    [],
  );
  const dustMaterial = useMemo(() => createPointsMaterial(0), []);
  const groups = useMemo(
    () => RATES.map((_, i) => asteroidData(Math.round(count / RATES.length), ASTEROID_BELT, 11 + i * 31)),
    [count],
  );
  const dust = useMemo(() => groups.map((rocks) => toGeometry(beltPoints(rocks))), [groups]);
  useDispose(geometry);
  useDispose(material);
  useDispose(dustMaterial);
  useEffect(() => () => dust.forEach((points) => points.dispose()), [dust]);

  useLayoutEffect(() => {
    const placer = new Object3D();
    const tint = new Color();
    groups.forEach((rocks, group) => {
      const mesh = meshes.current[group];
      rocks.forEach((rock, i) => {
        placer.position.fromArray(rock.position);
        placer.rotation.set(...rock.rotation);
        placer.scale.fromArray(rock.stretch).multiplyScalar(rock.scale);
        placer.updateMatrix();
        mesh.setMatrixAt(i, placer.matrix);
        mesh.setColorAt(i, tint.setScalar(rock.shade));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    });
  }, [groups]);

  useFrame(({ gl }) => {
    const days = simulation.ms / DAY_MS;
    belts.current.forEach((belt, i) => {
      if (belt) belt.rotation.y = ((days / (ASTEROID_BELT.periodDays * RATES[i])) % 1) * TAU;
    });
    dustMaterial.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return groups.map((rocks, i) => (
    <group
      key={`${count}-${RATES[i]}`}
      ref={(belt) => {
        belts.current[i] = belt;
      }}
    >
      <instancedMesh
        ref={(mesh) => {
          meshes.current[i] = mesh;
        }}
        args={[geometry, material, rocks.length]}
      />
      <points geometry={dust[i]} material={dustMaterial} />
    </group>
  ));
}
