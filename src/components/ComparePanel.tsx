'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Trophy, FileText, Trash2, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import type { PinnedSite } from '@/types';

interface ComparePanelProps {
  sites: PinnedSite[];
  onRemoveSite: (id: string) => void;
  onUpdateSiteNotes?: (id: string, notes: string) => void;
  onClose: () => void;
  onAskAll?: () => void;
}

export default function ComparePanel({ 
  sites, 
  onRemoveSite, 
  onUpdateSiteNotes, 
  onClose,
  onAskAll,
}: ComparePanelProps) {
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesText, setNotesText] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter to only show sites with scores (exclude bulk uploaded sites without analysis)
  const comparableSites = sites.filter((site): site is PinnedSite & { score: Required<PinnedSite>['score'] } => site.score !== undefined);

  if (comparableSites.length === 0) return null;

  const sortedSites = [...comparableSites].sort((a, b) => b.score.overall - a.score.overall);
  const best = sortedSites[0];

  const handleStartEditingNotes = (site: PinnedSite) => {
    setEditingNotesId(site.id);
    setNotesText(site.notes || '');
  };

  const handleSaveNotes = (id: string) => {
    onUpdateSiteNotes?.(id, notesText);
    setEditingNotesId(null);
  };

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed bottom-0 left-0 right-0 z-[80] max-h-[85vh] flex flex-col"
      style={{
        background: 'linear-gradient(to top, rgba(5, 5, 20, 0.98), rgba(15, 15, 35, 0.95))',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        borderTop: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/6 shrink-0">
        <div className="flex items-center gap-3">
          <Trophy className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="text-lg font-bold text-white">Site Comparison</h3>
            <p className="text-xs text-white/40">{sites.length} site{sites.length > 1 ? 's' : ''} pinned</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
          className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 transition-colors"
        >
          <X className="w-5 h-5 text-white/60" />
          </button>
          <button
            onClick={() => { onAskAll?.(); onClose(); }}
            className="ml-2 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
          >
            Ask about these sites
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-auto flex-1 px-6 pb-6 pt-4 space-y-3">
        {/* Best Site Summary */}
        {sites.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent border border-amber-500/20 flex items-center gap-3"
          >
            <Trophy className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-white/60">Best Overall Site</p>
              <p className="text-sm font-semibold text-white">
                {best.address.split(',')[0]} 
                <span className="text-amber-400 ml-2">{best.score.overall}/100</span>
              </p>
            </div>
          </motion.div>
        )}

        {/* Sites Comparison Cards */}
        <div className={cn(
          'grid gap-3',
          sites.length === 1 ? 'grid-cols-1' : sites.length === 2 ? 'grid-cols-2' : 'grid-cols-1'
        )}>
          {sortedSites.map((site, index) => (
            <motion.div
              key={site.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                'rounded-xl border p-4 transition-all group',
                site.id === best.id
                  ? 'border-amber-500/40 bg-amber-500/8'
                  : 'border-white/10 bg-white/5 hover:bg-white/8'
              )}
            >
              {/* Site Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <h4 className="text-sm font-semibold text-white truncate">
                      {site.address}
                    </h4>
                  </div>
                  <p className="text-xs text-white/40">{site.coordinates.lat.toFixed(4)}, {site.coordinates.lng.toFixed(4)}</p>
                </div>
                <button
                  onClick={() => onRemoveSite(site.id)}
                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/40 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Score Section */}
              <div className="mb-3 p-3 bg-white/5 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/60">Investment Score</span>
                  <span className={cn(
                    'text-xs font-semibold px-2 py-1 rounded',
                    site.score.overall >= 85 ? 'bg-emerald-500/20 text-emerald-400' :
                    site.score.overall >= 70 ? 'bg-lime-500/20 text-lime-400' :
                    site.score.overall >= 55 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  )}>
                    {site.score.grade}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className={cn(
                    'text-3xl font-bold',
                    site.score.overall >= 85 ? 'text-emerald-400' :
                    site.score.overall >= 70 ? 'text-lime-400' :
                    site.score.overall >= 55 ? 'text-yellow-400' :
                    'text-red-400'
                  )}>
                    {site.score.overall}
                  </span>
                  <span className="text-sm text-white/40">/100</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${site.score.overall}%`,
                      background: site.score.overall >= 85 ? '#10b981' :
                                site.score.overall >= 70 ? '#84cc16' :
                                site.score.overall >= 55 ? '#eab308' : '#ef4444'
                    }}
                  />
                </div>
              </div>

              {/* Key Insights */}
              <div className="mb-3 text-xs space-y-1">
                <p className="text-white/60 font-medium">Key Insight</p>
                <p className="text-white/70 line-clamp-2">{site.score.summary}</p>
              </div>

              {/* Notes Section */}
              <div className="space-y-2">
                {editingNotesId === site.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesText}
                      onChange={(e) => setNotesText(e.target.value)}
                      placeholder="Add notes about this site..."
                      className="w-full h-20 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-xs placeholder-white/40 resize-none focus:outline-none focus:border-amber-400/50 focus:bg-white/15"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveNotes(site.id)}
                        className="flex-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-amber-900 font-semibold text-xs rounded-lg transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingNotesId(null)}
                        className="flex-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white/80 font-semibold text-xs rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => handleStartEditingNotes(site)}
                    className="w-full flex items-start gap-2 p-2.5 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
                  >
                    <FileText className="w-4 h-4 text-white/40 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      {site.notes ? (
                        <p className="text-xs text-white/70 line-clamp-2">{site.notes}</p>
                      ) : (
                        <p className="text-xs text-white/40">Add notes...</p>
                      )}
                    </div>
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

