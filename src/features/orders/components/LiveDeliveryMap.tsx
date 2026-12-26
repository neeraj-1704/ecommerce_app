import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bike, LocateFixed, Navigation, Phone, Star } from 'lucide-react';
import type { Order } from '@/types';
import { Button } from '@/components/ui/Button';

interface LatLng {
  lat: number;
  lng: number;
}

interface LiveDeliveryMapProps {
  orderId: string;
  status: Order['status'];
  customerAddress: string;
}

// Default coordinates (Bangalore city center) used when browser GPS is unavailable/denied
const DEFAULT_USER_LOC: LatLng = { lat: 12.9716, lng: 77.5946 };

const STATUS_PROGRESS: Record<Order['status'], number> = {
  Confirmed: 0,
  Packing: 0.14,
  'Out for delivery': 0.65,
  Delivered: 1,
};

const DELIVERY_PARTNERS = [
  { name: 'Rohan Sharma', rating: 4.9, vehicle: 'KA-01-EV-4821', phone: '+91 98765 43210' },
  { name: 'Arjun Verma', rating: 4.8, vehicle: 'KA-05-EV-2190', phone: '+91 98111 22334' },
  { name: 'Priya Nair', rating: 4.9, vehicle: 'KA-03-EV-7745', phone: '+91 99001 55667' },
];

function buildRoute(store: LatLng, user: LatLng): LatLng[] {
  // Subtle road-like curve waypoints from store -> customer
  return [
    store,
    { lat: store.lat + (user.lat - store.lat) * 0.25 + 0.003, lng: store.lng + (user.lng - store.lng) * 0.2 },
    { lat: store.lat + (user.lat - store.lat) * 0.52 - 0.002, lng: store.lng + (user.lng - store.lng) * 0.55 },
    { lat: store.lat + (user.lat - store.lat) * 0.8 + 0.0015, lng: store.lng + (user.lng - store.lng) * 0.82 },
    user,
  ];
}

function interpolateAlongRoute(route: LatLng[], t: number): LatLng {
  if (t <= 0) return route[0]!;
  if (t >= 1) return route[route.length - 1]!;
  const segments = route.length - 1;
  const scaled = t * segments;
  const idx = Math.min(segments - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const a = route[idx]!;
  const b = route[idx + 1]!;
  return {
    lat: a.lat + (b.lat - a.lat) * localT,
    lng: a.lng + (b.lng - a.lng) * localT,
  };
}

function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sin1 = Math.sin(dLat / 2);
  const sin2 = Math.sin(dLng / 2);
  const c =
    sin1 * sin1 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sin2 * sin2;
  return R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
}

