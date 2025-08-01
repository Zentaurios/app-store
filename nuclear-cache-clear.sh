#!/bin/bash

echo "🚀 Cache-Busting Development Script"
echo "=================================="

cd /Users/Ryan/builds/app-store

# Kill any running development server
echo "🛑 Stopping development server..."
pkill -f "next dev" || true
sleep 2

# Nuclear cache clearing
echo "💥 Nuclear cache clearing..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf .cache
rm -rf dist

# Clear browser caches that might interfere
echo "🗑️  Clearing additional caches..."
npm cache clean --force

# Clear any TypeScript cache
echo "🔧 Clearing TypeScript cache..."
rm -rf tsconfig.tsbuildinfo

# Wait a moment
sleep 1

echo ""
echo "✅ All caches cleared!"
echo ""
echo "🎯 Mobile Preview Height Fix Applied:"
echo "• Fixed import to use 'chat-interface-fixed'"
echo "• Mobile preview now uses inline styles: height: '75vh', minHeight: '600px'"
echo "• Proper height flow through Card/CardContent structure"
echo "• Desktop draggable divider between Chat and Preview only"
echo "• Actions panel is collapsible (starts collapsed)"
echo ""
echo "🚀 Start fresh development server:"
echo "   npm run dev"
echo ""
echo "🧪 Test the fixes:"
echo "1. Mobile: Preview should be 75% of viewport height (much taller)"
echo "2. Desktop: Drag divider between chat and preview"
echo "3. Desktop: Click 'Show/Hide' to toggle actions panel"
echo ""
echo "💡 If you still see old layout, hard refresh browser (Cmd+Shift+R)"
