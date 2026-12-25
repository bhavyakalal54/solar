import { SHORTCUTS } from '../../hooks/useKeyboardShortcuts.js';
import { actions, useStore } from '../../store/simulationStore.js';
import Drawer from '../ui/Drawer.jsx';
import Toggle from '../ui/Toggle.jsx';

const TOGGLES = [
  ['showOrbits', 'Orbit paths'],
  ['showLabels', 'Planet labels'],
  ['showMoons', 'Moons'],
  ['showBelt', 'Asteroid belt'],
  ['cinematic', 'Cinematic camera', 'A slow drift around whatever you are watching'],
  ['bloom', 'Bloom and vignette', 'Turn off for a faster, flatter picture'],
  ['reducedMotion', 'Reduced motion', 'Cut camera flights and drifting'],
];

export default function SettingsPanel() {
  const state = useStore((value) => value);

  return (
    <Drawer title="Settings" onClose={actions.closePanel}>
      <div className="divide-y divide-white/8">
        {TOGGLES.map(([key, label, description]) => (
          <Toggle
            key={key}
            label={label}
            description={description}
            checked={state[key]}
            onChange={() => actions.toggle(key)}
          />
        ))}
        <Toggle label="Ambient sound" checked={state.soundOn} onChange={actions.toggleSound} />
      </div>

      <label className="mt-3 flex items-center justify-between gap-4 text-sm">
        Volume
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={state.volume}
          onChange={(event) => actions.setVolume(Number(event.target.value))}
          className="range w-40"
        />
      </label>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm">Picture quality</legend>
        <div className="flex gap-1.5">
          {['auto', 'high', 'low'].map((quality) => (
            <button
              key={quality}
              type="button"
              aria-pressed={state.quality === quality}
              onClick={() => actions.setQuality(quality)}
              className={`flex-1 rounded-full border py-1.5 text-xs capitalize ${state.quality === quality ? 'border-accent bg-accent/20' : 'border-white/15 text-muted'}`}
            >
              {quality}
            </button>
          ))}
        </div>
      </fieldset>

      <h3 className="mt-7 mb-2 text-[10px] font-semibold tracking-[0.22em] text-muted uppercase">Keyboard</h3>
      <dl className="space-y-1.5 text-xs">
        {SHORTCUTS.map(([keys, action]) => (
          <div key={keys} className="flex justify-between gap-4">
            <dt className="font-medium">{keys}</dt>
            <dd className="text-right text-muted">{action}</dd>
          </div>
        ))}
      </dl>
    </Drawer>
  );
}
