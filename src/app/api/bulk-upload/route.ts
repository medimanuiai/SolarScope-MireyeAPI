import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { geocodeAddress } from '@/lib/geocoding';
import type { Coordinates } from '@/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extract addresses from text using OpenAI
 */
async function extractAddressesFromText(text: string): Promise<string[]> {
  try {
    // Ensure we have meaningful text to process
    if (!text || text.trim().length < 5) {
      console.warn('Insufficient text provided');
      return [];
    }

    console.log(`Processing ${text.length} characters of text with OpenAI...`);

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are an address extraction specialist. Extract all complete US street addresses from the provided text.
        
Return ONLY a JSON array of address strings. Each address should be a complete street address (street number, street name, city, state, zip code).
Do not include partial addresses or explanatory text.

Example output format:
["123 Main St, Denver, CO 80202", "456 Oak Ave, Boulder, CO 80301"]

If no addresses found, return an empty array: []`,
        },
        {
          role: 'user',
          content: `Extract all addresses from this text:\n\n${text}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content || '[]';
    console.log('OpenAI response:', content.substring(0, 200));

    // Extract JSON array from response - be more flexible with parsing
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const addresses = JSON.parse(jsonMatch[0]);
      const validAddresses = Array.isArray(addresses)
        ? addresses.filter((addr) => typeof addr === 'string' && addr.trim().length > 5)
        : [];
      console.log(`Extracted ${validAddresses.length} valid addresses`);
      return validAddresses;
    }

    console.warn('No JSON array found in OpenAI response');
    return [];
  } catch (error) {
    console.error('OpenAI extraction error:', error);
    throw new Error(`Failed to extract addresses: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Geocode multiple addresses
 */
async function geocodeAddresses(
  addresses: string[]
): Promise<Array<{ address: string; coordinates?: Coordinates; error?: string }>> {
  console.log(`Geocoding ${addresses.length} addresses...`);

  const results = await Promise.all(
    addresses.map(async (address) => {
      try {
        const geocoded = await geocodeAddress(address);
        if (geocoded && geocoded.length > 0) {
          console.log(`✓ Geocoded: ${address}`);
          return {
            address,
            coordinates: geocoded[0].coordinates,
          };
        }
        console.warn(`✗ No geocoding result: ${address}`);
        return { address, error: 'Address not found' };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.warn(`✗ Geocoding error for "${address}": ${errorMsg}`);
        return { address, error: errorMsg };
      }
    })
  );

  const successful = results.filter(r => r.coordinates).length;
  console.log(`Geocoding complete: ${successful}/${addresses.length} successful`);
  return results;
}

/**
 * POST /api/bulk-upload
 * Handle text input, extract addresses, and geocode them
 */
export async function POST(request: NextRequest) {
  try {
    console.log('=== BULK UPLOAD REQUEST RECEIVED ===');
    
    const body = await request.json();
    const text = body.text;

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    console.log(`Text received: ${text.length} characters`);

    // Extract addresses using OpenAI
    console.log('Step 1: Extracting addresses using OpenAI...');
    let addresses: string[];
    try {
      addresses = await extractAddressesFromText(text);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`Address extraction failed: ${errorMsg}`);
      return NextResponse.json(
        { error: `Address extraction failed: ${errorMsg}` },
        { status: 422 }
      );
    }

    if (addresses.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No addresses found in text',
          addresses: [],
        },
        { status: 422 }
      );
    }

    console.log(`Step 2: Geocoding ${addresses.length} addresses...`);

    // Geocode addresses
    const geocodedResults = await geocodeAddresses(addresses);

    // Filter successful geocoding results
    const pins = geocodedResults
      .filter((r) => r.coordinates)
      .map((r) => ({
        id: `bulk_${r.address.replace(/\s+/g, '_')}`,
        address: r.address,
        coordinates: r.coordinates!,
      }));

    // Track failures
    const failedAddresses = geocodedResults.filter((r) => !r.coordinates);

    console.log(
      `=== BULK UPLOAD COMPLETE: ${pins.length}/${addresses.length} successful ===`
    );

    return NextResponse.json({
      success: pins.length > 0,
      pins,
      totalExtracted: addresses.length,
      successfullyGeocoded: pins.length,
      failed: failedAddresses.map((f) => ({ address: f.address, error: f.error })),
    });
  } catch (error) {
    console.error('=== BULK UPLOAD ERROR ===', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to process addresses: ${message}` },
      { status: 500 }
    );
  }
}
