'use client';

import { useEffect, useState } from 'react';
import { Compass, Plane } from 'lucide-react';

const STATUS_LINES = [
  'Hunting for budget-friendly eats…',
  'Mapping out the best free sights…',
  'Checking local transit fares…',
  'Balancing your budget day by day…',
  'Adding student-saving tips…',
];

/** Shimmering placeholder block. `delay` staggers the shimmer sweep. */
function Bar({ className = '', delay = 0, tone = '' }) {
  return <div className={`skeleton ${tone} ${className}`} style={{ '--sk-delay': `${delay}s` }} />;
}

/** One boarding-pass shaped placeholder card (mirrors ItineraryCard's layout). */
function SkeletonDayCard({ index = 0 }) {
  const d = index * 0.15;
  return (
    <div
      className="boarding-pass flex flex-col sk-rise"
      style={{ '--sk-rise-delay': `${index * 0.12}s` }}
    >
      {/* stub header */}
      <div className="flex items-stretch">
        <div className="bg-harbor/90 px-6 py-5 min-w-[88px] flex flex-col items-center justify-center gap-2 rounded-l-2xl">
          <Bar tone="skeleton-dark" className="h-8 w-10" delay={d} />
          <Bar tone="skeleton-dark" className="h-2.5 w-7" delay={d + 0.1} />
        </div>
        <div className="flex-1 px-6 py-5 space-y-2.5">
          <Bar className="h-2.5 w-14" delay={d} />
          <Bar className="h-5 w-2/3" delay={d + 0.1} />
        </div>
      </div>

      <div className="perforation-line" />

      {/* activities */}
      <div className="px-6 py-6 space-y-7">
        {[0, 1, 2].map((i) => (
          <div key={i} className="relative pl-6 border-l-2 border-harbor/10 last:border-l-0">
            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-harbor/30" />
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <Bar className="h-5 w-16 rounded-lg" delay={d + i * 0.12} />
                <Bar className="h-4 w-40 max-w-[40vw]" delay={d + i * 0.12 + 0.05} />
              </div>
              <Bar className="h-6 w-12 rounded-lg" delay={d + i * 0.12 + 0.1} />
            </div>
            <div className="bg-fog/60 rounded-2xl p-4 border border-midnight/5 space-y-2.5">
              {i === 0 && <Bar className="h-24 w-full rounded-xl" delay={d + 0.2} />}
              <Bar className="h-3 w-full" delay={d + i * 0.12 + 0.15} />
              <Bar className="h-3 w-4/5" delay={d + i * 0.12 + 0.2} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Full results-area skeleton shown while the AI is generating the itinerary.
 * `progress` = { from, to, total } (the day window currently being generated).
 */
export function ItinerarySkeleton({ progress }) {
  const [line, setLine] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setLine((l) => (l + 1) % STATUS_LINES.length), 2600);
    return () => clearInterval(t);
  }, []);

  const total = progress?.total || 0;
  const done = progress ? Math.max(0, progress.from - 1) : 0;
  // Show the bar as "done + half of the current chunk" so it always visibly moves.
  const currentSpan = progress ? progress.to - progress.from + 1 : 0;
  const pct = total ? Math.min(96, Math.round(((done + currentSpan * 0.5) / total) * 100)) : 8;

  return (
    <div className="space-y-10" aria-busy="true" aria-live="polite">
      {/* progress banner */}
      <div className="bg-white rounded-3xl shadow-xl border border-midnight/5 p-6 md:p-8 sk-rise">
        <div className="flex items-center gap-4 mb-5">
          <div className="relative bg-harbor text-white p-3 rounded-2xl">
            <Plane size={22} className="sk-float" />
          </div>
          <div className="min-w-0">
            <div className="font-heading font-bold text-lg text-midnight leading-tight">
              {total
                ? `Planning day${progress.from === progress.to ? '' : 's'} ${progress.from}${
                    progress.from === progress.to ? '' : `–${progress.to}`
                  } of ${total}`
                : 'Planning your trip'}
            </div>
            <div className="text-sm text-midnight/50 font-medium truncate transition-opacity">
              {STATUS_LINES[line]}
            </div>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-harbor/10 overflow-hidden">
          <div
            className="sk-progress-fill h-full rounded-full bg-harbor transition-[width] duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* map placeholder */}
      <div className="sk-rise" style={{ '--sk-rise-delay': '0.1s' }}>
        <Bar className="h-7 w-44 mb-4" />
        <MapSkeleton height={320} label="" />
      </div>

      {/* day tabs */}
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <Bar key={i} className="h-11 w-24 rounded-2xl shrink-0" delay={i * 0.1} />
        ))}
      </div>

      {/* day cards */}
      <SkeletonDayCard index={0} />
      <SkeletonDayCard index={1} />
    </div>
  );
}

