import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { actions, useStore } from '../../store/simulationStore.js';

export default function LoadingScreen() {
  const started = useStore((state) => state.started);
  const ready = useStore((state) => state.ready);
  const { loaded, total, failed } = useStore((state) => state.progress);
  const percent = Math.round((loaded / total) * 100);

  useEffect(() => {
    if (!ready) return undefined;
    // Stay a little longer if there is a problem to read about.
    const timer = setTimeout(actions.begin, failed.length ? 3500 : 700);
    return () => clearTimeout(timer);
  }, [ready, failed.length]);

  let status = 'Preparing the scene';
  if (loaded > 0) status = `Loading surface maps ${loaded} of ${total}`;
  if (ready) status = 'Ready';

  return (
    <AnimatePresence>
      {!started && (
        <motion.div
          initial={false}
          exit={{ opacity: 0, transition: { duration: 1.2 } }}
          className="absolute inset-0 z-50 grid place-items-center bg-space px-6 text-center"
        >
          <div className="flex flex-col items-center">
            <div className="loader" aria-hidden="true">
              <span />
            </div>
            <h1 className="mt-8 font-display text-2xl font-light tracking-[0.45em]">SOLARIS 3D</h1>
            <p className="mt-2 text-sm text-muted">Explore Beyond Imagination.</p>
            <div
              role="progressbar"
              aria-label="Loading"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-8 h-px w-64 bg-white/10"
            >
              <div className="h-px bg-accent transition-all duration-300" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-3 text-xs text-muted" aria-live="polite">
              {status}
            </p>
            {failed.length > 0 && (
              <p role="alert" className="mt-4 max-w-xs text-xs text-sun">
                {failed.length} image{failed.length > 1 ? 's' : ''} could not be loaded ({failed.join(', ')}). Painted
                stand-ins are being used.
              </p>
            )}
            <p className="mt-8 max-w-xs text-xs leading-relaxed text-muted/80">
              Eight planets, their major moons and one very large star. Drag to look around, scroll or pinch to travel.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
