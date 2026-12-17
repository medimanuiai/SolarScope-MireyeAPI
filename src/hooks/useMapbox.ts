'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { Coordinates, PinnedSite } from '@/types';

interface UseMapboxOptions {
  onLocationClick: (coords: Coordinates) => void;
  onPinClick?: (pin: PinnedSite) => void;
  pins?: PinnedSite[];
}

export function useMapbox({ onLocationClick, onPinClick, pins = [] }: UseMapboxOptions) {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const pinMarkersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const controlsAddedRef = useRef(false);
  const currentStyleRef = useRef<string | null>(null);

  function isCoordinateInUS(lng: number, lat: number) {
    // Same rough bounds used elsewhere for Mireye US coverage
    return lat >= 18 && lat <= 72 && lng >= -180 && lng <= -65;
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

    const savedView = localStorage.getItem('solarscope_map_view');
    let initialView = { center: [-98.5795, 39.8283] as [number, number], zoom: 4 };
    if (savedView) {
      try {
        const parsed = JSON.parse(savedView);
        if (parsed.center && parsed.zoom) initialView = parsed;
      } catch (e) {}
    }

    const initialIsUS = isCoordinateInUS(initialView.center[0], initialView.center[1]);
    const initialStyle = initialIsUS ? 'mapbox://styles/mapbox/satellite-streets-v11' : 'mapbox://styles/mapbox/dark-v11';

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: initialStyle,
      center: initialView.center,
      zoom: initialView.zoom,
      minZoom: 3,
      maxZoom: 18,
    });
    currentStyleRef.current = initialStyle;

    mapRef.current = map;

    map.on('load', () => {
      if (!controlsAddedRef.current) {
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');
        map.addControl(new mapboxgl.ScaleControl(), 'bottom-left');
        controlsAddedRef.current = true;
      }

      setIsLoaded(true);
    });

    map.on('moveend', () => {
      const center = map.getCenter();
      const zoom = map.getZoom();
      localStorage.setItem('solarscope_map_view', JSON.stringify({
        center: [center.lng, center.lat],
        zoom
      }));

      // If the user has panned into/out of the U.S., switch base style accordingly.
      const inUS = isCoordinateInUS(center.lng, center.lat);
      const desiredStyle = inUS ? 'mapbox://styles/mapbox/satellite-streets-v11' : 'mapbox://styles/mapbox/dark-v11';
      if (currentStyleRef.current !== desiredStyle) {
        currentStyleRef.current = desiredStyle;
        try {
          map.setStyle(desiredStyle);
        } catch (e) {
          // If style switch fails for any reason, leave the existing style and continue
          console.error('Failed to switch map style:', e);
        }
      }
    });

    // Click handler for map (exclude marker clicks via short-lived global flag)
    map.on('click', (e) => {
      // If a marker click recently set the global flag, reset and ignore this map click
      if ((window as any).__solarscope_marker_clicked) {
        (window as any).__solarscope_marker_clicked = false;
        return;
      }

      const { lng, lat } = e.lngLat;
      // Use the same bounds as server-side validation (Mireye US coverage)
      if (lat >= 18 && lat <= 72 && lng >= -180 && lng <= -65) {
        onLocationClick({ lat, lng });
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle pinned site markers
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;

    // Remove markers that are no longer in pins
    const pinIds = new Set(pins.map(p => p.id));
    pinMarkersRef.current.forEach((marker, id) => {
      if (!pinIds.has(id)) {
        marker.remove();
        pinMarkersRef.current.delete(id);
      }
    });

    // Add new pins
    pins.forEach(pin => {
      if (!pinMarkersRef.current.has(pin.id)) {
        const el = document.createElement('div');
        el.className = 'pinned-marker';
        el.style.cursor = 'pointer';

        // Style differs for bulk upload pins vs regular pins
        const isBulkPin = (pin as any).isBulkUpload === true;

        if (isBulkPin) {
          // Bulk upload: solid red circle
          el.innerHTML = `
            <div style="
              width: 16px; height: 16px;
              background: #dc2626;
              border-radius: 50%;
              border: 2px solid white;
              box-shadow: 0 2px 8px rgba(220, 38, 38, 0.5);
              transition: all 0.2s;
              cursor: pointer;
            " class="pin-inner"></div>
          `;
        } else {
          // Regular pin: red teardrop
          el.innerHTML = `
            <div style="
              width: 20px; height: 20px;
              background: #ef4444;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              border: 2px solid white;
              box-shadow: 0 2px 10px rgba(239, 68, 68, 0.4);
              transition: box-shadow 0.2s;
              cursor: pointer;
            " class="pin-inner"></div>
          `;
        }

        // Add click handler to the marker element
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          // Set a short-lived global flag so the map click handler can detect marker clicks
          (window as any).__solarscope_marker_clicked = true;
          setTimeout(() => { (window as any).__solarscope_marker_clicked = false; }, 50);
          onPinClick?.(pin);
        });

        // Add hover effect
        el.addEventListener('mouseenter', () => {
          const inner = el.querySelector('.pin-inner') as HTMLElement;
          if (inner) {
            if (isBulkPin) {
              inner.style.boxShadow = '0 4px 16px rgba(220, 38, 38, 0.8)';
              inner.style.transform = 'scale(1.3)';
            } else {
              inner.style.boxShadow = '0 4px 20px rgba(239, 68, 68, 0.8)';
            }
          }
        });

        el.addEventListener('mouseleave', () => {
          const inner = el.querySelector('.pin-inner') as HTMLElement;
          if (inner) {
            if (isBulkPin) {
              inner.style.boxShadow = '0 2px 8px rgba(220, 38, 38, 0.5)';
              inner.style.transform = 'scale(1)';
            } else {
              inner.style.boxShadow = '0 2px 10px rgba(239, 68, 68, 0.4)';
            }
          }
        });

        const marker = new mapboxgl.Marker({ element: el, anchor: isBulkPin ? 'center' : 'bottom' })
          .setLngLat([pin.coordinates.lng, pin.coordinates.lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`<div style="color: black; font-size: 12px; font-weight: 500;">${pin.address}</div>`))
          .addTo(mapRef.current!);
        
        pinMarkersRef.current.set(pin.id, marker);
      }
    });
  }, [pins, isLoaded]);

  const flyTo = useCallback((coords: Coordinates) => {
    if (!mapRef.current) return;

    // Remove existing marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Create custom marker element
    const el = document.createElement('div');
    el.className = 'solar-marker';
    el.innerHTML = `
      <div style="
        width: 32px; height: 32px;
        background: radial-gradient(circle, #fbbf24, #f59e0b);
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 2px solid rgba(255,255,255,0.8);
        box-shadow: 0 4px 20px rgba(251,191,36,0.6);
      "></div>
    `;

    markerRef.current = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([coords.lng, coords.lat])
      .addTo(mapRef.current);

    mapRef.current.flyTo({
      center: [coords.lng, coords.lat],
      zoom: 11,
      duration: 1800,
      essential: true,
    });
  }, []);

  return { containerRef, isLoaded, flyTo };
}
