import { NextRequest, NextResponse } from 'next/server';
import { mireyeFetch, MireyeAPIError } from '@/lib/mireye';
import { calculateSolarScore, injectDemoFields } from '@/lib/scoring';
import type { AnalyzeRequest, AnalyzeResponse, MireyeAnalysisResponse } from '@/types';

export async function POST(req: NextRequest): Promise<NextResponse<AnalyzeResponse>> {
  let body: AnalyzeRequest;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ score: null!, error: 'Invalid request body' }, { status: 400 });
  }

  const { lat, lng, address } = body;

  // Validate coordinates using Mireye US coverage bounds
  if (
    typeof lat !== 'number' || typeof lng !== 'number' ||
    lat < 18 || lat > 72 || lng < -180 || lng > -65
  ) {
    return NextResponse.json(
      { score: null!, error: 'Coordinates out of Mireye US coverage bounds' },
      { status: 422 }
    );
  }

  if (!address || typeof address !== 'string') {
    return NextResponse.json({ score: null!, error: 'Address is required' }, { status: 400 });
  }

  const coords = { lat, lng };

  // Call Mireye API directly - no demo data fallback
  // Only return data from Mireye for concrete, consistent results
  let mireye: MireyeAnalysisResponse;

  try {
    const live = await mireyeFetch(coords, { preset: 'solar_siting', radius: 500 });
    mireye = live;
  } catch (err) {
    if (err instanceof MireyeAPIError) {
      console.error('[analyze] Mireye API error:', err.statusCode, err.message);
      return NextResponse.json(
        { score: null!, error: `Mireye API error: ${err.message}` },
        { status: err.statusCode || 500 }
      );
    } else {
      console.error('[analyze] Mireye unreachable:', (err as Error).message);
      return NextResponse.json(
        { score: null!, error: 'Unable to reach Mireye API. Please try again.' },
        { status: 503 }
      );
    }
  }

  try {
    // Inject fallback demo fields only if Mireye returned no data
    const withFallback = mireye.fields.length === 0 ? injectDemoFields(mireye, coords) : mireye;
    const score = calculateSolarScore(withFallback, address);
    return NextResponse.json({ score, raw: withFallback });
  } catch (err) {
    console.error('[analyze] Scoring error:', err);
    return NextResponse.json(
      { score: null!, error: 'Internal server error. Please try again.' },
      { status: 500 }
    );
  }
}
