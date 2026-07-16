/**
 * Site Intelligence AI Assistant
 *
 * Generates contextual, data-driven responses to user questions about a solar site.
 * Responses reference actual Mireye data fields and scoring outputs.
 */

import type { SolarScore, ScoringCategory } from '@/types';

export const QUICK_PROMPTS = [
  'Why did this site receive this score?',
  'Is this suitable for a commercial solar farm?',
  'What are the biggest construction risks?',
  'How can I improve this site\'s score?',
  'What is the grid interconnection outlook?',
  'Summarize the environmental risks.',
];

export function generateAIResponse(question: string, score: SolarScore | null): string {
  // Guard against null score — return a safe fallback
  if (!score) {
    return `I encountered an issue fetching detailed site data from Mireye. Here's what I can tell you:\n\n**Your Question:** "${question}"\n\nTo get a complete intelligence analysis, please ensure your coordinates are valid and Mireye's geospatial data services are accessible. Once the site intelligence report loads, I'll be able to answer your questions with full Mireye geospatial backing.`;
  }

  const q = question.toLowerCase();

  if (q.includes('why') && (q.includes('score') || q.includes('rated') || q.includes('receive'))) {
    return explainScore(score);
  }
  if (q.includes('commercial') || (q.includes('solar farm') || (q.includes('suitable') && q.includes('farm')))) {
    return assessCommercialViability(score);
  }
  if (q.includes('construction') || q.includes('build') || q.includes('grading') || q.includes('ground')) {
    return analyzeConstructionRisks(score);
  }
  if (q.includes('improve') || q.includes('better') || q.includes('increase') || q.includes('boost')) {
    return suggestImprovements(score);
  }
  if (q.includes('grid') || q.includes('interconnection') || q.includes('utility') || q.includes('transmission')) {
    return analyzeGridOutlook(score);
  }
  if (q.includes('environment') || q.includes('risk') || q.includes('flood') || q.includes('wetland') || q.includes('wildfire')) {
    return summarizeEnvironmentalRisks(score);
  }
  if (q.includes('invest') || q.includes('return') || q.includes('roi') || q.includes('economics')) {
    return assessInvestmentPotential(score);
  }
  if (q.includes('access') || q.includes('road') || q.includes('logistics')) {
    return analyzeAccessibility(score);
  }

  return generateGeneralResponse(score);
}

function getCat(score: SolarScore, id: string): ScoringCategory | undefined {
  return score.categories.find(c => c.id === id);
}

function statusWord(s: ScoringCategory['status']): string {
  return { excellent: 'excellent', good: 'good', average: 'moderate', poor: 'poor', critical: 'critical' }[s];
}

function explainScore(score: SolarScore): string {
  const solar   = getCat(score, 'solar_resource');
  const grid    = getCat(score, 'grid_accessibility');
  const build   = getCat(score, 'buildability');
  const flood   = getCat(score, 'flood_risk');
  const wetland = getCat(score, 'wetland_exposure');
  const road    = getCat(score, 'road_accessibility');

  const strongest = score.categories
    .slice()
    .sort((a, b) => b.score * b.weight - a.score * a.weight)
    .slice(0, 2);
  const weakest = score.categories
    .slice()
    .sort((a, b) => a.score * a.weight - b.score * b.weight)
    .slice(0, 2);

  let response = `This site scored **${score.overall}/100 (${score.grade})** based on analysis across ${score.categories.length} weighted intelligence categories.\n\n`;

  response += `**Strongest contributors:**\n`;
  for (const cat of strongest) {
    response += `• **${cat.label}** (${cat.score}/100) — ${cat.explanation}\n`;
  }

  response += `\n**Categories pulling the score down:**\n`;
  for (const cat of weakest) {
    if (cat.score < 75) {
      response += `• **${cat.label}** (${cat.score}/100) — ${cat.explanation}\n`;
    }
  }

  if (solar && solar.score >= 80) {
    response += `\nThe strong solar resource (${solar.score}/100) is the primary driver of the high overall rating, accounting for 22% of the total score.`;
  }

  if (flood && flood.score >= 88 && wetland && wetland.score >= 85 && build && build.score >= 80) {
    response += ` Site constraints (terrain, flood exposure, and wetlands) are all favorable, which keeps the score elevated.`;
  }

  if (grid && grid.score < 60) {
    response += ` Grid accessibility is the most significant limiting factor at ${grid.score}/100 — improving interconnection proximity would raise the overall score substantially.`;
  }

  void road;
  return response;
}

