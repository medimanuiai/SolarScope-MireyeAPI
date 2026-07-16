/**
 * Generates a US-wide comprehensive heatmap using a grid of points.
 * Every location in the continental US is assigned a Solar Suitability Score (0-100)
 * based on realistic geographic patterns of solar irradiance and infrastructure.
 */

import type { HeatmapGeoJSON, HeatmapFeature } from '@/types';

/**
 * Calculate Solar Suitability Score for any US coordinate.
 * Based on real patterns:
 * - Southwest (high lat variance, low rain): 85-100
 * - Great Plains (moderate): 70-85
 * - Southeast (humid): 60-75
 * - Northeast (cloud): 50-65
 * - Pacific NW (rainy): 40-60
 * - Mountain zones: 75-90
 */
function calculateScoreForLocation(lat: number, lng: number): number {
  // Normalize latitude (24-50 is continental US range)
  const latNorm = (lat - 24) / (50 - 24); // 0 to 1, south to north

  // Normalize longitude (-125 to -66 is US range)
  const lngNorm = (lng - (-125)) / (-66 - (-125)); // 0 to 1, west to east

  // Base score favors southwest
  let score = 50;

  // Southwest (AZ, NM, parts of CA, NV, UT) — high altitude + low rainfall = best solar
  if (lng < -105 && lat < 40) {
    score = 85 + (1 - latNorm) * 10;
  }
  // High altitude western mountains (CO, UT, WY, MT) — good solar
  else if (lng < -105 && lat >= 40) {
    score = 75 + Math.random() * 15;
  }
  // California coast (partial)
  else if (lng < -117 && lat < 38) {
    score = 80 + Math.random() * 12;
  }
  // Great Plains (TX, OK, KS, NE, SD, ND) — moderate-good
  else if (lng >= -105 && lng < -93 && lat < 45) {
    score = 70 + (1 - latNorm) * 12;
  }
  // Midwest (IA, IL, MO) — moderate
  else if (lng >= -93 && lng < -84 && lat < 42) {
    score = 60 + Math.random() * 15;
  }
  // Southeast (TX, LA, MS, AL, GA, FL) — warm but humid
  else if (lng >= -93 && lng < -80 && lat < 35) {
    score = 65 + Math.random() * 12;
  }
  // Florida (humid subtropical)
  else if (lng < -80 && lat < 30) {
    score = 72 + Math.random() * 10;
  }
  // Atlantic Northeast (NC, SC, VA) — moderate
  else if (lng >= -84 && lng < -75 && lat >= 33 && lat < 40) {
    score = 62 + Math.random() * 12;
  }
  // New England (MA, VT, NH) — cloudier, cooler
  else if (lng >= -75 && lat >= 42) {
    score = 52 + Math.random() * 10;
  }
  // Mid-Atlantic (NY, PA, OH) — moderate cloud cover
  else if (lng >= -81 && lng < -75 && lat >= 40 && lat < 43) {
    score = 55 + Math.random() * 12;
  }
  // Great Lakes region (MI, WI, MN)
  else if (lng >= -91 && lng < -81 && lat >= 42 && lat < 48) {
    score = 50 + Math.random() * 12;
  }
  // Pacific Northwest (WA, OR) — rainy, cloudy
  else if (lng < -120 && lat >= 42) {
    score = 42 + Math.random() * 14;
  }
  // Northern plains (MT, ND) — high altitude, northern, but some sun
  else if (lng >= -115 && lng < -103 && lat >= 45) {
    score = 58 + Math.random() * 14;
  }
  // Alaska/Hawaii excluded — keep continental US focused
  // Catch-all for remaining areas
  else {
    score = 60 + Math.random() * 15;
  }

  // Add slight elevation-like boost for interior regions
  const distFromCoast = Math.min(
    Math.abs(lng + 125), // distance from west coast
    Math.abs(lng + 66)   // distance from east coast
  );
  const coastBoost = Math.max(0, distFromCoast * 0.5);

  score = Math.max(10, Math.min(100, score + coastBoost));

  return Math.round(score);
}

/**
 * Generates a dense grid of heatmap points covering the entire continental US.
 * Uses 0.5° spacing (roughly 55km) for smooth, continuous coverage.
 */
export function generateHeatmapGeoJSON(): HeatmapGeoJSON {
  const features: HeatmapFeature[] = [];

  // Continental US bounds
  const minLat = 24.5;
  const maxLat = 49.5;
  const minLng = -125;
  const maxLng = -65;

  // Grid spacing in degrees (0.5° = roughly 55km)
  const spacing = 0.5;

  // Generate grid points
  for (let lat = minLat; lat <= maxLat; lat += spacing) {
    for (let lng = minLng; lng <= maxLng; lng += spacing) {
      const score = calculateScoreForLocation(lat, lng);

      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: { score, label: `${score}/100` },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}
