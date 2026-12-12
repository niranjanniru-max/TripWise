/**
 * Geocoding + place images (all free, no API keys).
 *
 * - Geocoding: OpenStreetMap Nominatim. Usage policy = max 1 request/second.
 *   NOTE: browsers do not allow scripts to set a `User-Agent` header (it is silently dropped,
 *   and in some browsers it forces a CORS preflight that fails), so we send no custom headers;
 *   the browser's own Referer/User-Agent identifies the app.
 * - Images: Wikipedia search → page thumbnail.
 */

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';
const DELAY_MS = 1100; // slightly over 1s to stay safely inside Nominatim's limit
// v2: bumped so old cached "null" misses from the previous (exact-title) lookup are discarded
const IMAGE_CACHE_KEY = 'tripwise_place_images_v2';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ───────────────────────── image cache ─────────────────────────
const imageCache = new Map();

function loadImageCache() {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(IMAGE_CACHE_KEY);
    if (raw) Object.entries(JSON.parse(raw)).forEach(([k, v]) => imageCache.set(k, v));
  } catch {
    /* ignore corrupt cache */
  }
}

function saveImageCache() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(Object.fromEntries(imageCache)));
  } catch {
    /* storage full / blocked */
  }
}

loadImageCache();

/**
 * Find a thumbnail for a place via Wikipedia search (works for non-exact names like
 * "Eiffel Tower, Paris"). Returns a URL string or null.
 * Only definitive answers are cached; network failures are NOT cached so they can retry.
 */
async function fetchPlaceImage(placeName, city = '') {
  const cacheKey = `${placeName}|${city}`;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

  try {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('generator', 'search');
    url.searchParams.set('gsrsearch', city ? `${placeName} ${city}` : placeName);
    url.searchParams.set('gsrlimit', '1');
    url.searchParams.set('prop', 'pageimages');
    url.searchParams.set('piprop', 'thumbnail');
    url.searchParams.set('pithumbsize', '400');
    url.searchParams.set('format', 'json');
    url.searchParams.set('origin', '*');

    const res = await fetch(url.toString());
    if (!res.ok) return null; // temporary problem: don't cache

    const data = await res.json();
    const page = Object.values(data.query?.pages || {})[0];
    const found = page?.thumbnail?.source || null;
    imageCache.set(cacheKey, found);
    saveImageCache();
    return found;
  } catch {
    return null; // offline etc: don't cache
  }
}

/** Fetch images for many places with bounded concurrency. */
async function fetchPlaceImages(placeNames, city) {
  const unique = [...new Set(placeNames)];
  const concurrency = 4;
  const results = new Map();
  for (let i = 0; i < unique.length; i += concurrency) {
    const batch = unique.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (name) => {
        results.set(name, await fetchPlaceImage(name, city));
      })
    );
  }
  return results;
}

// ───────────────────────── geocoding ─────────────────────────
const geoCache = new Map(); // query string -> result | null  (avoids repeat lookups, e.g. same hotel)

const cacheKeyFor = (query, viewbox) => `${query}|${viewbox ? viewbox.join(',') : ''}`;

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Low-level Nominatim lookup. Returns { lat, lng, bbox } or null.
 * `viewbox` (optional) = [west, north, east, south] — a *preference* (not a hard limit).
 * Retries on network failure / HTTP errors (Nominatim is flaky).
 */
