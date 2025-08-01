#!/bin/bash

# Base App Store - Auth System Cleanup Script
# Removes deprecated auth files while preserving the working SIWE + JWT system

echo "🧹 Starting Auth System Cleanup..."
echo "================================================="

# Safety check - ensure we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "src" ]; then
    echo "❌ Error: Not in project root directory"
    echo "Please run this script from the app-store root directory"
    exit 1
fi

# Create backup directory
echo "💾 Creating backup of auth files..."
mkdir -p cleanup-backup/auth-files-$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="cleanup-backup/auth-files-$(date +%Y%m%d-%H%M%S)"

# Function to safely delete file with backup
safe_delete() {
    local file="$1"
    if [ -f "$file" ]; then
        echo "🗑️  Removing: $file"
        # Create backup
        mkdir -p "$BACKUP_DIR/$(dirname "$file")"
        cp "$file" "$BACKUP_DIR/$file" 2>/dev/null || true
        # Delete original
        rm "$file"
    else
        echo "⚠️  Not found: $file"
    fi
}

# Function to safely delete directory with backup
safe_delete_dir() {
    local dir="$1"
    if [ -d "$dir" ]; then
        echo "📁 Removing directory: $dir"
        # Create backup
        mkdir -p "$BACKUP_DIR/$(dirname "$dir")"
        cp -r "$dir" "$BACKUP_DIR/$dir" 2>/dev/null || true
        # Delete original
        rm -rf "$dir"
    else
        echo "⚠️  Directory not found: $dir"
    fi
}

echo ""
echo "🗑️ REMOVING DEPRECATED AUTH FILES"
echo "=================================="

# 1. Remove alternative auth systems
echo ""
echo "📦 Removing alternative auth systems..."
safe_delete "src/app/actions/enhanced-wallet-auth.ts"

# 2. Remove deprecated client auth files
echo ""
echo "💻 Removing deprecated client auth files..."
safe_delete "src/lib/auth-client.ts"
safe_delete "src/lib/auth.ts"
safe_delete "src/lib/use-safe-auth.ts"
safe_delete "src/lib/api-auth.ts"
safe_delete "src/utils/client-wallet-auth.ts"

# 3. Remove test/debug components and directories
echo ""
echo "🧪 Removing test and debug components..."
safe_delete "src/components/auth-test-component.tsx"
safe_delete "src/components/auth-test-suite.tsx"
safe_delete_dir "src/app/auth-test"

# 4. Remove deprecated wallet components
echo ""
echo "👛 Removing deprecated wallet components..."
safe_delete "src/components/wallet/unified-wallet-auth.tsx.deprecated"
safe_delete "src/components/wallet/onchain-auth-hook.tsx"
safe_delete "src/components/wallet/simple-auth-check.tsx" 
safe_delete "src/components/wallet/wallet-auth-check.tsx"

# 5. Remove deprecated navigation components
echo ""
echo "🧭 Removing deprecated navigation components..."
safe_delete "src/components/navigation/client-navbar-auth-debug.tsx"
safe_delete "src/components/navigation/client-navbar-auth-fixed.tsx"
safe_delete "src/components/navigation/client-navbar-auth.backup.tsx"

# 6. Check for any other auth-related test files
echo ""
echo "🔍 Checking for other auth test files..."
find src/ -name "*auth*test*" -type f 2>/dev/null | while read file; do
    if [ -f "$file" ]; then
        safe_delete "$file"
    fi
done

# 7. Remove any remaining .deprecated files
echo ""
echo "🗂️ Removing any remaining .deprecated files..."
find src/ -name "*.deprecated" -type f 2>/dev/null | while read file; do
    if [ -f "$file" ]; then
        safe_delete "$file"
    fi
done

echo ""
echo "✅ VERIFYING REMAINING AUTH FILES"
echo "================================="

# List the auth files that should remain
echo ""
echo "📋 Core Auth Files (KEPT):"
echo "-------------------------"

CORE_AUTH_FILES=(
    "src/lib/auth-server.ts"
    "src/lib/siwe/siwe-server.ts"
    "src/app/actions/siwe-auth.ts"
    "src/lib/auth-context.tsx"
    "src/app/api/auth/wallet/route.ts"
    "src/app/(auth)/layout.tsx"
)

for file in "${CORE_AUTH_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ MISSING: $file"
    fi
done

echo ""
echo "🔍 CHECKING FOR BROKEN IMPORTS"
echo "==============================="

# Check for imports of deleted files (basic grep check)
echo "Checking for potentially broken imports..."

DELETED_IMPORTS=(
    "enhanced-wallet-auth"
    "auth-client"
    "use-safe-auth"
    "api-auth"
    "client-wallet-auth"
    "auth-test-component"
    "onchain-auth-hook"
    "simple-auth-check"
    "wallet-auth-check"
)

for import in "${DELETED_IMPORTS[@]}"; do
    echo "Searching for imports of: $import"
    grep -r "from.*$import" src/ 2>/dev/null | head -3 | while read line; do
        echo "⚠️  Found: $line"
    done
    grep -r "import.*$import" src/ 2>/dev/null | head -3 | while read line; do
        echo "⚠️  Found: $line"  
    done
done

echo ""
echo "📊 CLEANUP SUMMARY"
echo "=================="
echo ""

# Count files in backup
BACKUP_COUNT=$(find "$BACKUP_DIR" -type f 2>/dev/null | wc -l)
echo "💾 Backed up $BACKUP_COUNT files to: $BACKUP_DIR"

# Count remaining auth files
REMAINING_COUNT=$(find src/ -name "*auth*" -type f 2>/dev/null | wc -l)
echo "📁 Remaining auth-related files: $REMAINING_COUNT"

echo ""
echo "🎉 AUTH CLEANUP COMPLETED!"
echo "========================="
echo ""
echo "📋 Next Steps:"
echo "1. Run: npm run dev"
echo "2. Test wallet connection and authentication"
echo "3. Check browser console for any import errors"
echo "4. If everything works, you can delete: $BACKUP_DIR"
echo ""
echo "🚨 If anything breaks:"
echo "1. Check the backup directory: $BACKUP_DIR"
echo "2. Restore any needed files"
echo "3. Check for broken imports in the output above"
echo ""

echo "✨ Auth system cleanup complete!"
echo "   The app now uses a single, clean SIWE + JWT auth flow."
