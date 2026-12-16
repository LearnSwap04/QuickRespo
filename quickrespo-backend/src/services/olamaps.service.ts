import axios from 'axios';
import { env } from '../config/env';
import { CategoryConfig, getCategoryConfig } from '../utils/categoryMap';
import { haversineDistanceMeters } from '../utils/haversine';

export interface NormalizedPlace {
  id: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  phone: string | null;
  rating: number | null;
  openNow: boolean | null;
}

export interface GeocodedLocation {
  label: string;
  lat: number;
  lng: number;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 3 * 60 * 1000;
const searchCache = new Map<string, CacheEntry<NormalizedPlace[]>>();
const placeByIdCache = new Map<string, CacheEntry<NormalizedPlace>>();

let cachedOlaToken: { token: string; expiresAt: number } | null = null;

async function getOlaAuthHeadersAndParams(): Promise<{
  headers: Record<string, string>;
  params: Record<string, string>;
}> {
  const params: Record<string, string> = {};
  const headers: Record<string, string> = {};

  if (env.olaMapsApiKey) {
    params['api_key'] = env.olaMapsApiKey;
  }

  if (env.olaMapsClientId && env.olaMapsClientSecret) {
    if (!cachedOlaToken || cachedOlaToken.expiresAt <= Date.now()) {
      try {
        const body = new URLSearchParams({
          grant_type: 'client_credentials',
          scope: 'openid',
          client_id: env.olaMapsClientId,
          client_secret: env.olaMapsClientSecret,
        });
        const tokenRes = await axios.post(
          'https://account.olamaps.io/realms/olamaps/protocol/openid-connect/token',
          body.toString(),
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 6000,
          }
        );
        const accessToken = tokenRes.data?.access_token as string | undefined;
        const expiresIn = Number(tokenRes.data?.expires_in || 300);
        if (accessToken) {
          cachedOlaToken = {
            token: accessToken,
            expiresAt: Date.now() + Math.max(expiresIn - 30, 30) * 1000,
          };
        }
      } catch (err) {
        console.warn('[OlaMaps] OAuth token fetch failed:', (err as Error).message);
      }
    }

    if (cachedOlaToken) {
      headers['Authorization'] = `Bearer ${cachedOlaToken.token}`;
    }
  }

  return { headers, params };
}

function getCacheKey(
  lat: number,
  lng: number,
  category: string,
  radiusMeters: number
): string {
  return `${lat.toFixed(3)}:${lng.toFixed(3)}:${category}:${radiusMeters}`;
}

interface OlaPlaceRaw {
  place_id?: string;
  name?: string;
  description?: string;
  structured_formatting?: {
    main_text?: string;
    secondary_text?: string;
  };
  formatted_address?: string;
  vicinity?: string;
  geometry?: { location?: { lat?: number; lng?: number } };
  rating?: number;
  opening_hours?: { open_now?: boolean };
  formatted_phone_number?: string;
  international_phone_number?: string;
}

function normalizePhone(phone?: string): string | null {
  if (!phone || phone.trim().toUpperCase() === 'NA') return null;
  return phone.trim();
}