async function nominatimSearch(query, viewbox = null, retries = 2) {
  const cacheKey = cacheKeyFor(query, viewbox);
  if (geoCache.has(cacheKey)) return geoCache.get(cacheKey);

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const url = new URL(NOMINATIM_BASE);
      url.searchParams.set('q', query);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('limit', '1');
      url.searchParams.set('accept-language', 'en');
      if (viewbox) {
        url.searchParams.set('viewbox', viewbox.join(','));
        url.searchParams.set('bounded', '0');
      }

      const res = await fetch(url.toString());
      if (!res.ok) {
        if (attempt < retries) {
          await sleep(DELAY_MS * (attempt + 1));
          continue;
        }
        return null; // don't cache: may work next time
      }

      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        geoCache.set(cacheKey, null); // definitive "not found"
        return null;
      }

      const hit = data[0];
      const bb = hit.boundingbox?.map(parseFloat); // [south, north, west, east]
      const result = {
        lat: parseFloat(hit.lat),
        lng: parseFloat(hit.lon),
        bbox: bb && bb.length === 4 && bb.every(Number.isFinite) ? bb : null,
      };
      geoCache.set(cacheKey, result);
      return result;
    } catch {
      if (attempt < retries) {
        await sleep(DELAY_MS * (attempt + 1));
        continue;
      }
      return null;
    }
  }
  return null;
}

/**
 * Geocode a single place name (kept for compatibility). Appends the city for accuracy.
 * Returns { lat, lng } or null.
 */
export async function geocodePlace(placeName, city = '', retries = 2) {
  const query = city ? `${placeName}, ${city}` : placeName;
  const hit = await nominatimSearch(query, null, retries);
  return hit ? { lat: hit.lat, lng: hit.lng } : null;
}

/**
 * Geocode every activity in an itinerary.
 *
 * 1. Locates the destination first and uses it to (a) bias every search towards that area and
 *    (b) reject results that land on the wrong side of the world (e.g. a "Central Park" in
 *    another country), which previously produced pins thousands of km away.
 * 2. Geocodes sequentially (Nominatim policy) and calls `onProgress(placesSoFar, done, total)`
 *    after each hit so the map can appear immediately instead of after the whole list.
 * 3. Finally fetches place images in parallel.
 */
export async function geocodeItinerary(itinerary, onProgress) {
  const destination = itinerary.destination || '';
  const activities = [];
  for (const day of itinerary.days) {
    for (const activity of day.activities || []) {
      activities.push({ day: day.day, activity });
    }
  }
  const total = activities.length;
  const results = [];

  // Anchor on the destination itself
  let anchor = null;
  let radiusKm = Infinity;
  let viewbox = null;
  if (destination) {
    if (!geoCache.has(cacheKeyFor(destination, null))) await sleep(DELAY_MS);
    const dest = await nominatimSearch(destination);
    if (dest) {
      anchor = { lat: dest.lat, lng: dest.lng };
      const bb = dest.bbox || [dest.lat - 0.1, dest.lat + 0.1, dest.lng - 0.1, dest.lng + 0.1];
      const [south, north, west, east] = bb;
      const halfDiagKm = haversineKm({ lat: south, lng: west }, { lat: north, lng: east }) / 2;
      radiusKm = Math.max(120, halfDiagKm * 1.4); // city ≈ 120 km, country = much larger
      const pad = 0.3;
      viewbox = [west - pad, north + pad, east + pad, south - pad];
    }
  }

  let done = 0;
  for (const { day, activity } of activities) {
    done += 1;
    const query = destination ? `${activity.placeName}, ${destination}` : activity.placeName;

    // Only wait if we're really going to hit the network (cache hits are instant)
    if (!geoCache.has(cacheKeyFor(query, viewbox))) await sleep(DELAY_MS);

    const hit = await nominatimSearch(query, viewbox);

    // Skip not-found results and pins that are implausibly far from the destination
    if (!hit || (anchor && haversineKm(anchor, hit) > radiusKm)) {
      onProgress?.([...results], done, total);
      continue;
    }

    results.push({
      lat: hit.lat,
      lng: hit.lng,
      placeName: activity.placeName,
      day,
      time: activity.time,
      description: activity.description,
    });
    onProgress?.([...results], done, total);
  }

  // Images last (fast, parallel, cached)
  if (results.length > 0) {
    const imageMap = await fetchPlaceImages(
      results.map((p) => p.placeName),
      destination
    );
    const withImages = results.map((p) => {
      const url = imageMap.get(p.placeName);
      return url ? { ...p, imageUrl: url } : p;
    });
    onProgress?.(withImages, total, total);
    return withImages;
  }

  return results;
}
