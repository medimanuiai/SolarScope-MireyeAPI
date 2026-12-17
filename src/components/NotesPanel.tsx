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
        background: 'var(--panel-bg)',
        borderRight: '1px solid var(--border)'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-amber-400" />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">Site Notes</h3>
            <p className="text-xs text-gray-500 truncate">{address}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-gray-50 transition-colors"
          title="Close notes panel"
        >
          <X className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Notes Editor */}
      <div className="flex-1 p-4 flex flex-col gap-4">
        <textarea
          value={localNotes}
          onChange={(e) => setLocalNotes(e.target.value)}
          placeholder="Write your analysis notes here..."
          className="flex-1 w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-gray-900 text-sm placeholder-gray-400 resize-none focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition-all"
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
