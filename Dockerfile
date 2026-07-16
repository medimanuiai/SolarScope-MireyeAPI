# Production Dockerfile for SolarScope AI
FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci --production=true

# Copy app
COPY . .

# Build
RUN npm run build

# Run stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy only necessary files
COPY --from=base /app/.next ./.next
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/public ./public
COPY --from=base /app/package.json ./package.json

# Expose port
ENV PORT 4500
EXPOSE 4500

# Ensure MIREYE_API_KEY is provided
CMD ["sh", "-c", "if [ -z \"$MIREYE_API_KEY\" ]; then echo \"MIREYE_API_KEY not set\" && exit 1; fi; npm run start -- -p $PORT"]
