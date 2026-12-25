import { AnimatePresence, motion } from 'framer-motion';
import { Info, Maximize2, Menu, Minimize2, Orbit, Rocket, Route, Settings, X } from 'lucide-react';
import { useState } from 'react';
import { useFullscreen } from '../../hooks/useFullscreen.js';
import { actions, useStore } from '../../store/simulationStore.js';
import { IconButton } from '../ui/Button.jsx';

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="6" fill="#ffb454" />
      <ellipse cx="16" cy="16" rx="14" ry="6" fill="none" stroke="#8f82ff" strokeWidth="1.4" transform="rotate(-24 16 16)" />
      <circle cx="28.2" cy="9.4" r="2.2" fill="#eef1f8" />
    </svg>
  );
}

export default function Navbar() {
  const panel = useStore((state) => state.panel);
  const touring = useStore((state) => state.touring);
  const uiHidden = useStore((state) => state.uiHidden);
  const fullscreen = useFullscreen();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { label: 'Explore', icon: Route, active: touring, run: actions.toggleTour },
    { label: 'Solar System', icon: Orbit, run: actions.overview },
    { label: 'Missions', icon: Rocket, active: panel === 'missions', run: () => actions.openPanel('missions') },
    { label: 'About', icon: Info, active: panel === 'about', run: () => actions.openPanel('about') },
  ];
  const choose = (run) => {
    setMenuOpen(false);
    run();
  };

  return (
    <header
      className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-linear-to-b from-space/70 to-transparent px-3 py-3 transition-opacity md:px-6 ${uiHidden ? 'invisible opacity-0' : ''}`}
    >
      <button type="button" onClick={actions.home} className="pointer-events-auto flex items-center gap-2.5">
        <Logo />
        <span className="font-display text-sm font-semibold tracking-[0.32em]">SOLARIS 3D</span>
      </button>

      <nav aria-label="Main" className="glass pointer-events-auto hidden items-center gap-1 rounded-full p-1 md:flex">
        {links.map(({ label, active, run }) => (
          <button
            key={label}
            type="button"
            onClick={run}
            aria-pressed={active}
            className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${active ? 'bg-accent/25 text-ink' : 'text-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="pointer-events-auto flex gap-1">
        <IconButton
          label={fullscreen.active ? 'Exit fullscreen' : 'Fullscreen'}
          icon={fullscreen.active ? Minimize2 : Maximize2}
          onClick={fullscreen.toggle}
          side="bottom"
        />
        <IconButton
          label="Settings"
          icon={Settings}
          active={panel === 'settings'}
          onClick={() => actions.openPanel('settings')}
          side="bottom-end"
        />
        <IconButton
          label={menuOpen ? 'Close menu' : 'Menu'}
          icon={menuOpen ? X : Menu}
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden"
          side="bottom-end"
        />
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            aria-label="Main"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass glass-solid pointer-events-auto absolute top-full right-3 flex w-52 flex-col rounded-2xl p-2 md:hidden"
          >
            {links.map(({ label, icon: Icon, run }) => (
              <button
                key={label}
                type="button"
                onClick={() => choose(run)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-white/10"
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