async function fetchFromOlaMaps(
  lat: number,
  lng: number,
  category: CategoryConfig,
  radiusMeters: number
): Promise<NormalizedPlace[]> {
  if (!env.olaMapsApiKey && !(env.olaMapsClientId && env.olaMapsClientSecret)) {
    return [];
  }

  const { headers, params } = await getOlaAuthHeadersAndParams();

  const radiiToQuery: number[] = [];
  if (radiusMeters > 3000) {
    radiiToQuery.push(1000, 3000, radiusMeters);
  } else if (radiusMeters > 1000) {
    radiiToQuery.push(1000, radiusMeters);
  } else {
    radiiToQuery.push(radiusMeters);
  }

  const responses = await Promise.all(
    radiiToQuery.map((r) =>
      axios
        .get('https://api.olamaps.io/places/v1/nearbysearch', {
          params: {
            ...params,
            location: `${lat},${lng}`,
            radius: r,
            types: category.olaTypes.join(','),
          },
          headers,
          timeout: 8000,
        })
        .catch(() => null)
    )
  );

  const uniquePredictions = new Map<string, OlaPlaceRaw>();
  for (const res of responses) {
    const list: OlaPlaceRaw[] =
      res?.data?.predictions || res?.data?.results || [];
    for (const item of list) {
      const key =
        item.place_id ||
        `${item.name || item.structured_formatting?.main_text || ''}_${item.description || ''}`;
      if (!uniquePredictions.has(key)) {
        uniquePredictions.set(key, item);
      }
    }
  }

  const predictions = Array.from(uniquePredictions.values()).slice(0, 30);

  const enriched = await Promise.all(
    predictions.map(async (item): Promise<NormalizedPlace | null> => {
      if (item.place_id) {
        const cachedPlace = placeByIdCache.get(item.place_id);
        if (cachedPlace && cachedPlace.expiresAt > Date.now()) {
          return {
            ...cachedPlace.data,
            category: category.id,
            distanceMeters: haversineDistanceMeters(
              lat,
              lng,
              cachedPlace.data.lat,
              cachedPlace.data.lng
            ),
          };
        }
      }

      let pLat = item.geometry?.location?.lat;
      let pLng = item.geometry?.location?.lng;
      let detail: OlaPlaceRaw | undefined;

      if ((typeof pLat !== 'number' || typeof pLng !== 'number') && item.place_id) {
        try {
          const detailRes = await axios.get(
            'https://api.olamaps.io/places/v1/details',
            {
              params: { ...params, place_id: item.place_id },
              headers,
              timeout: 6000,
            }
          );
          detail = detailRes.data?.result;
          pLat = detail?.geometry?.location?.lat;
          pLng = detail?.geometry?.location?.lng;
        } catch {
          return null;
        }
      }

      if (typeof pLat !== 'number' || typeof pLng !== 'number') return null;

      const rawPhone =
        detail?.formatted_phone_number ||
        detail?.international_phone_number ||
        item.formatted_phone_number ||
        item.international_phone_number;
      const rawRating = detail?.rating ?? item.rating;
      const rawOpenNow =
        detail?.opening_hours?.open_now ?? item.opening_hours?.open_now;

      return {
        id: item.place_id || `ola_${pLat}_${pLng}`,
        name:
          detail?.name ||
          item.name ||
          item.structured_formatting?.main_text ||
          'Unnamed Place',
        category: category.id,
        address:
          detail?.formatted_address ||
          item.formatted_address ||
          item.structured_formatting?.secondary_text ||
          item.description ||
          item.vicinity ||
          'Address unavailable',
        lat: pLat,
        lng: pLng,
        distanceMeters: haversineDistanceMeters(lat, lng, pLat, pLng),
        phone: normalizePhone(rawPhone),
        rating: typeof rawRating === 'number' && rawRating > 0 ? rawRating : null,
        openNow: typeof rawOpenNow === 'boolean' ? rawOpenNow : null,
      };
    })
  );

  return enriched.filter((p): p is NormalizedPlace => p !== null);
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function formatOsmAddress(tags: Record<string, string>): string {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'],
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return tags['addr:full'] || 'Nearby area';
}

async function fetchFromOverpass(
  lat: number,
  lng: number,
  category: CategoryConfig,
  radiusMeters: number
): Promise<NormalizedPlace[]> {
  const tagFilters = category.osmTags
    .map(
      ({ key, value }) =>
        `node["${key}"="${value}"](around:${radiusMeters},${lat},${lng});` +
        `way["${key}"="${value}"](around:${radiusMeters},${lat},${lng});`
    )
    .join('\n');

  const query = `[out:json][timeout:12];(\n${tagFilters}\n);out center 50;`;

  const response = await axios.post(
    'https://overpass-api.de/api/interpreter',
    `data=${encodeURIComponent(query)}`,
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 12000,
    }
  );

  const elements: OverpassElement[] = response.data?.elements || [];
  const results: NormalizedPlace[] = [];

  for (const el of elements) {
    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (typeof pLat !== 'number' || typeof pLng !== 'number') continue;

    const tags = el.tags || {};
    const name = tags.name || tags['name:en'] || category.label;
    results.push({
      id: `osm_${el.type}_${el.id}`,
      name,
      category: category.id,
      address: formatOsmAddress(tags),
      lat: pLat,
      lng: pLng,
      distanceMeters: haversineDistanceMeters(lat, lng, pLat, pLng),
      phone: tags.phone || tags['contact:phone'] || null,
      rating: null,
      openNow: null,
    });
  }

  return results;
}

