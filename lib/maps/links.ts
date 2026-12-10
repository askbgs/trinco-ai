export function mapsSearchUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function mapsQueryUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsDirectionsUrl(lat: number, lng: number, mode: "driving" | "walking" | "transit" | "two-wheeler" = "driving") {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode === "two-wheeler" ? "driving" : mode}`;
}

/** Multi-stop route link (Google allows up to ~9 waypoints in URLs). */
export function mapsRouteUrl(points: { lat: number; lng: number }[]) {
  if (points.length === 0) return null;
  if (points.length === 1) return mapsDirectionsUrl(points[0].lat, points[0].lng);
  const origin = points[0];
  const dest = points[points.length - 1];
  const waypoints = points.slice(1, -1).slice(0, 8).map((p) => `${p.lat},${p.lng}`).join("|");
  const base = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${dest.lat},${dest.lng}`;
  return waypoints ? `${base}&waypoints=${encodeURIComponent(waypoints)}` : base;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function mapsConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
}
