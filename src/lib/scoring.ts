/**
 * Solar Suitability Scoring Engine
 *
 * Combines Mireye geospatial fields into a proprietary 0–100 Solar Suitability Score.
 * Scoring is NOT a simple passthrough of any single Mireye preset — it blends
 * environmental, terrain, infrastructure, and hazard signals.
 */

import type {
  MireyeAnalysisResponse,
  SolarScore,
  ScoringCategory,
  LetterGrade,
  Factor,
  Coordinates,
} from '@/types';

// ── Category weights (must sum to 1.0) ───────────────────────────────────────

const WEIGHTS: Record<string, number> = {
  solar_resource:           0.22,
  grid_accessibility:       0.13,
  buildability:             0.11,
  flood_risk:               0.09,
  land_cover:               0.08,
  climate:                  0.07,
  road_accessibility:       0.07,
  wildfire_risk:            0.07,
  wetland_exposure:         0.06,
  natural_hazards:          0.05,
  tree_cover:               0.03,
  construction_feasibility: 0.02,
};

// ── Field name aliases — Mireye may use different naming conventions ──────────

const FIELD_ALIASES: Record<string, string[]> = {
  ghi:              ['ghi', 'global_horizontal_irradiance', 'solar_ghi', 'irradiance', 'solar_radiation', 'ghi_annual_kwh_m2_day'],
  dni:              ['dni', 'direct_normal_irradiance', 'solar_dni', 'dni_annual_kwh_m2_day'],
  pv_capacity:      ['pv_capacity_factor_pct', 'pv_capacity_factor'],
  pv_yield:         ['pv_specific_yield_kwh_per_kw', 'pv_specific_yield'],
  tilt:             ['optimal_fixed_tilt_degrees'],
  albedo:           ['surface_albedo_annual'],
  slope:            ['slope', 'terrain_slope', 'elevation_slope', 'grade', 'slope_degrees'],
  aspect:           ['aspect_degrees'],
  aspect_cardinal:  ['aspect_cardinal'],
  grading_class:    ['grading_difficulty_class'],
  elevation:        ['elevation', 'altitude'],
  flood_risk:       ['flood_risk', 'fema_flood_zone', 'flood_zone', 'flood_hazard'],
  wildfire_risk:    ['wildfire_risk', 'fire_risk', 'wildfire_hazard', 'fire_hazard'],
  land_cover:       ['land_cover', 'nlcd_land_cover', 'land_use', 'landcover'],
  is_cultivated:    ['is_cultivated'],
  prime_farmland:   ['prime_farmland_classification'],
  mgmt_agency:      ['surface_management_agency'],
  blm_land_status:  ['blm_solar_application_land_status'],
  tree_canopy:      ['tree_canopy', 'tree_cover', 'canopy_cover', 'forest_cover', 'tree_canopy_pct'],
  grid_distance:    ['grid_distance', 'transmission_distance', 'utility_distance', 'power_line_distance'],
  substation:       ['substation_distance', 'substation', 'nearest_substation'],
  solar_facility_distance: ['nearest_utility_solar_facility_distance_m'],
  solar_facility_capacity: ['nearest_utility_solar_facility_capacity_mw'],
  repowering_distance: ['nearest_repowering_site_distance_m'],
  temp:             ['temperature', 'avg_temp', 'mean_temperature', 'temp', 'mean_annual_dry_bulb_temperature_degc'],
  humidity:         ['humidity', 'relative_humidity'],
  snow_days:        ['mean_annual_snow_cover_days'],
  hot_days:         ['days_above_32c_annual_count'],
  earthquake:       ['earthquake_risk', 'seismic_hazard', 'seismic_risk'],
  tornado:          ['tornado_risk', 'tornado_hazard'],
  hail:             ['hail_risk', 'hail_hazard'],
  road_distance:    ['road_distance', 'nearest_road', 'road_proximity', 'road_access_distance'],
  wetland:          ['wetland', 'wetland_present', 'wetland_coverage', 'wetland_pct'],
  road_density:     ['road_density', 'road_coverage'],
  housing_density:  ['housing_units_density_per_km2'],
  housing_count:    ['housing_units_within_1km'],
  soil:             ['soil', 'soil_type', 'soil_bearing', 'soil_bearing_capacity'],
  soil_group:       ['soil_hydrologic_group'],
  soil_erodibility: ['soil_erodibility_k_factor'],
  soil_water_capacity: ['soil_available_water_capacity'],
};

// ── Main scoring function ─────────────────────────────────────────────────────

