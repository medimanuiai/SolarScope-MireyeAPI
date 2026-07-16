'use client';

import { useCallback, useLayoutEffect, useRef, useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useMapbox } from '@/hooks/useMapbox';
import { useAnalysis } from '@/hooks/useAnalysis';
import { geocodeAddress } from '@/lib/geocoding';
import Navbar from '@/components/Navbar';
import HeroCard from '@/components/HeroCard';
import ResultPanel from '@/components/ResultPanel';
import AIAssistant from '@/components/AIAssistant';
// ComparePanel removed per request
import PinnedLocationsPanel from '@/components/PinnedLocationsPanel';
import BulkUploadModal from '@/components/BulkUploadModal';
import NotesPanel from '@/components/NotesPanel';
import { GitBranch, Info, BarChart3, Menu } from 'lucide-react';
import type { AddressResult, Coordinates, PinnedSite } from '@/types';

// Load persisted pinned sites synchronously
function loadPersistedPins(): PinnedSite[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem('solarscope_pinned_sites');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Failed to load pinned sites:', e);
    return [];
  }
}

// Load persisted UI state
function loadPersistedUIState() {
  if (typeof window === 'undefined') return {};
  try {
    const saved = localStorage.getItem('solarscope_ui_state');
    return saved ? JSON.parse(saved) : {};
  } catch (e) {
    console.error('Failed to load UI state:', e);
    return {};
  }
}

