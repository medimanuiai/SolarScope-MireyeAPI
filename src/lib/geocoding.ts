/**
 * Mapbox Geocoding helpers
 * Used client-side to convert address strings to coordinates.
 */

import type { AddressResult } from '@/types';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

export async function geocodeAddress(query: string): Promise<AddressResult[]> {
  if (!query.trim()) return [];

  const encoded = encodeURIComponent(query);
  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json` +
    `?country=us&types=address,place,poi&limit=5&access_token=${MAPBOX_TOKEN}`;

  const res = await fetch(url);
  if (!res.ok) return [];

  const data = await res.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.features ?? []).map((f: any) => ({
    placeName: f.place_name as string,
    coordinates: {
      lng: f.center[0] as number,
      lat: f.center[1] as number,
    },
  }));
}
