import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crosshair, X } from 'lucide-react';
import { useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { usePlanetSelection } from '../../hooks/usePlanetSelection.js';
import { useStore } from '../../store/simulationStore.js';
import { assetUrl } from '../../utils/assets.js';
import { formatDistance, formatDuration, formatKm, formatPeriod } from '../../utils/format.js';
import { SHORT_QUERY } from '../../utils/layout.js';
import { Button, IconButton } from '../ui/Button.jsx';

const TYPES = { star: 'Star', terrestrial: 'Rocky planet', 'gas-giant': 'Gas giant', 'ice-giant': 'Ice giant' };

function statistics(body) {
  return [
    ['Diameter', formatKm(body.diameterKm)],
    ['Distance from Sun', formatDistance(body.distanceFromSunKm)],
    ['Orbital period', body.orbitalPeriodNote ?? formatPeriod(body.orbitalPeriodDays)],
    ['Rotation period', body.rotationNote ?? formatDuration(body.rotationPeriodHours)],
    body.dayLengthHours && ['Length of day', formatDuration(body.dayLengthHours)],
    ['Axial tilt', `${body.axialTiltDeg}°`],
    body.moons && ['Known moons', String(body.moons.count), `as of ${body.moons.asOf}`],
    ['Temperature', `${body.temperature.meanC.toLocaleString('en-US')} °C`, body.temperature.label],
  ].filter(Boolean);
}

function Section({ title, children }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 text-[10px] font-semibold tracking-[0.22em] text-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Details({ body, source }) {
  return (
    <>
      <p className="text-[13px] leading-relaxed text-ink/80">{body.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/8">
        {statistics(body).map(([label, value, note]) => (
          <div key={label} className="bg-navy/70 px-3 py-2.5">
            <dt className="text-[10.5px] text-muted">{label}</dt>
            <dd className="mt-0.5 text-[13px] font-medium tabular-nums">{value}</dd>
            {note && <dd className="mt-0.5 text-[10.5px] leading-snug text-muted">{note}</dd>}
          </div>
        ))}
      </dl>

      <Section title="Atmosphere">
        <p className="text-[13px] text-ink/80">{body.atmosphere.summary}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {body.atmosphere.composition.map(([gas, share]) => (
            <li key={gas} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px]">
              {gas} <span className="text-muted">{share}</span>
            </li>
          ))}
        </ul>
        {body.atmosphere.pressure && <p className="mt-2 text-[11px] text-muted">{body.atmosphere.pressure}</p>}
      </Section>

      <Section title="Worth knowing">
        <ul className="space-y-1.5 text-[13px] text-ink/80">
          {body.facts.map((fact) => (
            <li key={fact} className="border-l border-accent/50 pl-3">
              {fact}
            </li>
          ))}
        </ul>
      </Section>

      {body.missions?.length > 0 && (
        <Section title="Missions">
          <ul className="space-y-2">
            {body.missions.map((mission) => (
              <li key={mission.name} className="text-[12.5px]">
                <span className="font-medium">{mission.name}</span> <span className="text-muted">({mission.agency})</span>
                <span className="block text-[11.5px] text-muted">{mission.note}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <p className="mt-5 border-t border-white/10 pt-3 text-[10.5px] leading-relaxed text-muted">
        Values are rounded and approximate. Sources: NASA NSSDCA planetary fact sheets and NASA Space Place.
        {source === 'bundled' && ' The live data service is unreachable, so the bundled copy is shown.'}
      </p>
    </>
  );
}

function Panel({ body, source }) {
  const { select, next, previous, close } = usePlanetSelection();
  const short = useMediaQuery(SHORT_QUERY);
  const compact = useMediaQuery('(max-width: 767px)') && !short;
  const [expanded, setExpanded] = useState(false);
  const open = !compact || expanded;
  // Three shapes: a side card, a bottom sheet on narrow upright screens, and a
  // slim card that scrolls as one piece when there is very little height.
  const placement = short
    ? 'top-13 right-2 max-h-[calc(100%-7.25rem)] w-[19rem] overflow-y-auto'
    : `max-md:inset-x-2 max-md:bottom-[9.6rem] md:top-17 md:right-3 md:max-h-[calc(100%-14rem)] md:w-[22rem] ${expanded ? 'glass-solid max-md:max-h-[58%]' : ''}`;

  return (
    <motion.aside
      aria-label={`About ${body.name}`}
      initial={{ opacity: 0, x: compact ? 0 : 36, y: compact ? 24 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: compact ? 0 : 36, y: compact ? 24 : 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`glass absolute z-20 flex flex-col rounded-2xl ${placement}`}
    >
      <header className={`flex shrink-0 items-center gap-3 p-3 pb-2 ${short ? '' : 'md:p-4 md:pb-3'}`}>
        <img
          src={assetUrl(`icons/${body.id}.webp`)}
          alt={`${body.name} seen from space`}
          className={short ? 'size-12' : 'size-13 md:size-20'}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-accent uppercase">{TYPES[body.type]}</p>
          <h2 className={`font-display text-2xl leading-tight font-light ${short ? '' : 'md:text-3xl'}`}>{body.name}</h2>
          <p className={`truncate text-[11.5px] text-muted ${short ? '' : 'md:whitespace-normal'}`}>{body.tagline}</p>
        </div>
        <IconButton label="Close panel" icon={X} onClick={close} className="self-start" side="bottom-end" />
      </header>

      <div className={`flex shrink-0 items-center gap-1 px-3 pb-2 ${short ? '' : 'md:px-4'}`}>
        <Button onClick={() => select(body.id)} className="flex-1 py-1.5 text-xs">
          <Crosshair size={14} aria-hidden="true" />
          Focus camera
        </Button>
        <IconButton label="Previous body" icon={ChevronLeft} onClick={previous} />
        <IconButton label="Next body" icon={ChevronRight} onClick={next} />
        {compact && (
          <IconButton
            label={expanded ? 'Show less' : 'Show details'}
            icon={expanded ? ChevronDown : ChevronUp}
            onClick={() => setExpanded(!expanded)}
          />
        )}
      </div>

      {open && (
        <div className={short ? 'px-3 pb-3' : 'min-h-0 overflow-y-auto px-3 pb-4 md:px-4'}>
          <Details body={body} source={source} />
        </div>
      )}
    </motion.aside>
  );
}

export default function PlanetInfoPanel({ catalog }) {
  const selectedId = useStore((state) => state.selectedId);
  const hidden = useStore((state) => Boolean(state.panel) || state.uiHidden);
  const body = selectedId && catalog.bodies[selectedId];

  return (
    <AnimatePresence mode="wait">
      {body && !hidden && <Panel key={body.id} body={body} source={catalog.source} />}
    </AnimatePresence>
  );
}
