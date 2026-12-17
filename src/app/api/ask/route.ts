import { NextRequest, NextResponse } from 'next/server';
import { mireyeAsk, MireyeAPIError } from '@/lib/mireye';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const question: string = body.question;

    if (!question) {
      return NextResponse.json({ error: 'Missing required field: question' }, { status: 400 });
    }

    // Support two shapes: single-site { lat,lng,question } or multi-site { sites:[{address,lat,lng}], question }
    if (Array.isArray(body.sites)) {
      const sites: Array<{ address?: string; lat: number; lng: number }> = body.sites;

      const mireyePromises = sites.map(async (s) => {
        try {
          // If the client provided an exact Mireye raw payload for this site, use it directly.
          if (s.mireye) {
            return { ...s, mireye: s.mireye };
          }

          const ans = await mireyeAsk({ lat: s.lat, lng: s.lng }, question);
          return { ...s, mireye: ans };
        } catch (err) {
          return { ...s, mireyeError: err instanceof Error ? err.message : String(err) };
        }
      });

      const results = await Promise.all(mireyePromises);

      // Prepare a prompt that asks OpenAI to only reformat and summarize Mireye outputs.
      const system = `You are a concise formatting assistant. You will ONLY use the exact Mireye outputs provided for each site. Do NOT invent facts, do not hallucinate, and explicitly note when Mireye returned no information. Produce a clear per-site section listing Mireye facts, then a short comparative summary answering the user's question.`;

      const sitesText = results.map((r, idx) => {
        const header = `Site ${idx + 1}: ${r.address ?? `${r.lat},${r.lng}`}`;
        if (r.mireyeError) return `${header}\nMireye error: ${r.mireyeError}`;
        // guard for either mireye or mireyeError and safely coerce to string
        const mireye = (('mireye' in r && r.mireye) ? r.mireye : '').toString().trim();
        return `${header}\n${mireye || 'No Mireye data returned.'}`;
      }).join('\n\n');

      const user = `Question: ${question}\n\nHere are the Mireye outputs for the sites:\n\n${sitesText}\n\nPlease format the response for a human reader: per-site bullet facts and a short comparative summary. Use headings and bullets.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        max_tokens: 800,
      });

      const answer = completion.choices?.[0]?.message?.content ?? '';

      return NextResponse.json({ answer, mireye: results });
    }

    // Single-site fallback
    const { lat, lng } = body;
    if (!lat || !lng) {
      return NextResponse.json({ error: 'Missing required fields for single-site request' }, { status: 400 });
    }

    // If client provided an exact Mireye raw object for this coordinate, use it.
    let mireyeAnswer: any;
    if (body.mireye) {
      mireyeAnswer = body.mireye;
    } else {
      mireyeAnswer = await mireyeAsk({ lat, lng }, question);
    }

    // Let OpenAI reformat single-site Mireye answer as well
    const systemSingle = `You are a concise formatting assistant. Use ONLY the Mireye output provided; do NOT invent facts. Produce a human-friendly summary of the Mireye findings.`;
    const userSingle = `Question: ${question}\n\nMireye output:\n${mireyeAnswer}\n\nPlease summarize the key facts and answer the question.`;

    const comp = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemSingle },
        { role: 'user', content: userSingle },
      ],
      max_tokens: 700,
    });

    const formatted = comp.choices?.[0]?.message?.content ?? '';

    return NextResponse.json({ answer: formatted, mireye: mireyeAnswer });
  } catch (err) {
    console.error('[api/ask] error:', err);
    const message = err instanceof MireyeAPIError ? err.message : 'Failed to get answer from AI';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