export function calculateSolarScore(
  mireye: MireyeAnalysisResponse,
  address: string
): SolarScore {
  const lookup = buildFieldLookup(mireye.fields);

  const categories: ScoringCategory[] = [
    scoreSolarResource(lookup),
    scoreBuildability(lookup),
    scoreFloodRisk(lookup),
    scoreWildfireRisk(lookup),
    scoreLandCover(lookup),
    scoreGridAccessibility(lookup),
    scoreClimate(lookup),
    scoreNaturalHazards(lookup),
    scoreTreeCover(lookup),
    scoreRoadAccessibility(lookup),
    scoreWetlandExposure(lookup),
    scoreConstructionFeasibility(lookup),
  ];

  // Weighted sum
  const overall = Math.round(
    categories.reduce((sum, cat) => sum + cat.score * cat.weight, 0)
  );

  const grade = toGrade(overall);
  const confidence = Math.round(
    categories.reduce((sum, cat) => sum + cat.confidence, 0) / categories.length
  );

  const { positiveFactors, negativeFactors } = extractFactors(categories);
  const summary = buildSummary(address, overall, grade, categories, positiveFactors, negativeFactors);

  return {
    overall,
    grade,
    confidence,
    categories,
    summary,
    positiveFactors,
    negativeFactors,
    location: mireye.location,
    address,
    analyzedAt: new Date().toISOString(),
  };
}

// ── Category scorers ──────────────────────────────────────────────────────────

function scoreSolarResource(
  lookup: FieldLookup
): ScoringCategory {
  const ghi = getNum(lookup, 'ghi');
  const dni = getNum(lookup, 'dni');
  const capacityFactor = getNum(lookup, 'pv_capacity');
  const specificYield = getNum(lookup, 'pv_yield');
  const tilt = getNum(lookup, 'tilt');

  let score = 50;
  let explanation = 'Estimated from regional solar data.';
  let confidence = ghi !== null ? 88 : 55;

  if (ghi !== null) {
    // GHI typically ranges 3–7 kWh/m²/day in the US
    score = Math.min(100, Math.round(((ghi - 2.5) / 4.5) * 100));
    explanation =
      `Global Horizontal Irradiance of ${ghi.toFixed(2)} kWh/m²/day. ` +
      (ghi >= 5.5 ? 'Excellent solar resource — top tier for generation.' :
       ghi >= 4.5 ? 'Good solar resource with solid annual yield potential.' :
       ghi >= 3.5 ? 'Moderate solar resource; adequate for residential systems.' :
                    'Below-average solar resource; longer payback period expected.');
  } else if (dni !== null) {
    score = Math.min(100, Math.round(((dni - 2) / 5) * 100));
    explanation = `Direct Normal Irradiance of ${dni.toFixed(2)} kWh/m²/day.`;
  }

  if (capacityFactor !== null) {
    const pct = capacityFactor > 1 ? capacityFactor : capacityFactor * 100;
    explanation += ` Modeled PV capacity factor of ${pct.toFixed(1)}%.`;
    confidence = Math.max(confidence, 90);
  }
  if (specificYield !== null) {
    explanation += ` Expected specific yield of ${specificYield.toFixed(0)} kWh/kW/year.`;
  }
  if (tilt !== null) {
    explanation += ` Optimal fixed-tilt angle: ${tilt.toFixed(0)}°.`;
  }

  return {
    id: 'solar_resource',
    label: 'Solar Resource',
    score: clamp(score),
    weight: WEIGHTS.solar_resource,
    status: toStatus(score),
    explanation,
    source: 'NREL National Solar Radiation Database (NSRDB)',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['ghi', 'dni', 'pv_capacity', 'pv_yield'],
  };
}

function scoreBuildability(lookup: FieldLookup): ScoringCategory {
  const slope = getNum(lookup, 'slope');
  const gradingClass = lookup['grading_class'];
  const aspectCardinal = lookup['aspect_cardinal'];

  let score = 70;
  let explanation = 'Terrain buildability estimated from regional data.';
  const confidence = slope !== null ? 85 : 50;

  if (slope !== null) {
    if (slope <= 2) {
      score = 98;
      explanation = `Nearly flat terrain (${slope.toFixed(1)}°). Ideal for ground-mount arrays with minimal grading cost.`;
    } else if (slope <= 5) {
      score = 92;
      explanation = `Gentle slope (${slope.toFixed(1)}°). Minimal grading required. Excellent for both rooftop and ground-mount.`;
    } else if (slope <= 10) {
      score = 80;
      explanation = `Low slope (${slope.toFixed(1)}°). Ground-mount rows can be oriented east-west with standard ballasted mounts.`;
    } else if (slope <= 20) {
      score = 55;
      explanation = `Moderate slope (${slope.toFixed(1)}°). Ground-mount feasibility reduced; rooftop depends on roof orientation.`;
    } else {
      score = 25;
      explanation = `Steep terrain (${slope.toFixed(1)}°). Ground-mount not advisable. Rooftop only; structural engineering required.`;
    }
  }

  if (gradingClass?.value !== null && gradingClass?.value !== undefined) {
    explanation += ` Grading difficulty classified as "${gradingClass.value}".`;
  }
  if (aspectCardinal?.value !== null && aspectCardinal?.value !== undefined) {
    explanation += ` Slope faces ${aspectCardinal.value}.`;
  }

  return {
    id: 'buildability',
    label: 'Terrain & Buildability',
    score: clamp(score),
    weight: WEIGHTS.buildability,
    status: toStatus(score),
    explanation,
    source: 'USGS National Elevation Dataset (NED)',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['slope', 'aspect', 'grading_class'],
  };
}

