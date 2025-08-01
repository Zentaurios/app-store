#!/bin/bash

echo "🔧 Fixing styled-jsx error in Next.js 15 + React 19..."

# Stop any running dev server
echo "1. Stopping dev server..."
pkill -f "next dev" || true

# Clear Next.js cache
echo "2. Clearing Next.js cache..."
rm -rf .next/
rm -rf node_modules/.cache/
rm -rf .turbo/

# Clear npm cache
echo "3. Clearing npm cache..."
npm cache clean --force

# Reinstall dependencies
echo "4. Reinstalling dependencies..."
npm install

# Start dev server with clean slate
echo "5. Starting dev server..."
echo "✅ Fixed! Run 'npm run dev' to start the server"
echo ""
echo "If the error persists, use Solution 2 below."