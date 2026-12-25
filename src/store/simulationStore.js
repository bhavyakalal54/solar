// Interface state and every user action. Per-frame values (positions, camera)
// live in the simulation and camera director, not here.
import { useSyncExternalStore } from 'react';
import config from '../../server/data/config.json';
import { BODY_IDS, visualFor } from '../data/planets.js';
import { ambientSound } from '../services/audio.js';
import { sendCommand } from '../simulation/commands.js';
import { simulation } from '../simulation/instance.js';
import { createStore } from './createStore.js';

const reducedMotion =
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const simulationStore = createStore({
  progress: { loaded: 0, total: 1, failed: [] },
  ready: false, // textures are loaded
  started: false, // the loading screen has gone
  playing: true,
  speeds: config.simulation.speeds,
  speedIndex: config.simulation.defaultSpeedIndex,
  dateMs: Date.now(),
  selectedId: null, // whose information panel is open
  hoveredId: null,
  showOrbits: true,
  showLabels: true,
  showMoons: true,
  showBelt: true,
  cinematic: false,
  touring: false,
  soundOn: false,
  volume: 0.5,
  bloom: true,
  quality: 'auto',
  reducedMotion,
  heroDismissed: false,
  uiHidden: false,
  panel: null, // 'settings' | 'missions' | 'about'
  notice: null,
});

export const useStore = (selector) =>
  useSyncExternalStore(simulationStore.subscribe, () => selector(simulationStore.get()));

const { get, set } = simulationStore;
let noticeId = 0;

export const actions = {
  begin() {
    if (get().started) return;
    set({ started: true });
    sendCommand({ type: 'intro' });
  },

  /** Selects a planet, the Sun or a moon and flies the camera to it. */
  select(id) {
    const body = visualFor(id);
    if (!body) return;
    set({ selectedId: body.parentId ?? id, heroDismissed: true, touring: false, panel: null });
    sendCommand({ type: 'focus', id });
  },

  step(direction) {
    const index = BODY_IDS.indexOf(get().selectedId);
    const start = index === -1 && direction < 0 ? 0 : index;
    actions.select(BODY_IDS[(start + direction + BODY_IDS.length) % BODY_IDS.length]);
  },

  closeInfo: () => set({ selectedId: null }),

  home() {
    set({ selectedId: null, heroDismissed: false, touring: false, panel: null, uiHidden: false });
    sendCommand({ type: 'home' });
  },

  overview() {
    set({ selectedId: null, heroDismissed: true, touring: false, panel: null });
    sendCommand({ type: 'overview' });
  },

  toggleTour() {
    if (get().touring) {
      set({ touring: false });
      sendCommand({ type: 'stopTour' });
    } else {
      set({ touring: true, heroDismissed: true, panel: null });
      sendCommand({ type: 'tour' });
    }
  },

  tourStep(id) {
    set(id ? { selectedId: id } : { selectedId: null, touring: false });
  },

  /** The user took hold of the camera. */
  interrupt: () => set({ heroDismissed: true, touring: false }),

  hover: (id) => set({ hoveredId: id }),
  unhover(id) {
    if (get().hoveredId === id) set({ hoveredId: null });
  },

  togglePlay: () => set({ playing: !get().playing }),
  setSpeedIndex: (index) => set({ speedIndex: Math.max(0, Math.min(get().speeds.length - 1, index)) }),

  setDate(ms) {
    // Applied at once, so the next frame cannot publish the old date over it.
    simulation.setDate(ms);
    set({ dateMs: simulation.ms });
  },

  resetSimulation() {
    set({ playing: true, speedIndex: config.simulation.defaultSpeedIndex });
    actions.setDate(Date.now());
  },

  toggle: (key) => set({ [key]: !get()[key] }),
  setQuality: (quality) => set({ quality }),

  toggleSound() {
    const soundOn = !get().soundOn;
    // Called straight from the click or key press, as browsers require for audio.
    if (ambientSound.set(soundOn, get().volume)) set({ soundOn });
    else actions.notify('This browser cannot play the ambient sound.');
  },

  setVolume(volume) {
    set({ volume });
    if (get().soundOn) ambientSound.set(true, volume);
  },

  zoom: (factor) => sendCommand({ type: 'zoom', factor }),
  rotate: (azimuth, elevation) => sendCommand({ type: 'rotate', azimuth, elevation }),

  openPanel: (panel) => set({ panel: get().panel === panel ? null : panel }),
  closePanel: () => set({ panel: null }),

  notify(message) {
    noticeId += 1;
    set({ notice: { id: noticeId, message } });
  },
};
