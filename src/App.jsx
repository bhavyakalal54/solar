import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Suspense, lazy, useMemo } from 'react';
import AboutPanel from './components/interface/AboutPanel.jsx';
import Dock from './components/interface/Dock.jsx';
import MissionsPanel from './components/interface/MissionsPanel.jsx';
import PlanetInfoPanel from './components/interface/PlanetInfoPanel.jsx';
import SettingsPanel from './components/interface/SettingsPanel.jsx';
import StatusOverlays from './components/interface/StatusOverlays.jsx';
import Hero from './components/layout/Hero.jsx';
import LoadingScreen from './components/layout/LoadingScreen.jsx';
import Navbar from './components/layout/Navbar.jsx';
import BodyLabels from './components/scene/BodyLabels.jsx';
import SceneBoundary from './components/scene/SceneBoundary.jsx';
import { useCatalog } from './hooks/useCatalog.js';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import { useStore } from './store/simulationStore.js';
import { hasWebGL2 } from './utils/device.js';

// three.js is large, so the scene is fetched after the loading screen appears.
const SolarSystemCanvas = lazy(() => import('./components/scene/SolarSystemCanvas.jsx'));

function Problem({ title, detail }) {
  return (
    <main className="grid h-dvh place-items-center bg-space px-6 text-center">
      <div className="max-w-md">
        <h1 className="font-display text-2xl font-light">{title}</h1>
        <p className="mt-3 text-sm text-muted">{detail}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full border border-white/20 px-5 py-2 text-sm"
        >
          Reload
        </button>
      </div>
    </main>
  );
}

export default function App() {
  const catalog = useCatalog();
  const supported = useMemo(() => hasWebGL2(), []);
  const panel = useStore((state) => state.panel);
  const reducedMotion = useStore((state) => state.reducedMotion);
  useKeyboardShortcuts();

  if (!supported) {
    return (
      <Problem
        title="This device cannot show the 3D view"
        detail="SOLARIS 3D needs WebGL 2. Try a current version of Chrome, Edge, Firefox or Safari with hardware acceleration switched on."
      />
    );
  }

  return (
    <SceneBoundary
      fallback={(error) => (
        <Problem title="The 3D scene stopped" detail={error.message || 'Something went wrong while drawing.'} />
      )}
    >
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
        <main className="relative h-dvh w-full overflow-hidden">
          <div className="absolute inset-0">
            <Suspense fallback={null}>
              <SolarSystemCanvas />
            </Suspense>
          </div>
          <BodyLabels />
          <Navbar />
          <Hero />
          <PlanetInfoPanel catalog={catalog} />
          <Dock />
          <StatusOverlays />
          <AnimatePresence>
            {panel === 'settings' && <SettingsPanel key="settings" />}
            {panel === 'missions' && <MissionsPanel key="missions" catalog={catalog} />}
            {panel === 'about' && <AboutPanel key="about" catalog={catalog} />}
          </AnimatePresence>
          <LoadingScreen />
        </main>
      </MotionConfig>
    </SceneBoundary>
  );
}
