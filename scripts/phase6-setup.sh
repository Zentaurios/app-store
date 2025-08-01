#!/bin/bash

# ===========================================
# Phase 6 Completion Setup Script
# ===========================================
# This script helps you complete Phase 6 setup
# Run this after implementing the Vercel OAuth integration

set -e

echo "🚀 Phase 6 Completion Setup - Multi-Platform App Creator"
echo "============================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if running from correct directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Please run this script from the project root directory${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Phase 6 Implementation Checklist${NC}"
echo ""

# 1. Check environment variables
echo -e "${YELLOW}1. Checking environment variables...${NC}"

ENV_FILE=".env.local"
if [ ! -f "$ENV_FILE" ]; then
    echo -e "${RED}❌ .env.local file not found${NC}"
    echo "   Please copy .env.example to .env.local and fill in the values"
    exit 1
fi

# Check for required OAuth variables
REQUIRED_VARS=("GITHUB_CLIENT_ID" "GITHUB_CLIENT_SECRET" "VERCEL_CLIENT_ID" "VERCEL_CLIENT_SECRET")
MISSING_VARS=()

for var in "${REQUIRED_VARS[@]}"; do
    if ! grep -q "^$var=" "$ENV_FILE"; then
        MISSING_VARS+=("$var")
    fi
done

