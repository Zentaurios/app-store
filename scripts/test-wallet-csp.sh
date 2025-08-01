#!/bin/bash

echo "🔧 Testing SIWE Authentication with Updated CSP..."
echo ""

# Check if dev server is running
if ! curl -s http://localhost:3000 > /dev/null; then
    echo "❌ Dev server not running. Starting it first..."
    npm run dev &
    sleep 5
fi

echo "📋 Checking CSP Headers..."
echo ""

# Test CSP headers
curl -s -I http://localhost:3000 | grep -i "content-security-policy" || echo "❌ No CSP header found"

echo ""
echo "🔗 Testing wallet connection domains..."
echo ""

# Test if the problematic domains are now allowed
domains=(
    "api.developer.coinbase.com"
    "eth.merkle.io"
    "mainnet.base.org"
    "base-mainnet.g.alchemy.com"
    "metamask-sdk.api.cx.metamask.io"
    "bridge.walletconnect.org"
    "relay.walletconnect.com"
)

for domain in "${domains[@]}"; do
    if curl -s --connect-timeout 5 "https://$domain" > /dev/null; then
        echo "✅ $domain - reachable"
    else
        echo "⚠️  $domain - check CSP allows this domain"
    fi
done

echo ""
echo "🎯 Next steps:"
echo "1. Open http://localhost:3000 in your browser"
echo "2. Open DevTools Console (F12)"
echo "3. Try connecting your wallet"
echo "4. Check for CSP violations in the console"
echo ""
echo "If you still see CSP errors, the domains may need to be added to both:"
echo "- src/middleware.ts (connect-src directive)"
echo "- next.config.ts (connect-src directive)"
