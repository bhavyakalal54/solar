import { BODY_IDS, MOONS, visualFor } from '../../data/planets.js';
import { actions } from '../../store/simulationStore.js';
import { labelNodes } from './labelNodes.js';

const IDS = [...BODY_IDS, ...MOONS.map((moon) => moon.id)];

/** Labels are ordinary DOM elements, so they stay crisp at any resolution. */
export default function BodyLabels() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {IDS.map((id) => (
        <button
          key={id}
          type="button"
          tabIndex={-1}
          className="body-label"
          onClick={() => actions.select(id)}
          ref={(node) => {
            labelNodes.set(id, node);
            return () => labelNodes.delete(id);
          }}
        >
          {visualFor(id).name}
        </button>
      ))}
    </div>
  );
}
