#!/bin/bash

echo "🌙 Fixing OnchainKit dark mode..."

# Stop dev server
echo "1. Stopping dev server..."
pkill -f "next dev" || true

# Clear all caches
echo "2. Clearing caches..."
rm -rf .next/
rm -rf node_modules/.cache/
rm -rf .turbo/

# Clear browser cache instructions
echo "3. Clear your browser cache:"
echo "   Chrome/Edge: Ctrl+Shift+R (or Cmd+Shift+R on Mac)"
echo "   Firefox: Ctrl+F5 (or Cmd+Shift+R on Mac)"

echo "4. Starting dev server..."
npm run dev

echo ""
echo "✅ Dark mode should now work!"
echo "🌙 Toggle the theme in your app to test it."