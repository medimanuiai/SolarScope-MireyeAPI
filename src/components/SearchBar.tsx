'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2, MapPin } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { cn } from '@/lib/utils';
import type { AddressResult } from '@/types';

interface SearchBarProps {
  onSelect: (result: AddressResult) => void;
  className?: string;
}

export default function SearchBar({ onSelect, className }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'address' | 'coordinate'>('address');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const { query, suggestions, isOpen, isLoading, handleChange, handleSelect, handleClear } =
    useSearch(onSelect);

  // Close dropdown on outside click
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        // close is handled by blur on input
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Mode toggle */}
      <div className="flex items-center gap-2 mb-2">
        <button
          onClick={() => setMode('address')}
          className={cn('px-2 py-1 rounded-md text-[12px] font-medium', mode === 'address' ? 'bg-gray-100 text-gray-900' : 'text-gray-500')}
        >
          Address
        </button>
        <button
          onClick={() => setMode('coordinate')}
          className={cn('px-2 py-1 rounded-md text-[12px] font-medium', mode === 'coordinate' ? 'bg-gray-100 text-gray-900' : 'text-gray-500')}
        >
          Coordinate
        </button>
      </div>

      {/* Input */}
      <div className="relative flex items-center">
        {mode === 'address' ? (
          <>
            <div className="absolute left-3 flex items-center pointer-events-none">
              {isLoading ? (
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-gray-400" />
              )}
            </div>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="Search any US address…"
              className={cn(
                'w-full pl-9 pr-8 py-2 text-sm text-gray-900 placeholder-gray-400',
                'bg-white border border-gray-200 rounded-xl',
                'outline-none focus:ring-1 focus:ring-amber-300/40 focus:border-amber-300',
                'transition-all duration-200',
              )}
              autoComplete="off"
              spellCheck={false}
            />
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2 w-full">
            <input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude (e.g. 39.712)"
              className="w-full pl-3 pr-3 py-2 text-sm text-white placeholder-white/40 bg-white/10 border border-white/15 rounded-xl outline-none"
            />
            <input
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude (e.g. -112.1292)"
              className="w-full pl-3 pr-3 py-2 text-sm text-white placeholder-white/40 bg-white/10 border border-white/15 rounded-xl outline-none"
            />
          </div>
        )}
        <AnimatePresence>
          {mode === 'address' && query && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={handleClear}
              className="absolute right-2.5 p-0.5 text-white/40 hover:text-white/70 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </AnimatePresence>
        {mode === 'coordinate' && (
          <div className="absolute right-2.5 flex items-center gap-2">
            <button
              onClick={() => {
                const latNum = Number(lat);
                const lngNum = Number(lng);
                if (!isFinite(latNum) || !isFinite(lngNum)) return;
                onSelect({ placeName: `${latNum.toFixed(6)}, ${lngNum.toFixed(6)}`, coordinates: { lat: latNum, lng: lngNum } });
              }}
              className="py-1 px-3 rounded-md bg-amber-500 text-white text-sm"
            >Go</button>
          </div>
        )}
      </div>

      {/* Suggestions dropdown */}
      <AnimatePresence>
        {isOpen && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-2 left-0 right-0 z-[100] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg"
          >
            {suggestions.map((result, i) => (
              <button
                key={i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(result);
                }}
                className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors group"
              >
                <MapPin className="w-3.5 h-3.5 mt-0.5 text-amber-400 shrink-0" />
                <span className="text-sm text-gray-800 group-hover:text-gray-900 transition-colors line-clamp-1">
                  {result.placeName}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
