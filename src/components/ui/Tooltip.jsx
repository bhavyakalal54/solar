const PLACEMENT = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  'bottom-end': 'top-full right-0 mt-2',
};

/** Visual hint only; the control it wraps carries the accessible name. */
export default function Tooltip({ label, side = 'top', children }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute z-50 rounded-md border border-white/10 bg-navy px-2 py-1 text-[11px] whitespace-nowrap text-ink opacity-0 transition-opacity group-has-focus-visible/tip:opacity-100 group-hover/tip:opacity-100 pointer-coarse:hidden ${PLACEMENT[side]}`}
      >
        {label}
      </span>
    </span>
  );
}
