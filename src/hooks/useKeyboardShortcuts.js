import { useEffect } from 'react';
import { BODY_IDS } from '../data/planets.js';
import { actions, simulationStore } from '../store/simulationStore.js';
import { toggleFullscreen } from './useFullscreen.js';

export const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['1 – 8', 'Fly to a planet (0 for the Sun)'],
  ['← →', 'Previous or next body'],
  ['Shift + arrows', 'Orbit the camera'],
  ['+ −', 'Zoom'],
  ['[ ]', 'Slower or faster'],
  ['O  L  M', 'Orbits, labels, moons'],
  ['C  T', 'Cinematic mode, guided tour'],
  ['R', 'Reset the camera'],
  ['F  H', 'Fullscreen, hide interface'],
  ['Esc', 'Close panel or show the whole system'],
];

const ARROWS = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] };

function handle(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const { key } = event;
  const state = simulationStore.get();

  if (event.shiftKey && ARROWS[key]) return actions.rotate(...ARROWS[key]) ?? true;
  if (/^[0-8]$/.test(key)) return actions.select(BODY_IDS[Number(key)]) ?? true;

  const commands = {
    ' ': actions.togglePlay,
    ArrowRight: () => actions.step(1),
    ArrowLeft: () => actions.step(-1),
    '+': () => actions.zoom(0.82),
    '=': () => actions.zoom(0.82),
    '-': () => actions.zoom(1.22),
    '[': () => actions.setSpeedIndex(state.speedIndex - 1),
    ']': () => actions.setSpeedIndex(state.speedIndex + 1),
    o: () => actions.toggle('showOrbits'),
    l: () => actions.toggle('showLabels'),
    m: () => actions.toggle('showMoons'),
    c: () => actions.toggle('cinematic'),
    t: actions.toggleTour,
    r: actions.home,
    f: toggleFullscreen,
    h: () => actions.toggle('uiHidden'),
    '?': () => actions.openPanel('settings'),
    Escape: () => {
      if (state.panel) actions.closePanel();
      else if (state.uiHidden) actions.toggle('uiHidden');
      else actions.overview();
    },
  };

  const command = commands[key.length === 1 ? key.toLowerCase() : key];
  if (!command) return false;
  command();
  return true;
}

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!simulationStore.get().started) return;
      const field = event.target.closest?.('input, select, textarea');
      if (field && event.key !== 'Escape') return;
      // Space and Enter must still press the focused button.
      if ((event.key === ' ' || event.key === 'Enter') && event.target.closest?.('button, a')) return;
      if (handle(event)) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