export default function MapView() {
  // Initialize with persisted data
  const persistedUI = loadPersistedUIState();
  const [showHero, setShowHero] = useState(persistedUI.showHero !== false);
  const [showChat, setShowChat] = useState(persistedUI.showChat === true);
  // compare-all feature removed
  const [showPinnedMenu, setShowPinnedMenu] = useState(persistedUI.showPinnedMenu === true);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [currentAddress, setCurrentAddress] = useState('');
  const [pinnedSites, setPinnedSites] = useState<PinnedSite[]>(loadPersistedPins);
  // compareSites removed
  const { state: analysisState, analyze, reset, setSuccess } = useAnalysis();

  // Save UI state on changes
  useEffect(() => {
    localStorage.setItem('solarscope_ui_state', JSON.stringify({
      showChat, showPinnedMenu, showHero
    }));
  }, [showChat, showPinnedMenu, showHero]);

  // Save Pins on changes (including notes)
  useEffect(() => {
    localStorage.setItem('solarscope_pinned_sites', JSON.stringify(pinnedSites));
  }, [pinnedSites]);

  const flyToRef = useRef<((coords: Coordinates) => void) | null>(null);

  const handleLocationClick = useCallback(
    async (coords: Coordinates) => {
      setShowHero(false);
      setShowChat(false);
      // Do not open the notes panel when clicking the map — close it instead
      setShowNotes(false);
      flyToRef.current?.(coords);
      const results = await geocodeAddress(`${coords.lat},${coords.lng}`).catch(() => []);
      const address = results[0]?.placeName ?? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
      setCurrentAddress(address);
      analyze(coords, address);
    },
    [analyze]
  );

  const handlePinClick = useCallback((pin: PinnedSite) => {
    setShowHero(false);
    setShowChat(false);
    setShowPinnedMenu(false);
    setShowNotes(true);
    setCurrentAddress(pin.address);
    // If this pin already has a persisted score/raw, reuse it to ensure deterministic results
    if (pin.score) {
      setSuccess(pin.score, (pin as any).raw);
    } else {
      // Otherwise call analyze to fetch from Mireye and persist afterwards
      analyze(pin.coordinates, pin.address);
    }
    flyToRef.current?.(pin.coordinates);
  }, [analyze]);

  const { containerRef, flyTo } = useMapbox({ 
    onLocationClick: handleLocationClick,
    onPinClick: handlePinClick,
    pins: pinnedSites 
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
      // Persist immediately
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleRemoveSite = useCallback((id: string) => {
    setPinnedSites(prev => {
      const next = prev.filter(s => s.id !== id);
      // Persist immediately
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleUpdateSiteNotes = useCallback((id: string, notes: string) => {
    setPinnedSites(prev => {
      const updated = prev.map(site =>
        site.id === id ? { ...site, notes } : site
      );
      // Persist immediately on note update
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleBulkUploadPins = useCallback((bulkPins: Array<{ address: string; coordinates: Coordinates }>) => {
    setPinnedSites(prev => {
      const newPins = bulkPins.map((pin, idx) => ({
        id: `bulk_${Date.now()}_${idx}`,
        address: pin.address,
        coordinates: pin.coordinates,
        isBulkUpload: true,
      }));
      const updated = [...prev, ...newPins];
      localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isLoading = analysisState.status === 'loading';
  const score = analysisState.status === 'success' ? analysisState.score : null;
  const raw = analysisState.status === 'success' ? analysisState.raw : undefined;
  const error = analysisState.status === 'error' ? analysisState.message : null;
  const isPanelOpen = isLoading || !!score || !!error;
  const pinnedIds = pinnedSites.map(s => s.id);
  
  // Compare mode removed

  // When analysis completes successfully, persist the result into the pinned site (if present)
  useEffect(() => {
    if (analysisState.status === 'success' && currentAddress) {
      setPinnedSites(prev => {
        const updated = prev.map(site => {
          if (site.address === currentAddress) {
            return { ...site, score: analysisState.score, raw: analysisState.raw };
          }
          return site;
        });
        localStorage.setItem('solarscope_pinned_sites', JSON.stringify(updated));
        return updated;
      });
    }
  }, [analysisState, currentAddress]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0a0a1a]">
      {/* Map container */}
      <div
        ref={containerRef}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
      />

      {/* Fade overlay top */}
      <div
        className="absolute top-0 left-0 right-0 h-28 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)' }}
      />

      {/* Navbar */}
      <Navbar onSearch={handleSearchSelect} onBulkUpload={() => setShowBulkUpload(true)} />

      {/* Hero card */}
      {showHero && !isPanelOpen && (
        <HeroCard onAnalyzeClick={handleAnalyzeClick} />
      )}

      {/* Click hint */}
      {!showHero && !isPanelOpen && (
        <div
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full text-xs text-white/50 pointer-events-none"
          style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(8px)' }}
        >
          Click anywhere on the map to generate a Site Intelligence Report
        </div>
      )}

      {/* Compare floating button - HIDDEN */}

      {/* Left-side menu button */}
      <button
        onClick={() => setShowPinnedMenu(!showPinnedMenu)}
        className="absolute top-20 left-4 z-30 p-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/20 transition-all flex items-center gap-2 text-white text-sm font-medium group"
        title="View pinned sites"
      >
        <Menu className="w-4 h-4" />
        {pinnedSites.length > 0 && (
          <span className="inline-flex items-center justify-center w-5 h-5 bg-amber-500 text-amber-900 text-xs font-bold rounded-full group-hover:bg-amber-400 transition-colors">
            {pinnedSites.length}
          </span>
        )}
      </button>

      {/* Bottom-left: About & GitHub links (under Mapbox logo) */}
      <div className="absolute bottom-12 left-2 z-20 flex flex-col gap-1">
        <a
          href="#about"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white/45 hover:text-white/80 transition-colors"
          style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)' }}
        >
          <Info className="w-3 h-3" />
          About
        </a>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white/45 hover:text-white/80 transition-colors"
          style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)' }}
        >
          <GitBranch className="w-3 h-3" />
          GitHub
        </a>
      </div>

      {/* Result panel */}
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

      {/* AI Assistant */}
      <AnimatePresence>
        {showChat && (score || pinnedSites.length > 0) && (
          <AIAssistant
            score={score}
            onClose={() => {
              setShowChat(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Compare panel removed */}

      {/* Pinned Locations Panel */}
      <PinnedLocationsPanel
        sites={pinnedSites}
        isOpen={showPinnedMenu}
        onClose={() => setShowPinnedMenu(false)}
        onSelectSite={handlePinClick}
        onRemoveSite={handleRemoveSite}
        onUpdateSiteNotes={handleUpdateSiteNotes}
        // compare removed
      />
      

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        isOpen={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        onAddPins={handleBulkUploadPins}
      />

      {/* Notes Panel - shown during analysis */}
      {isPanelOpen && (
        <NotesPanel
          isOpen={showNotes}
          address={currentAddress}
          notes={pinnedSites.find(s => s.address === currentAddress)?.notes || ''}
          onNotesChange={(notes) => {
            const site = pinnedSites.find(s => s.address === currentAddress);
            if (site) {
              handleUpdateSiteNotes(site.id, notes);
            }
          }}
          onClose={() => setShowNotes(false)}
        />
      )}
    </div>
  );
}
