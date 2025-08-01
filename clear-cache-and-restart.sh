#!/bin/bash

echo "🧹 Clearing Next.js cache and restarting..."

# Stop any running dev server
pkill -f "next dev" || true

# Clear Next.js cache
rm -rf .next
rm -rf node_modules/.cache

# Clear npm cache 
npm cache clean --force

echo "✅ Cache cleared. Restarting dev server..."

# Restart dev server
npm run dev