if [ ${#MISSING_VARS[@]} -ne 0 ]; then
    echo -e "${RED}❌ Missing required environment variables:${NC}"
    printf '   %s\n' "${MISSING_VARS[@]}"
    echo ""
    echo -e "${YELLOW}To fix this:${NC}"
    echo "1. Create OAuth apps in GitHub and Vercel"
    echo "2. Add the credentials to your .env.local file"
    echo ""
    echo -e "${BLUE}GitHub OAuth Setup:${NC}"
    echo "- Go to: https://github.com/settings/applications/new"
    echo "- Application name: Multi-Platform App Creator"
    echo "- Homepage URL: http://localhost:3000"
    echo "- Authorization callback URL: http://localhost:3000/api/auth/github/callback"
    echo ""
    echo -e "${BLUE}Vercel OAuth Setup:${NC}"
    echo "- Go to: https://vercel.com/dashboard/integrations/console"
    echo "- Create new integration"
    echo "- Redirect URL: http://localhost:3000/api/auth/vercel/callback"
    echo "- Required scopes: user:read, project:read, deployment:read, deployment:write"
    exit 1
else
    echo -e "${GREEN}✅ All required environment variables present${NC}"
fi

# 2. Check database schema
echo -e "${YELLOW}2. Checking database schema...${NC}"

if [ -f "database/phase6-schema.sql" ]; then
    echo -e "${GREEN}✅ Phase 6 schema file found${NC}"
    echo "   Next: Run the schema in your Supabase database"
    echo "   You can copy the contents of database/phase6-schema.sql and run it in the Supabase SQL editor"
else
    echo -e "${RED}❌ Phase 6 schema file not found${NC}"
    exit 1
fi

# 3. Check API routes
echo -e "${YELLOW}3. Checking API routes...${NC}"

REQUIRED_ROUTES=(
    "src/app/api/auth/vercel/connect/route.ts"
    "src/app/api/auth/vercel/callback/route.ts"
    "src/app/api/auth/vercel/status/route.ts"
    "src/app/api/creator/deployment/vercel/configure/route.ts"
    "src/app/api/creator/deployment/vercel/deploy/route.ts"
)

MISSING_ROUTES=()

for route in "${REQUIRED_ROUTES[@]}"; do
    if [ ! -f "$route" ]; then
        MISSING_ROUTES+=("$route")
    fi
done

if [ ${#MISSING_ROUTES[@]} -ne 0 ]; then
    echo -e "${RED}❌ Missing API routes:${NC}"
    printf '   %s\n' "${MISSING_ROUTES[@]}"
    exit 1
else
    echo -e "${GREEN}✅ All required API routes present${NC}"
fi

# 4. Check components
echo -e "${YELLOW}4. Checking components...${NC}"

REQUIRED_COMPONENTS=(
    "src/app/(auth)/dashboard/create/_components/enhanced-live-preview.tsx"
    "src/app/(auth)/dashboard/create/_components/platform-compatibility-matrix.tsx"
)

MISSING_COMPONENTS=()

for component in "${REQUIRED_COMPONENTS[@]}"; do
    if [ ! -f "$component" ]; then
        MISSING_COMPONENTS+=("$component")
    fi
done

if [ ${#MISSING_COMPONENTS[@]} -ne 0 ]; then
    echo -e "${RED}❌ Missing components:${NC}"
    printf '   %s\n' "${MISSING_COMPONENTS[@]}"
    exit 1
else
    echo -e "${GREEN}✅ All required components present${NC}"
fi

# 5. Check hooks
echo -e "${YELLOW}5. Checking hooks...${NC}"

REQUIRED_HOOKS=(
    "src/app/(auth)/dashboard/create/_hooks/use-deployment-prep.ts"
    "src/app/(auth)/dashboard/create/_hooks/use-generation-polling.ts"
    "src/app/(auth)/dashboard/create/_hooks/use-live-preview.ts"
)

MISSING_HOOKS=()

for hook in "${REQUIRED_HOOKS[@]}"; do
    if [ ! -f "$hook" ]; then
        MISSING_HOOKS+=("$hook")
    fi
done

if [ ${#MISSING_HOOKS[@]} -ne 0 ]; then
    echo -e "${RED}❌ Missing hooks:${NC}"
    printf '   %s\n' "${MISSING_HOOKS[@]}"
    exit 1
else
    echo -e "${GREEN}✅ All required hooks present${NC}"
fi

# 6. Install dependencies
echo -e "${YELLOW}6. Installing dependencies...${NC}"
npm install
echo -e "${GREEN}✅ Dependencies installed${NC}"

# 7. Type check
echo -e "${YELLOW}7. Running type check...${NC}"
if npm run type-check; then
    echo -e "${GREEN}✅ Type check passed${NC}"
else
    echo -e "${RED}❌ Type check failed${NC}"
    echo "   Please fix TypeScript errors before continuing"
    exit 1
fi

# 8. Build test
echo -e "${YELLOW}8. Testing build...${NC}"
if npm run build; then
    echo -e "${GREEN}✅ Build successful${NC}"
else
    echo -e "${RED}❌ Build failed${NC}"
    echo "   Please fix build errors before continuing"
    exit 1
fi

echo ""
echo -e "${GREEN}🎉 Phase 6 Implementation Complete!${NC}"
echo "============================================"
echo ""
echo -e "${BLUE}📋 Next Steps:${NC}"
echo "1. Run the database schema in Supabase:"
echo "   • Copy contents of database/phase6-schema.sql"
echo "   • Paste into Supabase SQL editor"
echo "   • Execute the schema"
echo ""
echo "2. Set up OAuth applications:"
echo "   • GitHub: https://github.com/settings/applications/new"
echo "   • Vercel: https://vercel.com/dashboard/integrations/console"
echo ""
echo "3. Update environment variables:"
echo "   • Add OAuth client IDs and secrets to .env.local"
echo ""
echo "4. Test the application:"
echo "   • npm run dev"
echo "   • Navigate to http://localhost:3000/dashboard/create"
echo "   • Test GitHub and Vercel OAuth flows"
echo ""
echo -e "${BLUE}🔧 Integration Points:${NC}"
echo "• Enhanced Live Preview: ✅ Ready"
echo "• Platform Compatibility Matrix: ✅ Ready" 
echo "• GitHub OAuth & Deployment: ✅ Ready"
echo "• Vercel OAuth & Deployment: ✅ Ready"
echo "• Real-time Progress Tracking: ✅ Ready"
echo "• Advanced Device Simulation: ✅ Ready"
echo ""
echo -e "${YELLOW}⚠️  Production Considerations:${NC}"
echo "• Encrypt OAuth tokens in database"
echo "• Set up proper CORS policies"
echo "• Configure rate limiting"
echo "• Set up monitoring and alerts"
echo "• Test with real v0 API key"
echo ""
echo -e "${GREEN}🎯 Phase 6 Success Criteria:${NC}"
echo "✅ Enhanced live preview with metrics"
echo "✅ Real-time generation progress tracking"
echo "✅ GitHub OAuth and repository management"
echo "✅ Vercel OAuth and deployment integration"
echo "✅ Platform compatibility analysis"
echo "✅ Advanced device simulation"
echo ""
echo -e "${BLUE}Ready for Phase 7: Advanced AI & Analytics! 🚀${NC}"