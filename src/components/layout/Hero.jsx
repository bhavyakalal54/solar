import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { actions, useStore } from '../../store/simulationStore.js';
import { SHORT_QUERY } from '../../utils/layout.js';
import { Button } from '../ui/Button.jsx';

export default function Hero() {
  const visible = useStore(
    (state) => state.started && !state.heroDismissed && !state.selectedId && !state.panel && !state.uiHidden,
  );
  const short = useMediaQuery(SHORT_QUERY);
  const placement = short
    ? 'top-14 left-5 w-[21rem]'
    : 'inset-x-5 top-18 md:inset-x-auto md:top-1/2 md:left-[5vw] md:w-[27rem] md:-translate-y-1/2';

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 1.4, duration: 0.9, ease: 'easeOut' } }}
          exit={{ opacity: 0, y: -10, transition: { duration: 0.35 } }}
          className={`hero-text pointer-events-none absolute z-20 ${placement}`}
        >
          <p className={`font-semibold tracking-[0.34em] text-accent uppercase ${short ? 'mb-1.5 text-[10px]' : 'mb-3 text-[11px]'}`}>
            Explore Beyond Imagination.
          </p>
          <h1 className={`font-display leading-[1.08] font-light uppercase ${short ? 'text-[1.55rem]' : 'text-[1.75rem] md:text-[2.9rem]'}`}>
            Explore our cosmic neighborhood
          </h1>
          <p className={`text-ink/75 ${short ? 'mt-2 text-xs' : 'mt-3 text-sm md:mt-4 md:text-base'}`}>Discover the wonders of our Solar System.</p>
          <div className={`pointer-events-auto flex flex-wrap gap-3 ${short ? 'mt-3' : 'mt-4 md:mt-7'}`}>
            <Button variant="primary" onClick={() => actions.select('earth')}>
              Start exploring
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
            <Button onClick={actions.toggleTour}>
              <Play size={15} aria-hidden="true" />
              Take the tour
            </Button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
