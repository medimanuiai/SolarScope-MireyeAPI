'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import type { Coordinates } from '@/types';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPins: (pins: Array<{ address: string; coordinates: Coordinates }>) => void;
}

interface UploadResult {
  success: boolean;
  pins?: Array<{ address: string; coordinates: Coordinates; id: string }>;
  failed?: Array<{ address: string; error?: string }>;
  totalExtracted?: number;
  successfullyGeocoded?: number;
  error?: string;
}

export default function BulkUploadModal({ isOpen, onClose, onAddPins }: BulkUploadModalProps) {
  const [textInput, setTextInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);

  const handleSubmit = async () => {
    if (!textInput.trim()) {
      setResult({
        success: false,
        error: 'Please enter some address text',
      });
      return;
    }
    // Accept raw coordinates lines (lat,lng) — extract and create pins locally
    const lines = textInput.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const coordLines: Array<{lat:number,lng:number}> = [];
    const nonCoordLines: string[] = [];
    const coordRegex = /^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/;
    for (const l of lines) {
      const m = l.match(coordRegex);
      if (m) coordLines.push({ lat: Number(m[1]), lng: Number(m[2]) });
      else nonCoordLines.push(l);
    }

    setIsLoading(true);
    setResult(null);
    // If we have coordinate lines and no non-coordinate lines, short-circuit and add pins directly
    if (coordLines.length > 0 && nonCoordLines.length === 0) {
      const pins = coordLines.map((c, i) => ({
        id: `bulk_${Date.now()}_${i}`,
        address: `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`,
        coordinates: { lat: c.lat, lng: c.lng },
      }));
      setIsLoading(false);
      setResult({ success: true, pins, totalExtracted: pins.length, successfullyGeocoded: pins.length });
      onAddPins(pins.map(p => ({ address: p.address, coordinates: p.coordinates })));
      return;
    }
    try {
      const response = await fetch('/api/bulk-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: textInput }),
      });

      const data: UploadResult = await response.json();

      if (response.ok && data.success && data.pins) {
        setResult(data);
        onAddPins(
          data.pins.map(pin => ({
            address: pin.address,
            coordinates: pin.coordinates,
          }))
        );
      } else {
        setResult({
          success: false,
          error: data.error || 'Failed to process addresses',
        });
      }
    } catch (error) {
      setResult({
        success: false,
        error: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setTextInput('');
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
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-full max-w-2xl rounded-2xl border border-white/10 p-8 space-y-6"
              style={{
                background: 'linear-gradient(135deg, rgba(15, 15, 35, 0.95) 0%, rgba(25, 15, 45, 0.95) 100%)',
                backdropFilter: 'blur(20px)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-amber-400" />
                  <h2 className="text-2xl font-bold text-white">Bulk Address Upload</h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5 text-white/60" />
                </button>
              </div>

              {/* Content */}
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-4">
                  <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
                  <p className="text-white/60">Extracting addresses and geocoding...</p>
                </div>
              ) : result && !result.success ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-red-400">Error</p>
                      <p className="text-sm text-white/70">{result.error}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleReset}
                    className="w-full py-2 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 font-medium transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              ) : result && result.success ? (
                <div className="space-y-4">
                  {/* Success Summary */}
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-emerald-400">Success!</p>
                        <p className="text-sm text-white/70">
                          Extracted {result.totalExtracted} addresses · Geocoded {result.successfullyGeocoded} · Created {result.pins?.length || 0} pins
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Failed addresses */}
                  {result.failed && result.failed.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-white/60">
                        {result.failed.length} address{result.failed.length !== 1 ? 'es' : ''} could not be geocoded:
                      </p>
                      <div className="max-h-40 overflow-y-auto space-y-1 rounded-lg bg-white/5 p-3">
                        {result.failed.map((item, i) => (
                          <div key={i} className="text-xs text-white/40">
                            • {item.address}
                            {item.error && <span className="text-red-400/60"> — {item.error}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => onClose()}
                      className="flex-1 py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium transition-colors"
                    >
                      Close & View Pins
                    </button>
                    <button
                      onClick={handleReset}
                      className="flex-1 py-2 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
                    >
                      Upload Another
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Text Input */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-white/80">
                      Paste addresses (one per line or comma-separated):
                    </label>
                    <textarea
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Example:&#10;1285 Broadway, Denver, CO 80203&#10;100 N Tryon Street, Charlotte, NC 28202&#10;10015 W Kipling Ave, Lakewood, CO 80215"
                      className="w-full h-48 p-4 rounded-lg bg-white/5 border border-white/20 text-white placeholder-white/40 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400/20 transition-colors resize-none"
                    />
                  </div>

                  {/* Instructions */}
                  <div className="text-xs text-white/60 space-y-1">
                    <p>• Paste one address per line</p>
                    <p>• Include city and state for best results</p>
                    <p>• US addresses only</p>
                  </div>

                  {/* Submit Button */}
                  <button
                    onClick={handleSubmit}
                    disabled={!textInput.trim()}
                    className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:bg-amber-500/50 disabled:cursor-not-allowed text-white font-medium transition-colors"
                  >
                    Extract & Geocode Addresses
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
