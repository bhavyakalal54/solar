import { actions } from '../../store/simulationStore.js';
import Drawer from '../ui/Drawer.jsx';

const heading = 'mt-6 mb-2 text-[10px] font-semibold tracking-[0.22em] text-muted uppercase';

export default function AboutPanel({ catalog }) {
  const source = {
    api: 'Planet data is coming from the SOLARIS 3D API.',
    bundled: 'The API is unreachable, so a bundled read-only copy of the data is in use.',
    loading: 'Contacting the data service.',
  }[catalog.source];

  return (
    <Drawer title="About" onClose={actions.closePanel}>
      <p className="text-[13px] leading-relaxed text-ink/80">
        SOLARIS 3D is an interactive journey through the Solar System: the Sun, eight planets, their larger moons and the
        asteroid belt.
      </p>

      <h3 className={heading}>Not to scale</h3>
      <p className="text-[13px] leading-relaxed text-ink/80">
        Sizes and distances are compressed so everything fits on screen. At true scale, with Earth drawn as it is here,
        the Sun would be about 20 times wider than shown and Neptune some 7,000 times farther out than its orbit here.
        Moon distances, moon speeds and axial spin are also adjusted for viewing.
      </p>

      <h3 className={heading}>Positions and dates</h3>
      <p className="text-[13px] leading-relaxed text-ink/80">
        Planets follow JPL’s approximate Keplerian elements, valid from 1800 to 2050. They are good to a fraction of a
        degree for viewing, not for navigation or observation planning.
      </p>

      <h3 className={heading}>Imagery</h3>
      <p className="text-[13px] leading-relaxed text-ink/80">
        The bundled surface maps are original artwork generated for this project from approximate geography and
        published descriptions. They are illustrations, not spacecraft photographs. The Sun, atmospheres and rings are
        drawn live by shaders.
      </p>

      <h3 className={heading}>Data sources</h3>
      <ul className="space-y-1.5 text-[13px]">
        {catalog.meta.sources.map((item) => (
          <li key={item.url}>
            <a href={item.url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[11px] text-muted">
        {source} Data retrieved {catalog.meta.retrieved}. Version {catalog.version}.
      </p>
    </Drawer>
  );
}