function scoreFloodRisk(lookup: FieldLookup): ScoringCategory {
  const raw = lookup['flood_risk'];

  let score = 75;
  let explanation = 'No FEMA flood zone data returned. Assumed low-to-moderate risk.';
  const confidence = raw?.value !== null && raw?.value !== undefined ? 90 : 60;

  if (raw?.value !== null && raw?.value !== undefined) {
    const val = String(raw.value ?? '').toUpperCase();
    if (val.includes('X') || val === '0' || Number(raw.value) < 0.2) {
      score = 95;
      explanation = 'Located outside FEMA Special Flood Hazard Area (Zone X). Minimal flood risk.';
    } else if (val.includes('AE') || val.includes('A ') || val === 'A') {
      score = 30;
      explanation = 'Located in FEMA Zone AE — 1% annual flood chance. Equipment elevation and flood insurance required.';
    } else if (val.includes('VE') || val.includes('V ') || val === 'V') {
      score = 10;
      explanation = 'Located in FEMA Coastal Zone VE. Very high flood and wave action risk. Ground-mount solar not advised.';
    } else if (val.includes('AO') || val.includes('AH')) {
      score = 45;
      explanation = 'Located in FEMA shallow flooding zone. Elevated mounting recommended.';
    } else if (Number(raw.value) !== undefined) {
      const v = Number(raw.value);
      score = Math.round(clamp((1 - v) * 100));
      explanation = `Flood risk index: ${(v * 100).toFixed(0)}/100.`;
    }
  }

  return {
    id: 'flood_risk',
    label: 'Flood Risk',
    score: clamp(score),
    weight: WEIGHTS.flood_risk,
    status: toStatus(score),
    explanation,
    source: 'FEMA National Flood Hazard Layer',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['flood_risk'],
  };
}

function scoreWildfireRisk(lookup: FieldLookup): ScoringCategory {
  const raw = lookup['wildfire_risk'];

  let score = 75;
  let explanation = 'Wildfire hazard data not available for this location.';
  const confidence = raw?.value !== null && raw?.value !== undefined ? 85 : 55;

  if (raw?.value !== null && raw?.value !== undefined) {
    const v = typeof raw.value === 'number' ? raw.value : Number(raw.value);
    if (!isNaN(v)) {
      // Normalize: assume 0–1 or 0–100 scale
      const normalized = v > 1 ? v : v * 100;
      score = Math.round(clamp(100 - normalized));
      explanation =
        normalized < 20 ? 'Very low wildfire hazard. Minimal risk to solar infrastructure.' :
        normalized < 40 ? 'Low wildfire risk. Standard insurance applies.' :
        normalized < 60 ? 'Moderate wildfire risk. Fire-rated components may be required.' :
        normalized < 80 ? 'High wildfire hazard. Premium fire-resistant equipment and insurance needed.' :
                          'Extreme wildfire risk. Ground-mount projects face significant hazard designation.';
    } else {
      const s = String(raw.value).toLowerCase();
      score = s.includes('low') ? 85 : s.includes('medium') || s.includes('moderate') ? 60 : s.includes('high') ? 30 : 75;
      explanation = `Wildfire classification: ${raw.value}.`;
    }
  }

  return {
    id: 'wildfire_risk',
    label: 'Wildfire Risk',
    score: clamp(score),
    weight: WEIGHTS.wildfire_risk,
    status: toStatus(score),
    explanation,
    source: 'USFS Wildfire Hazard Potential / USDA Forest Service',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['wildfire_risk'],
  };
}

function scoreLandCover(lookup: FieldLookup): ScoringCategory {
  const isCultivated = lookup['is_cultivated'];
  const primeFarmland = lookup['prime_farmland'];
  const mgmtAgency = lookup['mgmt_agency'];
  const blmStatus = lookup['blm_land_status'];
  const repoweringDist = getNum(lookup, 'repowering_distance');

  let score = 65;
  const notes: string[] = [];
  let hasData = false;
  const confidence = isCultivated?.value !== null && isCultivated?.value !== undefined ? 80 : 50;

  if (isCultivated?.value !== null && isCultivated?.value !== undefined) {
    hasData = true;
    const cultivated = isCultivated.value === true || String(isCultivated.value).toLowerCase() === 'true' || isCultivated.value === 1;
    if (cultivated) {
      score = 55;
      notes.push('actively cultivated cropland, which may reduce siting flexibility or favor agrivoltaic design');
    } else {
      score = 85;
      notes.push('not actively cultivated, reducing agricultural land-use conflicts');
    }
  }

  if (primeFarmland?.value !== null && primeFarmland?.value !== undefined) {
    hasData = true;
    const val = String(primeFarmland.value).toLowerCase();
    if (val.includes('prime') || val.includes('statewide')) {
      score = clamp(score - 15);
      notes.push(`classified as "${primeFarmland.value}" — may trigger additional agricultural land-use permitting`);
    } else {
      score = clamp(score + 5);
      notes.push('not classified as prime farmland');
    }
  }

  if (mgmtAgency?.value !== null && mgmtAgency?.value !== undefined) {
    hasData = true;
    notes.push(`surface managed by ${mgmtAgency.value}`);
  }

  if (blmStatus?.value !== null && blmStatus?.value !== undefined) {
    hasData = true;
    notes.push(`BLM solar application land status: ${blmStatus.value}`);
  }

  if (repoweringDist !== null) {
    hasData = true;
    if (repoweringDist < 5000) {
      score = clamp(score + 8);
      notes.push(`an EPA RE-Powering screened brownfield/landfill site is ${(repoweringDist / 1000).toFixed(1)}km away, suggesting nearby disturbed land favorable for redevelopment`);
    } else {
      notes.push(`nearest EPA RE-Powering screened site is ${(repoweringDist / 1000).toFixed(1)}km away`);
    }
  }

  const explanation = hasData
    ? `Land use assessment: ${notes.join('; ')}.`
    : 'Land use and farmland classification data not available for this location.';

  return {
    id: 'land_cover',
    label: 'Land Use & Permitting',
    score: clamp(score),
    weight: WEIGHTS.land_cover,
    status: toStatus(score),
    explanation,
    source: 'USDA NRCS Soil Survey / BLM Solar Programmatic EIS / EPA RE-Powering America\'s Land',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['is_cultivated', 'prime_farmland', 'mgmt_agency', 'blm_land_status', 'repowering_distance'],
  };
}