function assessCommercialViability(score: SolarScore): string {
  const solar   = getCat(score, 'solar_resource');
  const grid    = getCat(score, 'grid_accessibility');
  const build   = getCat(score, 'buildability');
  const land    = getCat(score, 'land_cover');
  const flood   = getCat(score, 'flood_risk');
  const road    = getCat(score, 'road_accessibility');
  const wetland = getCat(score, 'wetland_exposure');

  const isViable = score.overall >= 65;
  const isExcellent = score.overall >= 82;

  let response = isExcellent
    ? `This site appears to be a **strong commercial solar candidate** based on the intelligence data.\n\n`
    : isViable
    ? `This site is **potentially viable for commercial solar**, but with notable considerations.\n\n`
    : `This site presents **significant challenges for commercial solar development** at this time.\n\n`;

  response += `**Key commercial factors:**\n`;

  if (solar) {
    response += `• **Solar Resource (${solar.score}/100):** ${solar.score >= 75 ? 'Adequate to excellent' : 'Below optimal'} for commercial-scale annual yield. ${solar.explanation}\n`;
  }
  if (grid) {
    response += `• **Grid Interconnection (${grid.score}/100):** ${grid.score >= 75 ? 'Favorable interconnection proximity.' : grid.score >= 50 ? 'Moderate interconnection costs expected.' : 'High interconnection costs may challenge project economics.'} ${grid.explanation}\n`;
  }
  if (build && land) {
    const buildViable = build.score >= 65 && land.score >= 55;
    response += `• **Site Buildability:** ${buildViable ? 'Site is buildable with standard engineering.' : 'Additional site preparation will be required.'} Terrain score: ${build.score}/100.\n`;
  }
  if (flood && wetland) {
    const envClean = flood.score >= 80 && wetland.score >= 80;
    response += `• **Environmental Permitting:** ${envClean ? 'Low environmental permitting risk.' : 'Permitting complexity expected — review flood and wetland constraints.'}\n`;
  }
  if (road) {
    response += `• **Logistics & Access:** ${road.score >= 75 ? 'Good road access for construction and O&M.' : 'Limited access may increase construction and O&M costs.'}\n`;
  }

  if (isExcellent) {
    response += `\n**Recommendation:** This site warrants a formal feasibility study. The intelligence profile is strong across most categories. Proceed to Phase 1 Environmental Assessment and Interconnection Pre-Application.`;
  } else if (isViable) {
    response += `\n**Recommendation:** Proceed with caution. Address the weaker categories (especially grid accessibility and environmental risks) before committing capital. A Phase 1 site assessment is advised.`;
  } else {
    response += `\n**Recommendation:** Site does not meet typical commercial solar thresholds. Consider alternative locations or a rooftop-only approach for this parcel.`;
  }

  return response;
}

