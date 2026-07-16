/**
 * Mireye API client
 * Wraps the Mireye REST API for server-side use (Next.js API routes only).
 * The JWT token must never be exposed to the browser.
 */

import type { MireyeAnalysisResponse, MireyeField, Coordinates } from '@/types';

const MIREYE_BASE_URL = 'https://api.mireye.com';
const API_KEY = process.env.MIREYE_API_KEY!;

interface MireyeFetchOptions {
  preset?: string;
  fields?: string[];
  radius?: number; // meters
}

/**
 * Fetch geospatial data from Mireye for a given coordinate.
 * Uses the /fetch endpoint which returns structured field data.
 */
export async function mireyeFetch(
  coords: Coordinates,
  options: MireyeFetchOptions = {}
): Promise<MireyeAnalysisResponse> {
  const { preset = 'solar_siting', fields, radius = 500 } = options;

  const body: Record<string, unknown> = {
    lat: coords.lat,
    lng: coords.lng,
    radius,
    preset,
  };

  if (fields && fields.length > 0) {
    body.fields = fields;
  }

  // Try a couple of times for transient network issues and give Mireye more time
  const maxAttempts = 2;
  let attempt = 0;
  let lastErr: unknown = null;

  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      const response = await fetch(`${MIREYE_BASE_URL}/v1/fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45_000),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new MireyeAPIError(response.status, text);
      }

      const data = await response.json();
      return normalizeMireyeResponse(data, coords, preset);
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts) break;
      // small backoff before retry
      await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }

  if (lastErr instanceof MireyeAPIError) throw lastErr;
  throw new MireyeAPIError(500, String(lastErr ?? 'Unknown network error'));
}

/**
 * Ask Mireye a natural-language question about a location.
 * Used to generate the AI summary.
 */
export async function mireyeAsk(
  coords: Coordinates,
  question: string
): Promise<string> {
  const maxAttempts = 2;
  let attempt = 0;
  let lastErr: unknown = null;

  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      const response = await fetch(`${MIREYE_BASE_URL}/v1/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          lat: coords.lat,
          lng: coords.lng,
          question,
        }),
        signal: AbortSignal.timeout(45_000),
      });

      if (!response.ok) {
        throw new MireyeAPIError(response.status, await response.text().catch(() => ''));
      }

      const data = await response.json();
      return data.answer ?? data.response ?? data.text ?? '';
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts) break;
      await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }

  if (lastErr instanceof MireyeAPIError) throw lastErr;
  throw new MireyeAPIError(500, String(lastErr ?? 'Unknown network error'));
}

// ── Normalization ─────────────────────────────────────────────────────────────

/**
 * Normalizes varied Mireye response shapes into a consistent internal format.
 */
function normalizeMireyeResponse(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw: any,
  coords: Coordinates,
  preset: string
): MireyeAnalysisResponse {
  // Mireye may return fields as an array or as a nested object
  let fields: MireyeField[] = [];

  if (Array.isArray(raw.fields)) {
    fields = raw.fields;
  } else if (raw.data && typeof raw.data === 'object') {
    fields = Object.entries(raw.data).map(([key, val]) => ({
      field: key,
      label: key.replace(/_/g, ' '),
      value: val as number | string | null,
    }));
  } else if (raw.results && Array.isArray(raw.results)) {
    fields = raw.results.map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (r: any) => ({
        field: r.field ?? r.name ?? r.key,
        label: r.label ?? r.name ?? r.field,
        value: r.value ?? r.score ?? null,
        unit: r.unit,
        source: r.source ?? r.provider,
        source_url: r.source_url ?? r.url,
        confidence: r.confidence ?? r.certainty,
        timestamp: r.timestamp ?? r.updated_at ?? r.fetched_at,
      })
    );
  }

  return {
    location: coords,
    preset,
    fields,
    metadata: raw.metadata ?? raw.meta ?? {},
  };
}

// ── Error class ───────────────────────────────────────────────────────────────

export class MireyeAPIError extends Error {
  constructor(
    public statusCode: number,
    public body: string
  ) {
    super(`Mireye API error ${statusCode}: ${body.slice(0, 200)}`);
    this.name = 'MireyeAPIError';
  }
}
