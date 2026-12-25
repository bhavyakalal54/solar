import { motion } from 'framer-motion';
import Tooltip from './Tooltip.jsx';

const VARIANTS = {
  primary: 'bg-ink text-space hover:bg-white',
  secondary: 'border border-white/15 bg-space/40 text-ink hover:border-white/30 hover:bg-white/10',
};

export function Button({ variant = 'secondary', className = '', ...props }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

/** Round icon button. Pass `active` for on/off controls. */
export function IconButton({ label, icon: Icon, active, className = '', side = 'top', ...props }) {
  const look = active ? 'bg-accent/25 text-ink ring-1 ring-accent/60' : 'text-muted hover:bg-white/10 hover:text-ink';
  return (
    <Tooltip label={label} side={side}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        aria-label={label}
        aria-pressed={active}
        className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-30 ${look} ${className}`}
        {...props}
      >
        <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
      </motion.button>
    </Tooltip>
  );
}
