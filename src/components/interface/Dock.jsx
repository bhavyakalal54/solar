import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { useStore } from '../../store/simulationStore.js';
import { SHORT_QUERY } from '../../utils/layout.js';
import { IconButton } from '../ui/Button.jsx';
import GlassPanel from '../ui/GlassPanel.jsx';
import PlanetSelector from './PlanetSelector.jsx';
import { TransportControls, ViewControls } from './SimulationControls.jsx';
import Timeline from './Timeline.jsx';

/** Bottom bar: time and view controls above the planet selector (beside it on short screens). */
export default function Dock() {
  const uiHidden = useStore((state) => state.uiHidden);
  const short = useMediaQuery(SHORT_QUERY);
  const wide = useMediaQuery('(min-width: 1120px)') && !short;
  const [expanded, setExpanded] = useState(false);
  const bar = 'pointer-events-auto flex items-center rounded-full px-1.5 py-1';

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] transition-opacity ${uiHidden ? 'invisible opacity-0' : ''}`}
    >
      {wide ? (
        <div className="flex gap-2">
          <GlassPanel className={bar}>
            <TransportControls />
          </GlassPanel>
          <GlassPanel className={`${bar} px-4`}>
            <Timeline />
          </GlassPanel>
          <GlassPanel className={bar}>
            <ViewControls />
          </GlassPanel>
        </div>
      ) : (
        <AnimatePresence>
          {expanded && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              <GlassPanel className="glass-solid pointer-events-auto flex max-w-[22rem] flex-col items-center gap-3 rounded-2xl p-3">
                <Timeline />
                <ViewControls />
              </GlassPanel>
            </motion.div>
          )}
        </AnimatePresence>
      )}
      {/* `contents` lets the two children stack in the column above on taller screens. */}
      <div className={short ? 'flex max-w-full items-center gap-2' : 'contents'}>
        {!wide && (
          <GlassPanel className={`${bar} shrink-0`}>
            <TransportControls compact={short} />
            <IconButton
              label={expanded ? 'Fewer controls' : 'More controls'}
              icon={SlidersHorizontal}
              active={expanded}
              onClick={() => setExpanded(!expanded)}
            />
          </GlassPanel>
        )}
        <PlanetSelector compact={short} />
      </div>
    </div>
  );
}
