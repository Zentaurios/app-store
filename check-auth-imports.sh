#!/bin/bash

echo "🔍 Checking for imports of deprecated auth files BEFORE cleanup..."
echo "=================================================================="

# Check for imports that will break after cleanup
echo ""
echo "Searching for imports of deprecated auth files:"

# List of deprecated modules to search for
DEPRECATED_MODULES=(
    "enhanced-wallet-auth"
    "auth-client"
    "use-safe-auth"
    "api-auth"
    "client-wallet-auth"
    "auth-test-component"
    "onchain-auth-hook"
    "simple-auth-check"
    "wallet-auth-check"
    "client-navbar-auth-debug"
    "client-navbar-auth-fixed"
    "client-navbar-auth.backup"
)

FOUND_ISSUES=0

for module in "${DEPRECATED_MODULES[@]}"; do
    echo ""
    echo "Checking for: $module"
    echo "------------------------"
    
    # Search for import statements
    RESULTS=$(grep -r "from.*$module" src/ 2>/dev/null)
    if [ ! -z "$RESULTS" ]; then
        echo "⚠️  Found 'from' imports:"
        echo "$RESULTS"
        FOUND_ISSUES=$((FOUND_ISSUES + 1))
    fi
    
    RESULTS=$(grep -r "import.*$module" src/ 2>/dev/null)
    if [ ! -z "$RESULTS" ]; then
        echo "⚠️  Found 'import' statements:"
        echo "$RESULTS"
        FOUND_ISSUES=$((FOUND_ISSUES + 1))
    fi
    
    # Check if no results found
    if [ -z "$(grep -r "$module" src/ 2>/dev/null)" ]; then
        echo "✅ No imports found"
    fi
done

echo ""
echo "📊 SUMMARY"
echo "=========="

if [ $FOUND_ISSUES -eq 0 ]; then
    echo "✅ No deprecated auth imports found!"
    echo "   Safe to proceed with cleanup."
else
    echo "⚠️  Found $FOUND_ISSUES potential import issues"
    echo "   These will need to be updated after cleanup:"
    echo ""
    echo "🔧 Replacement guide:"
    echo "   - Replace with: useAuth() from @/lib/auth-context (client)"
    echo "   - Replace with: getCurrentUser() from @/lib/auth-server (server)"
    echo "   - Use server actions from @/app/actions/siwe-auth"
fi

echo ""
echo "🎯 WORKING AUTH IMPORTS (keep these):"
echo "======================================"
echo "Client components should use:"
echo "   import { useAuth } from '@/lib/auth-context'"
echo ""
echo "Server components should use:"
echo "   import { getCurrentUser } from '@/lib/auth-server'"
echo ""
echo "Server actions available:"
echo "   import { generateSiweMessage, authenticateWithSiwe } from '@/app/actions/siwe-auth'"
