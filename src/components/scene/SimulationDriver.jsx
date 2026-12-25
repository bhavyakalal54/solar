import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { simulation } from '../../simulation/instance.js';
import { actions, simulationStore } from '../../store/simulationStore.js';

/** Advances simulated time once per frame, before anything reads positions. */
export default function SimulationDriver() {
  const published = useRef(0);

  useFrame((_, delta) => {
    const { playing, speeds, speedIndex } = simulationStore.get();
    if (playing && simulation.advance(Math.min(delta, 0.1), speeds[speedIndex].daysPerSecond)) {
      simulationStore.set({ playing: false });
      actions.notify('Reached the limit of the supported dates (1800 to 2050).');
    }
    // The interface only needs the date a few times a second.
    const now = performance.now();
    if (now - published.current > 200) {
      published.current = now;
      simulationStore.set({ dateMs: simulation.ms });
    }
  }, -3);

  return null;
}
