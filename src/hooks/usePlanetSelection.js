import { actions, useStore } from '../store/simulationStore.js';

export function usePlanetSelection() {
  const selectedId = useStore((state) => state.selectedId);

  return {
    selectedId,
    select: actions.select,
    next: () => actions.step(1),
    previous: () => actions.step(-1),
    close: actions.closeInfo,
  };
}
