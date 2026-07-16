'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, MapPin, Clock, Loader2, AlertCircle, ChevronRight,
  Pin, GitCompare, MessageSquare, CheckCircle2, AlertTriangle,
  Zap, Route, Building2, Droplets, Flame, TreeDeciduous,
  Sun, Mountain, Layers, Thermometer, ShieldCheck, Database, FileText,
} from 'lucide-react';
import ScoreCircle from './ScoreCircle';
import CategoryCard from './CategoryCard';
import WhyPanel from './WhyPanel';
import { cn } from '@/lib/utils';
import type { SolarScore, ScoringCategory, PinnedSite, MireyeAnalysisResponse } from '@/types';

interface ResultPanelProps {
  score: SolarScore | null;
  raw?: MireyeAnalysisResponse;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onPin?: (site: PinnedSite) => void;
  onUnpin?: (id: string) => void;
  onUpdateNotes?: (id: string, notes: string) => void;
  onAskAI?: () => void;
  onCompare?: () => void;
  pinnedSites?: PinnedSite[];
}

type Tab = 'overview' | 'report' | 'data';

const LOADING_STEPS = [
  'Querying Mireye geospatial intelligence...',
  'Fetching solar irradiance from NREL NSRDB...',
  'Analyzing FEMA flood zones and wetlands...',
  'Evaluating grid and road infrastructure...',
  'Calculating Site Intelligence Score...',
];

