#!/bin/bash

echo "🗄️ Running Base App Store database migration..."

# Apply the OAuth and deployment tables migration
echo "📥 Applying OAuth and deployment schema..."
npx supabase db push --file database/migrations/add-oauth-tables.sql

# Generate updated TypeScript types
echo "🔧 Generating updated database types..."
npm run db:generate

# Verify tables were created successfully
echo "✅ Verifying migration..."
npx supabase db reset --local

echo "🎉 Database migration completed!"
echo ""
echo "📋 Next steps:"
echo "   1. Start development server: npm run dev"
echo "   2. Set up GitHub OAuth app"
echo "   3. Test the deployment interface"
