#!/bin/bash

echo "🔧 Fixing Hydration Error"
echo "========================"

cd /Users/Ryan/builds/app-store

# Clear Next.js cache
echo "🗑️  Clearing Next.js cache..."
rm -rf .next
rm -rf node_modules/.cache

# Clear npm cache
echo "🗑️  Clearing npm cache..."
npm cache clean --force

# Reinstall to be safe
echo "📦 Reinstalling dependencies..."
npm install

echo ""
echo "✅ Hydration fix applied:"
echo "• useBreakpoint hook now prevents server/client mismatch"
echo "• Components default to desktop layout during SSR"
echo "• Mobile layout only shows after hydration is complete"
echo ""
echo "🚀 Ready to test:"
echo "1. npm run dev"
echo "2. Visit app page and refresh - should not get hydration error"
echo "3. Resize browser to test responsive behavior"
