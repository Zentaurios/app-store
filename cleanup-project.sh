#!/bin/bash

# Base App Store - Project Cleanup Script
# Removes temporary migration and fix files after successful implementation

echo "🧹 Starting Base App Store project cleanup..."

# Remove temporary SQL fix files
echo "📁 Removing temporary SQL files..."
rm -f fix-auth-schema.sql
rm -f fix-foreign-key-critical.sql
rm -f complete-siwe-migration.sh

# Remove cleanup scripts (but keep this one until run)
echo "🔧 Removing old cleanup scripts..."
rm -f clear-cache-and-restart.sh

# Clean up any old .deprecated files
echo "🗂️ Removing deprecated files..."
find src/ -name "*.deprecated" -type f -delete 2>/dev/null || true
find src/ -name "*-deprecated*" -type d -exec rm -rf {} + 2>/dev/null || true

# Clean up any old auth migration files
echo "🔐 Cleaning up old auth files..."
rm -rf cleanup-auth-duplicates/ 2>/dev/null || true

# Clean up logs if they're just empty directories
echo "📋 Cleaning up empty log directories..."
if [ -d "logs" ] && [ -z "$(ls -A logs)" ]; then
    rmdir logs
fi

# Clean up any temporary test files
echo "🧪 Removing temporary test files..."
find . -name "*.tmp" -type f -delete 2>/dev/null || true
find . -name ".DS_Store" -type f -delete 2>/dev/null || true

# Clean up node_modules cache if exists
echo "📦 Cleaning npm/yarn cache..."
if [ -d "node_modules/.cache" ]; then
    rm -rf node_modules/.cache
fi

# Clean up Next.js cache
echo "⚡ Cleaning Next.js cache..."
rm -rf .next/cache 2>/dev/null || true

# Clean up TypeScript build info
echo "📝 Cleaning TypeScript build cache..."
rm -f tsconfig.tsbuildinfo 2>/dev/null || true

# Verify key files are still present
echo "✅ Verifying project integrity..."

# Check critical files exist
CRITICAL_FILES=(
    "src/app/layout.tsx"
    "src/app/providers.tsx"
    "src/lib/auth-server.ts"
    "src/lib/supabase-server.ts"
    "package.json"
    "next.config.ts"
    "tailwind.config.ts"
)

MISSING_FILES=()
for file in "${CRITICAL_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        MISSING_FILES+=("$file")
    fi
done

if [ ${#MISSING_FILES[@]} -ne 0 ]; then
    echo "❌ Critical files are missing:"
    printf '%s\n' "${MISSING_FILES[@]}"
    echo "⚠️  Cleanup may have been too aggressive. Check git status."
    exit 1
fi

echo "✅ All critical files verified present"

# Show what's left
echo ""
echo "📊 Cleanup Summary:"
echo "==================="

# Count remaining files by type
echo "📁 Remaining files:"
echo "   - TypeScript files: $(find src/ -name "*.ts" -o -name "*.tsx" | wc -l)"
echo "   - Configuration files: $(find . -maxdepth 1 -name "*.config.*" -o -name "*.json" | wc -l)"
echo "   - Documentation: $(find . -name "*.md" | wc -l)"

echo ""
echo "🎉 Cleanup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "   1. Run 'npm run dev' to start the development server"
echo "   2. Test authentication by connecting a wallet"
echo "   3. Create a test app to verify v0 integration"
echo "   4. Set up GitHub OAuth for deployment features"
echo ""
echo "📚 Documentation available in:"
echo "   - README.md (project overview)"
echo "   - context-repository/ (detailed docs)"
echo ""

# Final git status check
if command -v git >/dev/null 2>&1 && [ -d ".git" ]; then
    echo "📡 Git status after cleanup:"
    git status --porcelain | head -10
    
    CHANGED_FILES=$(git status --porcelain | wc -l)
    if [ "$CHANGED_FILES" -gt 0 ]; then
        echo "   ... and $CHANGED_FILES total changed files"
        echo ""
        echo "💡 Consider committing these cleanup changes:"
        echo "   git add -A"
        echo "   git commit -m 'Clean up temporary migration and fix files'"
    fi
fi

echo ""
echo "🚀 Base App Store is ready for development!"
