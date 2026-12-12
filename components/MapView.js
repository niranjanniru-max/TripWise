'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { MapSkeleton } from './Skeletons';

// Leaflet touches `window` on import — must be loaded client-side only with ssr: false
const MapWithNoSSR = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <MapSkeleton height="100%" label="Loading map…" />,
});

/**
 * Fills 100% of whatever sized parent it is placed in.
 * IMPORTANT: the parent must have an explicit height and must NOT be a centering flex container
 * (a flex-centered parent shrinks this div to 0 width, which is what made the map collapse
 * into a thin vertical line).
 */
export default function MapView({ places }) {
  const validPlaces = useMemo(
    () => places.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)),
    [places]
  );

  if (!places.length) return null;
  if (!validPlaces.length) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-midnight/40 p-10">
        <span className="text-2xl mb-2">📍</span>
        <p className="font-body font-bold text-xs uppercase tracking-widest">No mappable locations</p>
        <p className="text-[10px] text-midnight/30">Try generating a new itinerary</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <MapWithNoSSR places={validPlaces} />
    </div>
  );
}
