#!/bin/bash

echo "🚀 Testing Phase 3 Implementation"
echo "=================================="

cd /Users/Ryan/builds/app-store

# Test 1: Check if all key files exist
echo ""
echo "📁 Checking Key Phase 3 Files..."

files=(
    "src/app/(auth)/dashboard/apps/[id]/page.tsx"
    "src/app/(auth)/dashboard/apps/[id]/components/app-details-client.tsx" 
    "src/app/(auth)/dashboard/apps/[id]/components/chat-interface-fixed.tsx"
    "src/app/(auth)/dashboard/apps/[id]/components/app-preview.tsx"
    "src/app/api/apps/[id]/chat/route.ts"
    "src/app/api/creator/v0/chat/[chatId]/progress/route.ts"
    "src/middleware.ts"
)

all_files_exist=true
for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ Missing: $file"
        all_files_exist=false
    fi
done

# Test 2: Check TypeScript compilation
echo ""
echo "🔧 Testing TypeScript Compilation..."
if npm run type-check --silent > /dev/null 2>&1; then
    echo "✅ TypeScript compilation successful"
else
    echo "⚠️  TypeScript has warnings/errors (check manually)"
fi

# Test 3: Check dependencies
echo ""
echo "📦 Checking v0 SDK Integration..."
if [ -d "node_modules/v0-sdk" ]; then
    echo "✅ v0-sdk dependency installed"
else
    echo "❌ v0-sdk not found - run 'npm install'"
fi

# Test 4: Check environment configuration
echo ""
echo "🔑 Checking Environment Configuration..."
if [ -f ".env.local" ]; then
    echo "✅ .env.local exists"
    
    if grep -q "V0_API_KEY=" .env.local; then
        echo "✅ V0_API_KEY configured"
    else
        echo "⚠️  V0_API_KEY not set (will use mock mode)"
    fi
    
    if grep -q "NEXT_PUBLIC_SUPABASE_URL=" .env.local; then
        echo "✅ Supabase configured"
    else
        echo "❌ Supabase not configured"
    fi
else
    echo "❌ .env.local missing"
fi

# Test 5: Check middleware CSP fix
echo ""
echo "🛡️  Checking CSP Configuration..."
if grep -q "vusercontent.net" src/middleware.ts; then
    echo "✅ CSP allows vusercontent.net for previews"
else
    echo "❌ CSP not configured for vusercontent.net"
fi

# Test 6: Check v0 SDK method fix
echo ""
echo "🔌 Checking v0 SDK Integration..."
if grep -q "v0.chats.getById" src/app/api/apps/[id]/chat/route.ts; then
    echo "✅ v0 SDK uses correct getById method"
else
    echo "❌ v0 SDK method may be incorrect"
fi

# Summary
echo ""
echo "🎯 Phase 3 Status Summary"
echo "========================="

if $all_files_exist; then
    echo "✅ All required files present"
else
    echo "❌ Some files missing"
fi

echo ""
echo "🚀 Next Steps:"
echo "1. Run: npm run dev"
echo "2. Visit: http://localhost:3000/dashboard/apps/[id]"
echo "3. Test chat interface and progress polling"
echo "4. Verify preview iframe loads"
echo ""

if $all_files_exist; then
    echo "🎉 Phase 3 appears ready for testing!"
    echo "Ready to move to Phase 4: Resizable Panels!"
else
    echo "⚠️  Fix missing files before proceeding"
fi
