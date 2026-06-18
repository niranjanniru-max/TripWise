'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon path issue with webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/** Creates a numbered divIcon with the brand color system */
function createNumberedIcon(number) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background: #11707A;
        color: white;
        width: 28px;
        height: 28px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Space Grotesk', sans-serif;
        font-weight: 700;
        font-size: 11px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.25);
        border: 2px solid white;
      ">
        <span style="transform: rotate(45deg)">${number}</span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -30],
  });
}

/** Auto-fits the map to show all markers */
function FitBounds({ places }) {
  const map = useMap();
  useEffect(() => {
    if (places.length > 0) {
      const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [places, map]);
  return null;
}

export default function LeafletMap({ places }) {
  const center = places.length > 0 ? [places[0].lat, places[0].lng] : [20, 0];

  return (
    <MapContainer
      center={center}
      zoom={12}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds places={places} />
      {places.map((place, i) => (
        <Marker key={i} position={[place.lat, place.lng]} icon={createNumberedIcon(i + 1)}>
          <Popup>
            <div className="text-sm">
              <div className="font-semibold text-harbor">{place.placeName}</div>
              {place.time && (
                <div className="text-xs text-gray-500 mt-0.5">Day {place.day} · {place.time}</div>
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
