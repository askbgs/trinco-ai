"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { APIProvider, AdvancedMarker, InfoWindow, Map, Pin, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { ExternalLink, LocateFixed, MapPinOff, Navigation } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { mapsDirectionsUrl, mapsRouteUrl, mapsSearchUrl } from "@/lib/maps/links";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type MapPoint = { id: string; name: string; lat: number; lng: number; href?: string; subtitle?: string };

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";
const TRINCO = { lat: 8.5874, lng: 81.2152 };

function RouteLayer({ points, onError }: { points: MapPoint[]; onError: () => void }) {
  const map = useMap();
  const routes = useMapsLibrary("routes");
  useEffect(() => {
    if (!map || !routes || points.length < 2) return;
    const renderer = new routes.DirectionsRenderer({ map, suppressMarkers: true, polylineOptions: { strokeColor: "#087EA4", strokeWeight: 5, strokeOpacity: 0.85 } });
    const svc = new routes.DirectionsService();
    const wps = points.slice(1, -1).slice(0, 23).map((p) => ({ location: { lat: p.lat, lng: p.lng }, stopover: true }));
    svc
      .route({
        origin: { lat: points[0].lat, lng: points[0].lng },
        destination: { lat: points[points.length - 1].lat, lng: points[points.length - 1].lng },
        waypoints: wps,
        travelMode: google.maps.TravelMode.DRIVING,
      })
      .then((res) => renderer.setDirections(res))
      .catch(onError);
    return () => renderer.setMap(null);
  }, [map, routes, points, onError]);
  return null;
}

function FitBounds({ points, user }: { points: MapPoint[]; user: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || points.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    if (user) bounds.extend(user);
    if (points.length === 1 && !user) {
      map.setCenter({ lat: points[0].lat, lng: points[0].lng });
      map.setZoom(13);
    } else {
      map.fitBounds(bounds, 60);
    }
  }, [map, points, user]);
  return null;
}

export function DestinationMap({
  points,
  showRoute,
  className,
  height = "h-[480px]",
  allowLocate = true,
  onLocate,
}: {
  points: MapPoint[];
  showRoute?: boolean;
  className?: string;
  height?: string;
  allowLocate?: boolean;
  onLocate?: (loc: { lat: number; lng: number }) => void;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  const [user, setUser] = useState<{ lat: number; lng: number } | null>(null);
  const [routeFailed, setRouteFailed] = useState(false);
  const routeUrl = useMemo(() => mapsRouteUrl(points.map((p) => ({ lat: p.lat, lng: p.lng }))), [points]);
  const sel = points.find((p) => p.id === selected);

  function locate() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUser(loc);
        onLocate?.(loc);
      },
      () => alertOnce(t("maps.locationDenied")),
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  }

  if (!API_KEY) {
    return (
      <div className={cn("rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5", className)}>
        <div className="mb-4 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-500/20">
          <MapPinOff className="mt-0.5 size-5 shrink-0" />
          <p>{t("maps.notConfigured")}</p>
        </div>
        <ul className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
          {points.map((p, i) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-sand-50 p-3 ring-1 ring-navy/5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {showRoute && <span className="mr-1.5 text-ocean-500">{i + 1}.</span>}
                  {p.href ? <Link href={p.href} className="hover:text-ocean-600">{p.name}</Link> : p.name}
                </p>
                <p className="text-xs text-navy/50">{p.lat.toFixed(4)}, {p.lng.toFixed(4)}</p>
              </div>
              <a href={mapsDirectionsUrl(p.lat, p.lng)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ocean-600 ring-1 ring-ocean-500/20 hover:bg-ocean-50">
                <Navigation className="size-3.5" /> {t("common.directions")}
              </a>
            </li>
          ))}
        </ul>
        {showRoute && routeUrl && points.length > 1 && (
          <Button asChild variant="secondary" className="mt-4">
            <a href={routeUrl} target="_blank" rel="noopener noreferrer"><ExternalLink /> {t("maps.showRoute")}</a>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-2xl shadow-soft ring-1 ring-navy/5", height, className)}>
      <APIProvider apiKey={API_KEY}>
        <Map defaultCenter={points[0] ? { lat: points[0].lat, lng: points[0].lng } : TRINCO} defaultZoom={11} mapId={MAP_ID} gestureHandling="cooperative" disableDefaultUI={false} streetViewControl={false} className="h-full w-full">
          <FitBounds points={points} user={user} />
          {points.map((p, i) => (
            <AdvancedMarker key={p.id} position={{ lat: p.lat, lng: p.lng }} title={p.name} onClick={() => setSelected(p.id)}>
              <Pin background="#087EA4" borderColor="#0B1F33" glyphColor="#ffffff" glyph={showRoute ? String(i + 1) : undefined} />
            </AdvancedMarker>
          ))}
          {user && (
            <AdvancedMarker position={user} title="You">
              <span className="block size-4 rounded-full bg-teal-brand ring-4 ring-white shadow" />
            </AdvancedMarker>
          )}
          {sel && (
            <InfoWindow position={{ lat: sel.lat, lng: sel.lng }} onCloseClick={() => setSelected(null)} headerContent={<strong>{sel.name}</strong>}>
              <div className="space-y-2 text-sm">
                {sel.subtitle && <p className="text-navy/70">{sel.subtitle}</p>}
                <div className="flex gap-3">
                  {sel.href && <Link href={sel.href} className="font-semibold text-ocean-600">{t("common.learnMore")}</Link>}
                  <a href={mapsSearchUrl(sel.lat, sel.lng)} target="_blank" rel="noopener noreferrer" className="font-semibold text-ocean-600">{t("common.openInMaps")}</a>
                </div>
              </div>
            </InfoWindow>
          )}
          {showRoute && !routeFailed && <RouteLayer points={points} onError={() => setRouteFailed(true)} />}
        </Map>
      </APIProvider>
      <div className="absolute bottom-3 left-3 flex gap-2">
        {allowLocate && (
          <Button size="sm" variant="secondary" onClick={locate}><LocateFixed /> {t("maps.locate")}</Button>
        )}
        {showRoute && routeUrl && points.length > 1 && (
          <Button asChild size="sm" variant="secondary"><a href={routeUrl} target="_blank" rel="noopener noreferrer"><ExternalLink /> {t("maps.showRoute")}</a></Button>
        )}
      </div>
    </div>
  );
}

let alerted = false;
function alertOnce(msg: string) {
  if (alerted) return;
  alerted = true;
  import("sonner").then(({ toast }) => toast.error(msg));
}
