#!/bin/bash

echo "🌙 Testing OnchainKit Dark Mode Fix..."

# Clear cache
echo "1. Clearing cache..."
rm -rf .next/ node_modules/.cache/ .turbo/

echo "2. Starting dev server in background..."
npm run dev &
DEV_PID=$!

# Wait for server to start
echo "3. Waiting for server to start..."
sleep 5

echo "4. Opening browser for testing..."
echo ""
echo "🧪 MANUAL TESTING CHECKLIST:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Light Mode (🌞):"
echo "  □ Wallet dropdown has WHITE background"
echo "  □ Text is DARK (black/gray)"
echo "  □ Borders are light gray"
echo ""
echo "Dark Mode (🌙):"
echo "  □ Wallet dropdown has DARK background (#0a0b0d)"
echo "  □ Text is LIGHT (white/gray)"
echo "  □ Borders are dark gray"
echo ""
echo "Both Modes:"
echo "  □ Connect button is Base blue (#0052ff)"
echo "  □ Theme toggles smoothly"
echo "  □ No console errors"
echo ""
echo "🔍 If dark mode backgrounds still don't work:"
echo "  1. Open browser dev tools (F12)"
echo "  2. Check computed styles on wallet dropdown"
echo "  3. Look for --ock-bg-default variable values"
echo "  4. Clear browser cache (Ctrl+Shift+Delete)"
echo ""
echo "Press Ctrl+C to stop the dev server when done testing."

# Keep script running
wait $DEV_PID