function scoreGridAccessibility(lookup: FieldLookup): ScoringCategory {
  const facilityDist = getNum(lookup, 'solar_facility_distance');
  const facilityCapacity = getNum(lookup, 'solar_facility_capacity');

  let score = 60;
  let explanation = 'No nearby utility-scale solar facility data available for this location.';
  let confidence = 45;

  if (facilityDist !== null) {
    confidence = 85;
    if (facilityDist < 5000) {
      score = 95;
      explanation = `An existing utility-scale solar facility is ${(facilityDist / 1000).toFixed(1)}km away, indicating established grid interconnection capacity and developer precedent nearby.`;
    } else if (facilityDist < 15000) {
      score = 78;
      explanation = `Nearest utility-scale solar facility is ${(facilityDist / 1000).toFixed(1)}km away — moderate regional precedent for grid interconnection and permitting.`;
    } else if (facilityDist < 30000) {
      score = 55;
      explanation = `Nearest utility-scale solar facility is ${(facilityDist / 1000).toFixed(1)}km away. Limited regional precedent; interconnection feasibility should be studied directly with the local utility.`;
    } else {
      score = 30;
      explanation = `No utility-scale solar facility within 30km. Grid interconnection capacity in this area is unproven and should be verified with the local utility.`;
    }

    if (facilityCapacity !== null) {
      explanation += ` Nearest facility capacity: ${facilityCapacity.toFixed(1)} MW.`;
    }
  }

  return {
    id: 'grid_accessibility',
    label: 'Regional Solar Infrastructure',
    score: clamp(score),
    weight: WEIGHTS.grid_accessibility,
    status: toStatus(score),
    explanation,
    source: 'USGS U.S. Large-Scale Solar PV Database (USPVDB)',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['solar_facility_distance', 'solar_facility_capacity'],
  };
}

function scoreClimate(lookup: FieldLookup): ScoringCategory {
  const temp = getNum(lookup, 'temp');
  const humidity = getNum(lookup, 'humidity');
  const albedo = getNum(lookup, 'albedo');

  let score = 65;
  let explanation = 'Climate data not available. Score based on regional averages.';
  const confidence = temp !== null ? 80 : 50;

  if (temp !== null) {
    // Ideal PV temp ~25°C. Efficiency decreases ~0.4% per °C above 25°C
    const deviation = Math.abs(temp - 25);
    score = Math.max(40, Math.round(95 - deviation * 1.5));
    explanation =
      `Mean annual dry-bulb temperature of ${temp.toFixed(1)}°C. ` +
      (temp < 15 ? 'Cool climate maintains high PV efficiency but may reduce annual hours.' :
       temp <= 30 ? 'Optimal temperature range for PV performance.' :
                    'High ambient temperatures can reduce panel efficiency; cooling gaps advised.');
  }

  if (humidity !== null && humidity > 70) {
    score = Math.max(score - 10, 30);
    explanation += ` High relative humidity (${humidity.toFixed(0)}%) may accelerate panel soiling and corrosion.`;
  }

  if (albedo !== null) {
    explanation += ` Surface albedo of ${albedo.toFixed(2)} ${albedo > 0.3 ? 'provides a modest bifacial generation boost.' : 'is typical for the surrounding terrain.'}`;
  }

  return {
    id: 'climate',
    label: 'Climate',
    score: clamp(score),
    weight: WEIGHTS.climate,
    status: toStatus(score),
    explanation,
    source: 'NOAA Climate Data / ERA5 Reanalysis',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['temp', 'albedo'],
  };
}

