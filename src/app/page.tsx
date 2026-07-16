'use client';

import dynamic from "next/dynamic";

// Mapbox GL requires browser APIs - must be client-only
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen bg-[#05050f] flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin mx-auto" />
        <p className="text-sm text-white/40">Loading SolarScope AI...</p>
      </div>
    </div>
  ),
});

export default function Home() {
  return <MapView />;
}
