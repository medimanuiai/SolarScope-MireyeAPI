'use client';

import { useCallback, useRef, useState } from 'react';
import { geocodeAddress } from '@/lib/geocoding';
import type { AddressResult } from '@/types';

export function useSearch(onSelect: (result: AddressResult) => void) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback(
    (value: string) => {
      setQuery(value);

      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!value.trim()) {
        setSuggestions([]);
        setIsOpen(false);
        return;
      }

      debounceRef.current = setTimeout(async () => {
        setIsLoading(true);
        try {
          const results = await geocodeAddress(value);
          setSuggestions(results);
          setIsOpen(results.length > 0);
        } catch {
          setSuggestions([]);
        } finally {
          setIsLoading(false);
        }
      }, 350);
    },
    []
  );

  const handleSelect = useCallback(
    (result: AddressResult) => {
      setQuery(result.placeName);
      setSuggestions([]);
      setIsOpen(false);
      onSelect(result);
    },
    [onSelect]
  );

  const handleClear = useCallback(() => {
    setQuery('');
    setSuggestions([]);
    setIsOpen(false);
  }, []);

  return { query, suggestions, isOpen, isLoading, handleChange, handleSelect, handleClear };
}
