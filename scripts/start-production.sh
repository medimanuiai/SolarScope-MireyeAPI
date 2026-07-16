#!/bin/bash
# Production startup script for SolarScope AI on Hostinger

# Exit on error
set -e

echo "Starting SolarScope AI production server..."

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "ERROR: .env.local file not found!"
    echo "Please create .env.local with MIREYE_API_KEY set."
    exit 1
fi

# Check if MIREYE_API_KEY is set
if [ -z "$MIREYE_API_KEY" ] && ! grep -q "MIREYE_API_KEY=" .env.local; then
    echo "ERROR: MIREYE_API_KEY not configured!"
    exit 1
fi

# Install/update dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm ci
fi

# Build if .next doesn't exist
if [ ! -d ".next" ]; then
    echo "Building application..."
    npm run build
fi

# Start the server
echo "Server starting on port ${PORT:-4500}..."
NODE_ENV=production npm start
