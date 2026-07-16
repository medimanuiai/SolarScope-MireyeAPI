'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Factor } from '@/types';

interface WhyPanelProps {
  score: number;
  positiveFactors: Factor[];
  negativeFactors: Factor[];
}

export default function WhyPanel({ score, positiveFactors, negativeFactors }: WhyPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-white/8 overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <span className="text-sm font-semibold text-white">
          Why did this location score {score}?
        </span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-white/40" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4 border-t border-white/5">
              {positiveFactors.length > 0 && (
                <div className="space-y-2 pt-3">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                      Positive Factors
                    </span>
                  </div>
                  {positiveFactors.map((f, i) => (
                    <FactorRow key={i} factor={f} type="positive" />
                  ))}
                </div>
              )}

              {negativeFactors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                    <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">
                      Negative Factors
                    </span>
                  </div>
                  {negativeFactors.map((f, i) => (
                    <FactorRow key={i} factor={f} type="negative" />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FactorRow({ factor, type }: { factor: Factor; type: 'positive' | 'negative' }) {
  const impactColor =
    factor.impact === 'high' ? 'text-white/90' :
    factor.impact === 'medium' ? 'text-white/70' : 'text-white/50';

  return (
    <div className="flex items-start gap-2.5 py-1">
      <div
        className={cn(
          'mt-1 w-1.5 h-1.5 rounded-full shrink-0',
          type === 'positive' ? 'bg-emerald-400' : 'bg-red-400'
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className={cn('text-xs font-medium', impactColor)}>{factor.label}</span>
          <span className="text-[10px] text-white/25">·</span>
          <code className="text-[10px] text-white/30 font-mono">{factor.mireyeField}</code>
          <ExternalLink className="w-2.5 h-2.5 text-white/20 ml-auto shrink-0" />
        </div>
        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">{factor.detail}</p>
      </div>
    </div>
  );
}
