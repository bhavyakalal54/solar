import { useState } from 'react';
import { useSimulation } from '../../hooks/useSimulation.js';
import { DAY_MS, SIM_RANGE } from '../../utils/constants.js';
import { formatDate, isoDate } from '../../utils/format.js';

const SLIDER = {
  min: Date.UTC(2000, 0, 1) / DAY_MS,
  max: Date.UTC(2050, 11, 31) / DAY_MS,
};

export default function Timeline() {
  const { dateMs, setDate } = useSimulation();
  const [draft, setDraft] = useState(null); // holds the field while it is being typed in

  const onDate = (value) => {
    setDraft(value);
    const ms = Date.parse(`${value}T12:00:00Z`);
    if (ms >= SIM_RANGE.min && ms <= SIM_RANGE.max) setDate(ms);
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <label className="flex flex-col leading-tight">
        <span className="text-[9.5px] tracking-[0.18em] text-muted uppercase" title="From JPL mean orbital elements">
          Approx. positions
        </span>
        <input
          type="date"
          aria-label="Simulated date"
          min={isoDate(SIM_RANGE.min)}
          max={isoDate(SIM_RANGE.max)}
          value={draft ?? isoDate(dateMs)}
          onFocus={() => setDraft(isoDate(dateMs))}
          onBlur={() => setDraft(null)}
          onChange={(event) => onDate(event.target.value)}
          className="w-33 bg-transparent text-[13px] tabular-nums [color-scheme:dark]"
        />
      </label>
      <input
        type="range"
        aria-label="Timeline, 2000 to 2050"
        aria-valuetext={formatDate(dateMs)}
        min={SLIDER.min}
        max={SLIDER.max}
        value={Math.round(Math.max(SLIDER.min, Math.min(SLIDER.max, dateMs / DAY_MS)))}
        onChange={(event) => setDate(Number(event.target.value) * DAY_MS)}
        className="range w-40"
      />
      <button
        type="button"
        onClick={() => setDate(Date.now())}
        className="rounded-full border border-white/15 px-3 py-1 text-xs text-muted hover:text-ink"
      >
        Today
      </button>
    </div>
  );
}
