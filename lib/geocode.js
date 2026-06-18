/**
 * Geocodes a place name using OpenStreetMap Nominatim (free, no key required).
 * Per Nominatim usage policy: always send a descriptive User-Agent,
 * and keep requests sequential with a small delay between calls.
 */

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'TripWiseStudentPlanner/1.0';
const DELAY_MS = 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Geocode a single place name. Appends the city for accuracy.
 * Returns { lat, lng } or null if not found.
 */
export async function geocodePlace(placeName, city = '') {
  const query = city ? `${placeName}, ${city}` : placeName;

  try {
    const url = new URL(NOMINATIM_BASE);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');

    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (!data || data.length === 0) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  } catch {
    return null;
  }
}

/**
 * Geocode all unique place names from an itinerary object.
 * Returns a flat array of place objects with { lat, lng, placeName, day, time, description }.
 * Skips places that fail to geocode. Uses sequential requests with delay.
 */
export async function geocodeItinerary(itinerary) {
  const destination = itinerary.destination || '';
  const results = [];

  for (const day of itinerary.days) {
    for (const activity of day.activities) {
      await sleep(DELAY_MS);
      const coords = await geocodePlace(activity.placeName, destination);
      if (coords) {
        results.push({
          ...coords,
          placeName: activity.placeName,
          day: day.day,
          time: activity.time,
          description: activity.description,
        });
      }
    }
  }

  return results;
}