function makePinIcon(emoji: string, bg: string, pulse = false): L.DivIcon {
  return L.divIcon({
    className: 'custom-delivery-pin',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:${bg};color:white;font-size:17px;box-shadow:0 6px 16px rgba(0,0,0,0.28);border:2.5px solid white;">
      ${pulse ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${bg};opacity:0.55;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>` : ''}
      <span>${emoji}</span>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export function LiveDeliveryMap({ orderId, status, customerAddress }: LiveDeliveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const traveledLineRef = useRef<L.Polyline | null>(null);

  const [userLoc, setUserLoc] = useState<LatLng>(DEFAULT_USER_LOC);
  const [locSource, setLocSource] = useState<'default' | 'gps'>('default');
  const [locating, setLocating] = useState(false);

  // Pick a deterministic rider per order ID
  const partner = useMemo(() => {
    const hash = orderId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return DELIVERY_PARTNERS[hash % DELIVERY_PARTNERS.length]!;
  }, [orderId]);

  // Place FreshCart dark-store ~2.2 km northwest of the user's location
  const storeLoc = useMemo<LatLng>(
    () => ({ lat: userLoc.lat + 0.016, lng: userLoc.lng - 0.018 }),
    [userLoc]
  );

  const route = useMemo(() => buildRoute(storeLoc, userLoc), [storeLoc, userLoc]);

  // Smooth rider progress within the current status stage
  const [progress, setProgress] = useState<number>(STATUS_PROGRESS[status]);

  useEffect(() => {
    const target = STATUS_PROGRESS[status];
    setProgress(target);

    if (status !== 'Out for delivery') return;
    // Gently glide rider forward while "Out for delivery"
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev < 0.94 ? Number((prev + 0.018).toFixed(3)) : prev));
    }, 1200);
    return () => window.clearInterval(interval);
  }, [status]);

  const riderLoc = useMemo(() => interpolateAlongRoute(route, progress), [route, progress]);
  const distanceKm = useMemo(() => haversineKm(riderLoc, userLoc), [riderLoc, userLoc]);
  const etaMins = status === 'Delivered' ? 0 : Math.max(1, Math.round(distanceKm * 6 + (status === 'Confirmed' ? 8 : status === 'Packing' ? 5 : 0)));

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocSource('gps');
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  // Initialize Leaflet map when container mounts or user location changes
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const routeCoords = route.map((p) => [p.lat, p.lng] as [number, number]);

    // Dashed remaining full route
    L.polyline(routeCoords, {
      color: '#94a3b8',
      weight: 4,
      dashArray: '8 8',
      opacity: 0.75,
    }).addTo(map);

    // Solid emerald completed path
    traveledLineRef.current = L.polyline([routeCoords[0]!], {
      color: '#059669',
      weight: 5,
      opacity: 0.95,
    }).addTo(map);

    // Store marker
    L.marker([storeLoc.lat, storeLoc.lng], {
      icon: makePinIcon('🏪', '#047857'),
    })
      .addTo(map)
      .bindPopup('<strong>FreshCart Store</strong><br/>Order dispatch hub');

    // Customer location marker
    L.marker([userLoc.lat, userLoc.lng], {
      icon: makePinIcon('🏠', '#0284c7'),
    })
      .addTo(map)
      .bindPopup(`<strong>Your Location</strong><br/>${customerAddress}`);

    // Delivery partner moving marker
    const initialRider = interpolateAlongRoute(route, progress);
    riderMarkerRef.current = L.marker([initialRider.lat, initialRider.lng], {
      icon: makePinIcon('🛵', '#d97706', status === 'Out for delivery'),
      zIndexOffset: 1000,
    })
      .addTo(map)
      .bindPopup(`<strong>${partner.name}</strong><br/>Status: ${status}`);

    const bounds = L.latLngBounds(routeCoords);
    map.fitBounds(bounds, { padding: [46, 46] });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeLoc, userLoc, route, customerAddress, partner.name]);

  // Smoothly move rider marker & update trail whenever progress/status changes
  useEffect(() => {
    const marker = riderMarkerRef.current;
    const line = traveledLineRef.current;
    if (!marker || !line) return;

    marker.setLatLng([riderLoc.lat, riderLoc.lng]);
    marker.setIcon(makePinIcon('🛵', status === 'Delivered' ? '#059669' : '#d97706', status === 'Out for delivery'));
    marker.setPopupContent(`<strong>${partner.name}</strong><br/>Status: ${status}`);

    const completed: [number, number][] = [];
    const steps = 16;
    const maxStep = Math.floor(progress * steps);
    for (let i = 0; i <= maxStep; i++) {
      const pt = interpolateAlongRoute(route, i / steps);
      completed.push([pt.lat, pt.lng]);
    }
    completed.push([riderLoc.lat, riderLoc.lng]);
    line.setLatLngs(completed);
  }, [riderLoc, progress, route, status, partner.name]);

  return (
    <div className="space-y-3 border-b border-stone-100 bg-stone-50/60 p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-950/50">
      {/* Live Rider Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <Bike className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {partner.name}
              </p>
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {partner.rating}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {partner.vehicle} •{' '}
              <a
                href={`tel:${partner.phone}`}
                className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <Phone className="h-3 w-3" />
                {partner.phone}
              </a>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase text-stone-400">
              {status === 'Delivered' ? 'Arrived' : 'Est. Arrival'}
            </p>
            <p className="text-sm font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
              {status === 'Delivered'
                ? 'Delivered ✓'
                : `${etaMins} min • ${distanceKm.toFixed(1)} km`}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={locating}
            onClick={handleUseMyLocation}
          >
            <LocateFixed className="h-3.5 w-3.5 text-emerald-600" />
            {locSource === 'gps' ? 'GPS Active' : 'Use My Location'}
          </Button>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-200 shadow-inner dark:border-stone-700">
        <div ref={mapContainerRef} className="h-72 w-full sm:h-80" />

        {/* Legend pill */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-stone-200/80 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-stone-700 shadow-md backdrop-blur dark:border-stone-700 dark:bg-stone-900/95 dark:text-stone-200">
          <span>🏪 Store</span>
          <span>🛵 Delivery Partner</span>
          <span>🏠 Your Pin</span>
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <Navigation className="h-3 w-3" />
            Live
          </span>
        </div>
      </div>
    </div>
  );
}
