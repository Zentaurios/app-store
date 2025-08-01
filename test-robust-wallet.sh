#!/bin/bash

echo "🔄 Testing Sign Out/Sign In Dark Mode Fix..."

echo ""
echo "🧪 TEST PROCEDURE:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "1. Clear cache and restart server"
echo "2. Connect wallet and authenticate"
echo "3. Switch to DARK mode"
echo "4. Verify wallet dropdown is dark"
echo "5. Sign out completely"
echo "6. Sign in again"  
echo "7. Verify dark mode still works"
echo ""

# Clear cache
echo "🧹 Clearing cache..."
rm -rf .next/ node_modules/.cache/ .turbo/

echo "🚀 Starting dev server..."
npm run dev &
DEV_PID=$!

echo ""
echo "⏳ Waiting for server to start..."
sleep 5

echo ""
echo "✅ Server ready! Now test this sequence:"
echo ""
echo "STEP-BY-STEP TESTING:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "□ 1. Open http://localhost:3000"
echo "□ 2. Click Connect Wallet"
echo "□ 3. Complete authentication"
echo "□ 4. Switch to DARK mode (🌙)"
echo "□ 5. Click wallet → verify dropdown is DARK"
echo "□ 6. Click 'Sign Out'"
echo "□ 7. Disconnect wallet completely"
echo "□ 8. Connect wallet again"
echo "□ 9. Complete authentication again"
echo "□ 10. Verify dark mode STILL WORKS"
echo ""
echo "🎯 EXPECTED RESULTS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Dark dropdown should work BOTH times"
echo "✅ No 'light mode only' after sign out/in"
echo "✅ Theme should persist through auth cycles"
echo ""
echo "🔍 WHAT'S NEW IN ROBUST VERSION:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "• Aggressive CSS injection"
echo "• Force re-render on auth changes"
echo "• MutationObserver for DOM changes"
echo "• Proper theme detection"
echo "• Higher CSS specificity"
echo ""
echo "Press Ctrl+C to stop server when done testing."

# Wait for user to stop
wait $DEV_PID