export default function ResultPanel({
  score, raw, isLoading, error, onClose, onPin, onUnpin, onUpdateNotes, onAskAI, onCompare, pinnedSites = [],
}: ResultPanelProps) {
  const isVisible = isLoading || !!score || !!error;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const pinnedIds = pinnedSites.map(s => s.id);

  useEffect(() => {
    if (score) {
      setActiveTab('overview');
      scrollRef.current?.scrollTo({ top: 0 });
    }
  }, [score]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="fixed right-0 top-0 bottom-0 z-[70] w-full sm:w-[420px] flex flex-col"
          onClick={(e) => e.stopPropagation()}
          style={{
            background: 'rgba(5, 5, 15, 0.9)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            borderLeft: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {/* Close */}
          <div className="absolute top-5 right-5 z-[9999]">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all cursor-pointer group shadow-2xl active:scale-90"
              aria-label="Close panel"
            >
              <X className="w-5 h-5 text-white pointer-events-none" />
            </button>
          </div>

          {/* Loading */}
          {isLoading && !score && (
            <div className="flex-1 flex flex-col items-center justify-center gap-5 p-8">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-white/10 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
                </div>
                <div className="absolute inset-0 rounded-full border-2 border-amber-400/20 animate-ping" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-bold text-white">Generating Site Intelligence Report</p>
                <p className="text-xs text-white/40">Querying 15+ federal geospatial data sources...</p>
              </div>
              <div className="w-full max-w-xs space-y-2">
                {LOADING_STEPS.map((step, i) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.5 }}
                    className="flex items-center gap-2 text-xs text-white/40"
                  >
                    <ChevronRight className="w-3 h-3 text-amber-400/60 shrink-0" />
                    {step}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && !isLoading && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
              <div className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center">
                <AlertCircle className="w-7 h-7 text-red-400" />
              </div>
              <div className="text-center space-y-1.5">
                <p className="text-sm font-semibold text-white">Analysis Failed</p>
                <p className="text-xs text-white/50 leading-relaxed max-w-xs">{error}</p>
              </div>
            </div>
          )}

          {/* Score Result */}
          {score && (
            <>
              {/* Header */}
              <div
                className="px-5 pt-12 pb-4 shrink-0"
                style={{
                  background: 'linear-gradient(to bottom, rgba(251,191,36,0.06), transparent)',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <p className="text-[10px] font-semibold text-amber-400/70 uppercase tracking-widest">
                      Site Intelligence Report
                    </p>
                    <h2 className="text-sm font-bold text-white leading-snug">
                      {score.address.split(',')[0]}
                    </h2>
                    <p className="text-[11px] text-white/35 truncate">{score.address.split(',').slice(1).join(',').trim()}</p>
                    <div className="flex items-center gap-2 text-[10px] text-white/30 pt-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(score.analyzedAt).toLocaleString()}
                    </div>
                  </div>
                  <ScoreCircle score={score.overall} grade={score.grade} size="md" />
                </div>

                {/* Confidence bar */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[10px] text-white/35">Data Confidence</span>
                  <div className="flex-1 h-1 rounded-full bg-white/8 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score.confidence}%` }}
                      transition={{ delay: 0.4, duration: 0.7 }}
                      className="h-full rounded-full bg-amber-400"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-amber-400">{score.confidence}%</span>
                </div>

                {/* Tab bar */}
                <div className="flex gap-0.5 rounded-lg p-0.5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  {(['overview', 'report', 'data'] as Tab[]).map(tab => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={cn(
                        'flex-1 py-1.5 text-[11px] font-medium rounded-md capitalize transition-all',
                        activeTab === tab
                          ? 'bg-white/12 text-white'
                          : 'text-white/40 hover:text-white/70'
                      )}
                    >
                      {tab === 'overview' ? 'Overview' : tab === 'report' ? 'Site Report' : 'Data'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab content */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto">
                {activeTab === 'overview' && (
                  <OverviewTab 
                    score={score} 
                    onPin={onPin} 
                    onUnpin={onUnpin} 
                    onUpdateNotes={onUpdateNotes} 
                    onAskAI={onAskAI} 
                    onCompare={onCompare} 
                    pinnedSites={pinnedSites} 
                  />
                )}
                {activeTab === 'report' && (
                  <ReportTab score={score} />
                )}
                {activeTab === 'data' && (
                  <DataTab score={score} raw={raw} />
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function OverviewTab({
  score, onPin, onUnpin, onUpdateNotes, onAskAI, onCompare, pinnedSites,
}: {
  score: SolarScore;
  onPin?: (site: PinnedSite) => void;
  onUnpin?: (id: string) => void;
  onUpdateNotes?: (id: string, notes: string) => void;
  onAskAI?: () => void;
  onCompare?: () => void;
  pinnedSites: PinnedSite[];
}) {
  const pinnedIds = pinnedSites.map(s => s.id);
  const isPinned = pinnedIds.includes(score.address);
  const currentPinnedSite = pinnedSites.find(s => s.id === score.address);
  const composites = buildComposites(score);

  return (
    <div className="space-y-0 divide-y divide-white/5">
      <div className="px-5 py-4">
        <div className="flex items-center gap-1.5 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">AI Executive Summary</span>
        </div>
        <p className="text-xs text-white/65 leading-relaxed">{score.summary}</p>
      </div>

      <div className="px-5 py-4 space-y-3">
        <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Intelligence Scores</p>
        {composites.map(comp => (
          <CompositeScoreBar key={comp.label} {...comp} />
        ))}
      </div>

      <div className="px-5 py-4">
        <WhyPanel
          score={score.overall}
          positiveFactors={score.positiveFactors}
          negativeFactors={score.negativeFactors}
        />
      </div>

      <div className="px-5 py-4 space-y-4">
        <div>
          <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider mb-3">Actions</p>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton
              icon={<Pin className="w-3.5 h-3.5" />}
              label={isPinned ? 'Unpin' : 'Pin Site'}
              active={isPinned}
              color="amber"
              onClick={() => {
                if (isPinned) {
                  onUnpin?.(score.address);
                } else {
                  onPin?.({ id: score.address, address: score.address, coordinates: score.location, score });
                }
              }}
            />
            {/* Compare button hidden per UI improvements */}
            <ActionButton
              icon={<MessageSquare className="w-3.5 h-3.5" />}
              label="Ask AI"
              color="violet"
              onClick={onAskAI}
            />
          </div>
        </div>

        {/* Note Prompt */}
        <AnimatePresence>
          {isPinned && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-white/50">
                  <FileText className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider">Site Notes</span>
                </div>
                <textarea
                  value={currentPinnedSite?.notes || ''}
                  onChange={(e) => onUpdateNotes?.(score.address, e.target.value)}
                  placeholder="Add investment thesis, constraints, or follow-up items..."
                  className="w-full h-20 bg-transparent text-[11px] text-white/80 placeholder:text-white/20 outline-none resize-none"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-5 py-3">
        <p className="text-[10px] text-white/20 text-center leading-relaxed">
          Powered by Mireye Geospatial Intelligence · NREL · FEMA · USGS · NOAA · EIA
        </p>
      </div>
    </div>
  );
}

function ReportTab({ score }: { score: SolarScore }) {
  const getCat = (id: string) => score.categories.find(c => c.id === id);

  return (
    <div className="space-y-0 divide-y divide-white/5">
      <ReportSection
        icon={<Mountain className="w-4 h-4" />}
        title="Buildability Assessment"
        color="emerald"
        categories={[getCat('buildability'), getCat('land_cover'), getCat('construction_feasibility')].filter(Boolean) as ScoringCategory[]}
        summary={buildBuildabilitySummary(score)}
      />
      <ReportSection
        icon={<Zap className="w-4 h-4" />}
        title="Infrastructure Analysis"
        color="amber"
        categories={[getCat('grid_accessibility'), getCat('road_accessibility')].filter(Boolean) as ScoringCategory[]}
        summary={buildInfraSummary(score)}
      />
      <ReportSection
        icon={<Droplets className="w-4 h-4" />}
        title="Environmental Risks"
        color="red"
        categories={[getCat('flood_risk'), getCat('wildfire_risk'), getCat('wetland_exposure'), getCat('natural_hazards')].filter(Boolean) as ScoringCategory[]}
        summary={buildEnvSummary(score)}
      />
      <ReportSection
        icon={<Sun className="w-4 h-4" />}
        title="Solar Resource & Climate"
        color="yellow"
        categories={[getCat('solar_resource'), getCat('climate'), getCat('tree_cover')].filter(Boolean) as ScoringCategory[]}
        summary={buildSolarSummary(score)}
      />
      <InvestmentReadinessCard score={score} />
    </div>
  );
}

function DataTab({ score, raw }: { score: SolarScore; raw?: MireyeAnalysisResponse }) {
  return (
    <div className="px-5 py-6 space-y-8">
      {/* Category Intelligence */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Layers className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Site Analysis Layers
          </span>
        </div>
        <div className="space-y-3">
          {score.categories.map((cat, i) => (
            <CategoryCard key={cat.id} category={cat} index={i} />
          ))}
        </div>
      </div>

      {/* Raw Provenance Feed */}
      {raw && raw.fields && raw.fields.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Mireye Raw Data Provenance
            </span>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 divide-y divide-white/5 overflow-hidden">
            {raw.fields.map((f, i) => (
              <div key={f.field} className="p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-white/90">{f.label}</span>
                  <span className="text-[11px] font-mono text-amber-400">
                    {typeof f.value === 'number' ? f.value.toFixed(2) : f.value} {f.unit}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-white/30">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-2.5 h-2.5" />
                    Source: {f.source_url ? (
                      <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="text-blue-500/80 hover:text-blue-400 underline">
                        {f.source || 'Link'}
                      </a>
                    ) : (
                      f.source || 'Standard Federal'
                    )}
                  </span>
                  {f.confidence !== undefined && (
                    <span>Conf: {(f.confidence * 100).toFixed(0)}%</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-white/5 pb-2">
        <p className="text-[10px] text-white/20 text-center leading-relaxed italic">
          Scoring engine uses weighted heuristics combined with direct geospatial telemetry.<br />
          Values are tagged with original agency source provenance.
        </p>
      </div>
    </div>
  );
}

function CompositeScoreBar({ label, score, sources, color }: {
  label: string; score: number; sources: string; color: string;
}) {
  const colorMap: Record<string, string> = {
    emerald: '#22c55e', lime: '#84cc16', amber: '#f59e0b', blue: '#3b82f6', violet: '#8b5cf6',
  };
  const c = colorMap[color] ?? '#f59e0b';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/75 font-medium">{label}</span>
        <div className="flex items-center gap-1">
          <span className="text-xs font-bold text-white">{score}</span>
          <span className="text-[10px] text-white/30">/100</span>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: `linear-gradient(to right, ${c}88, ${c})` }}
        />
      </div>
      <p className="text-[10px] text-white/25">{sources}</p>
    </div>
  );
}

function ActionButton({ icon, label, color, onClick, active = false }: {
  icon: React.ReactNode; label: string; color: string; onClick?: () => void; active?: boolean;
}) {
  const bg: Record<string, string> = {
    amber: 'rgba(251,191,36,0.10)', blue: 'rgba(59,130,246,0.10)', violet: 'rgba(139,92,246,0.10)',
  };
  const text: Record<string, string> = {
    amber: 'text-amber-400', blue: 'text-blue-400', violet: 'text-violet-400',
  };
  const ring: Record<string, string> = {
    amber: 'rgba(251,191,36,0.20)', blue: 'rgba(59,130,246,0.20)', violet: 'rgba(139,92,246,0.20)',
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all',
        active ? 'hover:scale-[1.03] active:scale-[0.97]' : 'hover:scale-[1.03] active:scale-[0.97]'
      )}
      style={{ background: active ? 'rgba(251,191,36,0.2)' : bg[color], border: `1px solid ${ring[color]}` }}
    >
      <span className={cn(text[color])}>{icon}</span>
      <span className={cn('text-[10px] font-medium', active ? 'text-white' : text[color])}>{label}</span>
    </button>
  );
}

function ReportSection({
  icon, title, color, categories, summary,
}: {
  icon: React.ReactNode; title: string; color: string; categories: ScoringCategory[]; summary: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const cm: Record<string, string> = {
    emerald: 'text-emerald-400', amber: 'text-amber-400', red: 'text-red-400', yellow: 'text-yellow-400',
  };
  const bm: Record<string, string> = {
    emerald: 'rgba(34,197,94,0.08)', amber: 'rgba(251,191,36,0.08)', red: 'rgba(239,68,68,0.08)', yellow: 'rgba(234,179,8,0.08)',
  };

  const avgScore = categories.length
    ? Math.round(categories.reduce((s, c) => s + c.score, 0) / categories.length)
    : 0;

  return (
    <div className="px-5 py-4">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center gap-3 text-left">
        <div className={cn('p-2 rounded-xl', cm[color])} style={{ background: bm[color] }}>{icon}</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-xs font-bold text-white">{title}</h3>
          <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed line-clamp-2">{summary}</p>
        </div>
        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span className={cn('text-sm font-bold', cm[color])}>{avgScore}</span>
          <span className="text-[10px] text-white/30">/100</span>
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="pt-3 space-y-3 border-t border-white/5 mt-3">
              {categories.map(cat => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-white/60 font-medium">{cat.label}</span>
                    <div className="flex items-center gap-1">
                      {cat.score >= 70
                        ? <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        : <AlertTriangle className="w-3 h-3 text-yellow-400" />}
                      <span className={cn('text-[11px] font-bold',
                        cat.score >= 80 ? 'text-emerald-400' : cat.score >= 65 ? 'text-lime-400' :
                        cat.score >= 45 ? 'text-yellow-400' : 'text-red-400'
                      )}>{cat.score}/100</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-white/45 leading-relaxed">{cat.explanation}</p>
                  <p className="text-[10px] text-white/25">{cat.source} · {cat.confidence}% confidence</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InvestmentReadinessCard({ score }: { score: SolarScore }) {
  const tier =
    score.overall >= 85 ? { label: 'Strong Buy', color: 'text-emerald-400', bg: 'rgba(34,197,94,0.08)', icon: '●' } :
    score.overall >= 72 ? { label: 'Investigate', color: 'text-lime-400', bg: 'rgba(132,204,22,0.08)', icon: '◐' } :
    score.overall >= 58 ? { label: 'Conditional', color: 'text-yellow-400', bg: 'rgba(234,179,8,0.08)', icon: '◑' } :
                          { label: 'Pass', color: 'text-red-400', bg: 'rgba(239,68,68,0.08)', icon: '○' };

  return (
    <div className="px-5 py-4">
      <div className="rounded-xl p-4 space-y-3" style={{ background: tier.bg, border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-white">Investment Readiness</h3>
          <span className={cn('text-sm font-bold', tier.color)}>{tier.icon} {tier.label}</span>
        </div>
        <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
          {[
            ['Risk Profile', score.overall >= 80 ? 'Low' : score.overall >= 65 ? 'Moderate' : 'High'],
            ['Interconnection', (score.categories.find(c => c.id === 'grid_accessibility')?.score ?? 60) >= 75 ? 'Standard' : 'Complex'],
            ['Env. Permitting', ['flood_risk','wetland_exposure'].every(id => (score.categories.find(c => c.id === id)?.score ?? 75) >= 70) ? 'Low Risk' : 'Review'],
            ['Construction', (score.categories.find(c => c.id === 'buildability')?.score ?? 70) >= 75 ? 'Standard' : 'Elevated'],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <span className="text-white/40">{label}</span>
              <span className="text-white/80 font-medium">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function buildComposites(score: SolarScore) {
  const getCat = (id: string) => score.categories.find(c => c.id === id);
  const avg = (...ids: string[]) => {
    const cats = ids.map(id => getCat(id)).filter(Boolean) as ScoringCategory[];
    if (!cats.length) return 0;
    return Math.round(cats.reduce((s, c) => s + c.score, 0) / cats.length);
  };
  return [
    { label: 'Solar Potential', score: avg('solar_resource'), sources: 'NREL NSRDB · NOAA Climate', color: 'amber' },
    { label: 'Grid & Infrastructure', score: avg('grid_accessibility', 'road_accessibility'), sources: 'EIA · HIFLD · US Census TIGER', color: 'blue' },
    { label: 'Site Buildability', score: avg('buildability', 'land_cover', 'construction_feasibility'), sources: 'USGS NED · NLCD · SSURGO', color: 'emerald' },
    { label: 'Environmental Risk', score: avg('flood_risk', 'wildfire_risk', 'wetland_exposure', 'natural_hazards'), sources: 'FEMA · USFS · USFWS · USGS', color: 'violet' },
    { label: 'Climate & Long-Term', score: avg('climate', 'tree_cover'), sources: 'NOAA ERA5 · NLCD Tree Canopy', color: 'lime' },
  ];
}

function buildBuildabilitySummary(score: SolarScore) {
  const b = score.categories.find(c => c.id === 'buildability');
  if (b && b.score >= 85) return 'Terrain is favorable for ground-mount installation with minimal grading.';
  if (b && b.score < 60) return 'Slope and terrain may increase grading costs. Engineering review recommended.';
  return 'Standard buildability profile. Review terrain and land cover for detail.';
}

function buildInfraSummary(score: SolarScore) {
  const g = score.categories.find(c => c.id === 'grid_accessibility');
  const r = score.categories.find(c => c.id === 'road_accessibility');
  if (g && g.score >= 80 && r && r.score >= 80) return 'Excellent infrastructure proximity — grid access and road logistics are both favorable.';
  if (g && g.score < 55) return 'Grid distance is the primary infrastructure concern. Interconnection costs warrant careful analysis.';
  return 'Infrastructure profile is adequate. Review individual categories for detail.';
}

function buildEnvSummary(score: SolarScore) {
  const f = score.categories.find(c => c.id === 'flood_risk');
  const w = score.categories.find(c => c.id === 'wetland_exposure');
  if (f && f.score >= 88 && w && w.score >= 85) return 'Low environmental constraint profile. No flood hazards or mapped wetlands detected.';
  if (f && f.score < 55) return 'FEMA flood zone designation requires elevated equipment and flood insurance.';
  if (w && w.score < 60) return 'Wetland presence may restrict siting and require Section 404 Army Corps permitting.';
  return 'Environmental risk is within manageable parameters. Review individual categories.';
}

function buildSolarSummary(score: SolarScore) {
  const s = score.categories.find(c => c.id === 'solar_resource');
  if (s && s.score >= 85) return 'Excellent solar irradiance — strong yield potential for commercial and residential systems.';
  if (s && s.score < 55) return 'Below-average solar resource. Longer payback periods expected; model economics carefully.';
  return 'Adequate solar resource for development. Climate conditions are reviewed below.';
}

// Suppress unused import warnings from tree-shaking
void MapPin; void Route; void Building2; void Layers; void Thermometer; void TreeDeciduous; void Flame;
