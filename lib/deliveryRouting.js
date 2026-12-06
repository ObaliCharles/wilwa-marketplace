import { areValidCoordinates } from "@/lib/productLocation";

const ROUTE_CACHE_TTL_MS = 15 * 60 * 1000;
const ROUTE_TIMEOUT_MS = 4500;
const routeCache = globalThis.__wilwaRoadRouteCache || new Map();
if (!globalThis.__wilwaRoadRouteCache) globalThis.__wilwaRoadRouteCache = routeCache;

export const isRoadRoutingConfigured = () => Boolean(process.env.GRAPHHOPPER_API_KEY?.trim());

const routeCacheKey = (origin, destination) => [
  Number(origin.lat).toFixed(5), Number(origin.lng).toFixed(5),
  Number(destination.lat).toFixed(5), Number(destination.lng).toFixed(5),
].join(":");

/** Returns GraphHopper's shortest-biased road distance in km, or null when
 * the provider is not configured or the pair cannot be routed. Coordinates
 * stay server-side and are never included in the returned payload. */
export const getShortestRoadDistanceKm = async (origin, destination) => {
  if (!areValidCoordinates(origin?.lat, origin?.lng) || !areValidCoordinates(destination?.lat, destination?.lng)) return null;
  const apiKey = process.env.GRAPHHOPPER_API_KEY?.trim();
  if (!apiKey) return null;

  const key = routeCacheKey(origin, destination);
  const cached = routeCache.get(key);
  if (cached && Date.now() - cached.timestamp < ROUTE_CACHE_TTL_MS) return cached.distanceKm;

  try {
    const url = new URL("https://graphhopper.com/api/1/route");
    url.searchParams.set("key", apiKey);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(ROUTE_TIMEOUT_MS),
      body: JSON.stringify({
        profile: "car",
        points: [[Number(origin.lat), Number(origin.lng)], [Number(destination.lat), Number(destination.lng)]],
        "ch.disable": true,
        calc_points: false,
        instructions: false,
        points_encoded: false,
        custom_model: { distance_influence: 100000 },
      }),
    });

    if (!response.ok) {
      console.warn("GraphHopper road distance request failed", response.status);
      return null;
    }

    const data = await response.json();
    const meters = Number(data?.paths?.[0]?.distance);
    if (!Number.isFinite(meters) || meters < 0) return null;

    const distanceKm = meters / 1000;
    routeCache.set(key, { distanceKm, timestamp: Date.now() });
    if (routeCache.size > 800) {
      const oldest = routeCache.keys().next().value;
      if (oldest) routeCache.delete(oldest);
    }
    return distanceKm;
  } catch (error) {
    console.warn("GraphHopper road distance unavailable", error?.name || "request_error");
    return null;
  }
};
