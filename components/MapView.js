'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';

// Leaflet touches `window` on import — must be loaded client-side only with ssr: false
const MapWithNoSSR = dynamic(() => import('./LeafletMap'), { ssr: false, loading: () => (
  <div className="w-full h-full flex items-center justify-center bg-fog rounded-2xl">
    <div className="text-midnight/40 text-sm">Loading map…</div>
  </div>
)});

export default function MapView({ places }) {
  const validPlaces = useMemo(
    () => places.filter((p) => p.lat != null && p.lng != null),
    [places]
  );

  if (!validPlaces.length) return null;

  return (
    <div className="rounded-2xl overflow-hidden border border-midnight/10 shadow-sm" style={{ height: 420 }}>
      <MapWithNoSSR places={validPlaces} />
    </div>
  );
}
