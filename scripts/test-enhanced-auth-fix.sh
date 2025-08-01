#!/bin/bash

echo "🔧 Testing Enhanced Auth Session Fix..."
echo ""

echo "🧪 This fix should resolve the authentication issue by:"
echo "1. ✅ Server-side authentication (existing)"
echo "2. 🔥 NEW: Creating client-side Supabase session"
echo "3. ✅ Profile loading in auth check"
echo ""

echo "🚀 Starting dev server..."
npm run dev &
DEV_PID=$!

echo ""
echo "📋 Test Steps:"
echo "1. Visit http://localhost:3000/dashboard/security"
echo "2. If wallet is connected, disconnect it first"
echo "3. Click 'Connect Wallet' and sign the enhanced message"
echo "4. Check browser console for session creation logs:"
echo "   - '🔐 Creating client-side session...'"
echo "   - '✅ Client session created successfully'"
echo "5. Check debug info should show all ✅:"
echo "   - Wallet Connected: ✅"
echo "   - Supabase User: ✅ (NEW!)"
echo "   - Profile Loaded: ✅"
echo "6. Security dashboard should load successfully"
echo ""
echo "🔍 Console Debug Messages to Look For:"
echo "- 🔍 Device fingerprint generated"
echo "- 🔐 Enhanced wallet authentication started"
echo "- ✍️ Verifying enhanced signature..."
echo "- 🔐 Creating client-side session..."
echo "- ✅ Client session created successfully"
echo "- 🔍 Supabase session check: {hasSession: true, user: 'xxx'}"
echo ""
echo "Press Ctrl+C to stop the server"

# Wait for Ctrl+C
trap "kill $DEV_PID 2>/dev/null; echo 'Server stopped'; exit 0" INT

wait $DEV_PID
