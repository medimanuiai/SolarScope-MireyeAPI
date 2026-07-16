'use client';

import { motion } from 'framer-motion';
import { X, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';

interface NotesPanelProps {
  isOpen: boolean;
  address: string;
  notes: string;
  onNotesChange: (notes: string) => void;
  onClose: () => void;
}

export default function NotesPanel({
  isOpen,
  address,
  notes,
  onNotesChange,
  onClose,
}: NotesPanelProps) {
  const [localNotes, setLocalNotes] = useState(notes);

  useEffect(() => {
    setLocalNotes(notes);
  }, [notes]);

  const handleSave = () => {
    onNotesChange(localNotes);
    // Close panel after saving so updates are visible in the pinned menu
    onClose();
  };

  return (
    <motion.div
      initial={{ x: '-100%', opacity: 0 }}
      animate={{ x: isOpen ? 0 : '-100%', opacity: isOpen ? 1 : 0 }}
      exit={{ x: '-100%', opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed left-0 top-0 bottom-0 z-[65] w-80 flex flex-col pointer-events-auto"
      style={{
        background: 'linear-gradient(135deg, rgba(15, 15, 35, 0.95) 0%, rgba(25, 15, 45, 0.95) 100%)',
        backdropFilter: 'blur(20px)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-amber-400" />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-white">Site Notes</h3>
            <p className="text-xs text-white/50 truncate">{address}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 transition-colors"
          title="Close notes panel"
        >
          <X className="w-4 h-4 text-white/60" />
        </button>
      </div>

      {/* Notes Editor */}
      <div className="flex-1 p-4 flex flex-col gap-4">
        <textarea
          value={localNotes}
          onChange={(e) => setLocalNotes(e.target.value)}
          placeholder="Write your analysis notes here..."
          className="flex-1 w-full px-3 py-2 rounded-lg bg-white/5 border border-white/20 text-white text-sm placeholder-white/40 resize-none focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/20 transition-all"
        />

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="w-full py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-amber-900 font-semibold text-sm transition-colors"
        >
          Save Notes
        </button>
      </div>
    </motion.div>
  );
}