function analyzeConstructionRisks(score: SolarScore): string {
  const build   = getCat(score, 'buildability');
  const constr  = getCat(score, 'construction_feasibility');
  const flood   = getCat(score, 'flood_risk');
  const road    = getCat(score, 'road_accessibility');
  const wetland = getCat(score, 'wetland_exposure');

  let response = `**Construction Risk Assessment** for ${score.address.split(',')[0]}:\n\n`;

  const risks: string[] = [];
  const positives: string[] = [];

  if (build) {
    if (build.score >= 88) positives.push(`Low grading requirement — ${build.explanation}`);
    else if (build.score < 65) risks.push(`Terrain challenge: ${build.explanation}`);
  }
  if (flood) {
    if (flood.score < 65) risks.push(`Flood zone concern: ${flood.explanation}`);
    else positives.push(`Flood conditions are favorable (${flood.score}/100)`);
  }
  if (wetland) {
    if (wetland.score < 70) risks.push(`Wetland constraints: ${wetland.explanation}`);
    else positives.push(`No significant wetland constraints detected`);
  }
  if (road) {
    if (road.score < 65) risks.push(`Access challenge: ${road.explanation}`);
    else positives.push(`Good construction access — ${road.explanation}`);
  }
  if (constr) {
    if (constr.score < 65) risks.push(constr.explanation);
  }

  if (positives.length > 0) {
    response += `**Construction-ready factors:**\n`;
    for (const p of positives) response += `✓ ${p}\n`;
    response += '\n';
  }

  if (risks.length > 0) {
    response += `**Construction risks to budget for:**\n`;
    for (const r of risks) response += `⚠ ${r}\n`;
  } else {
    response += `No major construction risks identified. This site has a favorable construction profile.`;
  }

  const overallBuild = constr?.score ?? build?.score ?? 75;
  response += `\n\n**Construction Feasibility Score: ${overallBuild}/100** — ${statusWord(toStatusFromScore(overallBuild))} overall.`;
  response += ` ${overallBuild >= 80 ? 'Standard construction methods apply.' : overallBuild >= 60 ? 'Moderate site preparation will be required.' : 'Significant engineering and site preparation work expected.'}`;

  return response;
}

function suggestImprovements(score: SolarScore): string {
  const sorted = score.categories
    .filter(c => c.score < 80)
    .sort((a, b) => (a.score * a.weight) - (b.score * b.weight));

  if (sorted.length === 0) {
    return `This site already scores **${score.overall}/100** with no major weak categories. The site intelligence profile is strong across all dimensions. Focus on project execution and interconnection application timing.`;
  }

  let response = `To improve this site's intelligence score from **${score.overall}/100**, address the following in priority order:\n\n`;

  for (const cat of sorted.slice(0, 4)) {
    const impact = (cat.weight * 100).toFixed(0);
    response += `**${cat.label} (${cat.score}/100 — ${impact}% weight)**\n`;

    switch (cat.id) {
      case 'grid_accessibility':
        response += `• Negotiate a shared developer-funded line extension with adjacent landowners.\n• Investigate nearby substation capacity for earlier interconnection.\n• Evaluate Battery Energy Storage System (BESS) to defer full interconnection.\n\n`;
        break;
      case 'buildability':
        response += `• Grading and cut-fill analysis can significantly reduce slope impact.\n• Select panel rows along the contour to minimize earthwork.\n• Consider single-axis trackers which tolerate moderate slopes.\n\n`;
        break;
      case 'flood_risk':
        response += `• Elevate panel mounts above base flood elevation (BFE) per FEMA guidelines.\n• Obtain a Letter of Map Amendment (LOMA) if the site may qualify.\n• Factor flood insurance costs into project pro forma.\n\n`;
        break;
      case 'wetland_exposure':
        response += `• Commission a formal wetland delineation by a certified wetland scientist.\n• Site panels in upland areas to avoid regulated wetland buffer zones.\n• Engage Army Corps pre-application consultation for Section 404 guidance.\n\n`;
        break;
      case 'road_accessibility':
        response += `• Budget for an access road from the nearest public road to the site.\n• Coordinate with the county for any easements or road use agreements.\n• Consider temporary construction access during O&M planning.\n\n`;
        break;
      case 'wildfire_risk':
        response += `• Use Class A fire-rated racking and equipment in high-risk zones.\n• Clear and maintain a defensible space buffer around the array perimeter.\n• Confirm local fire marshal requirements for solar system permits.\n\n`;
        break;
      default:
        response += `• ${cat.explanation}\n• Review the data source and verify field values with a site visit.\n\n`;
    }
  }

  return response;
}

