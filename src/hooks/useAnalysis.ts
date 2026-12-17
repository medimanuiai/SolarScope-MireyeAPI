'use client';

import { useState, useCallback, useEffect } from 'react';
import type { SolarScore, Coordinates, MireyeAnalysisResponse } from '@/types';

type AnalysisState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; score: SolarScore | null; raw?: MireyeAnalysisResponse }
  | { status: 'error'; message: string };

export function useAnalysis() {
  const [state, setState] = useState<AnalysisState>({ status: 'idle' });

  // Persistence: Load active analysis on mount
  useEffect(() => {
    const saved = localStorage.getItem('solarscope_active_analysis');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Don't persist loading state across reloads
        if (parsed.status === 'success' || parsed.status === 'error') {
          setState(parsed);
        }
      } catch (e) {
        console.error('Failed to load active analysis', e);
      }
    }
  }, []);

  // Persistence: Save active analysis on change
  useEffect(() => {
    // We only want to persist successful or error results
    if (state.status === 'success' || state.status === 'error' || state.status === 'idle') {
      localStorage.setItem('solarscope_active_analysis', JSON.stringify(state));
    }
  }, [state]);

  const analyze = useCallback(async (coords: Coordinates, address: string) => {
    setState({ status: 'loading' });

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: coords.lat, lng: coords.lng, address }),
        signal: AbortSignal.timeout(30_000),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setState(prev => {
          if (prev.status !== 'loading') return prev;
          return { status: 'error', message: data.error ?? 'Analysis failed. Please try again.' };
        });
        return;
      }

      setState(prev => {
        if (prev.status !== 'loading') return prev;
        return { status: 'success', score: data.score, raw: data.raw };
      });
    } catch (err) {
      setState(prev => {
        if (prev.status !== 'loading') return prev;
        const msg =
          err instanceof Error && err.name === 'TimeoutError'
            ? 'Request timed out. Please try again.'
            : 'Network error. Check your connection and try again.';
        return { status: 'error', message: msg };
      });
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  // Allow external components to set a cached result (deterministic reopen)
  const setSuccess = useCallback((score: SolarScore | null, raw?: MireyeAnalysisResponse) => {
    setState({ status: 'success', score, raw });
  }, []);

  return { state, analyze, reset, setSuccess };
}