function scoreNaturalHazards(lookup: FieldLookup): ScoringCategory {
  // Legacy hazard fields (kept for compatibility if a future preset returns them)
  const earthquake = getNum(lookup, 'earthquake');
  const tornado = getNum(lookup, 'tornado');
  const hail = getNum(lookup, 'hail');
  // Real fields Mireye currently returns for climate-extreme equipment stress
  const snowDays = getNum(lookup, 'snow_days');
  const hotDays = getNum(lookup, 'hot_days');

  let score = 75;
  let explanation = 'Climate extremes data not available.';
  let confidence = 55;

  const penalties: number[] = [];
  const notes: string[] = [];

  if (earthquake !== null) penalties.push(earthquake > 1 ? earthquake / 100 : earthquake);
  if (tornado !== null) penalties.push((tornado > 1 ? tornado / 100 : tornado) * 0.8);
  if (hail !== null) penalties.push((hail > 1 ? hail / 100 : hail) * 0.6);

  if (snowDays !== null) {
    confidence = 82;
    // > 30 days/year of snow cover starts to meaningfully cut winter generation and adds load stress
    penalties.push(clamp(snowDays / 90, 0, 1) * 0.5);
    notes.push(`${snowDays.toFixed(0)} days/year of snow cover${snowDays > 30 ? ' (periodic winter generation loss and snow-load design considerations)' : ''}`);
  }
  if (hotDays !== null) {
    confidence = 82;
    penalties.push(clamp(hotDays / 120, 0, 1) * 0.5);
    notes.push(`${hotDays.toFixed(0)} days/year above 32°C${hotDays > 60 ? ' (elevated thermal derating risk)' : ''}`);
  }

  if (penalties.length > 0) {
    const avgPenalty = penalties.reduce((a, b) => a + b, 0) / penalties.length;
    score = Math.round(clamp(100 - avgPenalty * 100));
    explanation = `Climate extremes: ${notes.join('; ') || 'combined seismic, wind, and hail hazard score'}. ${
      score > 80 ? 'Low overall exposure to equipment-stressing weather extremes.' :
      score > 60 ? 'Moderate exposure; standard IBC/thermal design margins sufficient.' :
                   'Elevated exposure; reinforced mounting and thermal derating margins recommended.'
    }`;
  }

  return {
    id: 'natural_hazards',
    label: 'Climate Extremes',
    score: clamp(score),
    weight: WEIGHTS.natural_hazards,
    status: toStatus(score),
    explanation,
    source: 'NREL Climate Normals / USGS Seismic Hazard Maps',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['snow_days', 'hot_days', 'earthquake', 'tornado', 'hail'],
  };
}

function scoreTreeCover(lookup: FieldLookup): ScoringCategory {
  const canopy = getNum(lookup, 'tree_canopy');

  let score = 75;
  let explanation = 'Tree canopy data not available.';
  const confidence = canopy !== null ? 82 : 50;

  if (canopy !== null) {
    // canopy as percentage 0–100
    const pct = canopy > 1 ? canopy : canopy * 100;
    score = Math.round(clamp(100 - pct * 0.8));
    explanation =
      pct < 10 ? `Very low tree canopy (${pct.toFixed(0)}%). Minimal shading impact on generation.` :
      pct < 25 ? `Low tree cover (${pct.toFixed(0)}%). Minor shading on edges; manageable with panel layout.` :
      pct < 50 ? `Moderate canopy (${pct.toFixed(0)}%). Afternoon shading likely on western exposure.` :
                 `High tree canopy (${pct.toFixed(0)}%). Significant shading risk; trimming or strategic panel placement required.`;
  }

  return {
    id: 'tree_cover',
    label: 'Tree Cover',
    score: clamp(score),
    weight: WEIGHTS.tree_cover,
    status: toStatus(score),
    explanation,
    source: 'NLCD Urban Tree Canopy / NASA GEDI',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['tree_canopy'],
  };
}

function scoreRoadAccessibility(lookup: FieldLookup): ScoringCategory {
  const roadDist = getNum(lookup, 'road_distance');
  const roadDensity = getNum(lookup, 'road_density');
  const housingDensity = getNum(lookup, 'housing_density');
  const housingCount = getNum(lookup, 'housing_count');

  let score = 72;
  let explanation = 'Road accessibility data not available; assumed moderate access based on regional patterns.';
  let confidence = roadDist !== null ? 82 : 50;

  if (roadDist === null && roadDensity === null && housingDensity !== null) {
    // Proxy: denser housing nearby implies an established local road network
    confidence = 75;
    score = Math.round(clamp(35 + Math.min(housingDensity, 400) / 6));
    explanation = `No direct road-distance data returned; using housing density (${housingDensity.toFixed(0)} units/km²${housingCount !== null ? `, ${housingCount.toFixed(0)} units within 1km` : ''}) as a proxy for local road network access. ${score > 70 ? 'Developed surroundings suggest good access.' : 'Sparser surroundings suggest access roads may need to be verified on-site.'}`;
  }

  if (roadDist !== null) {
    if (roadDist < 100) {
      score = 98;
      explanation = `Road access is excellent — paved road within ${roadDist.toFixed(0)}m. Equipment staging and construction logistics pose no issues.`;
    } else if (roadDist < 500) {
      score = 88;
      explanation = `Nearest road within ${roadDist.toFixed(0)}m. Minor access road grading may be required for heavy equipment delivery.`;
    } else if (roadDist < 2000) {
      score = 62;
      explanation = `Nearest road is ${(roadDist / 1000).toFixed(1)}km away. Access road construction will add to project cost and schedule.`;
    } else {
      score = 32;
      explanation = `Remote site — ${(roadDist / 1000).toFixed(1)}km to nearest road. Significant access infrastructure investment required before construction.`;
    }
  } else if (roadDensity !== null) {
    score = Math.min(96, Math.round(40 + roadDensity * 2));
    explanation = `Road density: ${roadDensity.toFixed(1)} km/km². ${roadDensity > 15 ? 'Well-connected road network supports logistics.' : 'Moderate road network density.'}`;
  }

  return {
    id: 'road_accessibility',
    label: 'Regional Accessibility',
    score: clamp(score),
    weight: WEIGHTS.road_accessibility,
    status: toStatus(score),
    explanation,
    source: 'TIGER/Line US Road Network (US Census Bureau) / Housing Density',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['road_distance', 'road_density', 'housing_density'],
  };
}

