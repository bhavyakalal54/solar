import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { createPointsMaterial, toGeometry } from '../../three/factories.js';
import { starData } from '../../utils/geometryData.js';
import { useDispose } from './useDispose.js';

export default function Starfield({ count }) {
  const points = useRef();
  const geometry = useMemo(() => toGeometry(starData(count, 1400)), [count]);
  const material = useMemo(() => createPointsMaterial(1), []);
  useDispose(geometry);
  useDispose(material);

  useFrame(({ camera, clock, gl }) => {
    points.current.position.copy(camera.position); // the stars stay infinitely far away
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points ref={points} geometry={geometry} material={material} frustumCulled={false} renderOrder={-2} />
  );
}
