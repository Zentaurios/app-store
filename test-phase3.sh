#!/bin/bash

# 🧪 Phase 3 Testing Script
# Tests core functionality before moving to Phase 4

echo "🚀 Testing Phase 3 Implementation..."
echo "=================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Not in app-store directory"
    echo "Please run: cd /Users/Ryan/builds/app-store"
    exit 1
fi

echo "✅ In correct directory"

# Check environment variables
echo ""
echo "🔍 Checking Environment..."
if [ -f ".env.local" ]; then
    echo "✅ .env.local exists"
    
    if grep -q "V0_API_KEY=" .env.local; then
        echo "✅ V0_API_KEY is configured"
    else
        echo "⚠️  V0_API_KEY not found in .env.local"
    fi
    
    if grep -q "SUPABASE_URL=" .env.local; then
        echo "✅ Supabase configured"
    else
        echo "❌ Supabase configuration missing"
    fi
else
    echo "❌ .env.local not found"
fi

# Check key files exist
echo ""
echo "📁 Checking Key Files..."
files=(
    "src/app/(auth)/dashboard/apps/[id]/page.tsx"
    "src/app/(auth)/dashboard/apps/[id]/components/app-details-client.tsx" 
    "src/app/(auth)/dashboard/apps/[id]/components/chat-interface-fixed.tsx"
    "src/app/(auth)/dashboard/apps/[id]/components/app-preview.tsx"
    "src/app/api/apps/[id]/chat/route.ts"
    "src/app/api/creator/v0/chat/[chatId]/progress/route.ts"
    "src/middleware.ts"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ Missing: $file"
    fi
done

# Check dependencies
echo ""
echo "📦 Checking Dependencies..."
if [ -d "node_modules" ]; then
    echo "✅ node_modules exists"
    
    if [ -d "node_modules/v0-sdk" ]; then
        echo "✅ v0-sdk installed"
    else
        echo "❌ v0-sdk not installed"
    fi
    
    if [ -d "node_modules/@radix-ui/react-progress" ]; then
        echo "✅ Progress component available"
    else
        echo "❌ Progress component not installed"
    fi
else
    echo "❌ node_modules missing - run 'npm install'"
fi

# Check for TypeScript compilation
echo ""
echo "🔧 Checking TypeScript..."
if npm run type-check > type-check.log 2>&1; then
    echo "✅ TypeScript compilation successful"
    rm -f type-check.log
else
    echo "❌ TypeScript errors found:"
    cat type-check.log
    rm -f type-check.log
fi

# Test build
echo ""
echo "🏗️  Testing Build..."
if npm run build > build.log 2>&1; then
    echo "✅ Build successful"
    rm -f build.log
else
    echo "❌ Build failed:"
    tail -20 build.log
    rm -f build.log
fi

echo ""
echo "🎯 Phase 3 Test Summary"
echo "======================"
echo "If all checks above show ✅, Phase 3 is ready!"
echo ""
echo "Next steps:"
echo "1. Run 'npm run dev' to start development server"
echo "2. Visit http://localhost:3000/dashboard/apps/[id] to test"
echo "3. Try sending a chat message to test v0 integration"
echo "4. Verify progress bars appear and update"
echo ""
echo "Ready for Phase 4? Let's build resizable panels! 🚀"