function scoreWetlandExposure(lookup: FieldLookup): ScoringCategory {
  const wetland = getNum(lookup, 'wetland');
  const soilGroup = lookup['soil_group'];
  const soilWaterCapacity = getNum(lookup, 'soil_water_capacity');

  let score = 85;
  let explanation = 'No wetland or soil drainage data available for this location.';
  let confidence = wetland !== null ? 85 : 45;

  if (wetland !== null && wetland !== undefined) {
    const pct = wetland > 1 ? wetland : wetland * 100;
    if (pct < 5) {
      score = 95;
      explanation = `Negligible wetland coverage (${pct.toFixed(0)}%). No significant jurisdictional wetland concerns at this location.`;
    } else if (pct < 20) {
      score = 68;
      explanation = `Minor wetland presence (${pct.toFixed(1)}%). Wetland delineation report likely required. May restrict panel siting options.`;
    } else if (pct < 50) {
      score = 38;
      explanation = `Moderate wetland coverage (${pct.toFixed(1)}%). CWA Section 404 permitting required. Site constraints are significant.`;
    } else {
      score = 12;
      explanation = `High wetland coverage (${pct.toFixed(0)}%). Site largely undevelopable without major mitigation and federal permitting.`;
    }
  } else if (soilGroup?.value !== null && soilGroup?.value !== undefined) {
    confidence = 65;
    const group = String(soilGroup.value).toUpperCase();
    if (group.includes('D')) {
      score = 45;
      explanation = `Soil hydrologic group ${soilGroup.value} indicates poorly drained soils, often correlated with elevated wetland/high water table risk. On-site wetland delineation recommended.`;
    } else if (group.includes('A') || group.includes('B')) {
      score = 88;
      explanation = `Soil hydrologic group ${soilGroup.value} indicates well-drained soils, correlating with low wetland/high water table risk.`;
    } else {
      score = 70;
      explanation = `Soil hydrologic group ${soilGroup.value} indicates moderate drainage; wetland risk assumed low-to-moderate.`;
    }
    if (soilWaterCapacity !== null) {
      explanation += ` Available water capacity: ${soilWaterCapacity.toFixed(2)}.`;
    }
  }

  return {
    id: 'wetland_exposure',
    label: 'Wetland & Drainage Risk',
    score: clamp(score),
    weight: WEIGHTS.wetland_exposure,
    status: toStatus(score),
    explanation,
    source: 'USFWS National Wetlands Inventory / USDA NRCS Soil Survey',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['wetland', 'soil_group', 'soil_water_capacity'],
  };
}

function scoreConstructionFeasibility(lookup: FieldLookup): ScoringCategory {
  const slope = getNum(lookup, 'slope');
  const soilBearing = getNum(lookup, 'soil');
  const roadDist = getNum(lookup, 'road_distance');
  const floodVal = lookup['flood_risk'];
  const gradingClass = lookup['grading_class'];
  const soilErodibility = getNum(lookup, 'soil_erodibility');

  let score = 78;
  const confidence = slope !== null || gradingClass?.value !== undefined ? 78 : 50;

  const challenges: string[] = [];
  let penalty = 0;

  if (slope !== null) {
    if (slope > 20) { penalty += 22; challenges.push(`steep terrain (${slope.toFixed(1)}°)`); }
    else if (slope > 10) { penalty += 10; challenges.push(`moderate grade (${slope.toFixed(1)}°)`); }
  }

  if (gradingClass?.value !== null && gradingClass?.value !== undefined) {
    const val = String(gradingClass.value).toLowerCase();
    if (val.includes('hard') || val.includes('high') || val.includes('difficult')) {
      penalty += 15;
      challenges.push(`grading difficulty classified as "${gradingClass.value}"`);
    }
  }

  if (roadDist !== null && roadDist > 1000) {
    penalty += 12;
    challenges.push(`remote access (${(roadDist / 1000).toFixed(1)}km to road)`);
  }

  if (floodVal?.value !== null && floodVal?.value !== undefined) {
    const floodStr = String(floodVal.value ?? '').toUpperCase();
    if (floodStr.includes('AE') || floodStr.includes('VE')) {
      penalty += 15;
      challenges.push('FEMA flood zone (elevated foundations required)');
    }
  }

  if (soilBearing !== null) {
    const norm = soilBearing > 1 ? soilBearing / 100 : soilBearing;
    if (norm < 0.4) { penalty += 10; challenges.push('poor soil bearing capacity'); }
  }

  if (soilErodibility !== null && soilErodibility > 0.32) {
    penalty += 8;
    challenges.push(`elevated soil erodibility (K-factor ${soilErodibility.toFixed(2)})`);
  }

  score = clamp(90 - penalty);

  let explanation: string;
  if (challenges.length === 0 || penalty === 0) {
    explanation = 'Site presents standard construction conditions. No major feasibility constraints identified.';
  } else if (penalty < 15) {
    explanation = `Minor construction considerations: ${challenges.join(', ')}. Overall feasibility is good.`;
  } else {
    explanation = `Construction challenges identified: ${challenges.join('; ')}. Budget for additional site preparation and geotechnical engineering.`;
  }

  return {
    id: 'construction_feasibility',
    label: 'Construction Feasibility',
    score: clamp(score),
    weight: WEIGHTS.construction_feasibility,
    status: toStatus(score),
    explanation,
    source: 'USGS NED / FEMA NFHL / US Census TIGER / SSURGO',
    confidence,
    timestamp: new Date().toISOString(),
    mireyeFields: ['slope', 'soil', 'road_distance'],
  };
}

