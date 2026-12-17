'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sun, Upload } from 'lucide-react';
import SearchBar from './SearchBar';
import type { AddressResult } from '@/types';

interface NavbarProps {
  onSearch: (result: AddressResult) => void;
  onBulkUpload?: () => void;
}

export default function Navbar({ onSearch, onBulkUpload }: NavbarProps) {
  return (
    <motion.nav
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="h-16 grid grid-cols-[1fr_minmax(0,28rem)_1fr] items-center px-4 sm:px-6 border-b border-gray-200 bg-white shrink-0"
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
    >
      {/* Logo - Left */}
      <Link href="/" className="flex items-center gap-2 justify-self-start shrink-0 group">
        <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 shadow-md group-hover:shadow-lg transition-shadow">
          <Sun className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-sm text-gray-900 tracking-tight hidden sm:block">
          SolarScope<span className="text-amber-500"> AI</span>
        </span>
      </Link>

      {/* Search - Centered & Flexible */}
      <div className="w-full min-w-0">
        <SearchBar onSelect={onSearch} />
      </div>

      {/* Bulk Upload - Right */}
      {onBulkUpload && (
        <button
          onClick={onBulkUpload}
          className="flex items-center gap-2 justify-self-end px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 border border-gray-200 transition-all shrink-0"
          title="Bulk upload addresses"
        >
          <Upload className="w-4 h-4" />
          <span className="hidden sm:inline text-xs">Upload</span>
        </button>
      )}
    </motion.nav>
  );
}
