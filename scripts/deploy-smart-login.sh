#!/bin/bash

echo "🚀 DEPLOYING SMART LOGIN PAGE"
echo "====================================="
echo ""
echo "This new login page eliminates redirect loops by adapting to auth state:"
echo "📱 Unauthenticated → Wallet connection"  
echo "👤 Authenticated (non-creator) → Creator signup form"
echo "🚀 Authenticated (creator) → Auto-redirect to dashboard"
echo ""

# Kill any running processes
echo "🔄 Stopping any running dev servers..."
pkill -f "next dev" 2>/dev/null
pkill -f "node.*next" 2>/dev/null

# Nuclear cache clear
echo "💥 Clearing all caches..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf .turbo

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
echo "🧪 Testing the new smart login flow..."
echo ""

# Test if server is running
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Server is running at http://localhost:3000"
else
    echo "❌ Server not responding"
    exit 1
fi

echo ""
echo "🎯 TESTING STEPS:"
echo ""
echo "1. **Test Unauthenticated State:**"
echo "   → Visit: http://localhost:3000/login"
echo "   → Should show: 'Welcome to Base App Store' + wallet connection"
echo ""
echo "2. **Test Wallet Connection:**"
echo "   → Connect your wallet"
echo "   → Should auto-trigger SIWE authentication"
echo "   → Should transition to creator signup form"
echo ""
echo "3. **Test Creator Signup:**"
echo "   → Fill in display name and username (required)"
echo "   → Optional: Add bio and website"
echo "   → Click 'Become a Creator'"
echo "   → Should redirect to dashboard"
echo ""
echo "4. **Test Creator Auto-Redirect:**"
echo "   → Visit: http://localhost:3000/login (while already a creator)"
echo "   → Should auto-redirect to dashboard"
echo ""
echo "5. **Test Dashboard Access:**"
echo "   → Visit: http://localhost:3000/dashboard"
echo "   → Should work without redirect loops"
echo ""

echo "📋 Monitor these logs for debugging:"
echo "   🔒 CSP debug logs for wallet routes"
echo "   🛡️  Middleware auth status logs"
echo "   ✅ SIWE authentication success"
echo "   🚀 Creator activation success"
echo ""

echo "🐛 If you see issues:"
echo "   • Check browser console for errors"
echo "   • Verify middleware logs show authenticated: true"
echo "   • Try hard refresh (Ctrl+Shift+R)"
echo "   • Test in incognito mode"
echo ""

echo "✨ Expected Flow Resolution:"
echo "   ❌ Before: login → auth → redirect → login → redirect loop"
echo "   ✅ After:  login → (adapt based on state) → dashboard"
echo ""

echo "🎉 Smart login page deployed! Test the flow above."