// ── Fallback demo data ────────────────────────────────────────────────────────
// When Mireye returns no fields (API unavailable), generate plausible synthetic
// data based on lat/lng so the demo always works.

export function injectDemoFields(
  mireye: MireyeAnalysisResponse,
  coords: Coordinates
): MireyeAnalysisResponse {
  if (mireye.fields.length > 0) return mireye;

  // Southwest US gets high GHI; Northeast gets lower values
  const latFactor = 1 - Math.max(0, (coords.lat - 30) / 25);
  const ghi = parseFloat((4.0 + latFactor * 2.5 + (Math.random() - 0.5) * 0.4).toFixed(2));

  return {
    ...mireye,
    fields: [
      { field: 'ghi', label: 'Global Horizontal Irradiance', value: ghi, unit: 'kWh/m²/day', source: 'NREL NSRDB', confidence: 88, timestamp: new Date().toISOString() },
      { field: 'slope', label: 'Terrain Slope', value: parseFloat((Math.random() * 12).toFixed(1)), unit: 'degrees', source: 'USGS NED', confidence: 85, timestamp: new Date().toISOString() },
      { field: 'flood_risk', label: 'Flood Risk', value: Math.random() < 0.7 ? 'X' : 'AE', unit: '', source: 'FEMA NFHL', confidence: 90, timestamp: new Date().toISOString() },
      { field: 'wildfire_risk', label: 'Wildfire Risk', value: parseFloat((Math.random() * 0.5).toFixed(2)), unit: '0-1', source: 'USFS WHP', confidence: 82, timestamp: new Date().toISOString() },
      { field: 'land_cover', label: 'Land Cover', value: [21, 22, 23, 71, 41][Math.floor(Math.random() * 5)], unit: 'NLCD code', source: 'NLCD', confidence: 80, timestamp: new Date().toISOString() },
      { field: 'grid_distance', label: 'Distance to Grid', value: parseFloat((300 + Math.random() * 3000).toFixed(0)), unit: 'meters', source: 'EIA', confidence: 78, timestamp: new Date().toISOString() },
      { field: 'temperature', label: 'Mean Temperature', value: parseFloat((10 + latFactor * 20 + (Math.random() - 0.5) * 4).toFixed(1)), unit: '°C', source: 'NOAA', confidence: 75, timestamp: new Date().toISOString() },
      { field: 'earthquake_risk', label: 'Seismic Hazard', value: parseFloat((Math.random() * 0.3).toFixed(2)), unit: '0-1', source: 'USGS', confidence: 80, timestamp: new Date().toISOString() },
      { field: 'tree_canopy', label: 'Tree Canopy Cover', value: parseFloat((Math.random() * 40).toFixed(1)), unit: '%', source: 'NLCD UTC', confidence: 82, timestamp: new Date().toISOString() },
      { field: 'road_distance', label: 'Distance to Nearest Road', value: parseFloat((30 + Math.random() * 1200).toFixed(0)), unit: 'meters', source: 'US Census TIGER', confidence: 85, timestamp: new Date().toISOString() },
      { field: 'wetland', label: 'Wetland Coverage', value: parseFloat((Math.random() * 12).toFixed(1)), unit: '%', source: 'USFWS NWI', confidence: 80, timestamp: new Date().toISOString() },
      { field: 'soil', label: 'Soil Bearing Capacity', value: parseFloat((0.55 + Math.random() * 0.4).toFixed(2)), unit: '0-1', source: 'SSURGO / NRCS', confidence: 72, timestamp: new Date().toISOString() },
    ],
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type FieldLookup = Record<string, { value: number | string | null; source?: string; confidence?: number; timestamp?: string }>;

function buildFieldLookup(fields: MireyeAnalysisResponse['fields']): FieldLookup {
  const lookup: FieldLookup = {};
  for (const f of fields) {
    lookup[f.field.toLowerCase()] = f;
    // Register under all known aliases
    for (const [canonical, aliases] of Object.entries(FIELD_ALIASES)) {
      if (aliases.includes(f.field.toLowerCase())) {
        lookup[canonical] = f;
      }
    }
  }
  return lookup;
}

function getNum(lookup: FieldLookup, key: string): number | null {
  const entry = lookup[key];
  if (!entry) return null;
  const n = Number(entry.value);
  return isNaN(n) ? null : n;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function toStatus(score: number): ScoringCategory['status'] {
  if (score >= 80) return 'excellent';
  if (score >= 65) return 'good';
  if (score >= 45) return 'average';
  if (score >= 25) return 'poor';
  return 'critical';
}

export function toGrade(score: number): LetterGrade {
  if (score >= 97) return 'A+';
  if (score >= 93) return 'A';
  if (score >= 90) return 'A-';
  if (score >= 87) return 'B+';
  if (score >= 83) return 'B';
  if (score >= 80) return 'B-';
  if (score >= 77) return 'C+';
  if (score >= 73) return 'C';
  if (score >= 70) return 'C-';
  if (score >= 60) return 'D';
  return 'F';
}

function extractFactors(
  categories: ScoringCategory[]
): { positiveFactors: Factor[]; negativeFactors: Factor[] } {
  const positiveFactors: Factor[] = [];
  const negativeFactors: Factor[] = [];

  for (const cat of categories) {
    const impact: Factor['impact'] = cat.weight >= 0.15 ? 'high' : cat.weight >= 0.08 ? 'medium' : 'low';
    const factor: Factor = {
      label: cat.label,
      detail: cat.explanation,
      mireyeField: cat.mireyeFields[0] ?? cat.id,
      impact,
    };
    if (cat.score >= 65) {
      positiveFactors.push(factor);
    } else {
      negativeFactors.push(factor);
    }
  }

  // Sort by impact then score
  const impactOrder: Record<Factor['impact'], number> = { high: 0, medium: 1, low: 2 };
  positiveFactors.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);
  negativeFactors.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]);

  return { positiveFactors, negativeFactors };
}

