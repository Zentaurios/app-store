#!/bin/bash

echo "🔧 Testing Authentication Flow Fix..."
echo ""

# Start the dev server and test
echo "Starting dev server..."
npm run dev &
DEV_PID=$!

echo ""
echo "🧪 Test Steps:"
echo "1. Visit http://localhost:3000/dashboard/security"
echo "2. Check the debug info showing:"
echo "   - Wallet Connected: ✅/❌"
echo "   - Supabase User: ✅/❌"
echo "   - Profile Loaded: ✅/❌"
echo ""
echo "3. If wallet is connected but missing user/profile:"
echo "   - The enhanced auth system needs to create a Supabase session"
echo "   - This indicates the auth flow isn't complete"
echo ""
echo "4. Connect wallet and sign the enhanced message"
echo "5. All three should show ✅ for access to work"
echo ""
echo "Press Ctrl+C to stop the server"

# Wait for Ctrl+C
trap "kill $DEV_PID 2>/dev/null; echo 'Server stopped'; exit 0" INT

wait $DEV_PID