/**
 * Animated map placeholder: faint street grid, a route line that draws itself and
 * pins dropping onto it. Used while geocoding (and inside the page-level skeleton).
 */
export function MapSkeleton({ height = '100%', label = 'Pinning locations…' }) {
  // pin positions along the route (viewBox 0 0 600 320; kept in the middle band so a wide
  // container, which crops the top/bottom of the SVG, never clips a pin)
  const pins = [
    { x: 90, y: 225 },
    { x: 200, y: 165 },
    { x: 330, y: 220 },
    { x: 440, y: 150 },
    { x: 530, y: 205 },
  ];
  return (
    <div
      className="relative w-full overflow-hidden rounded-3xl border-4 border-white shadow-xl bg-[#e9efe9]"
      style={{ height }}
      role="status"
      aria-label="Loading map"
    >
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        {/* streets */}
        <g stroke="#ffffff" strokeWidth="10" strokeLinecap="round" opacity="0.9">
          <path d="M-10 70 L620 110" />
          <path d="M-10 250 L620 215" />
          <path d="M120 -10 L160 330" />
          <path d="M360 -10 L330 330" />
          <path d="M520 -10 L560 330" />
        </g>
        <g stroke="#ffffff" strokeWidth="4" opacity="0.8">
          <path d="M-10 160 L620 165" />
          <path d="M240 -10 L250 330" />
          <path d="M440 -10 L450 330" />
        </g>
        {/* parks / water */}
        <rect x="20" y="95" width="80" height="55" rx="10" fill="#cfe3cf" />
        <rect x="380" y="225" width="110" height="70" rx="12" fill="#cfe3cf" />
        <path d="M270 -10 C300 40 250 70 275 110 L330 100 C310 60 350 30 340 -10 Z" fill="#cfe2ea" />

        {/* route line draws itself */}
        <path
          className="sk-route"
          pathLength="1"
          d={`M${pins.map((p) => `${p.x} ${p.y}`).join(' L')}`}
          fill="none"
          stroke="#11707A"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* dropping pins */}
        {pins.map((p, i) => (
          <g key={i} className="sk-pin" style={{ '--pin-delay': `${0.25 + i * 0.35}s` }}>
            <path
              d={`M${p.x} ${p.y} c-9 -12 -14 -18 -14 -26 a14 14 0 1 1 28 0 c0 8 -5 14 -14 26 z`}
              fill="#FF6B5B"
              stroke="#fff"
              strokeWidth="2"
            />
            <circle cx={p.x} cy={p.y - 26} r="5" fill="#fff" />
          </g>
        ))}
      </svg>

      {/* soft shimmer sweep over the whole map */}
      <div className="skeleton absolute inset-0 !bg-transparent rounded-none" />

      {label && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-md text-xs font-bold uppercase tracking-widest text-harbor">
          <Compass size={14} className="animate-spin [animation-duration:3s]" />
          {label}
        </div>
      )}
    </div>
  );
}