function analyzeGridOutlook(score: SolarScore): string {
  const grid = getCat(score, 'grid_accessibility');
  const road = getCat(score, 'road_accessibility');

  if (!grid) return `Grid data was not available for this location in the current analysis. Try a higher-density urban or suburban site for richer infrastructure data.`;

  const location = score?.address?.split(',')[0] ?? 'This location';
  let response = `**Grid Interconnection Intelligence** for ${location}:\n\n`;
  response += `**Grid Accessibility Score: ${grid.score}/100**\n`;
  response += `${grid.explanation}\n\n`;

  if (grid.score >= 88) {
    response += `**Outlook: Favorable.** Proximity to existing infrastructure suggests a standard interconnection study process (SGIP or Utility Application). Minimal developer-funded line extension expected. Budget 6–18 months for interconnection approval at this proximity tier.\n`;
  } else if (grid.score >= 65) {
    response += `**Outlook: Moderate.** A distribution or transmission line extension is likely required. Budget $50,000–$300,000+ for the tie-line depending on terrain and conductor requirements. Plan for a 12–24 month interconnection timeline.\n`;
  } else {
    response += `**Outlook: Challenging.** The grid distance makes standard interconnection economically difficult. Options include: (1) a battery-storage islanded system, (2) coordinating a multi-developer shared tie-line, or (3) identifying a nearby substation with queue capacity. Recommend an independent interconnection study before committing to the site.\n`;
  }

  if (road && road.score >= 75) {
    response += `\nRoad access is good (${road.score}/100), which will reduce costs for stringing conductor during tie-line construction.`;
  } else if (road && road.score < 60) {
    response += `\nNote: Road access limitations (${road.score}/100) will also affect tie-line construction logistics — factor access road costs into the interconnection budget.`;
  }

  response += `\n\n**Data Source:** ${grid.source} · Confidence: ${grid.confidence}%`;
  return response;
}

function summarizeEnvironmentalRisks(score: SolarScore): string {
  const flood    = getCat(score, 'flood_risk');
  const wildfire = getCat(score, 'wildfire_risk');
  const wetland  = getCat(score, 'wetland_exposure');
  const hazards  = getCat(score, 'natural_hazards');

  const location = score?.address?.split(',')[0] ?? 'This site';
  let response = `**Environmental Risk Summary** for ${location}:\n\n`;

  const risks = [flood, wildfire, wetland, hazards].filter(Boolean) as ScoringCategory[];

  for (const cat of risks) {
    const icon = cat.score >= 80 ? '✓' : cat.score >= 60 ? '⚠' : '✗';
    response += `${icon} **${cat.label} (${cat.score}/100):** ${cat.explanation}\n`;
    response += `   *Source: ${cat.source} | Confidence: ${cat.confidence}%*\n\n`;
  }

  const avgRisk = risks.reduce((s, c) => s + c.score, 0) / (risks.length || 1);
  response += `**Composite Environmental Risk Score: ${Math.round(avgRisk)}/100** — `;
  if (avgRisk >= 82) response += `Low environmental risk profile. Permitting should be straightforward.`;
  else if (avgRisk >= 65) response += `Moderate environmental constraints. A Phase 1 Environmental Site Assessment is recommended.`;
  else response += `Elevated environmental risk. Engage an environmental consultant before proceeding with site control.`;

  return response;
}

