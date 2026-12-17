"use client";

import { useCallback, useLayoutEffect, useRef, useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { useMapbox } from "@/hooks/useMapbox";
import { useAnalysis } from "@/hooks/useAnalysis";
import { calculateSolarScore } from "@/lib/scoring";
import { geocodeAddress } from "@/lib/geocoding";
import Navbar from "@/components/Navbar";
import HeroCard from "@/components/HeroCard";
import ResultPanel from "@/components/ResultPanel";
import AIAssistant from "@/components/AIAssistant";
import PinnedLocationsPanel from "@/components/PinnedLocationsPanel";
import BulkUploadModal from "@/components/BulkUploadModal";
import NotesPanel from "@/components/NotesPanel";
import { GitBranch, Info, Menu } from "lucide-react";
import type { AddressResult, Coordinates, PinnedSite } from "@/types";

// Load persisted pinned sites synchronously
function loadPersistedPins(): PinnedSite[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem("solarscope_pinned_sites");
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error("Failed to load pinned sites:", e);
    return [];
  }
}

// Load persisted UI state
function loadPersistedUIState() {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem("solarscope_ui_state");
    return saved ? JSON.parse(saved) : {};
  } catch (e) {
    console.error("Failed to load UI state:", e);
    return {};
  }
}

export default function MapView() {
  // Initialize with persisted data
  const persistedUI = loadPersistedUIState();
  const [showHero, setShowHero] = useState(persistedUI.showHero !== false);
  const [showChat, setShowChat] = useState(persistedUI.showChat === true);
  const [showPinnedMenu, setShowPinnedMenu] = useState(persistedUI.showPinnedMenu === true);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [currentAddress, setCurrentAddress] = useState("");
  const [pinnedSites, setPinnedSites] = useState<PinnedSite[]>(loadPersistedPins);
  const { state: analysisState, analyze, reset, setSuccess } = useAnalysis();

  // Save UI state on changes
  useEffect(() => {
    localStorage.setItem(
      "solarscope_ui_state",
      JSON.stringify({ showChat, showPinnedMenu, showHero })
    );
  }, [showChat, showPinnedMenu, showHero]);

  // Save Pins on changes (including notes)
  useEffect(() => {
    localStorage.setItem("solarscope_pinned_sites", JSON.stringify(pinnedSites));
  }, [pinnedSites]);

  const flyToRef = useRef<((coords: Coordinates) => void) | null>(null);

  const handleLocationClick = useCallback(
    async (coords: Coordinates) => {
      setShowHero(false);
      setShowChat(false);
      setShowNotes(false);
      flyToRef.current?.(coords);
      const results = await geocodeAddress(`${coords.lat},${coords.lng}`).catch(() => [] as any[]);
      const address = results[0]?.placeName ?? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
      setCurrentAddress(address);
      analyze(coords, address);
    },
    [analyze]
  );

  const handlePinClick = useCallback(
    (pin: PinnedSite) => {
      setShowHero(false);
      setShowChat(false);
      setShowPinnedMenu(false);
      setShowNotes(true);
      setCurrentAddress(pin.address);
      if (pin.score) {
        setSuccess(pin.score, (pin as any).raw);
      } else if ((pin as any).raw) {
        try {
          const computed = calculateSolarScore((pin as any).raw, pin.address);
          setSuccess(computed, (pin as any).raw);
          setPinnedSites(prev => {
            const updated = prev.map(site => site.id === pin.id ? { ...site, score: computed, raw: (pin as any).raw } : site);
            localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
            return updated;
          });
        } catch (e) {
          analyze(pin.coordinates, pin.address);
        }
      } else {
        analyze(pin.coordinates, pin.address);
      }
      flyToRef.current?.(pin.coordinates);
    },
    [analyze, setSuccess]
  );

  const { containerRef, flyTo } = useMapbox({
    onLocationClick: handleLocationClick,
    onPinClick: handlePinClick,
    pins: pinnedSites,
  });
  useLayoutEffect(() => { flyToRef.current = flyTo; });

  const handleSearchSelect = useCallback(
    (result: AddressResult) => {
      setShowHero(false);
      setShowChat(false);
      flyTo(result.coordinates);
      analyze(result.coordinates, result.placeName);
    },
    [flyTo, analyze]
  );

  const handleAnalyzeClick = useCallback(() => {
    setShowHero(false);
    document.querySelector<HTMLInputElement>('input[type="text"]')?.focus();
  }, []);

  const handleClose = useCallback(() => {
    reset();
    setShowHero(true);
    setShowChat(false);
    setShowPinnedMenu(false);
    setShowNotes(false);
  }, [reset]);

  const handlePin = useCallback((site: PinnedSite) => {
    setPinnedSites(prev => {
      if (prev.find(s => s.id === site.id)) return prev;
      const updated = [...prev, site];
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleRemoveSite = useCallback((id: string) => {
    setPinnedSites(prev => {
      const next = prev.filter(s => s.id !== id);
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleUpdateSiteNotes = useCallback((id: string, notes: string) => {
    setPinnedSites(prev => {
      const updated = prev.map(site => site.id === id ? { ...site, notes } : site);
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleBulkUploadPins = useCallback((bulkPins: Array<{ address: string; coordinates: Coordinates }>) => {
    setPinnedSites(prev => {
      const newPins = bulkPins.map((pin, idx) => ({ id: `bulk_${Date.now()}_${idx}`, address: pin.address, coordinates: pin.coordinates, isBulkUpload: true }));
      const updated = [...prev, ...newPins];
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isLoading = analysisState.status === 'loading';
  const score = analysisState.status === 'success' ? analysisState.score : null;
  const raw = analysisState.status === 'success' ? analysisState.raw : undefined;
  const error = analysisState.status === 'error' ? analysisState.message : null;
  const isPanelOpen = isLoading || !!score || !!error || !!(analysisState.status === 'success' && analysisState.raw);

  // Persist analysis results into pinned site if applicable
  useEffect(() => {
    if (analysisState.status === 'success' && currentAddress) {
      setPinnedSites(prev => {
        const updated = prev.map(site => site.address === currentAddress ? { ...site, score: analysisState.score, raw: analysisState.raw } : site);
        localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
        return updated;
      });
    }
  }, [analysisState, currentAddress]);

  return (
    <div className="w-screen h-screen flex flex-col" style={{ background: 'var(--background)' }}>
      {/* Top Navbar */}
      <Navbar onSearch={handleSearchSelect} onBulkUpload={() => setShowBulkUpload(true)} />

      {/* Main Content Grid: Left Sidebar | Center Map | Right Panel */}
      <div className="flex-1 grid grid-cols-[280px_1fr_380px] gap-0 overflow-hidden">
        {/* Left Sidebar (Blue Section) */}
        <div className="bg-white border-r border-gray-200 flex flex-col overflow-y-auto">
          {/* Pinned Sites Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 p-4 z-40">
            <button
              onClick={() => setShowPinnedMenu(!showPinnedMenu)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 transition-colors"
              title="Toggle pinned sites"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Menu className="w-4 h-4" />
                Pinned Sites
              </span>
              {pinnedSites.length > 0 && (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-amber-500 text-white text-xs font-bold rounded-full">
                  {pinnedSites.length}
                </span>
              )}
            </button>
          </div>

          {/* Pinned Sites List */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {pinnedSites.length > 0 ? (
              pinnedSites.map(site => (
                <button
                  key={site.id}
                  onClick={() => handlePinClick(site)}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-amber-50 border border-gray-200 hover:border-amber-300 transition-all group"
                >
                  <p className="text-xs font-semibold text-gray-900 group-hover:text-amber-700 line-clamp-2">
                    {site.address}
                  </p>
                  {site.score && (
                    <p className="text-xs text-gray-600 mt-1">Score: {site.score.overall}/100</p>
                  )}
                </button>
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">No pinned sites yet</p>
            )}
          </div>

          {/* Bottom Links */}
          <div className="border-t border-gray-200 p-3 space-y-2">
            <a
              href="#about"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <Info className="w-3.5 h-3.5" />
              About
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5" />
              GitHub
            </a>
          </div>
        </div>

        {/* Center: Map (Red Section) */}
        <div className="relative bg-white overflow-hidden">
          <div ref={containerRef} className="w-full h-full" />

          {/* Fade overlay at top */}
          <div
            className="absolute top-0 left-0 right-0 h-16 z-10 pointer-events-none"
            style={{ background: 'linear-gradient(to bottom, rgba(11,15,23,0.8), transparent)' }}
          />

          {/* Hero Card - centered */}
          {showHero && !isPanelOpen && (
            <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <div className="pointer-events-auto">
                <HeroCard onAnalyzeClick={handleAnalyzeClick} />
              </div>
            </div>
          )}

          {/* Click Hint */}
          {!showHero && !isPanelOpen && (
            <div
              className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full text-xs text-gray-700 font-medium pointer-events-none"
              style={{ background: 'rgba(17,24,39,0.95)', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}
            >
              Click on the map to generate a Site Intelligence Report
            </div>
          )}
        </div>

        {/* Right Panel: Information (Yellow Section) */}
        <div className="bg-white border-l border-gray-200 flex flex-col overflow-hidden">
          <ResultPanel
            score={score}
            raw={raw}
            isLoading={isLoading}
            error={error}
            onClose={handleClose}
            onPin={handlePin}
            onUnpin={handleRemoveSite}
            onUpdateNotes={handleUpdateSiteNotes}
            onAskAI={() => setShowChat(true)}
            pinnedSites={pinnedSites}
          />
        </div>
      </div>

      {/* AI Assistant Overlay */}
      <AnimatePresence>
        {showChat && (score || pinnedSites.length > 0) && (
          <AIAssistant score={score} onClose={() => setShowChat(false)} />
        )}
      </AnimatePresence>

      {/* Modals */}
      <BulkUploadModal isOpen={showBulkUpload} onClose={() => setShowBulkUpload(false)} onAddPins={handleBulkUploadPins} />

      {/* Notes Panel - shown during analysis */}
      {isPanelOpen && (
        <NotesPanel
          isOpen={showNotes}
          address={currentAddress}
          notes={pinnedSites.find(s => s.address === currentAddress)?.notes || ''}
          onNotesChange={(notes) => {
            const site = pinnedSites.find(s => s.address === currentAddress);
            if (site) handleUpdateSiteNotes(site.id, notes);
          }}
          onClose={() => setShowNotes(false)}
        />
      )}
    </div>
  );
}
