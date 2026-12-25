import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import { actions } from '../../store/simulationStore.js';
import { CLICK_SLOP_PX } from '../../utils/constants.js';

/**
 * Invisible sphere that receives hover and click for a body. It grows with
 * distance so that a far-off planet is still easy to hit with a finger.
 */
export default function HitTarget({ id, radius, reach = 0.017 }) {
  const mesh = useRef();
  const world = useMemo(() => new Vector3(), []);

  useFrame(({ camera }) => {
    const distance = camera.position.distanceTo(mesh.current.getWorldPosition(world));
    mesh.current.scale.setScalar(Math.max(radius * 1.15, distance * reach));
  });

  useEffect(
    () => () => {
      actions.unhover(id);
      document.body.style.cursor = '';
    },
    [id],
  );

  return (
    <mesh
      ref={mesh}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= CLICK_SLOP_PX) actions.select(id);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        actions.hover(id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        actions.unhover(id);
        document.body.style.cursor = '';
      }}
    >
      <sphereGeometry args={[1, 16, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}
