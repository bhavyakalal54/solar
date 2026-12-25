import {
  Clapperboard,
  House,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen.js';
import { useSimulation } from '../../hooks/useSimulation.js';
import { actions, useStore } from '../../store/simulationStore.js';
import { IconButton } from '../ui/Button.jsx';

/** Play, pause, speed and reset. */
export function TransportControls({ compact = false }) {
  const { playing, speed, speeds, speedIndex, togglePlay, setSpeedIndex, reset } = useSimulation();

  return (
    <div className="flex items-center gap-0.5">
      <IconButton label={playing ? 'Pause' : 'Play'} icon={playing ? Pause : Play} onClick={togglePlay} />
      <IconButton label="Slower" icon={Minus} onClick={() => setSpeedIndex(speedIndex - 1)} disabled={speedIndex === 0} />
      <span className={`text-center text-xs tabular-nums ${compact ? 'w-18' : 'w-22'}`} aria-live="polite">
        {playing ? speed.label : 'Paused'}
      </span>
      <IconButton
        label="Faster"
        icon={Plus}
        onClick={() => setSpeedIndex(speedIndex + 1)}
        disabled={speedIndex === speeds.length - 1}
      />
      <IconButton label="Reset simulation to today" icon={RotateCcw} onClick={reset} />
    </div>
  );
}

/** What is shown and how the camera behaves. */
export function ViewControls() {
  const showOrbits = useStore((state) => state.showOrbits);
  const showLabels = useStore((state) => state.showLabels);
  const showMoons = useStore((state) => state.showMoons);
  const cinematic = useStore((state) => state.cinematic);
  const touring = useStore((state) => state.touring);
  const soundOn = useStore((state) => state.soundOn);
  const fullscreen = useFullscreen();

  return (
    <div className="flex flex-wrap items-center justify-center gap-0.5">
      <IconButton label="Orbit paths" icon={Orbit} active={showOrbits} onClick={() => actions.toggle('showOrbits')} />
      <IconButton label="Planet labels" icon={Tag} active={showLabels} onClick={() => actions.toggle('showLabels')} />
      <IconButton label="Moons" icon={Moon} active={showMoons} onClick={() => actions.toggle('showMoons')} />
      <IconButton label="Cinematic camera" icon={Clapperboard} active={cinematic} onClick={() => actions.toggle('cinematic')} />
      <IconButton label="Guided tour" icon={Route} active={touring} onClick={actions.toggleTour} />
      <IconButton label="Sound" icon={soundOn ? Volume2 : VolumeX} active={soundOn} onClick={actions.toggleSound} />
      <IconButton label="Reset camera" icon={House} onClick={actions.home} />
      <IconButton
        label={fullscreen.active ? 'Exit fullscreen' : 'Fullscreen'}
        icon={fullscreen.active ? Minimize2 : Maximize2}
        onClick={fullscreen.toggle}
      />
    </div>
  );
}
