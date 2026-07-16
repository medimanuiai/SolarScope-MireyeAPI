#!/usr/bin/env node

/**
 * Utility script to extract and format addresses using OpenAI
 * Usage: node scripts/process-addresses.js <input-file> <output-file>
 */

import fs from 'fs';
import path from 'path';
import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function extractAddressesFromText(text) {
  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'system',
        content: `You are an address extraction specialist. Extract all complete US street addresses from the provided text.
        
Return ONLY a JSON array of address strings. Each address should be:
- Street address (number + street name)
- City
- State (2-letter code)
- ZIP code (5 digits)

Format: "123 Main St, Denver, CO 80202"

Do not include partial addresses, property names, or explanatory text.

If no addresses found, return an empty array: []`,
      },
      {
        role: 'user',
        content: `Extract all addresses from this text:\n\n${text}`,
      },
    ],
    temperature: 0.2,
  });

  try {
    const content = response.choices[0]?.message?.content || '[]';
    // Extract JSON array from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const addresses = JSON.parse(jsonMatch[0]);
      return Array.isArray(addresses) ? addresses.filter((addr) => typeof addr === 'string') : [];
    }
    return [];
  } catch (error) {
    console.error('Failed to parse OpenAI response:', error);
    return [];
  }
}

async function geocodeAddress(address) {
  // Using geoapify (free tier supports ~600 req/day)
  // Or fallback to approximate coordinates
  try {
    const response = await fetch(
      `https://nominatim.openmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`
    );
    const results = await response.json();
    if (results.length > 0) {
      return {
        lat: parseFloat(results[0].lat),
        lng: parseFloat(results[0].lon),
      };
    }
  } catch (error) {
    console.error(`Geocoding error for "${address}":`, error);
  }
  return null;
}

async function main() {
  const inputFile = process.argv[2] || 'duke-energy-25-locations.txt';
  const outputFile = process.argv[3] || 'formatted-addresses.json';

  if (!fs.existsSync(inputFile)) {
    console.error(`Input file not found: ${inputFile}`);
    process.exit(1);
  }

  console.log(`Reading addresses from ${inputFile}...`);
  const fileContent = fs.readFileSync(inputFile, 'utf-8');

  console.log('Extracting addresses using OpenAI...');
  const addresses = await extractAddressesFromText(fileContent);

  if (addresses.length === 0) {
    console.warn('No addresses found');
    fs.writeFileSync(outputFile, JSON.stringify({ pins: [], failed: [] }, null, 2));
    process.exit(0);
  }

  console.log(`Found ${addresses.length} addresses. Geocoding...`);

  const pins = [];
  const failed = [];

  for (const address of addresses) {
    const coordinates = await geocodeAddress(address);
    if (coordinates) {
      pins.push({
        id: `bulk_${addresses.indexOf(address) + 1}`,
        address,
        coordinates,
        isBulkUpload: true,
      });
      console.log(`✓ ${address}`);
    } else {
      failed.push({ address, error: 'Geocoding failed' });
      console.log(`✗ ${address} (geocoding failed)`);
    }
  }

  const output = {
    success: pins.length > 0,
    pins,
    failed,
    totalExtracted: addresses.length,
    successfullyGeocoded: pins.length,
  };

  fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
  console.log(`\nResults saved to ${outputFile}`);
  console.log(
    `Summary: ${pins.length}/${addresses.length} addresses geocoded successfully`
  );
}

main().catch(console.error);
