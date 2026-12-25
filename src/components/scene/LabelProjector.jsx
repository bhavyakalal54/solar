import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { Vector3 } from 'three';
import { PLANETS, SUN, visualFor } from '../../data/planets.js';
import { simulation } from '../../simulation/instance.js';
import { simulationStore } from '../../store/simulationStore.js';
import { DEG } from '../../utils/constants.js';
import { dot, length, scale, sub } from '../../utils/vector.js';
import { labelNodes } from './labelNodes.js';

const BLOCKERS = [SUN, ...PLANETS];

/** True if the Sun or a planet sits between the eye and the point. */
function isHidden(eye, point, id) {
  const line = sub(point, eye);
  const distance = length(line);
  const direction = scale(line, 1 / distance);
  return BLOCKERS.some((blocker) => {
    if (blocker.id === id) return false;
    const toCentre = sub(simulation.get(blocker.id).position, eye);
    const along = dot(toCentre, direction);
    if (along <= 0 || along >= distance) return false;
    return length(sub(toCentre, scale(direction, along))) < blocker.radius;
  });
}

export default function LabelProjector() {
  const point = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }) => {
    const { showLabels, showMoons, hoveredId, selectedId, uiHidden } = simulationStore.get();
    const pixelsPerUnit = size.height / (2 * Math.tan((camera.fov * DEG) / 2));
    const eye = camera.position.toArray();
    camera.updateMatrixWorld();

    for (const [id, node] of labelNodes) {
      const visual = visualFor(id);
      const hovered = hoveredId === id;
      const wanted = hovered || (showLabels && (!visual.parentId || selectedId === visual.parentId));
      let visible = !uiHidden && wanted && (showMoons || !visual.parentId);

      if (visible) {
        const position = simulation.get(id).position;
        point.fromArray(position);
        const radius = (visual.radius * pixelsPerUnit) / camera.position.distanceTo(point);
        point.project(camera);
        visible =
          point.z < 1 &&
          // Stop short of the edges, where a label would be cut in half.
          Math.abs(point.x) < 0.92 &&
          Math.abs(point.y) < 0.95 &&
          (hovered || radius < size.height * 0.15) &&
          !isHidden(eye, position, id);
        if (visible) {
          const x = (point.x * 0.5 + 0.5) * size.width;
          const y = (0.5 - point.y * 0.5) * size.height - radius - 6;
          node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
      node.style.visibility = visible ? 'visible' : 'hidden';
    }
  });

  return null;
}
