# SolarScope AI — Solar Investment Intelligence

**SolarScope AI** is a web application that analyzes solar panel installation feasibility using Mireye Earth satellite imagery and environmental data. Get detailed solar scores, risk assessments, and installation recommendations instantly.

## Quick Start

### Development
```bash
# Install dependencies
npm install

# Create .env.local with your Mireye API key
cp .env.example .env.local
# Edit .env.local and add: MIREYE_API_KEY=your_key_here

# Run development server on port 3000
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Production Build
```bash
npm run build
npm start
```

Server runs on port 4500 (or $PORT environment variable).

## 🚀 Deployment

### Hostinger (Recommended)
See **[HOSTINGER_READY.md](HOSTINGER_READY.md)** for complete setup instructions.

Quick summary:
1. **VPS Method**: SSH → Node.js 20 → `npm ci && npm run build` → PM2 + Nginx
2. **Docker Method**: SSH → Docker → `docker build && docker run`

For detailed steps: **[HOSTINGER_DEPLOYMENT.md](HOSTINGER_DEPLOYMENT.md)**

### Pre-Deployment Checklist
See **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** before uploading.

### Files to Upload
See **[UPLOAD_FILES.md](UPLOAD_FILES.md)** for what to include/exclude.

## Features

- 🗺️ **Interactive Map** — Mapbox-based location selection
- 📊 **Solar Scoring Engine** — 12-category analysis (production, weather, grid capacity, etc.)
- 📡 **Mireye Integration** — Real satellite imagery and environmental data
- 📍 **Pin Management** — Save and revisit analyzed locations
- 📝 **Notes Panel** — Attach analysis notes to locations
- 🤖 **Bulk Analysis** — Extract addresses with GPT and analyze multiple sites
- 💾 **LocalStorage Persistence** — Pinned sites saved locally

## Tech Stack

- **Frontend**: React 19, Next.js 16 (Turbopack), TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, Node.js
- **Maps**: Mapbox GL JS
- **Satellite Data**: Mireye Earth API
- **AI**: OpenAI GPT-3.5-turbo (for address extraction)
- **Deployment**: Docker, PM2, Nginx

## API Routes

- `POST /api/analyze` — Analyze a location (lat, lng, radius, preset)
- `POST /api/ask` — Ask questions about a location analysis
- `POST /api/bulk-upload` — Extract addresses and analyze multiple locations

## Environment Variables

```
MIREYE_API_KEY=your_mireye_jwt_key    # Required: Mireye Earth API key
NODE_ENV=production                    # Set to 'production' on server
PORT=4500                              # Server port (default 4500)
```

See `.env.example` for all options.

## Project Structure

```
src/
├── app/
│   ├── api/                  # API routes
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page
├── components/
│   ├── MapView.tsx           # Main map interface
│   ├── ResultPanel.tsx       # Analysis results
│   ├── NotesPanel.tsx        # Notes sidebar
│   └── ...
├── lib/
│   ├── mireye.ts             # Mireye API client
│   ├── scoring.ts            # Solar scoring engine
│   └── ...
└── hooks/
    └── useAnalysis.ts        # Analysis state management

public/                        # Static assets
```

## Development

### Run Locally
```bash
npm run dev              # Dev server on port 3000
PORT=4500 npm run dev   # Custom port
```

### Build for Production
```bash
npm run build
npm start
```

### Lint
```bash
npm run lint
```

## Deployment

### On Hostinger VPS
1. Follow **[HOSTINGER_DEPLOYMENT.md](HOSTINGER_DEPLOYMENT.md)** — Option 1
2. Install Node.js 20, clone repo, set `.env.local`
3. `npm ci && npm run build`
4. `pm2 start npm --name "solarscope" -- run start`
5. Configure Nginx reverse proxy + SSL

### Using Docker
1. Follow **[HOSTINGER_DEPLOYMENT.md](HOSTINGER_DEPLOYMENT.md)** — Option 2
2. `docker build -t solarscope:latest .`
3. `docker run -e MIREYE_API_KEY=... -p 4500:4500 solarscope:latest`

### Pre-Deployment
- Review **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)**
- Ensure `MIREYE_API_KEY` is set on production server
- Test API: `curl -X POST http://localhost:4500/api/analyze ...`

## Testing

### Manual API Test
```bash
curl -X POST http://localhost:4500/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "lat": 40.7128,
    "lng": -74.0060,
    "address": "New York, NY",
    "radius": 0.05
  }'
```

## Troubleshooting

### Mireye API returns error
- Verify `MIREYE_API_KEY` is valid
- Check Mireye API status and usage limits
- Ensure `lng` (not `lon`) is used for longitude

### Build fails
```bash
rm -rf .next node_modules
npm ci
npm run build
```

### Port already in use
```bash
# Windows:
netstat -ano | findstr :4500
taskkill /PID <PID> /F

# Linux/Mac:
lsof -i :4500
kill -9 <PID>
```

## Documentation

- **Local Development**: See commands above
- **Deployment**: [HOSTINGER_DEPLOYMENT.md](HOSTINGER_DEPLOYMENT.md)
- **Pre-Flight Checklist**: [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- **Upload Guide**: [UPLOAD_FILES.md](UPLOAD_FILES.md)
- **Deployment Status**: [HOSTINGER_READY.md](HOSTINGER_READY.md)

## Support

- For Hostinger issues → Hostinger support panel
- For deployment questions → See [HOSTINGER_DEPLOYMENT.md](HOSTINGER_DEPLOYMENT.md)
- For app issues → Check `/api/analyze` responses and logs
