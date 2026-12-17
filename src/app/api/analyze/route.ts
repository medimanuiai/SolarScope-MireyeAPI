import { NextRequest, NextResponse } from 'next/server';
import { mireyeFetch, MireyeAPIError } from '@/lib/mireye';
import { calculateSolarScore, injectDemoFields } from '@/lib/scoring';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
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
    // Do NOT inject demo data here — Mireye is authoritative.
    // Format Mireye response using OpenAI for display-only formatting (do not alter values).
    let formattedReport: string | undefined = undefined;

    if (OPENAI_API_KEY) {
      try {
        const systemPrompt = `You are a formatter that converts JSON Mireye API responses into a clear, human-readable report. DO NOT CHANGE, ADD, OR INVENT ANY DATA. Only reformat the provided values. If a field value is missing, mark it as N/A.`;
        const userPrompt = `Mireye response:\n${JSON.stringify(mireye, null, 2)}\n\nProduce a concise report listing each field's label, value, unit, source, and confidence, then include location and preset. Output plain text.`;

        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 800,
            temperature: 0,
          }),
          signal: AbortSignal.timeout(20_000),
        });

        if (resp.ok) {
          const j = await resp.json();
          formattedReport = j.choices?.[0]?.message?.content ?? undefined;
        } else {
          console.warn('[analyze] OpenAI formatting failed', await resp.text().catch(() => ''));
        }
      } catch (e) {
        console.warn('[analyze] OpenAI formatting error', (e as Error).message);
      }
    }

    // If Mireye returned no fields, still return raw (with formattedReport if available) and no score
    if (!mireye.fields || mireye.fields.length === 0) {
      if (formattedReport) mireye.metadata = { ...(mireye.metadata ?? {}), formattedReport };
      return NextResponse.json({ score: null!, raw: mireye });
    }

    const score = calculateSolarScore(mireye, address);
    if (formattedReport) mireye.metadata = { ...(mireye.metadata ?? {}), formattedReport };
    return NextResponse.json({ score, raw: mireye });
  } catch (err) {
    console.error('[analyze] Scoring error:', err);
    return NextResponse.json(
      { score: null!, error: 'Internal server error. Please try again.' },
      { status: 500 }
    );
  }
}
