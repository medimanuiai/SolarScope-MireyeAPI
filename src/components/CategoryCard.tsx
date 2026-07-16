'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { ScoringCategory } from '@/types';
import {
  CloudRain,
  Flame,
  Zap,
  Thermometer,
  TreeDeciduous,
  Mountain,
  Sun,
  AlertTriangle,
  Layers,
  Route,
  Droplets,
  Wrench,
} from 'lucide-react';

interface CategoryCardProps {
  category: ScoringCategory;
  index: number;
}

const ICONS: Record<string, React.ReactNode> = {
  solar_resource:           <Sun className="w-4 h-4" />,
  buildability:             <Mountain className="w-4 h-4" />,
  terrain:                  <Mountain className="w-4 h-4" />,
  flood_risk:               <CloudRain className="w-4 h-4" />,
  wildfire_risk:            <Flame className="w-4 h-4" />,
  land_cover:               <Layers className="w-4 h-4" />,
  grid_accessibility:       <Zap className="w-4 h-4" />,
  utility_access:           <Zap className="w-4 h-4" />,
  climate:                  <Thermometer className="w-4 h-4" />,
  natural_hazards:          <AlertTriangle className="w-4 h-4" />,
  tree_cover:               <TreeDeciduous className="w-4 h-4" />,
  road_accessibility:       <Route className="w-4 h-4" />,
  wetland_exposure:         <Droplets className="w-4 h-4" />,
  construction_feasibility: <Wrench className="w-4 h-4" />,
};

const STATUS_COLORS: Record<ScoringCategory['status'], { bg: string; text: string; ring: string }> = {
  excellent: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', ring: 'ring-emerald-500/20' },
  good: { bg: 'bg-lime-500/15', text: 'text-lime-400', ring: 'ring-lime-500/20' },
  average: { bg: 'bg-yellow-500/15', text: 'text-yellow-400', ring: 'ring-yellow-500/20' },
  poor: { bg: 'bg-orange-500/15', text: 'text-orange-400', ring: 'ring-orange-500/20' },
  critical: { bg: 'bg-red-500/15', text: 'text-red-400', ring: 'ring-red-500/20' },
};

const STATUS_LABELS: Record<ScoringCategory['status'], string> = {
  excellent: 'Excellent',
  good: 'Good',
  average: 'Average',
  poor: 'Poor',
  critical: 'Critical',
};

export default function CategoryCard({ category, index }: CategoryCardProps) {
  const colors = STATUS_COLORS[category.status];
  const icon = ICONS[category.id] ?? <Sun className="w-4 h-4" />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.05, duration: 0.35 }}
      className="rounded-xl p-4 border border-white/8 space-y-3"
      style={{ background: 'rgba(255,255,255,0.04)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn('p-1.5 rounded-lg', colors.bg, colors.text)}>
            {icon}
          </span>
          <span className="text-sm font-semibold text-white">{category.label}</span>
        </div>
        <span
          className={cn(
            'text-xs font-medium px-2 py-0.5 rounded-full ring-1',
            colors.bg, colors.text, colors.ring
          )}
        >
          {STATUS_LABELS[category.status]}
        </span>
      </div>

      {/* Score bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/40">Score</span>
          <span className={cn('text-xs font-bold', colors.text)}>{category.score}/100</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${category.score}%` }}
            transition={{ delay: 0.2 + index * 0.05, duration: 0.7, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(to right, ${scoreBarColor(category.score)})`,
            }}
          />
        </div>
      </div>

      {/* Explanation */}
      <p className="text-xs text-white/55 leading-relaxed">{category.explanation}</p>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-white/5">
        <span className="text-[10px] text-white/30 truncate">{category.source}</span>
        <span className="text-[10px] text-white/30 shrink-0 ml-2">
          {category.confidence}% confidence
        </span>
      </div>
    </motion.div>
  );
}

function scoreBarColor(score: number): string {
  if (score >= 80) return '#22c55e, #4ade80';
  if (score >= 65) return '#84cc16, #a3e635';
  if (score >= 45) return '#eab308, #fbbf24';
  if (score >= 25) return '#f97316, #fb923c';
  return '#ef4444, #f87171';
}
