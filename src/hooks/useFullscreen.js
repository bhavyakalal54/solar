import { useEffect, useState } from 'react';
import { actions } from '../store/simulationStore.js';

export function toggleFullscreen() {
  const root = document.documentElement;
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else if (root.requestFullscreen) {
    root.requestFullscreen().catch(() => actions.notify('Fullscreen was blocked by the browser.'));
  } else {
    actions.notify('Fullscreen is not available on this device.');
  }
}

export function useFullscreen() {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  return { active, toggle: toggleFullscreen };
}
