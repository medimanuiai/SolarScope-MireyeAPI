// ── Core domain types for SolarScope AI ──────────────────────────────────────

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AddressResult {
  placeName: string;
  coordinates: Coordinates;
}

// ── Mireye API types ──────────────────────────────────────────────────────────

export interface MireyeField {
  field: string;
  label: string;
  value: number | string | null;
  unit?: string;
  source?: string;
  source_url?: string;
  confidence?: number;
  timestamp?: string;
  notes?: string;
  status?: string;
}

export interface MireyeAnalysisResponse {
  location: Coordinates;
  preset?: string;
  fields: MireyeField[];
  metadata?: Record<string, unknown>;
}

// ── Scoring types ─────────────────────────────────────────────────────────────

export type LetterGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';

export interface ScoringCategory {
  id: string;
  label: string;
  score: number;           // 0–100
  weight: number;          // 0–1, must sum to 1
  status: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  explanation: string;
  source: string;
  confidence: number;      // 0–100
  timestamp: string;
  mireyeFields: string[];  // field IDs contributing to this category
}

export interface SolarScore {
  overall: number;         // 0–100
  grade: LetterGrade;
  confidence: number;      // 0–100
  categories: ScoringCategory[];
  summary: string;
  positiveFactors: Factor[];
  negativeFactors: Factor[];
  location: Coordinates;
  address: string;
  analyzedAt: string;
}

export interface Factor {
  label: string;
  detail: string;
  mireyeField: string;
  impact: 'high' | 'medium' | 'low';
}

// ── Analysis API types ────────────────────────────────────────────────────────

export interface AnalyzeRequest {
  lat: number;
  lng: number;
  address: string;
}

export interface AnalyzeResponse {
  score: SolarScore;
  raw?: MireyeAnalysisResponse;
  error?: string;
}

// ── Site Intelligence types ──────────────────────────────────────────────────

export interface SiteDataItem {
  label: string;
  value: string | number;
  unit?: string;
  status?: ScoringCategory['status'];
  source?: string;
  confidence?: number;
  timestamp?: string;
  agency?: string;
  note?: string;
}

export interface PinnedSite {
  id: string;
  address: string;
  coordinates: Coordinates;
  score?: SolarScore;
  notes?: string;
  isBulkUpload?: boolean; // Flag to indicate bulk uploaded pin
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// ── GeoJSON heatmap ───────────────────────────────────────────────────────────

export interface HeatmapFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    score: number;
    label: string;
  };
}

export interface HeatmapGeoJSON {
  type: 'FeatureCollection';
  features: HeatmapFeature[];
}
