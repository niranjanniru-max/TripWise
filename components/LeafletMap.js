'use client';

import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// One colour per trip day (cycles). Matches the TripWise palette.
const DAY_COLORS = ['#11707A', '#FF6B5B', '#E8A93C', '#4C7A52', '#1B2430'];
const colorForDay = (day) => DAY_COLORS[((Number(day) || 1) - 1) % DAY_COLORS.length];

/** Numbered pin icon coloured by day */
function createNumberedIcon(number, color) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background:${color};
        color:white;
        width:28px;height:28px;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        display:flex;align-items:center;justify-content:center;
        font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:11px;
        box-shadow:0 2px 6px rgba(0,0,0,0.25);
        border:2px solid white;">
        <span style="transform:rotate(45deg)">${number}</span>
      </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -30],
  });
}

/** Re-fits the map whenever pins change, and fixes size after layout settles */
function FitBounds({ places }) {
  const map = useMap();

  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      if (places.length > 0) {
        const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
        // maxZoom stops a single pin from zooming in to street-corner level
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      }
    };
    const timer = setTimeout(fit, 150);

    // Keep the map correct if its container is resized (window resize, sidebar, etc.)
    const el = map.getContainer();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.invalidateSize()) : null;
    ro?.observe(el);

    return () => {
      clearTimeout(timer);
      ro?.disconnect();
    };
  }, [places, map]);

  return null;
}

export default function LeafletMap({ places }) {
  const center = [places[0].lat, places[0].lng];

  // Build icons once per places change (not on every render)
  const icons = useMemo(
    () => places.map((p, i) => createNumberedIcon(i + 1, colorForDay(p.day))),
    [places]
  );

  // One dashed route line per day, in visiting order
  const routes = useMemo(() => {
    const byDay = new Map();
    places.forEach((p) => {
      if (!byDay.has(p.day)) byDay.set(p.day, []);
      byDay.get(p.day).push([p.lat, p.lng]);
    });
    return [...byDay.entries()].filter(([, pts]) => pts.length > 1);
  }, [places]);

  return (
    <MapContainer
      center={center}
      zoom={12}
      style={{ height: '100%', width: '100%', minHeight: 320 }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds places={places} />

      {routes.map(([day, pts]) => (
        <Polyline
          key={`route-${day}`}
          positions={pts}
          pathOptions={{ color: colorForDay(day), weight: 3, opacity: 0.65, dashArray: '6 8' }}
        />
      ))}

      {places.map((place, i) => (
        <Marker key={`${place.placeName}-${i}`} position={[place.lat, place.lng]} icon={icons[i]}>
          <Popup>
            <div className="text-sm">
              {place.imageUrl && (
                <img
                  src={place.imageUrl}
                  alt={place.placeName}
                  className="w-full h-24 object-cover rounded-xl mb-2"
                />
              )}
              <div className="font-semibold text-harbor">{place.placeName}</div>
              {place.time && (
                <div className="text-xs text-gray-500 mt-0.5">
                  Day {place.day} · {place.time}
                </div>
              )}
              {place.description && (
                <div className="text-xs text-gray-700 mt-1 max-w-[180px]">{place.description}</div>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
