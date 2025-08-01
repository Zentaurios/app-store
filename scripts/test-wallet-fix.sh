#!/bin/bash

echo "🔧 Testing WalletModal Build Fix..."
echo ""

# Test if the build passes now
echo "Testing build..."
npm run build 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Build successful! WalletModal issue fixed."
    echo ""
    echo "🚀 Now you can:"
    echo "1. Run: npm run dev"
    echo "2. Test security dashboard at http://localhost:3000/dashboard/security"
    echo "3. Run security setup test: npm run security:test-setup"
    echo ""
    echo "The EnhancedWalletButton will handle the wallet connection modal automatically!"
else
    echo "❌ Build still has issues. Let's check the specific error..."
    echo ""
    echo "Running build with verbose output:"
    npm run build
fi
