import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { LineLoop } from 'three';
import { director, simulation } from '../../simulation/instance.js';
import { simulationStore } from '../../store/simulationStore.js';
import { createOrbitMaterial, toGeometry } from '../../three/factories.js';
import { DAY_MS, TAU } from '../../utils/constants.js';
import { orbitData } from '../../utils/geometryData.js';

// Orbits change shape very slowly; redraw only after a large jump in time.
const REDRAW_AFTER_MS = 20 * 365.25 * DAY_MS;

export default function OrbitPath({ planet }) {
  const drawnFor = useRef(simulation.ms);
  const line = useMemo(() => {
    const loop = new LineLoop(toGeometry(orbitData(planet, simulation.ms)), createOrbitMaterial(planet.color));
    loop.frustumCulled = false;
    return loop;
  }, [planet]);

  useEffect(
    () => () => {
      line.geometry.dispose();
      line.material.dispose();
    },
    [line],
  );

  useFrame(() => {
    const { showOrbits, selectedId, hoveredId } = simulationStore.get();
    line.visible = showOrbits;
    if (!showOrbits) return;

    if (Math.abs(simulation.ms - drawnFor.current) > REDRAW_AFTER_MS) {
      drawnFor.current = simulation.ms;
      const attribute = line.geometry.attributes.position;
      attribute.array.set(orbitData(planet, simulation.ms).position);
      attribute.needsUpdate = true;
    }

    const body = simulation.get(planet.id);
    const { uniforms } = line.material;
    uniforms.uHead.value = (body.anomaly / TAU + 1) % 1;
    uniforms.uHighlight.value = selectedId === planet.id || hoveredId === planet.id ? 1 : 0;
    uniforms.uPlanet.value = body.position;
    uniforms.uClear.value = director.destinationId === planet.id ? planet.radius : 0;
  });

  return <primitive object={line} />;
}
