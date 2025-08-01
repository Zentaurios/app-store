#!/bin/bash

echo "🔧 Fixing Next.js 15 Server Actions Build Error..."
echo ""

# Check if the build passes now
echo "Testing build..."
npm run build 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Build successful! Server actions fix worked."
    echo ""
    echo "🚀 Now you can:"
    echo "1. Run: npm run dev"
    echo "2. Test wallet connection at http://localhost:3000"
    echo "3. Run security setup test: npm run security:test-setup"
else
    echo "❌ Build still has issues. Let's check the specific error..."
    echo ""
    echo "Running build with verbose output:"
    npm run build
fi
