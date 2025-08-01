#!/bin/bash

echo "🔧 Testing Simplified Auth (No Supabase Sessions)"
echo ""

echo "🧹 Killing existing dev server..."
pkill -f "next dev" 2>/dev/null || true

echo "🧹 Clearing cache..."
rm -rf .next 2>/dev/null || true

echo ""
echo "🚀 Starting fresh dev server..."
npm run dev &
DEV_PID=$!

echo ""
echo "📋 Testing Steps:"
echo "1. Visit http://localhost:3000/dashboard/security"
echo "2. Look for these NEW debug messages:"
echo "   🔍 Simplified Auth Check: {isConnected: true, address: '0xe5b0...', hasProfile: false}"
echo "   ✅ Wallet connected, loading profile..."
echo "   🔍 Loading profile for: 0xe5b0..."
echo ""
echo "3. Expected debug info:"
echo "   - Wallet Connected: ✅"
echo "   - Profile Loaded: ✅ (if profile exists)"
echo "   - Address: 0xe5b0...7890"
echo ""
echo "4. NO MORE Supabase session logs!"
echo ""
echo "🎯 Success = Security dashboard loads with just wallet + profile"
echo ""
echo "Press Ctrl+C to stop the server"

# Wait for Ctrl+C
trap "kill $DEV_PID 2>/dev/null; echo 'Server stopped'; exit 0" INT

wait $DEV_PID
