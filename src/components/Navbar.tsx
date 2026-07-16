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
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center px-4 sm:px-6 py-3"
      style={{
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)',
        backdropFilter: 'blur(0px)',
      }}
    >
      {/* Logo - Fixed Left */}
      <div className="flex-[1] flex justify-start min-w-[120px]">
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30 group-hover:shadow-amber-500/50 transition-shadow">
            <Sun className="w-4 h-4 text-white" />
          </div>
          <span className="hidden sm:block font-semibold text-sm text-white tracking-tight">
            SolarScope<span className="text-amber-400"> AI</span>
          </span>
        </Link>
      </div>

      {/* Search - Centered */}
      <div className="flex-[2] max-w-xl flex justify-center">
        <div className="w-full">
          <SearchBar onSelect={onSearch} />
        </div>
      </div>

      {/* Right Spacer - Balance */}
      <div className="flex-[1] hidden md:flex justify-end min-w-[120px]">
        {onBulkUpload && (
          <button
            onClick={onBulkUpload}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white/80 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/20 transition-all"
            title="Bulk upload addresses from PDF"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Upload Addresses</span>
          </button>
        )}
      </div>
    </motion.nav>
  );
}
