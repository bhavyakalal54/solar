import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { BODY_IDS, visualFor } from '../../data/planets.js';
import { usePlanetSelection } from '../../hooks/usePlanetSelection.js';
import { assetUrl } from '../../utils/assets.js';

/** `compact` drops the names and tightens up, for screens with little height. */
export default function PlanetSelector({ compact = false }) {
  const { selectedId, select } = usePlanetSelection();
  const list = useRef();

  // Keep the active planet in view when the strip scrolls on small screens.
  useEffect(() => {
    const active = list.current?.querySelector('[aria-current="true"]');
    active?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  return (
    <nav aria-label="Planets" className={`glass pointer-events-auto max-w-full min-w-0 rounded-2xl ${compact ? 'p-1' : 'p-1.5'}`}>
      <ul ref={list} className="scrollbar-none flex gap-0.5 overflow-x-auto">
        {BODY_IDS.map((id) => {
          const active = selectedId === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => select(id)}
                aria-current={active}
                title={compact ? visualFor(id).name : undefined}
                className={`relative flex flex-col items-center gap-1 rounded-xl transition-colors ${compact ? 'size-10 justify-center' : 'w-16 py-1.5 md:w-[4.5rem]'} ${active ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                {active && (
                  <motion.span
                    layoutId="selected-body"
                    className="absolute inset-0 rounded-xl border border-accent/50 bg-accent/15"
                  />
                )}
                <img
                  src={assetUrl(`icons/${id}.webp`)}
                  alt=""
                  width="36"
                  height="36"
                  className={`relative transition-transform ${compact ? 'size-7' : 'size-8 md:size-9'} ${active ? 'scale-115' : ''}`}
                />
                <span className={compact ? 'sr-only' : 'relative text-[10.5px] leading-none'}>{visualFor(id).name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