export async function searchNearbyPlaces(
  lat: number,
  lng: number,
  categoryId: string,
  radiusMeters: number
): Promise<NormalizedPlace[]> {
  const category = getCategoryConfig(categoryId);
  if (!category) {
    return [];
  }

  const cacheKey = getCacheKey(lat, lng, category.id, radiusMeters);
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let rawPlaces: NormalizedPlace[] = [];
  try {
    rawPlaces = await fetchFromOlaMaps(lat, lng, category, radiusMeters);
  } catch (err) {
    console.warn('[OlaMaps] Nearby search failed, falling back to Overpass:', (err as Error).message);
  }

  if (rawPlaces.length === 0) {
    try {
      rawPlaces = await fetchFromOverpass(lat, lng, category, radiusMeters);
    } catch (err) {
      console.warn('[Overpass] Fallback search failed:', (err as Error).message);
    }
  }

  const filtered = rawPlaces
    .filter((p) => p.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const expiresAt = Date.now() + CACHE_TTL_MS;
  searchCache.set(cacheKey, { data: filtered, expiresAt });
  for (const place of filtered) {
    placeByIdCache.set(place.id, { data: place, expiresAt });
  }

  return filtered;
}

export async function getPlaceById(placeId: string): Promise<NormalizedPlace | null> {
  const cached = placeByIdCache.get(placeId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  if ((env.olaMapsApiKey || (env.olaMapsClientId && env.olaMapsClientSecret)) && !placeId.startsWith('osm_')) {
    try {
      const { headers, params } = await getOlaAuthHeadersAndParams();
      const response = await axios.get('https://api.olamaps.io/places/v1/details', {
        params: { ...params, place_id: placeId },
        headers,
        timeout: 8000,
      });
      const r: OlaPlaceRaw | undefined = response.data?.result;
      const pLat = r?.geometry?.location?.lat;
      const pLng = r?.geometry?.location?.lng;
      if (r && typeof pLat === 'number' && typeof pLng === 'number') {
        const place: NormalizedPlace = {
          id: placeId,
          name: r.name || 'Unnamed Place',
          category: 'place',
          address: r.formatted_address || r.vicinity || 'Address unavailable',
          lat: pLat,
          lng: pLng,
          distanceMeters: 0,
          phone: r.formatted_phone_number || r.international_phone_number || null,
          rating: typeof r.rating === 'number' ? r.rating : null,
          openNow:
            typeof r.opening_hours?.open_now === 'boolean'
              ? r.opening_hours.open_now
              : null,
        };
        placeByIdCache.set(placeId, {
          data: place,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        return place;
      }
    } catch (err) {
      console.warn('[OlaMaps] Place details failed:', (err as Error).message);
    }
  }

  return null;
}

export async function geocodeAddress(query: string): Promise<GeocodedLocation[]> {
  if (env.olaMapsApiKey || (env.olaMapsClientId && env.olaMapsClientSecret)) {
    try {
      const { headers, params } = await getOlaAuthHeadersAndParams();
      const response = await axios.get('https://api.olamaps.io/places/v1/geocode', {
        params: { ...params, address: query },
        headers,
        timeout: 6000,
      });
      const results = response.data?.geocodingResults || [];
      if (results.length > 0) {
        return results.slice(0, 5).map((item: {
          formatted_address?: string;
          geometry?: { location?: { lat: number; lng: number } };
        }) => ({
          label: item.formatted_address || query,
          lat: item.geometry?.location?.lat ?? 0,
          lng: item.geometry?.location?.lng ?? 0,
        }));
      }
    } catch (err) {
      console.warn('[OlaMaps] Geocode failed, falling back to Nominatim:', (err as Error).message);
    }
  }

  const response = await axios.get('https://nominatim.openstreetmap.org/search', {
    params: { q: query, format: 'json', limit: 5 },
    headers: { 'User-Agent': 'QuickRespo/1.0' },
    timeout: 6000,
  });

  const items: Array<{ display_name: string; lat: string; lon: string }> =
    response.data || [];
  return items.map((item) => ({
    label: item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
  }));
}
