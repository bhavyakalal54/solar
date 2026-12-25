import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { IconButton } from './Button.jsx';

export default function Drawer({ title, onClose, children }) {
  const closeButton = useRef();

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <motion.aside
      role="dialog"
      aria-label={title}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="glass glass-solid absolute top-16 right-2 bottom-2 z-40 flex w-[min(390px,calc(100%-1rem))] flex-col rounded-2xl md:right-3 md:bottom-3"
    >
      <header className="flex items-center justify-between border-b border-white/10 py-3 pr-3 pl-5">
        <h2 className="font-display text-lg font-light tracking-wide">{title}</h2>
        <IconButton ref={closeButton} label="Close" icon={X} onClick={onClose} side="bottom-end" />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
    </motion.aside>
  );
}
