'use client';

import { motion } from 'framer-motion';
import { Building2, MapPin, ChevronRight, Satellite } from 'lucide-react';

interface HeroCardProps {
  onAnalyzeClick: () => void;
}

export default function HeroCard({ onAnalyzeClick }: HeroCardProps) {
  return (
    <motion.div
      initial={{ x: -40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay: 0.3, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-72 sm:w-80"
    >
      <div
        className="rounded-2xl p-6 space-y-5 border border-white/10"
        style={{
          background: 'rgba(0, 0, 0, 0.55)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
      >
        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/20">
          <Satellite className="w-3 h-3 text-amber-400" />
          <span className="text-xs font-medium text-amber-400">Solar Site Intelligence Platform</span>
        </div>

        {/* Headline */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white leading-tight tracking-tight">
            Is this property a good long-term site for solar development?
          </h1>
          <p className="text-sm text-white/55 leading-relaxed">
            Used by solar developers, land investors, and commercial property owners to evaluate sites before committing capital. Our AI analyzes 12 geospatial intelligence layers.
          </p>
        </div>

        {/* CTA */}
        <button
          onClick={onAnalyzeClick}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm text-black bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 active:scale-[0.98] transition-all shadow-lg shadow-amber-500/25"
        >
          <MapPin className="w-4 h-4" />
          Generate Site Intelligence Report
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-base font-bold text-white">{s.value}</p>
              <p className="text-[10px] text-white/40 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

const STATS = [
  { value: '12', label: 'Intel Layers' },
  { value: '100', label: 'Pt Score' },
  { value: 'Federal', label: 'Data Sources' },
];

void Building2;
