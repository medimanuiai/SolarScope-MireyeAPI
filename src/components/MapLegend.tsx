'use client';

import { motion } from 'framer-motion';

const LEGEND = [
  { label: 'Excellent', range: '80–100', color: '#22c55e' },
  { label: 'Good', range: '65–79', color: '#84cc16' },
  { label: 'Average', range: '45–64', color: '#eab308' },
  { label: 'Poor', range: '25–44', color: '#f97316' },
  { label: 'Very Poor', range: '0–24', color: '#ef4444' },
];

export default function MapLegend() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8 }}
      className="absolute bottom-10 left-4 sm:left-6 z-20 rounded-xl px-4 py-3 space-y-2"
      style={{
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider mb-1">
        Solar Suitability
      </p>
      {LEGEND.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: item.color, boxShadow: `0 0 6px ${item.color}60` }}
          />
          <span className="text-xs text-white/70 w-14">{item.label}</span>
          <span className="text-[10px] text-white/30">{item.range}</span>
        </div>
      ))}
    </motion.div>
  );
}
