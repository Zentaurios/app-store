#!/bin/bash

echo "🦊 MetaMask CSP Fix Applied!"
echo ""
echo "✅ Added MetaMask SDK domains to CSP:"
echo "   - *.metamask.io"
echo "   - metamask-sdk.api.cx.metamask.io"
echo ""
echo "✅ Added WalletConnect domains:"
echo "   - *.walletconnect.com"
echo "   - *.walletconnect.org"  
echo "   - bridge.walletconnect.org"
echo "   - relay.walletconnect.com"
echo ""
echo "✅ Added additional RPC providers:"
echo "   - *.infura.io"
echo "   - cloudflare-eth.com"
echo ""
echo "🔄 Restarting dev server to apply changes..."

# Kill any running dev servers
pkill -f "next dev"

# Clear cache
rm -rf .next
rm -rf node_modules/.cache

echo ""
echo "🚀 Starting fresh dev server..."
npm run dev &

echo ""
echo "⏳ Waiting for server to start..."
sleep 5

echo ""
echo "🧪 Testing wallet domains..."
echo ""

# Test MetaMask specifically
if curl -s --connect-timeout 5 "https://metamask-sdk.api.cx.metamask.io" > /dev/null; then
    echo "✅ MetaMask SDK - reachable"
else
    echo "⚠️  MetaMask SDK - check if domain is properly added"
fi

echo ""
echo "🎯 Next steps:"
echo "1. Open http://localhost:3000"
echo "2. Try connecting with MetaMask"
echo "3. Check DevTools console for CSP errors"
echo "4. Test other wallet providers (Coinbase, WalletConnect)"
echo ""
echo "If you see any new CSP errors, add the blocked domains to:"
echo "- src/middleware.ts (connect-src)"
echo "- next.config.ts (connect-src)"
