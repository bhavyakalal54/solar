import { BODY_IDS } from '../../data/planets.js';
import { actions } from '../../store/simulationStore.js';
import { assetUrl } from '../../utils/assets.js';
import Drawer from '../ui/Drawer.jsx';

export default function MissionsPanel({ catalog }) {
  return (
    <Drawer title="Missions" onClose={actions.closePanel}>
      <p className="mb-4 text-[13px] text-muted">Spacecraft that have changed what we know. Choose a world to fly there.</p>
      {BODY_IDS.map((id) => {
        const body = catalog.bodies[id];
        if (!body?.missions?.length) return null;
        return (
          <section key={id} className="border-t border-white/10 py-3">
            <button
              type="button"
              onClick={() => actions.select(id)}
              className="flex w-full items-center gap-3 rounded-lg text-left hover:text-accent"
            >
              <img src={assetUrl(`icons/${id}.webp`)} alt="" className="size-8" />
              <span className="flex-1 font-display text-base">{body.name}</span>
              <span className="text-xs text-muted">Fly there</span>
            </button>
            <ul className="mt-2 space-y-2 pl-11">
              {body.missions.map((mission) => (
                <li key={mission.name} className="text-[12.5px]">
                  <span className="font-medium">{mission.name}</span> <span className="text-muted">({mission.agency})</span>
                  <span className="block text-[11.5px] text-muted">{mission.note}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Drawer>
  );
}
