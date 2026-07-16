Deployment Checklist

1. Environment variables
- `MIREYE_API_KEY` (required): your Mireye JWT.
- `NODE_ENV=production`
- Optionally `PORT` (defaults to 4500 in Dockerfile).

2. Build and run locally

```bash
# build
npm ci
npm run build
# run (port can be set via PORT env)
PORT=4500 npm run start
```

3. Docker (recommended)

```bash
# build image
docker build -t solarscope-ai:latest .
# run container (provide MIREYE_API_KEY)
docker run -e MIREYE_API_KEY=$MIREYE_API_KEY -p 4500:4500 solarscope-ai:latest
```

4. Hosting suggestions
- Vercel: fine for serverless; ensure Mireye calls from server-side via Next.js API routes and set env var in project settings.
- Render / Fly / DigitalOcean App Platform: can use `docker` image or native Node service.
- Kubernetes: use the Dockerfile and deploy with standard manifests.

5. Notes
- The app expects Mireye API credentials server-side only. Do NOT commit `MIREYE_API_KEY` to source control.
- For persistent storage of pinned sites and UI state we use `localStorage` in the browser.
- If you want reproducible pinned-site analysis, use the UI to pin a site; the analyzed `score` and `raw` fields are persisted to the pinned site record.
