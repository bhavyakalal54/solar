import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BackSide } from 'three';
import { createPointsMaterial, toGeometry } from '../../three/factories.js';
import { textureStore } from '../../three/textureStore.js';
import { dustData } from '../../utils/geometryData.js';
import { useDispose } from './useDispose.js';

/** The Milky Way and nebulae on a sky sphere, plus dust motes within the system. */
export default function Nebula({ dust }) {
  const sky = useRef();
  const skyMaterial = useRef();
  const motes = useMemo(() => toGeometry(dustData(dust, 150)), [dust]);
  const moteMaterial = useMemo(() => createPointsMaterial(0), []);
  useDispose(motes);
  useDispose(moteMaterial);

  useEffect(
    () =>
      textureStore.bind('sky', (texture) => {
        const material = skyMaterial.current;
        material.map = texture;
        material.color.set('#ffffff');
        material.needsUpdate = true;
      }),
    [],
  );

  useFrame(({ camera, gl }) => {
    sky.current.position.copy(camera.position);
    moteMaterial.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <>
      <mesh ref={sky} renderOrder={-3} frustumCulled={false}>
        <sphereGeometry args={[1800, 48, 32]} />
        <meshBasicMaterial ref={skyMaterial} color="#000000" side={BackSide} depthWrite={false} />
      </mesh>
      <points geometry={motes} material={moteMaterial} frustumCulled={false} />
    </>
  );
}
