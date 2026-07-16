'use client';

import { useRef, useEffect } from 'react';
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
      {/* Input */}
      <div className="relative flex items-center">
        <div className="absolute left-3 flex items-center pointer-events-none">
          {isLoading ? (
            <Loader2 className="w-4 h-4 text-white/40 animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-white/40" />
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search any US address…"
          className={cn(
            'w-full pl-9 pr-8 py-2 text-sm text-white placeholder-white/40',
            'bg-white/10 border border-white/15 rounded-xl',
            'backdrop-blur-md',
            'outline-none focus:ring-1 focus:ring-amber-400/50 focus:border-amber-400/40',
            'transition-all duration-200',
          )}
          autoComplete="off"
          spellCheck={false}
        />
        <AnimatePresence>
          {query && (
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
      </div>

      {/* Suggestions dropdown */}
      <AnimatePresence>
        {isOpen && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-2 left-0 right-0 z-[100] overflow-hidden rounded-xl border border-white/10 bg-black/80 backdrop-blur-xl shadow-2xl"
          >
            {suggestions.map((result, i) => (
              <button
                key={i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(result);
                }}
                className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-white/10 transition-colors group"
              >
                <MapPin className="w-3.5 h-3.5 mt-0.5 text-amber-400 shrink-0" />
                <span className="text-sm text-white/80 group-hover:text-white transition-colors line-clamp-1">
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
