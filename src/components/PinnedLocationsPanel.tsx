'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Zap, Trash2, FileText } from 'lucide-react';
import { useState } from 'react';
import type { PinnedSite } from '@/types';

interface PinnedLocationsPanelProps {
  sites: PinnedSite[];
  isOpen: boolean;
  onClose: () => void;
  onSelectSite: (site: PinnedSite) => void;
  onRemoveSite: (id: string) => void;
  onUpdateSiteNotes?: (id: string, notes: string) => void;
  // onCompare removed
}

export default function PinnedLocationsPanel({
  sites,
  isOpen,
  onClose,
  onSelectSite,
  onRemoveSite,
  onUpdateSiteNotes,
}: PinnedLocationsPanelProps) {
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesText, setNotesText] = useState<string>('');

  const handleStartEditingNotes = (e: React.MouseEvent, site: PinnedSite) => {
    e.stopPropagation();
    setEditingNotesId(site.id);
    setNotesText(site.notes || '');
  };

  const handleSaveNotes = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    onUpdateSiteNotes?.(id, notesText);
    setEditingNotesId(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/40"
            style={{ backdropFilter: 'blur(4px)' }}
          />

          {/* Side Panel */}
          <motion.div
            initial={{ x: -400 }}
            animate={{ x: 0 }}
            exit={{ x: -400 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 h-screen w-96 z-[100] bg-gradient-to-b from-slate-950 to-slate-900 border-r border-white/10 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-amber-400" />
                <h2 className="text-lg font-semibold text-white">
                  Pinned Sites ({sites.length})
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5 text-white/60" />
              </button>
            </div>

            {/* Sites List */}
            <div className="flex-1 overflow-y-auto">
              {sites.length === 0 ? (
                <div className="flex items-center justify-center h-full px-4 text-center">
                  <p className="text-white/40 text-sm">
                    No pinned sites yet. Pin locations from the map to view them here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 p-3">
                  {sites.map((site) => (
                    <motion.div
                      key={site.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="group relative rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-all cursor-pointer"
                      onClick={() => onSelectSite(site)}
                    >
                      {/* Card Content */}
                      <div className="flex-1 min-w-0 mb-2">
                        <h3 className="font-semibold text-white text-sm truncate group-hover:text-amber-400 transition-colors">
                          {site.address}
                        </h3>
                        {site.score ? (
                          <>
                            <div className="flex items-center gap-3 mt-2">
                              <div className="flex items-center gap-1">
                                <Zap className="w-3.5 h-3.5 text-amber-400" />
                                <span className="text-xs font-bold text-amber-300">
                                  {site.score.overall}
                                </span>
                              </div>
                              <span className="text-xs text-white/50">
                                Grade: <span className="font-semibold text-white/70">{site.score.grade}</span>
                              </span>
                            </div>
                            <p className="text-[11px] text-white/40 mt-1 line-clamp-2">
                              {site.score.summary}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs text-white/40 mt-2">
                            {site.isBulkUpload ? '📍 Bulk uploaded · No analysis yet' : 'Pending analysis'}
                          </p>
                        )}
                      </div>

                      {/* Notes Section */}
                      {editingNotesId === site.id ? (
                        <div className="space-y-2 mb-3" onClick={(e) => e.stopPropagation()}>
                          <textarea
                            value={notesText}
                            onChange={(e) => setNotesText(e.target.value)}
                            placeholder="Add notes about this site..."
                            className="w-full h-16 px-2 py-1.5 bg-white/10 border border-white/20 rounded text-white text-xs placeholder-white/40 resize-none focus:outline-none focus:border-amber-400/50"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={(e) => handleSaveNotes(e, site.id)}
                              className="flex-1 px-2 py-1 bg-amber-500 hover:bg-amber-600 text-amber-900 font-semibold text-xs rounded transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingNotesId(null);
                              }}
                              className="flex-1 px-2 py-1 bg-white/10 hover:bg-white/20 text-white/80 font-semibold text-xs rounded transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : site.notes ? (
                        <button
                          onClick={(e) => handleStartEditingNotes(e, site)}
                          className="w-full mb-3 flex items-start gap-2 p-2 bg-white/5 hover:bg-white/10 rounded text-left transition-colors"
                        >
                          <FileText className="w-3 h-3 text-white/40 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-white/70 line-clamp-2">{site.notes}</p>
                        </button>
                      ) : (
                        <button
                          onClick={(e) => handleStartEditingNotes(e, site)}
                          className="w-full mb-3 flex items-center gap-2 p-2 bg-white/5 hover:bg-white/10 rounded text-left transition-colors"
                        >
                          <FileText className="w-3 h-3 text-white/40" />
                          <p className="text-xs text-white/40">Add notes...</p>
                        </button>
                      )}

                      {/* Delete Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSite(site.id);
                        }}
                        className="absolute top-3 right-3 p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/40 opacity-0 group-hover:opacity-100 transition-all"
                        title="Remove site"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer removed (Compare All) */}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
