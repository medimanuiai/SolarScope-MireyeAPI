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
          // If user entered coordinates like `39.712,-112.1292` or `39.712 -112.1292`, parse directly
          const coordMatch = value.trim().match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/);
          if (coordMatch) {
            const lat = Number(coordMatch[1]);
            const lng = Number(coordMatch[2]);
            const res: AddressResult = {
              placeName: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
              coordinates: { lat, lng },
            };
            setSuggestions([res]);
            setIsOpen(true);
          } else {
            const results = await geocodeAddress(value);
            setSuggestions(results);
            setIsOpen(results.length > 0);
          }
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
