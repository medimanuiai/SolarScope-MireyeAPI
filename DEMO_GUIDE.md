# Duke Energy Demo Guide - SolarScope AI

## Quick Start

You have **3 ways** to load the 25 Duke Energy candidate sites into SolarScope:

### Option 1: Web Loader (Easiest) ✅
1. Open `http://localhost:3000/demo-loader.html` in your browser
2. Click **"Load to SolarScope"**
3. Navigate to `http://localhost:3000` to see all 25 pins on the map

### Option 2: Console Command (For Power Users)
Open the browser console (F12) on `http://localhost:3000` and paste:
```javascript
fetch('/scripts/duke-energy-pins.json')
  .then(r => r.json())
  .then(data => {
    localStorage.setItem('solarscope_pinned_sites', JSON.stringify(data.pins));
    location.reload();
  });
```

### Option 3: Direct localStorage (DIY)
1. Copy `scripts/duke-energy-pins.json` content
2. Open DevTools (F12) → Console
3. Paste:
```javascript
const pins = [ /* paste the pins array from JSON */ ];
localStorage.setItem('solarscope_pinned_sites', JSON.stringify(pins));
location.reload();
```

---

## Demo Scenario: Duke Energy Community Solar Portfolio

**Context:** Duke Energy is evaluating 25 candidate locations across Colorado and North Carolina for community solar expansion. They need to:
1. Quickly assess all sites against 12 geospatial intelligence layers
2. Identify top candidates with best solar potential
3. Understand grid interconnection and zoning constraints
4. Present results with federal-source provenance for regulatory review

**Timeline:** 15-minute elevator pitch demo

---

## Demo Flow (5 minutes)

### 1. Load Data (45 seconds)
- **Action:** Open demo-loader.html or paste console command
- **Talking Point:** "SolarScope can bulk-import addresses via PDF. This demo loads 25 pre-geocoded locations."
- **Expected Result:** 25 red circle pins distributed across Colorado (10) and North Carolina (15)

### 2. Map Overview (30 seconds)
- **Action:** Pan/zoom to show the geographic distribution
- **Talking Points:**
  - "Colorado portfolio clustered around Denver metro for urban rooftop opportunities"
  - "North Carolina sites span Charlotte metro and Winston-Salem for commercial/industrial capacity"
- **Expected Result:** Clear visual clustering of high-density opportunities

### 3. Click a Pin (1 minute)
- **Action:** Click any pin (e.g., "1201 Broadway Street, Denver, CO 80203")
- **Expected Result:** Right panel shows "📍 Bulk uploaded · No analysis yet"
- **Talking Point:** "Each bulk pin is placeholder until we run Mireye analysis. Let's analyze this one."

### 4. Run Analysis (1 minute)
- **Action:** With pin selected, click "Generate Site Intelligence Report"
- **Expected Result:** Spinner → Results panel opens with:
  - **Overview tab:** Solar score (0-100), grade breakdown
  - **Report tab:** Narrative analysis
  - **Data tab:** "Mireye Raw Data Provenance" with clickable source URLs
- **Talking Points:**
  - "SolarScope queries 12 federal data layers: USGS elevation, NOAA flood risk, USDA soil, USFS tree cover, EPA water, EIA utility, FAA airspace, etc."
  - "Every value is traceable: click any source link to verify the federal agency record"
  - "Confidence buckets (High/Medium/Low) indicate data freshness and certainty"

### 5. Compare Sites (1 minute)
- **Action:** Click "View pinned sites" → "Compare All Sites"
- **Expected Result:** ComparePanel shows side-by-side metrics for all analyzed sites
- **Talking Point:** "This is where Duke Energy prioritizes capital allocation. Top scorers combine high insolation + low zoning risk + proximity to grid."

### 6. Show Provenance (30 seconds)
- **Action:** In Results panel → Data tab, hover/click a source URL
- **Expected Result:** Link opens federal source (e.g., "https://data.usgs.gov/...")
- **Talking Point:** "Regulators and investors demand traceability. Every field carries its source, timestamp, and confidence. This is audit-trail grade data."

---

## Key Demo Talking Points

### Problem SolarScope Solves
- ❌ **Problem:** Solar site selection requires manual research across 12+ federal databases, error-prone, non-auditable
- ✅ **Solution:** Single API query returns all 12 layers + provenance + confidence in seconds

### Why Duke Energy Cares
1. **Speed:** Evaluate 100+ sites in hours (vs. weeks of manual research)
2. **Compliance:** Every value is federally sourced; pass regulatory audit
3. **Precision:** Confidence buckets and source URLs reduce legal risk
4. **Scale:** Bulk upload PDFs → geocode → analyze → export rankings

### Technical Highlights
- **Mireye Earth API:** 282 fields across 7 layers (terrain, land cover, utilities, hazards, parcels, boundaries, climate)
- **Provenance Model:** `source` + `source_url` + `fetched_at` + `confidence` on every field
- **Integration:** REST API or MCP server (native Claude/Cursor support)
- **Coverage:** Continental US (lat ∈ [18,72], lng ∈ [-180,-65])

---

## Interview/Pitch Angles

### For Energy Executives
"SolarScope cuts site evaluation time from weeks to hours and removes compliance risk via federal-source traceability. You get audit-grade data, not black-box ML scoring."

### For Engineers/Developers
"Two endpoints (`/v1/ask`, `/v1/fetch`) + MCP server. Plug Mireye into your AI agent for autonomous site selection. 282 fields, 7 layers, full provenance."

### For Regulators/Investors
"Every value is federal-source with timestamp and confidence. Click any link to verify the underlying data. No proprietary algorithms—only public federal records."

---

## Troubleshooting

### If pins don't appear
1. Check browser console (F12) for errors
2. Verify `localStorage` contains `solarscope_pinned_sites`:
   ```javascript
   console.log(JSON.parse(localStorage.getItem('solarscope_pinned_sites')));
   ```
3. Reload the page

### If analysis fails ("Failed to process PDF")
- Check `.env.local` has `MIREYE_API_KEY` and `OPENAI_API_KEY` set
- Check browser console and server logs for API errors
- Verify coordinates are within Mireye bounds: lat ∈ [18,72], lng ∈ [-180,-65]

### If bulk PDF upload hangs
- The improved route now has a 30-second timeout
- Check server logs for "PDF extraction timeout"
- Try the demo-loader.html instead (pre-formatted addresses)

---

## Files Provided

| File | Purpose |
|------|---------|
| `public/demo-loader.html` | Web UI to load 25 pins to localStorage |
| `scripts/duke-energy-pins.json` | Raw JSON pins (ready to use) |
| `scripts/generate-duke-pins.py` | Python script to generate pins from CSV |
| `duke-energy-25-locations.txt` | Raw text file with 25 addresses |
| `src/app/api/bulk-upload/route.ts` | Enhanced PDF → address → geocode pipeline |

---

## Next Steps After Demo

1. **Export Results:** Click pins, add notes, export to CSV/GeoJSON
2. **Integration:** Use Mireye API directly in Duke Energy's internal tools
3. **Scaling:** Handle 1,000+ sites with batching + caching (contact Mireye for enterprise plan)
4. **Customization:** Whitelist specific federal sources (e.g., only USGS + NOAA if others are irrelevant)

---

## Questions to Ask Duke Energy

- "Which 3 data layers matter most for your decision?"
- "How do you currently handle compliance/audit trails?"
- "What's your volume: 25 sites/year or 1,000+?"
- "Any constraints on third-party APIs or federal data?"

---

Enjoy the demo! 🚀
