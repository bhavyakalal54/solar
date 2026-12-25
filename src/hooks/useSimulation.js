import { actions, useStore } from '../store/simulationStore.js';

/** Time controls: play state, speed and simulated date. */
export function useSimulation() {
  const playing = useStore((state) => state.playing);
  const speeds = useStore((state) => state.speeds);
  const speedIndex = useStore((state) => state.speedIndex);
  const dateMs = useStore((state) => state.dateMs);

  return {
    playing,
    speeds,
    speedIndex,
    speed: speeds[speedIndex],
    dateMs,
    togglePlay: actions.togglePlay,
    setSpeedIndex: actions.setSpeedIndex,
    setDate: actions.setDate,
    reset: actions.resetSimulation,
  };
}
