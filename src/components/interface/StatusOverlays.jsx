import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Square } from 'lucide-react';
import { useEffect } from 'react';
import { visualFor } from '../../data/planets.js';
import { actions, simulationStore, useStore } from '../../store/simulationStore.js';

const chip = 'glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-xs';

/** Short messages, the tour indicator and the way back from a hidden interface. */
export default function StatusOverlays() {
  const notice = useStore((state) => state.notice);
  const touring = useStore((state) => state.touring);
  const selectedId = useStore((state) => state.selectedId);
  const uiHidden = useStore((state) => state.uiHidden);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => simulationStore.set({ notice: null }), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex flex-col items-center gap-2 px-3">
      <AnimatePresence>
        {touring && !uiHidden && (
          <motion.button
            key="tour"
            type="button"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onClick={actions.toggleTour}
            className={chip}
          >
            Guided tour{selectedId ? `: ${visualFor(selectedId).name}` : ''}
            <Square size={11} fill="currentColor" aria-hidden="true" />
            <span className="sr-only">Stop the tour</span>
          </motion.button>
        )}
        {notice && (
          <motion.p
            key={notice.id}
            role="status"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={chip}
          >
            {notice.message}
          </motion.p>
        )}
        {uiHidden && (
          <motion.button
            key="show"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            onClick={() => actions.toggle('uiHidden')}
            className={`${chip} self-end`}
          >
            <Eye size={14} aria-hidden="true" />
            Show interface (H)
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
