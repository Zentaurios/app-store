#!/bin/bash

echo "🔄 Clearing Next.js cache and restarting..."
echo ""

# Kill any running dev servers
pkill -f "next dev"

# Remove Next.js cache
rm -rf .next
rm -rf node_modules/.cache

echo "✅ Cache cleared"
echo ""
echo "🚀 Starting fresh dev server..."
npm run dev
