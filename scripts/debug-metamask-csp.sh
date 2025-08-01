#!/bin/bash

echo "🔍 DEBUG: MetaMask CSP Issue"
echo "=================================================="
echo ""

# Kill any running processes
echo "🔄 Killing any running dev servers..."
pkill -f "next dev" 2>/dev/null
pkill -f "node.*next" 2>/dev/null

# Nuclear cache clear
echo "💥 Nuclear cache clear..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf .turbo

# Clear browser-related caches that might exist
if [ -d "public/.next" ]; then
    rm -rf public/.next
fi

echo ""
echo "🚀 Starting dev server..."
npm run dev &

# Wait for server to start
echo "⏳ Waiting for server to start (10 seconds)..."
sleep 10

echo ""
echo "🔍 Testing CSP Headers..."
echo ""

# Check what CSP is actually being sent
echo "📋 Current CSP Header:"
curl -s -I http://localhost:3000 | grep -i "content-security-policy" | head -1

echo ""
echo "🔍 Checking if MetaMask domain is included in CSP:"
CSP_HEADER=$(curl -s -I http://localhost:3000 | grep -i "content-security-policy" | head -1)

if [[ $CSP_HEADER == *"metamask-sdk.api.cx.metamask.io"* ]]; then
    echo "✅ MetaMask SDK domain IS included in CSP"
else
    echo "❌ MetaMask SDK domain NOT found in CSP"
    echo "   Current CSP: $CSP_HEADER"
fi

echo ""
echo "🧪 Testing MetaMask API endpoint:"
if curl -s --connect-timeout 5 "https://metamask-sdk.api.cx.metamask.io" > /dev/null; then
    echo "✅ MetaMask SDK API - reachable from server"
else
    echo "⚠️  MetaMask SDK API - connection issue (might be expected)"
fi

echo ""
echo "📱 Browser Testing Steps:"
echo "1. Open http://localhost:3000 in browser"
echo "2. Open DevTools (F12) → Console tab"
echo "3. Try connecting MetaMask wallet"
echo "4. Look for CSP violation errors"
echo ""
echo "📝 What to look for in console:"
echo "   ❌ BAD: 'Refused to connect to metamask-sdk.api.cx.metamask.io'"
echo "   ✅ GOOD: No CSP errors, wallet connects"
echo ""

# Check server logs for CSP debug info
echo "🔍 Looking for CSP debug logs in server output..."
echo "   (Check terminal running 'npm run dev' for CSP debug messages)"
echo ""

echo "🔧 If still getting CSP errors:"
echo "1. Check browser DevTools → Network tab → Headers"
echo "2. Verify Content-Security-Policy header includes MetaMask domains"
echo "3. Try hard refresh (Ctrl+Shift+R / Cmd+Shift+R)"
echo "4. Try incognito/private browsing mode"