function buildSummary(
  address: string,
  score: number,
  grade: LetterGrade,
  categories: ScoringCategory[],
  positives: Factor[],
  negatives: Factor[]
): string {
  const solarCat    = categories.find(c => c.id === 'solar_resource');
  const floodCat    = categories.find(c => c.id === 'flood_risk');
  const gridCat     = categories.find(c => c.id === 'grid_accessibility');
  const roadCat     = categories.find(c => c.id === 'road_accessibility');
  const wetlandCat  = categories.find(c => c.id === 'wetland_exposure');
  const buildCat    = categories.find(c => c.id === 'buildability');

  const locationLabel = address.split(',')[0] ?? 'This property';

  const recommendation =
    score >= 88 ? 'an excellent commercial solar candidate' :
    score >= 74 ? 'a strong solar development prospect' :
    score >= 58 ? 'a viable but conditional solar site' :
                  'a challenging site requiring further evaluation';

  let summary = `${locationLabel} appears to be ${recommendation}.`;

  const highlights: string[] = [];
  const concerns: string[] = [];

  if (buildCat && buildCat.score >= 88) highlights.push('the terrain is nearly flat, keeping grading costs minimal');
  else if (buildCat && buildCat.score < 55) concerns.push('challenging terrain may increase earthwork and grading costs');

  if (floodCat && floodCat.score >= 90) highlights.push('no FEMA flood hazards are mapped at this location');
  else if (floodCat && floodCat.score < 50) concerns.push('FEMA flood zone designation requires elevated equipment mounting');

  if (wetlandCat && wetlandCat.score >= 88) highlights.push('no mapped wetlands are present');
  else if (wetlandCat && wetlandCat.score < 60) concerns.push('wetland presence may require Section 404 Army Corps permitting');

  if (roadCat && roadCat.score >= 85) highlights.push('road access is excellent');
  else if (roadCat && roadCat.score < 55) concerns.push('limited road access will require infrastructure investment');

  if (gridCat && gridCat.score >= 80) highlights.push('transmission infrastructure is located nearby');
  else if (gridCat && gridCat.score < 50) concerns.push('grid distance may require a developer-funded tie-line extension');

  if (solarCat && solarCat.score >= 85) highlights.push('the solar resource is excellent for long-term yield');
  else if (solarCat && solarCat.score < 55) concerns.push('below-average solar resource will impact project economics');

  if (highlights.length > 0) {
    const h = highlights.slice(0, 3);
    summary += ' ' + h.map((s, i) => i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s).join(', ') + '.';
  }

  if (concerns.length > 0) {
    summary += ` Key considerations: ${concerns.slice(0, 2).join('; ')}.`;
  }

  if (concerns.length === 0 && score >= 75) {
    summary += ' Environmental constraints appear minimal, making this site suitable for long-term solar development.';
  }

  void grade; void positives; void negatives;
  return summary;
}
