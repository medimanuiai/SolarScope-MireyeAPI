'use client';

import dynamic from "next/dynamic";

// Mapbox GL requires browser APIs - must be client-only
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
      <div className="w-screen h-screen flex items-center justify-center" style={{ background: 'var(--background)' }}>
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-2 border-amber-300/30 border-t-amber-400 animate-spin mx-auto" />
          <p className="text-sm text-gray-600">Loading SolarScope AI...</p>
        </div>
      </div>
  ),
});

export default function Home() {
  return <MapView />;
}