function assessInvestmentPotential(score: SolarScore): string {
  const solar = getCat(score, 'solar_resource');
  const grid  = getCat(score, 'grid_accessibility');

  const tier =
    score.overall >= 85 ? 'Tier 1 — High Confidence Investment Site' :
    score.overall >= 72 ? 'Tier 2 — Promising with Manageable Risks' :
    score.overall >= 58 ? 'Tier 3 — Viable with Significant Conditions' :
                          'Tier 4 — High Risk, Low Recommended Priority';

  let response = `**Investment Intelligence: ${tier}**\n\nOverall Site Score: **${score.overall}/100 (${score.grade})**\n\n`;

  response += `**Investment Signal Breakdown:**\n`;
  response += `• Solar Yield Potential: ${solar ? `${solar.score}/100 — ${solar.score >= 80 ? 'Strong annual production expected' : 'Moderate yield potential'}` : 'Data not available'}\n`;
  response += `• Interconnection Feasibility: ${grid ? `${grid.score}/100 — ${grid.score >= 75 ? 'Standard project economics' : 'Elevated grid costs reduce IRR'}` : 'Data not available'}\n`;
  response += `• Permitting Risk: ${score.categories.filter(c => ['flood_risk','wetland_exposure','wildfire_risk'].includes(c.id)).reduce((s,c) => s + c.score, 0) / 3 > 75 ? 'Low — no major environmental constraints' : 'Moderate to High — review environmental categories'}\n`;

  response += `\n**Long-Term Considerations:**\n`;
  response += `• Climate stability over 25-year project horizon appears ${score.categories.find(c => c.id === 'climate')?.score ?? 65 >= 70 ? 'favorable' : 'moderate'}.\n`;
  response += `• Natural hazard exposure is ${score.categories.find(c => c.id === 'natural_hazards')?.score ?? 70 >= 75 ? 'within standard IBC design parameters' : 'elevated — reinforced structural engineering required'}.\n`;

  response += `\n*This analysis is based on publicly available geospatial intelligence data. Consult a licensed renewable energy consultant for financial modeling and due diligence.*`;
  return response;
}

function analyzeAccessibility(score: SolarScore): string {
  const road = getCat(score, 'road_accessibility');
  const grid = getCat(score, 'grid_accessibility');

  const location = score?.address?.split(',')[0] ?? 'This site';
  let response = `**Site Accessibility Analysis** for ${location}:\n\n`;

  if (road) {
    response += `**Road Access (${road.score}/100):** ${road.explanation}\n`;
    response += `*Source: ${road.source} | Confidence: ${road.confidence}%*\n\n`;
  }

  if (grid) {
    response += `**Grid Access (${grid.score}/100):** ${grid.explanation}\n`;
    response += `*Source: ${grid.source} | Confidence: ${grid.confidence}%*\n\n`;
  }

  const combined = ((road?.score ?? 70) + (grid?.score ?? 60)) / 2;
  response += `**Combined Accessibility Score: ${Math.round(combined)}/100**\n`;

  if (combined >= 80) {
    response += `This site has excellent overall accessibility for both construction logistics and utility interconnection. No significant access infrastructure investment is anticipated.`;
  } else if (combined >= 60) {
    response += `Moderate accessibility. Plan for some site access improvements and a standard interconnection study. Include access road and tie-line costs in your project pro forma.`;
  } else {
    response += `Access limitations are a significant constraint at this site. Budget substantially for access road construction and grid tie-line extension before finalizing site selection.`;
  }

  return response;
}

function generateGeneralResponse(score: SolarScore): string {
  const location = score?.address?.split(',')[0] ?? 'This site';
  return `Based on the Site Intelligence Report for **${location}**:\n\n` +
    `Overall Site Score: **${score.overall}/100 (${score.grade})**\n\n` +
    `${score.summary}\n\n` +
    `**Top 3 factors:**\n` +
    score.categories
      .slice()
      .sort((a, b) => b.score * b.weight - a.score * a.weight)
      .slice(0, 3)
      .map(c => `• **${c.label}:** ${c.score}/100 — ${c.explanation}`)
      .join('\n') +
    `\n\nYou can ask me about commercial viability, construction risks, grid interconnection, environmental concerns, or ways to improve this site's score.`;
}

function toStatusFromScore(s: number): ScoringCategory['status'] {
  if (s >= 80) return 'excellent';
  if (s >= 65) return 'good';
  if (s >= 45) return 'average';
  if (s >= 25) return 'poor';
  return 'critical';
}
